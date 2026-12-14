export type CurrencyCode = 'USD' | 'PHP' | 'EUR';

export interface RoasInputs {
  currency: CurrencyCode;
  aov: number;
  cogs: number;
  shipping: number;
  feePct: number;
  feeFixed: number;
  targetMarginPct: number;
  dailySpend: number;
  cpm: number;
  ctrPct: number;
  cvrPct: number;
}

export interface RoasMetrics {
  paymentFees: number;
  unitProfitBeforeAds: number;
  marginBeforeAdsPct: number;
  breakEvenCpa: number;
  breakEvenRoas: number | null;
  targetProfitPerOrder: number;
  targetCpa: number;
  targetRoas: number | null;
  impressions: number;
  clicks: number;
  cpc: number | null;
  purchases: number;
  projectedCpa: number | null;
  projectedRevenue: number;
  projectedRoas: number | null;
  netProfitPerDay: number;
  netProfit30d: number;
  merPct: number | null;
  verdict: 'scale' | 'watch' | 'kill' | 'unviable';
  verdictTitle: string;
  verdictDetail: string;
  killZeroAtcSpend: number | null;
  killPostLearningCpa: number | null;
  scaleTargetCpa: number | null;
}

export interface RoasPreset {
  id: string;
  label: string;
  subtitle: string;
  inputs: RoasInputs;
}

export const CURRENCY_META: Record<CurrencyCode, { symbol: string; decimals: number }> = {
  USD: { symbol: '$', decimals: 2 },
  PHP: { symbol: '₱', decimals: 0 },
  EUR: { symbol: '€', decimals: 2 },
};

export const ROAS_PRESETS: RoasPreset[] = [
  {
    id: 'dtc-apparel',
    label: 'DTC Apparel',
    subtitle: '$68 AOV · standard Shopify margin',
    inputs: {
      currency: 'USD',
      aov: 68,
      cogs: 19,
      shipping: 6.5,
      feePct: 2.9,
      feeFixed: 0.3,
      targetMarginPct: 20,
      dailySpend: 250,
      cpm: 14,
      ctrPct: 1.6,
      cvrPct: 2.4,
    },
  },
  {
    id: 'beauty-consumable',
    label: 'Beauty / Routine',
    subtitle: '$54 AOV · high gross margin',
    inputs: {
      currency: 'USD',
      aov: 54,
      cogs: 11,
      shipping: 5.5,
      feePct: 2.9,
      feeFixed: 0.3,
      targetMarginPct: 25,
      dailySpend: 400,
      cpm: 16,
      ctrPct: 1.8,
      cvrPct: 2.9,
    },
  },
  {
    id: 'ph-cod',
    label: 'PH COD Store',
    subtitle: '₱1,299 AOV · local courier + RTS buffer',
    inputs: {
      currency: 'PHP',
      aov: 1299,
      cogs: 380,
      shipping: 175,
      feePct: 1.5,
      feeFixed: 0,
      targetMarginPct: 22,
      dailySpend: 3500,
      cpm: 145,
      ctrPct: 2.1,
      cvrPct: 2.8,
    },
  },
  {
    id: 'high-ticket',
    label: 'High-Ticket Bundle',
    subtitle: '$299 AOV · higher CPM, lower CVR',
    inputs: {
      currency: 'USD',
      aov: 299,
      cogs: 62,
      shipping: 14,
      feePct: 2.9,
      feeFixed: 0.3,
      targetMarginPct: 28,
      dailySpend: 600,
      cpm: 24,
      ctrPct: 1.35,
      cvrPct: 1.5,
    },
  },
];

function safeDiv(num: number, den: number): number | null {
  if (!Number.isFinite(num) || !Number.isFinite(den) || den <= 0) return null;
  return num / den;
}

export function computeRoasMetrics(raw: RoasInputs): RoasMetrics {
  const aov = Math.max(0, raw.aov);
  const cogs = Math.max(0, raw.cogs);
  const shipping = Math.max(0, raw.shipping);
  const feePct = Math.max(0, raw.feePct);
  const feeFixed = Math.max(0, raw.feeFixed);
  const targetMarginPct = Math.max(0, Math.min(95, raw.targetMarginPct));
  const dailySpend = Math.max(0, raw.dailySpend);
  const cpm = Math.max(0, raw.cpm);
  const ctrPct = Math.max(0, raw.ctrPct);
  const cvrPct = Math.max(0, raw.cvrPct);

  const paymentFees = aov * (feePct / 100) + feeFixed;
  const unitProfitBeforeAds = aov - cogs - shipping - paymentFees;
  const marginBeforeAdsPct = aov > 0 ? (unitProfitBeforeAds / aov) * 100 : 0;

  const breakEvenCpa = unitProfitBeforeAds;
  const breakEvenRoas = unitProfitBeforeAds > 0 ? safeDiv(aov, unitProfitBeforeAds) : null;

  const targetProfitPerOrder = aov * (targetMarginPct / 100);
  const targetCpa = unitProfitBeforeAds - targetProfitPerOrder;
  const targetRoas = targetCpa > 0 ? safeDiv(aov, targetCpa) : null;

  const impressions = cpm > 0 ? (dailySpend / cpm) * 1000 : 0;
  const clicks = impressions * (ctrPct / 100);
  const cpc = safeDiv(dailySpend, clicks);
  const purchases = clicks * (cvrPct / 100);
  const projectedCpa = safeDiv(dailySpend, purchases);
  const projectedRevenue = purchases * aov;
  const projectedRoas = safeDiv(projectedRevenue, dailySpend);

  const netProfitPerDay = purchases * unitProfitBeforeAds - dailySpend;
  const netProfit30d = netProfitPerDay * 30;
  const merPct = projectedRevenue > 0 ? (dailySpend / projectedRevenue) * 100 : null;

  const killZeroAtcSpend = breakEvenCpa > 0 ? breakEvenCpa * 1.25 : null;
  const killPostLearningCpa = breakEvenCpa > 0 ? breakEvenCpa : null;
  const scaleTargetCpa = targetCpa > 0 ? targetCpa : null;

  let verdict: RoasMetrics['verdict'];
  let verdictTitle: string;
  let verdictDetail: string;

  if (unitProfitBeforeAds <= 0) {
    verdict = 'unviable';
    verdictTitle = 'Negative unit contribution before ads';
    verdictDetail = 'COGS, shipping, and payment fees exceed AOV. Raise AOV via bundles or reduce landed cost before buying traffic.';
  } else if (targetCpa <= 0) {
    verdict = 'unviable';
    verdictTitle = 'Target margin exceeds unit contribution';
    verdictDetail = 'Desired net margin leaves zero ad budget per order. Lower target margin or raise AOV.';
  } else if (projectedCpa !== null && projectedCpa <= targetCpa) {
    verdict = 'scale';
    verdictTitle = 'Inside target margin - eligible to scale';
    verdictDetail = 'Projected CPA clears both break-even and target net margin. Step budget +15-20% every 48h while monitoring frequency.';
  } else if (projectedCpa !== null && projectedCpa <= breakEvenCpa) {
    verdict = 'watch';
    verdictTitle = 'Profitable above break-even, below target margin';
    verdictDetail = 'Campaigns are cash-positive on first order, but margin is compressed. Test new creative hooks or raise landing-page CVR.';
  } else {
    verdict = 'kill';
    verdictTitle = 'Above break-even CPA - tighten kill rules';
    verdictDetail = 'Projected ad cost per purchase exceeds contribution margin. Pause underperforming ad sets and isolate CTR or CVR leaks.';
  }

  return {
    paymentFees,
    unitProfitBeforeAds,
    marginBeforeAdsPct,
    breakEvenCpa,
    breakEvenRoas,
    targetProfitPerOrder,
    targetCpa,
    targetRoas,
    impressions,
    clicks,
    cpc,
    purchases,
    projectedCpa,
    projectedRevenue,
    projectedRoas,
    netProfitPerDay,
    netProfit30d,
    merPct,
    verdict,
    verdictTitle,
    verdictDetail,
    killZeroAtcSpend,
    killPostLearningCpa,
    scaleTargetCpa,
  };
}

export function formatMoney(value: number, currency: CurrencyCode, decimalsOverride?: number): string {
  const { symbol, decimals } = CURRENCY_META[currency];
  const d = decimalsOverride ?? decimals;
  const sign = value < 0 ? '-' : '';
  const abs = Math.abs(value);
  return `${sign}${symbol}${abs.toLocaleString('en-US', {
    minimumFractionDigits: d,
    maximumFractionDigits: d,
  })}`;
}

export function encodeRoasParams(inputs: RoasInputs): string {
  const params = new URLSearchParams({
    cur: inputs.currency,
    aov: String(inputs.aov),
    cogs: String(inputs.cogs),
    ship: String(inputs.shipping),
    fee: String(inputs.feePct),
    fix: String(inputs.feeFixed),
    margin: String(inputs.targetMarginPct),
    spend: String(inputs.dailySpend),
    cpm: String(inputs.cpm),
    ctr: String(inputs.ctrPct),
    cvr: String(inputs.cvrPct),
  });
  return params.toString();
}

export function decodeRoasParams(search: string, fallback: RoasInputs): RoasInputs {
  const params = new URLSearchParams(search);
  const num = (key: string, def: number) => {
    const raw = params.get(key);
    if (raw === null) return def;
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : def;
  };
  const rawCur = params.get('cur');
  const currency: CurrencyCode =
    rawCur === 'USD' || rawCur === 'PHP' || rawCur === 'EUR' ? rawCur : fallback.currency;

  return {
    currency,
    aov: num('aov', fallback.aov),
    cogs: num('cogs', fallback.cogs),
    shipping: num('ship', fallback.shipping),
    feePct: num('fee', fallback.feePct),
    feeFixed: num('fix', fallback.feeFixed),
    targetMarginPct: Math.min(95, num('margin', fallback.targetMarginPct)),
    dailySpend: num('spend', fallback.dailySpend),
    cpm: num('cpm', fallback.cpm),
    ctrPct: num('ctr', fallback.ctrPct),
    cvrPct: num('cvr', fallback.cvrPct),
  };
}

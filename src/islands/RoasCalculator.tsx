import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  RotateCcw,
  Share2,
  SlidersHorizontal,
  TrendingUp,
} from 'lucide-react';
import {
  CURRENCY_META,
  ROAS_PRESETS,
  computeRoasMetrics,
  decodeRoasParams,
  encodeRoasParams,
  formatMoney,
  type CurrencyCode,
  type RoasInputs,
} from '../lib/roas-math';

const DEFAULT_INPUTS = ROAS_PRESETS[0].inputs;

interface NumberFieldProps {
  id: string;
  label: string;
  value: number;
  step?: string;
  prefix?: string;
  suffix?: string;
  hint?: string;
  onChange: (next: number) => void;
}

function NumberField({ id, label, value, step = '1', prefix, suffix, hint, onChange }: NumberFieldProps) {
  return (
    <div>
      <label htmlFor={id} className="meta-mono block">
        {label}
      </label>
      <div className="mt-1.5 flex items-center border border-line-strong bg-cream/60 px-3 transition-colors focus-within:border-gold dark:bg-ink/60">
        {prefix && <span className="mr-2 font-mono text-xs text-stone">{prefix}</span>}
        <input
          id={id}
          type="number"
          min="0"
          step={step}
          value={Number.isFinite(value) ? value : 0}
          onChange={(e) => {
            const parsed = parseFloat(e.target.value);
            onChange(Number.isFinite(parsed) && parsed >= 0 ? parsed : 0);
          }}
          className="min-h-11 w-full bg-transparent font-mono text-sm tabular-nums text-ink outline-none dark:text-cream"
        />
        {suffix && <span className="ml-2 font-mono text-xs text-stone">{suffix}</span>}
      </div>
      {hint && <p className="mt-1 text-[11px] leading-snug text-stone">{hint}</p>}
    </div>
  );
}

export default function RoasCalculator() {
  const [inputs, setInputs] = useState<RoasInputs>(DEFAULT_INPUTS);
  const [activePreset, setActivePreset] = useState<string>(ROAS_PRESETS[0].id);
  const [copiedKey, setCopiedKey] = useState<'link' | 'brief' | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.location.search) return;
    const restored = decodeRoasParams(window.location.search, DEFAULT_INPUTS);
    setInputs(restored);
    setActivePreset('custom');
  }, []);

  const metrics = useMemo(() => computeRoasMetrics(inputs), [inputs]);
  const symbol = CURRENCY_META[inputs.currency].symbol;

  const updateField = <K extends keyof RoasInputs>(key: K, val: RoasInputs[K]) => {
    setInputs((prev) => ({ ...prev, [key]: val }));
    setActivePreset('custom');
  };

  const applyPreset = (id: string) => {
    const found = ROAS_PRESETS.find((p) => p.id === id);
    if (!found) return;
    setInputs(found.inputs);
    setActivePreset(found.id);
  };

  const handleCopyLink = async () => {
    if (typeof window === 'undefined') return;
    const url = `${window.location.origin}${window.location.pathname}?${encodeRoasParams(inputs)}`;
    window.history.replaceState(null, '', `?${encodeRoasParams(inputs)}`);
    try {
      await navigator.clipboard.writeText(url);
      setCopiedKey('link');
      window.setTimeout(() => setCopiedKey(null), 2200);
    } catch {
      setCopiedKey(null);
    }
  };

  const handleCopyBrief = async () => {
    const beRoas = metrics.breakEvenRoas !== null ? `${metrics.breakEvenRoas.toFixed(2)}x` : 'N/A';
    const tgRoas = metrics.targetRoas !== null ? `${metrics.targetRoas.toFixed(2)}x` : 'N/A';
    const projRoas = metrics.projectedRoas !== null ? `${metrics.projectedRoas.toFixed(2)}x` : 'N/A';
    const projCpa = metrics.projectedCpa !== null ? formatMoney(metrics.projectedCpa, inputs.currency) : 'N/A';

    const lines = [
      `META ADS UNIT ECONOMICS & KILL-RULE LEDGER`,
      `AOV: ${formatMoney(inputs.aov, inputs.currency)} | Landed COGS+Ship+Fees: ${formatMoney(inputs.cogs + inputs.shipping + metrics.paymentFees, inputs.currency)}`,
      `Unit Margin Before Ads: ${formatMoney(metrics.unitProfitBeforeAds, inputs.currency)} (${metrics.marginBeforeAdsPct.toFixed(1)}%)`,
      `Break-Even CPA: ${formatMoney(metrics.breakEvenCpa, inputs.currency)} | Break-Even ROAS: ${beRoas}`,
      `Target CPA (${inputs.targetMarginPct}% net margin): ${formatMoney(metrics.targetCpa, inputs.currency)} | Target ROAS: ${tgRoas}`,
      `---`,
      `Funnel Sim (${formatMoney(inputs.dailySpend, inputs.currency, 0)}/day @ ${formatMoney(inputs.cpm, inputs.currency)} CPM, ${inputs.ctrPct}% CTR, ${inputs.cvrPct}% CVR):`,
      `Est. Purchases/day: ${metrics.purchases.toFixed(1)} | Projected CPA: ${projCpa} | Projected ROAS: ${projRoas}`,
      `Projected Daily Net Profit: ${formatMoney(metrics.netProfitPerDay, inputs.currency)} (${formatMoney(metrics.netProfit30d, inputs.currency, 0)} / 30d)`,
      `Kill Rule (0 Purchases): Cut at ${metrics.killZeroAtcSpend !== null ? formatMoney(metrics.killZeroAtcSpend, inputs.currency) : 'N/A'}`,
      `Kill Rule (Post-Learning): Pause if 3d-7d CPA > ${metrics.killPostLearningCpa !== null ? formatMoney(metrics.killPostLearningCpa, inputs.currency) : 'N/A'}`,
    ].join('\n');

    try {
      await navigator.clipboard.writeText(lines);
      setCopiedKey('brief');
      window.setTimeout(() => setCopiedKey(null), 2200);
    } catch {
      setCopiedKey(null);
    }
  };

  // Sensitivity matrix (5 CTR rows x 5 CVR cols centered on current inputs)
  const ctrSteps = [-0.6, -0.3, 0, 0.3, 0.6].map((d) => Number(Math.max(0.2, inputs.ctrPct + d).toFixed(2)));
  const cvrSteps = [-0.8, -0.4, 0, 0.4, 0.8].map((d) => Number(Math.max(0.2, inputs.cvrPct + d).toFixed(2)));

  const verdictBadgeClass =
    metrics.verdict === 'scale'
      ? 'border-leaf/40 bg-leaf/10 text-leaf dark:text-[#b4e095]'
      : metrics.verdict === 'watch'
        ? 'border-gold/50 bg-gold/15 text-ink dark:text-gold'
        : 'border-narra/45 bg-narra/10 text-narra dark:border-rose-400/40 dark:bg-rose-950/30 dark:text-rose-200';

  return (
    <div className="space-y-8">
      {/* Preset & action toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-y border-line py-4">
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Business presets">
          <span className="meta-mono mr-1">Presets:</span>
          {ROAS_PRESETS.map((preset) => {
            const isSelected = activePreset === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(preset.id)}
                aria-pressed={isSelected}
                className={`min-h-10 rounded-[2px] border px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.1em] transition-colors ${
                  isSelected
                    ? 'border-ink bg-ink text-cream dark:border-gold dark:bg-gold dark:text-ink'
                    : 'border-line-strong text-stone hover:border-narra hover:text-ink dark:hover:border-gold dark:hover:text-cream'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center border border-line-strong" role="group" aria-label="Currency selector">
            {(['USD', 'PHP', 'EUR'] as CurrencyCode[]).map((cur) => (
              <button
                key={cur}
                type="button"
                onClick={() => updateField('currency', cur)}
                aria-pressed={inputs.currency === cur}
                className={`min-h-10 px-3 font-mono text-[11px] font-medium uppercase tracking-[0.12em] transition-colors ${
                  inputs.currency === cur
                    ? 'bg-ink text-cream dark:bg-gold dark:text-ink'
                    : 'text-stone hover:text-ink dark:hover:text-cream'
                }`}
              >
                {CURRENCY_META[cur].symbol} {cur}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleCopyLink}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-[2px] border border-line-strong px-3.5 font-mono text-[11px] uppercase tracking-[0.1em] text-ink transition-colors hover:border-gold hover:text-accent dark:text-cream"
          >
            {copiedKey === 'link' ? <Check className="h-3.5 w-3.5 text-leaf" /> : <Share2 className="h-3.5 w-3.5" />}
            <span>{copiedKey === 'link' ? 'Link copied' : 'Share scenario'}</span>
          </button>

          <button
            type="button"
            onClick={() => applyPreset(ROAS_PRESETS[0].id)}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-[2px] border border-line-strong px-3 font-mono text-[11px] uppercase tracking-[0.1em] text-stone transition-colors hover:border-gold hover:text-accent"
            aria-label="Reset calculator inputs"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* Main 12-col ledger grid */}
      <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
        {/* Left: Input controls */}
        <div className="min-w-0 space-y-6 lg:col-span-5">
          <section className="border border-line bg-raised p-5 md:p-6">
            <div className="flex items-center justify-between border-b border-line pb-3">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="h-4 w-4 text-gold" aria-hidden="true" />
                <h2 className="text-xl">01 · Unit economics</h2>
              </div>
              <span className="meta-mono">Per order</span>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <NumberField
                id="roas-aov"
                label="Average order value"
                prefix={symbol}
                step="1"
                value={inputs.aov}
                onChange={(v) => updateField('aov', v)}
              />
              <NumberField
                id="roas-cogs"
                label="Landed COGS"
                prefix={symbol}
                step="0.5"
                value={inputs.cogs}
                onChange={(v) => updateField('cogs', v)}
              />
              <NumberField
                id="roas-ship"
                label="Shipping / pick-pack"
                prefix={symbol}
                step="0.5"
                value={inputs.shipping}
                onChange={(v) => updateField('shipping', v)}
              />
              <NumberField
                id="roas-margin"
                label="Target net margin"
                suffix="%"
                step="1"
                value={inputs.targetMarginPct}
                onChange={(v) => updateField('targetMarginPct', Math.min(95, v))}
              />
              <NumberField
                id="roas-fee-pct"
                label="Payment fee (%)"
                suffix="%"
                step="0.1"
                value={inputs.feePct}
                onChange={(v) => updateField('feePct', v)}
              />
              <NumberField
                id="roas-fee-fixed"
                label="Fixed gateway fee"
                prefix={symbol}
                step="0.05"
                value={inputs.feeFixed}
                onChange={(v) => updateField('feeFixed', v)}
              />
            </div>
          </section>

          <section className="border border-line bg-raised p-5 md:p-6">
            <div className="flex items-center justify-between border-b border-line pb-3">
              <div className="flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-gold" aria-hidden="true" />
                <h2 className="text-xl">02 · Meta funnel inputs</h2>
              </div>
              <span className="meta-mono">Daily pacing</span>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <NumberField
                id="roas-spend"
                label="Daily ad spend"
                prefix={symbol}
                step="10"
                value={inputs.dailySpend}
                onChange={(v) => updateField('dailySpend', v)}
              />
              <NumberField
                id="roas-cpm"
                label="CPM (cost / 1k impr.)"
                prefix={symbol}
                step="0.5"
                value={inputs.cpm}
                onChange={(v) => updateField('cpm', v)}
              />
              <NumberField
                id="roas-ctr"
                label="Outbound / link CTR"
                suffix="%"
                step="0.1"
                value={inputs.ctrPct}
                onChange={(v) => updateField('ctrPct', v)}
              />
              <NumberField
                id="roas-cvr"
                label="Site conversion rate"
                suffix="%"
                step="0.1"
                value={inputs.cvrPct}
                onChange={(v) => updateField('cvrPct', v)}
              />
            </div>
          </section>
        </div>

        {/* Right: Break-even KPIs, live verdict, simulator & sensitivity grid */}
        <div className="min-w-0 space-y-6 lg:col-span-7">
          {/* Verdict Banner */}
          <div className={`border p-5 ${verdictBadgeClass}`} role="status" aria-live="polite">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                {metrics.verdict === 'scale' ? (
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                ) : (
                  <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                )}
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.14em] opacity-80">Media-Buyer Decision</p>
                  <h3 className="mt-1 text-xl leading-snug">{metrics.verdictTitle}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed opacity-90">{metrics.verdictDetail}</p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleCopyBrief}
                className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-[2px] border border-current/30 px-3 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] transition-colors hover:bg-ink hover:text-cream dark:hover:bg-cream dark:hover:text-ink"
              >
                {copiedKey === 'brief' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copiedKey === 'brief' ? 'Copied ledger' : 'Copy ledger'}</span>
              </button>
            </div>
          </div>

          {/* 4 Core Break-Even & Target KPI Cards */}
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div className="min-w-0 border border-line bg-raised p-4">
              <p className="meta-mono">Break-even CPA</p>
              <p className="mt-2 font-display text-2xl tabular-nums md:text-3xl">
                {metrics.breakEvenCpa > 0 ? formatMoney(metrics.breakEvenCpa, inputs.currency) : 'N/A'}
              </p>
              <p className="mt-1 font-mono text-[10px] text-stone tabular-nums">
                {metrics.marginBeforeAdsPct.toFixed(1)}% pre-ad margin
              </p>
            </div>

            <div className="min-w-0 border border-line bg-raised p-4">
              <p className="meta-mono">Break-even ROAS</p>
              <p className="mt-2 font-display text-2xl tabular-nums text-accent md:text-3xl">
                {metrics.breakEvenRoas !== null ? `${metrics.breakEvenRoas.toFixed(2)}x` : 'N/A'}
              </p>
              <p className="mt-1 font-mono text-[10px] text-stone tabular-nums">
                Fees {formatMoney(metrics.paymentFees, inputs.currency)}/order
              </p>
            </div>

            <div className="min-w-0 border border-line bg-raised p-4">
              <p className="meta-mono">Target CPA</p>
              <p className="mt-2 font-display text-2xl tabular-nums md:text-3xl">
                {metrics.targetCpa > 0 ? formatMoney(metrics.targetCpa, inputs.currency) : 'N/A'}
              </p>
              <p className="mt-1 font-mono text-[10px] text-stone tabular-nums">
                At {inputs.targetMarginPct}% net profit
              </p>
            </div>

            <div className="min-w-0 border border-line bg-raised p-4">
              <p className="meta-mono">Target ROAS</p>
              <p className="mt-2 font-display text-2xl tabular-nums text-leaf dark:text-[#b4e095] md:text-3xl">
                {metrics.targetRoas !== null ? `${metrics.targetRoas.toFixed(2)}x` : 'N/A'}
              </p>
              <p className="mt-1 font-mono text-[10px] text-stone tabular-nums">
                +{formatMoney(metrics.targetProfitPerOrder, inputs.currency)}/order net
              </p>
            </div>
          </div>

          {/* Funnel Output + Kill Rules */}
          <div className="grid gap-6 md:grid-cols-2">
            <section className="min-w-0 border border-line bg-raised p-5">
              <div className="flex items-baseline justify-between gap-2 border-b border-line pb-3">
                <h3 className="text-lg">Projected Funnel Ledger</h3>
                <span className="meta-mono">Daily / 30d</span>
              </div>
              <dl className="mt-3 divide-y divide-[color:var(--border)] text-sm">
                <div className="flex justify-between gap-4 py-2.5">
                  <dt className="text-stone">Impressions / Clicks</dt>
                  <dd className="whitespace-nowrap font-mono tabular-nums">
                    {Math.round(metrics.impressions).toLocaleString()} / {Math.round(metrics.clicks).toLocaleString()}
                  </dd>
                </div>
                <div className="flex justify-between gap-4 py-2.5">
                  <dt className="text-stone">Est. CPC</dt>
                  <dd className="whitespace-nowrap font-mono tabular-nums">
                    {metrics.cpc !== null ? formatMoney(metrics.cpc, inputs.currency) : 'N/A'}
                  </dd>
                </div>
                <div className="flex justify-between gap-4 py-2.5">
                  <dt className="text-stone">Est. Purchases / day</dt>
                  <dd className="whitespace-nowrap font-mono tabular-nums">{metrics.purchases.toFixed(1)}</dd>
                </div>
                <div className="flex justify-between gap-4 py-2.5">
                  <dt className="text-stone">Projected CPA / ROAS</dt>
                  <dd className="whitespace-nowrap font-mono font-semibold tabular-nums text-accent">
                    {metrics.projectedCpa !== null ? formatMoney(metrics.projectedCpa, inputs.currency) : 'N/A'} ·{' '}
                    {metrics.projectedRoas !== null ? `${metrics.projectedRoas.toFixed(2)}x` : 'N/A'}
                  </dd>
                </div>
                <div className="flex justify-between gap-4 py-2.5">
                  <dt className="text-stone">Daily Revenue / MER</dt>
                  <dd className="whitespace-nowrap font-mono tabular-nums">
                    {formatMoney(metrics.projectedRevenue, inputs.currency, 0)} ·{' '}
                    {metrics.merPct !== null ? `${metrics.merPct.toFixed(1)}%` : 'N/A'}
                  </dd>
                </div>
                <div className="flex justify-between gap-4 py-2.5">
                  <dt className="font-medium">Net Profit / day (30d)</dt>
                  <dd
                    className={`whitespace-nowrap font-mono font-semibold tabular-nums ${
                      metrics.netProfitPerDay >= 0 ? 'text-leaf dark:text-[#b4e095]' : 'text-narra dark:text-rose-300'
                    }`}
                  >
                    {formatMoney(metrics.netProfitPerDay, inputs.currency)} ({formatMoney(metrics.netProfit30d, inputs.currency, 0)})
                  </dd>
                </div>
              </dl>
            </section>

            <section className="section-ink relative min-w-0 overflow-hidden border border-transparent p-5">
              <div className="ledger-grid pointer-events-none absolute inset-0 opacity-50" aria-hidden="true" />
              <div className="relative">
                <div className="flex items-baseline justify-between border-b border-line pb-3">
                  <h3 className="text-lg text-cream">Automated Kill &amp; Scale Rules</h3>
                  <span className="meta-mono text-gold">Meta Ads Ops</span>
                </div>
                <dl className="mt-3 divide-y divide-[color:var(--border)] text-sm">
                  <div className="py-2.5">
                    <div className="flex items-baseline justify-between gap-2">
                      <dt className="font-mono text-[11px] uppercase tracking-[0.08em] text-gold">01 · Stop-loss (0 sales)</dt>
                      <dd className="font-mono font-semibold tabular-nums text-cream">
                        {metrics.killZeroAtcSpend !== null ? formatMoney(metrics.killZeroAtcSpend, inputs.currency) : 'N/A'}
                      </dd>
                    </div>
                    <p className="mt-1 text-xs text-cream/65">Kill ad set if spend crosses 1.25x break-even CPA with 0 purchases.</p>
                  </div>

                  <div className="py-2.5">
                    <div className="flex items-baseline justify-between gap-2">
                      <dt className="font-mono text-[11px] uppercase tracking-[0.08em] text-gold">02 · Post-learning cut</dt>
                      <dd className="font-mono font-semibold tabular-nums text-cream">
                        {metrics.killPostLearningCpa !== null ? `>${formatMoney(metrics.killPostLearningCpa, inputs.currency)}` : 'N/A'}
                      </dd>
                    </div>
                    <p className="mt-1 text-xs text-cream/65">Pause creative if trailing 3-day CPA stays above break-even.</p>
                  </div>

                  <div className="py-2.5">
                    <div className="flex items-baseline justify-between gap-2">
                      <dt className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#b4e095]">03 · Scale gate (+20%/48h)</dt>
                      <dd className="font-mono font-semibold tabular-nums text-[#b4e095]">
                        {metrics.scaleTargetCpa !== null ? `<=${formatMoney(metrics.scaleTargetCpa, inputs.currency)}` : 'N/A'}
                      </dd>
                    </div>
                    <p className="mt-1 text-xs text-cream/65">Bump ad set or CBO budget when 3-day CPA holds at or under target CPA.</p>
                  </div>
                </dl>
              </div>
            </section>
          </div>

          {/* 5x5 Sensitivity Matrix */}
          <section className="min-w-0 border border-line bg-raised p-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-line pb-3">
              <div>
                <h3 className="text-lg">CTR × CVR Sensitivity Matrix</h3>
                <p className="text-xs text-stone">See how a +0.3% creative CTR or +0.4% landing-page CVR lift moves ROAS and daily profit.</p>
              </div>
              <span className="meta-mono">Rows: CTR · Cols: CVR</span>
            </div>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[520px] border-collapse font-mono text-xs tabular-nums">
                <thead>
                  <tr className="border-b border-line text-stone">
                    <th className="py-2 pr-3 text-left text-[10px] uppercase tracking-[0.12em]">CTR \ CVR</th>
                    {cvrSteps.map((cvr, ci) => (
                      <th key={ci} className="px-2 py-2 text-center text-[10px] uppercase tracking-[0.1em]">
                        {cvr.toFixed(1)}%
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[color:var(--border)]">
                  {ctrSteps.map((ctr, ri) => (
                    <tr key={ri}>
                      <th className="py-2.5 pr-3 text-left text-[11px] font-medium text-stone">{ctr.toFixed(1)}%</th>
                      {cvrSteps.map((cvr, ci) => {
                        const cell = computeRoasMetrics({ ...inputs, ctrPct: ctr, cvrPct: cvr });
                        const isCurrent = ri === 2 && ci === 2;
                        const tone =
                          cell.verdict === 'scale'
                            ? 'bg-leaf/12 text-leaf dark:text-[#b4e095]'
                            : cell.verdict === 'watch'
                              ? 'bg-gold/12 text-ink dark:text-gold'
                              : 'bg-narra/10 text-narra dark:text-rose-300';
                        return (
                          <td
                            key={ci}
                            className={`px-2 py-2 text-center ${tone} ${isCurrent ? 'ring-2 ring-inset ring-gold font-semibold' : ''}`}
                          >
                            <div>{cell.projectedRoas !== null ? `${cell.projectedRoas.toFixed(2)}x` : 'N/A'}</div>
                            <div className="mt-0.5 text-[10px] opacity-85">
                              {formatMoney(cell.netProfitPerDay, inputs.currency, 0)}/d
                            </div>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

export type FunnelStage = 'TOF' | 'MOF' | 'BOF';
export type AdVoice = 'direct' | 'founder' | 'skeptic' | 'taglish';

export interface RemixerBrief {
  brand: string;
  audience: string;
  pain: string;
  mechanism: string;
  proof: string;
  offer: string;
  destinationUrl: string;
  stage: FunnelStage;
  voice: AdVoice;
  campaignTag: string;
}

export interface RemixedAngle {
  id: string;
  code: string;
  framework: string;
  angleTitle: string;
  primaryText: string;
  headline: string;
  description: string;
  ctaLabel: string;
  visualHook: string;
  adName: string;
  utmUrl: string;
}

export interface BriefPreset {
  id: string;
  label: string;
  note: string;
  brief: RemixerBrief;
}

export const BRIEF_PRESETS: BriefPreset[] = [
  {
    id: 'dtc-basics',
    label: 'DTC Apparel',
    note: 'Heavyweight tee · cold acquisition',
    brief: {
      brand: 'Narra Loom Heavy Tee',
      audience: 'remote creatives and founders tired of collars bacon-necking after 4 washes',
      pain: 'cheap blanks shrink weirdly or lose collar structure after one laundry cycle',
      mechanism: '280gsm combed cotton knit with a double-ribbed 2.5cm collar built to hold shape',
      proof: '4,800+ repeat orders and 4.9/5 collar-hold rating across 900 reviews',
      offer: 'Buy 2 get 15% off + free 30-day fit exchange',
      destinationUrl: 'https://example.com/heavy-tee',
      stage: 'TOF',
      voice: 'direct',
      campaignTag: '2026Q4',
    },
  },
  {
    id: 'fitpace-app',
    label: 'Fitness App',
    note: 'Workout & macro tracker · Google Play',
    brief: {
      brand: 'Fitness Pace',
      audience: 'busy lifters juggling messy spreadsheets and three separate calorie apps',
      pain: 'splitting workouts, barcode food logging, and progress tracking kills week-three momentum',
      mechanism: 'one connected log linking custom training splits, barcode/photo meals, and PACE coaching',
      proof: 'live on Google Play with 90-day lift trends built right into the log',
      offer: 'Start free on Android with instant 7-day setup',
      destinationUrl: 'https://fitpace-pearl.vercel.app',
      stage: 'TOF',
      voice: 'founder',
      campaignTag: 'PLAY2026',
    },
  },
  {
    id: 'kabsarap-local',
    label: 'Local Food (PH)',
    note: 'Taglish delivery promo · Bay, Laguna',
    brief: {
      brand: 'Kabsarap Chicken Kabsa',
      audience: 'Bay and Los Banos teams craving real spiced kabsa without steep delivery markups',
      pain: 'most food apps mark up every box by 30% and still deliver soggy rice',
      mechanism: 'cooked fresh to order with aromatic kabsa rice, roasted leg quarter, crispy onions, and atsara',
      proof: '₱120 all-in single box, cooked in batches from 10 AM to 8 PM daily',
      offer: 'Order direct online with live order status tracking and GCash/COD',
      destinationUrl: 'https://kabsarap.vercel.app',
      stage: 'BOF',
      voice: 'taglish',
      campaignTag: 'LAGUNA_Q4',
    },
  },
];

function slugToken(value: string, fallback: string): string {
  const cleaned = value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
  return cleaned.slice(0, 28) || fallback;
}

function clampText(text: string, limit: number): string {
  const trimmed = text.trim();
  if (trimmed.length <= limit) return trimmed;
  return trimmed.slice(0, Math.max(0, limit - 1)).trimEnd() + '.';
}

function normalizeUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return 'https://example.com';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

export function buildUtmUrl(base: string, stage: FunnelStage, campaignTag: string, angleCode: string): string {
  try {
    const u = new URL(normalizeUrl(base));
    u.searchParams.set('utm_source', 'meta');
    u.searchParams.set('utm_medium', 'paid_social');
    u.searchParams.set('utm_campaign', `${stage.toLowerCase()}_${slugToken(campaignTag, 'launch')}`);
    u.searchParams.set('utm_content', angleCode.toLowerCase());
    return u.toString();
  } catch {
    return normalizeUrl(base);
  }
}

export function generateAdAngles(raw: RemixerBrief): RemixedAngle[] {
  const b = raw.brand.trim() || 'Your Product';
  const aud = raw.audience.trim() || 'busy operators';
  const pain = raw.pain.trim() || 'wasting hours on guesswork';
  const mech = raw.mechanism.trim() || 'a faster, repeatable workflow';
  const proof = raw.proof.trim() || 'backed by verified customer results';
  const offer = raw.offer.trim() || 'Try it risk-free today';
  const tag = raw.campaignTag.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '') || 'TEST';
  const baseUrl = normalizeUrl(raw.destinationUrl);
  const brandShort = b.split(/\s+/).slice(0, 3).join(' ');

  const ctaByStage: Record<FunnelStage, string> = {
    TOF: 'Learn More',
    MOF: 'See How It Works',
    BOF: 'Order Now',
  };
  const cta = ctaByStage[raw.stage];

  const isTaglish = raw.voice === 'taglish';
  const isFounder = raw.voice === 'founder';
  const isSkeptic = raw.voice === 'skeptic';

  const opener = isTaglish
    ? `Para sa ${aud}: pagod ka na ba sa ${pain}?`
    : isFounder
      ? `We built ${b} for ${aud} after seeing ${pain} over and over.`
      : isSkeptic
        ? `Honestly, I ignored tools like ${b} because ${pain}.`
        : `Still dealing with ${pain}?`;

  const specs: Array<{
    id: string;
    code: string;
    framework: string;
    angleTitle: string;
    primaryText: string;
    headline: string;
    description: string;
    visualHook: string;
  }> = [
    {
      id: 'pas',
      code: 'PAS_H01',
      framework: 'Problem - Agitate - Solve',
      angleTitle: 'Pain callout + mechanism reveal',
      primaryText: isTaglish
        ? `${opener}\n\nSayang ang oras at budget kung paulit-ulit ang problema.\n\nSa ${b}, gamit ang ${mech} - ${proof}.\n\n${offer}.`
        : `${opener}\n\nEvery week that drag stays unfixed costs more time and margin than most teams realize.\n\n${b} fixes it with ${mech}. ${proof.charAt(0).toUpperCase() + proof.slice(1)}.\n\n${offer}.`,
      headline: clampText(`${brandShort}: Fix the Bottleneck`, 40),
      description: clampText(offer, 30),
      visualHook: '0-3s tight POV close-up showing the exact pain point before hard-cutting to the clean finished result.',
    },
    {
      id: 'us-vs-them',
      code: 'UVT_H02',
      framework: 'Us vs. Old Way',
      angleTitle: 'Split-screen status quo contrast',
      primaryText: `Old way: ${pain}.\nNew way (${b}): ${mech}.\n\nBuilt specifically for ${aud} - ${proof}.\n\nTap below: ${offer}.`,
      headline: clampText(`Stop Settling for the Old Way`, 40),
      description: clampText(`Built for real daily use`, 30),
      visualHook: 'Split frame left/right: red X on messy old workflow vs. green check on product unboxing or 1-tap screen.',
    },
    {
      id: 'founder',
      code: 'FND_H03',
      framework: 'Founder Dispatch',
      angleTitle: 'Why we built it without bloat',
      primaryText: `Why we made ${b}:\n\nMost options ignore ${aud}, leaving them stuck with ${pain}.\n\nSo we stripped out the fluff and focused on one thing: ${mech}.\n\nToday, it's ${proof}.\n\n${offer}.`,
      headline: clampText(`Made for ${aud.split(' ')[0] || 'you'}: ${brandShort}`, 40),
      description: clampText(`${proof}`, 30),
      visualHook: 'Handheld founder-to-camera talking head at a real desk (no studio backdrop) + 2-second product cutaways.',
    },
    {
      id: 'skeptic',
      code: 'SKP_H04',
      framework: 'Skeptic-to-Believer',
      angleTitle: 'Objection-handling proof hook',
      primaryText: `"I thought ${b} would just be another overhyped pitch."\n\nIf you're among ${aud}, you've been burned before when ${pain}.\n\nWhat changed the math: ${mech} - and it's ${proof}.\n\nSee for yourself: ${offer}.`,
      headline: clampText(`Skeptical? Check the Proof`, 40),
      description: clampText(`${brandShort} verified results`, 30),
      visualHook: 'Comment-bubble overlay pinned at top of frame ("Does this actually hold up?") answered live in first 4 seconds.',
    },
    {
      id: 'three-reasons',
      code: 'LIST_H05',
      framework: '3 Reasons Listicle',
      angleTitle: 'Fast scannable feed breakdown',
      primaryText: `3 reasons ${aud} are switching to ${b}:\n\n1. No more ${pain}\n2. Built around ${mech}\n3. Already ${proof}\n\n${offer}.`,
      headline: clampText(`3 Reasons to Switch Today`, 40),
      description: clampText(offer, 30),
      visualHook: 'Fast 1.2s whip-pan cuts synced to bold numbered 1 / 2 / 3 kinetic captions in the top safe zone.',
    },
    {
      id: 'offer-anchor',
      code: 'OFR_H06',
      framework: 'Direct Offer Anchor',
      angleTitle: 'Bottom-of-funnel conversion push',
      primaryText: isTaglish
        ? `Ready na mag-try? ${b} para sa ${aud}.\n\n${mech.charAt(0).toUpperCase() + mech.slice(1)} - ${proof}.\n\n${offer}.`
        : `${offer}.\n\nEverything inside ${b} is built for ${aud} who want ${mech} without ${pain}.\n\n${proof.charAt(0).toUpperCase() + proof.slice(1)}.`,
      headline: clampText(offer, 40),
      description: clampText(`${brandShort} Direct Offer`, 30),
      visualHook: 'Static high-contrast ledger card or hero product shot with price/offer callout pill in upper third.',
    },
  ];

  return specs.map((item) => ({
    ...item,
    ctaLabel: cta,
    adName: `${raw.stage}_ABO_${item.code}_${tag}`,
    utmUrl: buildUtmUrl(baseUrl, raw.stage, tag, item.code),
  }));
}

export function anglesToCsv(angles: RemixedAngle[], brief: RemixerBrief): string {
  const escape = (val: string) => `"${val.replace(/"/g, '""')}"`;
  const headers = ['Ad Name', 'Stage', 'Framework', 'Primary Text', 'Headline', 'Description', 'CTA', 'Visual Hook', 'UTM URL'];
  const rows = angles.map((a) =>
    [a.adName, brief.stage, a.framework, a.primaryText, a.headline, a.description, a.ctaLabel, a.visualHook, a.utmUrl]
      .map(escape)
      .join(','),
  );
  return [headers.join(','), ...rows].join('\n');
}

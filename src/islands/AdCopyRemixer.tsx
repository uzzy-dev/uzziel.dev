import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Layers,
  Smartphone,
  Sparkles,
  Tag,
} from 'lucide-react';
import {
  BRIEF_PRESETS,
  anglesToCsv,
  generateAdAngles,
  type AdVoice,
  type FunnelStage,
  type RemixerBrief,
} from '../lib/ad-remixer-engine';

const DEFAULT_BRIEF = BRIEF_PRESETS[0].brief;

export default function AdCopyRemixer() {
  const [brief, setBrief] = useState<RemixerBrief>(DEFAULT_BRIEF);
  const [activePreset, setActivePreset] = useState<string>(BRIEF_PRESETS[0].id);
  const [selectedId, setSelectedId] = useState<string>('pas');
  const [expandedFold, setExpandedFold] = useState<boolean>(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.location.search) return;
    const params = new URLSearchParams(window.location.search);
    const brand = params.get('brand');
    const url = params.get('url');
    if (brand || url) {
      setBrief((prev) => ({
        ...prev,
        brand: brand ?? prev.brand,
        destinationUrl: url ?? prev.destinationUrl,
      }));
      setActivePreset('custom');
    }
  }, []);

  const angles = useMemo(() => generateAdAngles(brief), [brief]);
  const selectedAngle = angles.find((a) => a.id === selectedId) ?? angles[0];

  const updateField = <K extends keyof RemixerBrief>(key: K, val: RemixerBrief[K]) => {
    setBrief((prev) => ({ ...prev, [key]: val }));
    setActivePreset('custom');
  };

  const applyPreset = (id: string) => {
    const found = BRIEF_PRESETS.find((p) => p.id === id);
    if (!found) return;
    setBrief(found.brief);
    setActivePreset(found.id);
    setExpandedFold(false);
  };

  const copyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(key);
      window.setTimeout(() => setCopiedId(null), 2000);
    } catch {
      setCopiedId(null);
    }
  };

  const copySelectedFull = () => {
    const block = [
      `AD NAME: ${selectedAngle.adName}`,
      `ANGLE: ${selectedAngle.framework}`,
      `PRIMARY TEXT:\n${selectedAngle.primaryText}`,
      `HEADLINE (${selectedAngle.headline.length}/40): ${selectedAngle.headline}`,
      `DESCRIPTION (${selectedAngle.description.length}/30): ${selectedAngle.description}`,
      `VISUAL HOOK: ${selectedAngle.visualHook}`,
      `UTM URL: ${selectedAngle.utmUrl}`,
    ].join('\n\n');
    void copyText(`angle-${selectedAngle.id}`, block);
  };

  const copyAllAngles = () => {
    const markdown = angles
      .map(
        (a, i) =>
          `## 0${i + 1}. ${a.framework} (${a.adName})\n\n**Primary Text:**\n${a.primaryText}\n\n- **Headline:** ${a.headline}\n- **Description:** ${a.description}\n- **Visual Hook:** ${a.visualHook}\n- **UTM URL:** ${a.utmUrl}`,
      )
      .join('\n\n---\n\n');
    void copyText('all-angles', markdown);
  };

  const downloadCsv = () => {
    const csv = anglesToCsv(angles, brief);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${brief.brand.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'ad'}-angles.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const foldThreshold = 125;
  const primary = selectedAngle.primaryText;
  const needsFold = primary.length > foldThreshold;
  const previewBody = !needsFold || expandedFold ? primary : `${primary.slice(0, foldThreshold).trimEnd()}...`;

  let hostDomain = 'example.com';
  try {
    hostDomain = new URL(selectedAngle.utmUrl).hostname.replace(/^www\./, '');
  } catch {
    hostDomain = 'example.com';
  }

  return (
    <div className="space-y-8">
      {/* Preset & Export Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-y border-line py-4">
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Sample offer presets">
          <span className="meta-mono mr-1">Sample briefs:</span>
          {BRIEF_PRESETS.map((preset) => {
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
          <button
            type="button"
            onClick={copyAllAngles}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-[2px] border border-line-strong px-3.5 font-mono text-[11px] uppercase tracking-[0.1em] text-ink transition-colors hover:border-gold hover:text-accent dark:text-cream"
          >
            {copiedId === 'all-angles' ? <Check className="h-3.5 w-3.5 text-leaf" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{copiedId === 'all-angles' ? 'Copied 6 angles' : 'Copy all 6'}</span>
          </button>

          <button
            type="button"
            onClick={downloadCsv}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-[2px] bg-ink px-3.5 font-mono text-[11px] font-semibold uppercase tracking-[0.1em] text-cream transition-colors hover:bg-gold hover:text-ink dark:bg-gold dark:text-ink dark:hover:bg-cream"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export CSV log</span>
          </button>
        </div>
      </div>

      {/* Main Layout */}
      <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
        {/* Left: Brief Input Form */}
        <section className="min-w-0 border border-line bg-raised p-5 md:p-6 lg:col-span-5">
          <div className="flex items-center justify-between border-b border-line pb-3">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-gold" aria-hidden="true" />
              <h2 className="text-xl">01 · Offer brief</h2>
            </div>
            <span className="meta-mono">Live remix</span>
          </div>

          <div className="mt-5 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="remix-brand" className="meta-mono block">Brand / product</label>
                <input
                  id="remix-brand"
                  type="text"
                  value={brief.brand}
                  onChange={(e) => updateField('brand', e.target.value)}
                  className="mt-1.5 min-h-11 w-full border border-line-strong bg-cream/60 px-3 text-sm text-ink outline-none focus:border-gold dark:bg-ink/60 dark:text-cream"
                />
              </div>
              <div>
                <label htmlFor="remix-tag" className="meta-mono block">Campaign tag</label>
                <input
                  id="remix-tag"
                  type="text"
                  value={brief.campaignTag}
                  onChange={(e) => updateField('campaignTag', e.target.value)}
                  className="mt-1.5 min-h-11 w-full border border-line-strong bg-cream/60 px-3 font-mono text-sm uppercase text-ink outline-none focus:border-gold dark:bg-ink/60 dark:text-cream"
                />
              </div>
            </div>

            <div>
              <label htmlFor="remix-audience" className="meta-mono block">Target audience</label>
              <input
                id="remix-audience"
                type="text"
                value={brief.audience}
                onChange={(e) => updateField('audience', e.target.value)}
                className="mt-1.5 min-h-11 w-full border border-line-strong bg-cream/60 px-3 text-sm text-ink outline-none focus:border-gold dark:bg-ink/60 dark:text-cream"
              />
            </div>

            <div>
              <label htmlFor="remix-pain" className="meta-mono block">Core pain / status quo friction</label>
              <textarea
                id="remix-pain"
                rows={2}
                value={brief.pain}
                onChange={(e) => updateField('pain', e.target.value)}
                className="mt-1.5 w-full border border-line-strong bg-cream/60 p-3 text-sm leading-relaxed text-ink outline-none focus:border-gold dark:bg-ink/60 dark:text-cream"
              />
            </div>

            <div>
              <label htmlFor="remix-mech" className="meta-mono block">Unique mechanism / why it works</label>
              <textarea
                id="remix-mech"
                rows={2}
                value={brief.mechanism}
                onChange={(e) => updateField('mechanism', e.target.value)}
                className="mt-1.5 w-full border border-line-strong bg-cream/60 p-3 text-sm leading-relaxed text-ink outline-none focus:border-gold dark:bg-ink/60 dark:text-cream"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="remix-proof" className="meta-mono block">Proof / social metric</label>
                <input
                  id="remix-proof"
                  type="text"
                  value={brief.proof}
                  onChange={(e) => updateField('proof', e.target.value)}
                  className="mt-1.5 min-h-11 w-full border border-line-strong bg-cream/60 px-3 text-sm text-ink outline-none focus:border-gold dark:bg-ink/60 dark:text-cream"
                />
              </div>
              <div>
                <label htmlFor="remix-offer" className="meta-mono block">Offer / guarantee</label>
                <input
                  id="remix-offer"
                  type="text"
                  value={brief.offer}
                  onChange={(e) => updateField('offer', e.target.value)}
                  className="mt-1.5 min-h-11 w-full border border-line-strong bg-cream/60 px-3 text-sm text-ink outline-none focus:border-gold dark:bg-ink/60 dark:text-cream"
                />
              </div>
            </div>

            <div>
              <label htmlFor="remix-url" className="meta-mono block">Destination URL</label>
              <input
                id="remix-url"
                type="url"
                value={brief.destinationUrl}
                onChange={(e) => updateField('destinationUrl', e.target.value)}
                className="mt-1.5 min-h-11 w-full border border-line-strong bg-cream/60 px-3 font-mono text-xs text-ink outline-none focus:border-gold dark:bg-ink/60 dark:text-cream"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <span className="meta-mono block">Funnel stage</span>
                <div className="mt-1.5 grid grid-cols-3 border border-line-strong">
                  {(['TOF', 'MOF', 'BOF'] as FunnelStage[]).map((stage) => (
                    <button
                      key={stage}
                      type="button"
                      onClick={() => updateField('stage', stage)}
                      aria-pressed={brief.stage === stage}
                      className={`min-h-10 font-mono text-[11px] uppercase tracking-[0.12em] transition-colors ${
                        brief.stage === stage
                          ? 'bg-ink text-cream dark:bg-gold dark:text-ink'
                          : 'text-stone hover:text-ink dark:hover:text-cream'
                      }`}
                    >
                      {stage}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="remix-voice" className="meta-mono block">Voice / angle tone</label>
                <select
                  id="remix-voice"
                  value={brief.voice}
                  onChange={(e) => updateField('voice', e.target.value as AdVoice)}
                  className="mt-1.5 min-h-11 w-full border border-line-strong bg-cream px-3 font-mono text-xs uppercase tracking-[0.08em] text-ink outline-none focus:border-gold dark:bg-ink dark:text-cream"
                >
                  <option value="direct">Direct Response</option>
                  <option value="founder">Founder Note</option>
                  <option value="skeptic">Skeptic Proof</option>
                  <option value="taglish">Taglish (PH Local)</option>
                </select>
              </div>
            </div>
          </div>
        </section>

        {/* Right: 6-Angle Selector + Copy Workbench + Live Mobile Preview */}
        <div className="min-w-0 space-y-6 lg:col-span-7">
          {/* Angle switcher */}
          <div className="border border-line bg-raised p-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-line pb-3">
              <div className="flex items-center gap-2">
                <Layers className="h-4 w-4 text-gold" aria-hidden="true" />
                <h2 className="text-xl">02 · 6 Remixed Angles</h2>
              </div>
              <span className="meta-mono">Click to inspect &amp; preview</span>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 md:grid-cols-3" role="tablist" aria-label="Generated ad angles">
              {angles.map((angle, i) => {
                const isSelected = angle.id === selectedAngle.id;
                return (
                  <button
                    key={angle.id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => {
                      setSelectedId(angle.id);
                      setExpandedFold(false);
                    }}
                    className={`flex flex-col items-start rounded-[2px] border p-3 text-left transition-colors ${
                      isSelected
                        ? 'border-gold bg-ink text-cream dark:bg-gold dark:text-ink'
                        : 'border-line bg-cream/40 text-ink hover:border-gold/60 dark:bg-ink/40 dark:text-cream'
                    }`}
                  >
                    <span className={`font-mono text-[10px] uppercase tracking-[0.12em] ${isSelected ? 'opacity-80' : 'text-stone'}`}>
                      0{i + 1} · {angle.code}
                    </span>
                    <span className="mt-1 font-medium text-sm leading-snug">{angle.framework}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Detail Copy + Mobile Feed Preview */}
          <div className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
            {/* Copy breakdown & naming */}
            <section className="min-w-0 space-y-4 border border-line bg-raised p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
                <div>
                  <p className="meta-mono text-accent">{selectedAngle.framework}</p>
                  <h3 className="mt-1 text-xl">{selectedAngle.angleTitle}</h3>
                </div>
                <button
                  type="button"
                  onClick={copySelectedFull}
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-[2px] border border-line-strong px-3 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] transition-colors hover:border-gold hover:bg-gold hover:text-ink"
                >
                  {copiedId === `angle-${selectedAngle.id}` ? <Check className="h-3.5 w-3.5 text-leaf" /> : <Copy className="h-3.5 w-3.5" />}
                  <span>{copiedId === `angle-${selectedAngle.id}` ? 'Copied angle' : 'Copy angle'}</span>
                </button>
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <span className="meta-mono">Primary text</span>
                  <span className="font-mono text-[10px] text-stone tabular-nums">
                    Fold @ 125 chars · Total {selectedAngle.primaryText.length}
                  </span>
                </div>
                <pre className="mt-1.5 whitespace-pre-wrap border border-line bg-cream/60 p-3.5 font-sans text-sm leading-relaxed text-ink dark:bg-ink/60 dark:text-cream">
                  {selectedAngle.primaryText}
                </pre>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="min-w-0 border border-line bg-cream/40 p-3 dark:bg-ink/40">
                  <div className="flex items-center justify-between gap-2">
                    <span className="meta-mono">Headline</span>
                    <span className={`font-mono text-[10px] tabular-nums ${selectedAngle.headline.length > 40 ? 'text-narra' : 'text-leaf dark:text-[#b4e095]'}`}>
                      {selectedAngle.headline.length}/40
                    </span>
                  </div>
                  <p className="mt-1.5 text-sm font-medium">{selectedAngle.headline}</p>
                </div>

                <div className="min-w-0 border border-line bg-cream/40 p-3 dark:bg-ink/40">
                  <div className="flex items-center justify-between gap-2">
                    <span className="meta-mono">Description</span>
                    <span className={`font-mono text-[10px] tabular-nums ${selectedAngle.description.length > 30 ? 'text-narra' : 'text-leaf dark:text-[#b4e095]'}`}>
                      {selectedAngle.description.length}/30
                    </span>
                  </div>
                  <p className="mt-1.5 text-sm text-stone">{selectedAngle.description}</p>
                </div>
              </div>

              <div className="border-t border-line pt-3">
                <p className="meta-mono">0-3s Visual / UGC Hook Brief</p>
                <p className="mt-1.5 text-sm leading-relaxed text-stone">{selectedAngle.visualHook}</p>
              </div>

              <div className="border-t border-line pt-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="meta-mono flex items-center gap-1.5">
                    <Tag className="h-3 w-3 text-gold" aria-hidden="true" />
                    Ad naming &amp; UTM
                  </span>
                  <button
                    type="button"
                    onClick={() => void copyText('utm', selectedAngle.utmUrl)}
                    className="font-mono text-[10px] uppercase tracking-[0.1em] text-accent underline underline-offset-4"
                  >
                    {copiedId === 'utm' ? 'UTM copied' : 'Copy UTM URL'}
                  </button>
                </div>
                <p className="font-mono text-xs text-ink dark:text-cream">{selectedAngle.adName}</p>
                <p className="break-all font-mono text-[11px] leading-relaxed text-stone">{selectedAngle.utmUrl}</p>
              </div>
            </section>

            {/* Mobile Meta Feed Card Preview */}
            <aside className="min-w-0 border border-line bg-raised p-5" aria-label="Meta mobile feed preview">
              <div className="flex items-center justify-between border-b border-line pb-3">
                <span className="meta-mono flex items-center gap-1.5">
                  <Smartphone className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
                  Mobile Feed Fold Preview
                </span>
                <span className="font-mono text-[10px] text-stone">~125 char cutoff</span>
              </div>

              <div className="mt-4 overflow-hidden rounded-[6px] border border-line-strong bg-white text-[#1c1e21] shadow-sm dark:bg-[#1e1a16] dark:text-cream">
                <div className="flex items-center gap-2.5 px-3.5 py-3">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#1a1410] font-display text-xs font-semibold text-[#c9a14a]">
                    {(brief.brand.trim()[0] || 'B').toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold">{brief.brand.trim() || 'Your Brand'}</p>
                    <p className="text-[10px] text-[#65676b] dark:text-cream/60">Sponsored · {brief.stage}</p>
                  </div>
                </div>

                <div className="px-3.5 pb-3 text-xs leading-relaxed">
                  <p className="whitespace-pre-line">{previewBody}</p>
                  {needsFold && (
                    <button
                      type="button"
                      onClick={() => setExpandedFold((prev) => !prev)}
                      className="mt-1 font-medium text-[#65676b] underline underline-offset-2 dark:text-gold"
                    >
                      {expandedFold ? 'Show less' : 'See more'}
                    </button>
                  )}
                </div>

                <div className="flex aspect-[4/3] flex-col justify-between border-y border-black/10 bg-[#1a1410] p-4 text-cream dark:border-white/10">
                  <span className="w-fit bg-gold px-2 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-[0.14em] text-ink">
                    Visual Slot · {selectedAngle.code}
                  </span>
                  <p className="font-display text-lg leading-snug text-cream">{selectedAngle.headline}</p>
                  <p className="font-mono text-[10px] leading-relaxed text-cream/70">{selectedAngle.visualHook}</p>
                </div>

                <div className="flex items-center justify-between gap-3 bg-[#f0f2f5] px-3.5 py-2.5 dark:bg-[#2a211a]">
                  <div className="min-w-0">
                    <p className="truncate font-mono text-[10px] uppercase tracking-[0.06em] text-[#65676b] dark:text-cream/60">
                      {hostDomain}
                    </p>
                    <p className="truncate text-xs font-semibold">{selectedAngle.headline}</p>
                    <p className="truncate text-[11px] text-[#65676b] dark:text-cream/70">{selectedAngle.description}</p>
                  </div>
                  <a
                    href={selectedAngle.utmUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex shrink-0 items-center gap-1 rounded-[3px] bg-[#e4e6eb] px-3 py-2 text-[11px] font-semibold text-[#1c1e21] transition-colors hover:bg-gold dark:bg-gold dark:text-ink"
                  >
                    <span>{selectedAngle.ctaLabel}</span>
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                </div>
              </div>
            </aside>
          </div>
        </div>
      </div>
    </div>
  );
}

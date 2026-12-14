import assert from 'node:assert/strict';
import {
  ROAS_PRESETS,
  computeRoasMetrics,
  decodeRoasParams,
  encodeRoasParams,
  formatMoney,
} from '../src/lib/roas-math.ts';
import {
  BRIEF_PRESETS,
  anglesToCsv,
  buildUtmUrl,
  generateAdAngles,
} from '../src/lib/ad-remixer-engine.ts';

const dtc = computeRoasMetrics(ROAS_PRESETS[0].inputs);
assert.ok(dtc.breakEvenCpa > 40 && dtc.breakEvenCpa < 41, 'DTC break-even CPA should match contribution margin');
assert.ok(dtc.breakEvenRoas !== null && dtc.breakEvenRoas > 1.6 && dtc.breakEvenRoas < 1.75);
assert.equal(dtc.verdict, 'watch');

const phCod = computeRoasMetrics(ROAS_PRESETS[2].inputs);
assert.equal(phCod.verdict, 'scale');

const unviable = computeRoasMetrics({
  ...ROAS_PRESETS[0].inputs,
  aov: 20,
  cogs: 18,
  shipping: 6,
});
assert.equal(unviable.verdict, 'unviable');
assert.equal(unviable.breakEvenRoas, null);
assert.equal(unviable.targetRoas, null);

const zeroFunnel = computeRoasMetrics({
  ...ROAS_PRESETS[0].inputs,
  dailySpend: 0,
  cpm: 0,
  ctrPct: 0,
  cvrPct: 0,
});
assert.equal(zeroFunnel.cpc, null);
assert.equal(zeroFunnel.projectedCpa, null);
assert.equal(zeroFunnel.projectedRoas, null);

const encoded = encodeRoasParams(ROAS_PRESETS[2].inputs);
const decoded = decodeRoasParams(`?${encoded}`, ROAS_PRESETS[0].inputs);
assert.deepEqual(decoded, ROAS_PRESETS[2].inputs);
assert.equal(formatMoney(1299, 'PHP'), '₱1,299');
assert.equal(formatMoney(-42.5, 'USD'), '-$42.50');

for (const preset of BRIEF_PRESETS) {
  const angles = generateAdAngles(preset.brief);
  assert.equal(angles.length, 6, `${preset.id} must produce 6 ad angles`);
  for (const angle of angles) {
    assert.ok(angle.headline.length <= 40, `headline too long: ${angle.headline}`);
    assert.ok(angle.description.length <= 30, `description too long: ${angle.description}`);
    assert.ok(angle.utmUrl.includes('utm_source=meta'));
    assert.ok(angle.utmUrl.includes('utm_medium=paid_social'));
  }
  const csv = anglesToCsv(angles, preset.brief);
  assert.equal(csv.split('\n').length >= 7, true);
}

const utm = buildUtmUrl('kabsarap.vercel.app', 'BOF', 'Q4 Promo!', 'PAS_H01');
assert.ok(utm.startsWith('https://kabsarap.vercel.app/?'));
assert.ok(utm.includes('utm_campaign=bof_q4_promo'));

console.log('OK - tools-logic assertions passed');

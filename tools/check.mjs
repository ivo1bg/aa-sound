// Checks cases.json. Run: node tools/check.mjs
import { readFileSync } from 'node:fs';

const errs = [];
let d;
try {
  d = JSON.parse(readFileSync(new URL('../cases.json', import.meta.url), 'utf8'));
} catch (e) {
  console.error('cases.json is not valid JSON: ' + e.message);
  process.exit(1);
}

const STATUS = ['ok', 'bad', 'want', 'unk', 'nop'];
const EVID = ['proven', 'likely', 'untested', 'requested', 'none'];
const WHEN = ['aa', 'spk', 'src', 'jp', 'held', 'same'];
const THEN = ['aa', 'spk', 'src', 'jp', 'held'];
const VAL = { aa: ['play', 'pause'], spk: ['aa', 'car', 'none'], jp: [true, false], held: [true, false], same: [true, false] };

const need = (o, k, where) => { if (typeof o?.[k] !== 'string' || !o[k].trim()) errs.push(`${where}: "${k}" is missing or empty`); };
for (const k of ['modes', 'sources', 'actions']) if (!d[k] || typeof d[k] !== 'object') errs.push(`"${k}" is missing`);
if (!Array.isArray(d.rules)) errs.push('"rules" must be a list');
if (errs.length) { console.error(errs.join('\n')); process.exit(1); }

const modes = Object.keys(d.modes), srcs = Object.keys(d.sources), acts = [...Object.keys(d.actions), 'pick'];
VAL.src = srcs;
const okVal = (k, v) => (Array.isArray(v) ? v : [v]).every(x => VAL[k].includes(x));

for (const [k, m] of Object.entries(d.modes)) { need(m, 'bg', `modes.${k}`); need(m, 'en', `modes.${k}`); }
for (const [k, s] of Object.entries(d.sources)) { need(s, 'bg', `sources.${k}`); need(s, 'en', `sources.${k}`); }
for (const [k, a] of Object.entries(d.actions)) { need(a, 'bg', `actions.${k}`); need(a, 'en', `actions.${k}`); }
for (const k of ['src', 'aa', 'spk']) if (!d.start || !okVal(k, d.start[k])) errs.push(`start.${k} is not valid`);

d.rules.forEach((r, i) => {
  const w = `rules[${i}]` + (r.bg ? ` ("${String(r.bg).slice(0, 40)}...")` : '');
  const list = v => (Array.isArray(v) ? v : [v]);
  if (r.mode !== '*' && !list(r.mode).every(m => modes.includes(m))) errs.push(`${w}: unknown mode ${JSON.stringify(r.mode)}`);
  if (!list(r.action).every(a => acts.includes(a))) errs.push(`${w}: unknown action ${JSON.stringify(r.action)}`);
  for (const [k, v] of Object.entries(r.when || {})) {
    if (!WHEN.includes(k)) errs.push(`${w}: "when" has unknown field "${k}"`);
    else if (!okVal(k, v)) errs.push(`${w}: when.${k} has a bad value ${JSON.stringify(v)}`);
  }
  if (r.then !== undefined) for (const [k, v] of Object.entries(r.then)) {
    if (!THEN.includes(k)) errs.push(`${w}: "then" has unknown field "${k}"`);
    else if (!(k === 'src' && v === '$picked') && (Array.isArray(v) || !okVal(k, v))) errs.push(`${w}: then.${k} has a bad value ${JSON.stringify(v)}`);
  }
  if (!STATUS.includes(r.status)) errs.push(`${w}: status must be one of ${STATUS.join(', ')}`);
  if (r.evidence !== undefined && !EVID.includes(r.evidence)) errs.push(`${w}: evidence must be one of ${EVID.join(', ')}`);
  need(r, 'bg', w); need(r, 'en', w);
});

(d.presets || []).forEach((p, i) => {
  need(p, 'bg', `presets[${i}]`); need(p, 'en', `presets[${i}]`);
  for (const a of p.actions || []) {
    const ok = d.actions[a] || (a.startsWith('pick:') && d.sources[a.slice(5)]);
    if (!ok) errs.push(`presets[${i}]: unknown action "${a}"`);
  }
});

if (errs.length) { console.error(errs.length + ' problem(s) in cases.json:\n' + errs.join('\n')); process.exit(1); }
console.log(`cases.json OK: ${d.rules.length} rules, ${modes.length} modes, ${srcs.length} sources.`);

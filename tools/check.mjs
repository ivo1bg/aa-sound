// Checks cars.json and every cases file it lists. Run: node tools/check.mjs
import { readFileSync, existsSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const read = f => JSON.parse(readFileSync(new URL(f, root), 'utf8'));

const STATUS = ['ok', 'bad', 'want', 'unk', 'nop'];
const EVID = ['proven', 'likely', 'untested', 'requested', 'none'];
const WHEN = ['aa', 'spk', 'src', 'jp', 'held', 'same', 'scr'];
const THEN = ['aa', 'spk', 'src', 'jp', 'held'];

function checkCases(file) {
  const errs = [];
  let d;
  try { d = read(file); } catch (e) { return [`${file} is not valid JSON: ${e.message}`]; }
  const VAL = { aa: ['play', 'pause'], spk: ['aa', 'car', 'none'], scr: ['aa', 'idrive'], jp: [true, false], held: [true, false], same: [true, false] };
  const need = (o, k, where) => { if (typeof o?.[k] !== 'string' || !o[k].trim()) errs.push(`${where}: "${k}" is missing or empty`); };
  for (const k of ['modes', 'sources', 'actions']) if (!d[k] || typeof d[k] !== 'object') errs.push(`"${k}" is missing`);
  if (!Array.isArray(d.rules)) errs.push('"rules" must be a list');
  if (errs.length) return errs.map(e => `${file}: ${e}`);

  const modes = Object.keys(d.modes), srcs = Object.keys(d.sources), acts = [...Object.keys(d.actions), 'pick'];
  VAL.src = srcs;
  const okVal = (k, v) => (Array.isArray(v) ? v : [v]).every(x => VAL[k].includes(x));
  const list = v => (Array.isArray(v) ? v : [v]);

  for (const [k, m] of Object.entries(d.modes)) need(m, 'name', `modes.${k}`);
  for (const [k, s] of Object.entries(d.sources)) need(s, 'name', `sources.${k}`);
  for (const [k, a] of Object.entries(d.actions)) need(a, 'name', `actions.${k}`);
  for (const k of ['src', 'aa', 'spk']) if (!d.start || !okVal(k, d.start[k])) errs.push(`start.${k} is not valid`);

  d.rules.forEach((r, i) => {
    const w = `rules[${i}]` + (r.text ? ` ("${String(r.text).slice(0, 40)}...")` : '');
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
    need(r, 'text', w);
  });

  (d.presets || []).forEach((p, i) => {
    need(p, 'name', `presets[${i}]`);
    for (const a of p.actions || []) {
      if (!(d.actions[a] || (a.startsWith('pick:') && d.sources[a.slice(5)]))) errs.push(`presets[${i}]: unknown action "${a}"`);
    }
  });
  if (!errs.length) console.log(`${file} OK: ${d.rules.length} rules, ${modes.length} modes, ${srcs.length} sources.`);
  return errs.map(e => `${file}: ${e}`);
}

const errs = [];
let cars = [];
try { cars = read('cars.json'); } catch (e) { errs.push('cars.json is not valid JSON: ' + e.message); }
if (!Array.isArray(cars) || !cars.length) errs.push('cars.json must be a non-empty list');
else {
  const ids = new Set();
  cars.forEach((c, i) => {
    for (const k of ['id', 'name', 'file']) if (typeof c[k] !== 'string' || !c[k].trim()) errs.push(`cars.json[${i}]: "${k}" is missing`);
    if (c.id && !/^[a-z0-9-]+$/.test(c.id)) errs.push(`cars.json[${i}]: id "${c.id}" may use only a-z, 0-9 and -`);
    if (ids.has(c.id)) errs.push(`cars.json[${i}]: id "${c.id}" is used twice`);
    ids.add(c.id);
    if (c.file && !existsSync(new URL(c.file, root))) errs.push(`cars.json[${i}]: file "${c.file}" does not exist`);
    else if (c.file) errs.push(...checkCases(c.file));
  });
}
if (errs.length) { console.error(errs.length + ' problem(s):\n' + errs.join('\n')); process.exit(1); }
console.log('All OK.');

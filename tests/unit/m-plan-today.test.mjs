// m-plan-today (Dinos 29/12/2026 19:51): τα πλάνα εξόδου φαίνονται και δεν χάνονται πριν φορτώσει η Πρόγνωση. Αληθινός κώδικας forecast-view.js + prefetch.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { ROOT } from './harness.mjs';
const rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8'), DAY = 864e5, J = x => JSON.parse(JSON.stringify(x));
const iso = k => { const d = new Date(); const t = new Date(d.getFullYear(), d.getMonth(), d.getDate() + k); return t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0'); };
const P = (k, name) => ({ date: iso(k), id: '', name, lat: 34.7, lon: 32.4, t: 1, dep: 5 });
function load(plans, nowLocal) { const L = { 'alkyon-v4-plans': plans }, st = { fc: nowLocal ? { nowLocal } : null }, sent = [];
  const B = { T: a => a, pad: n => String(n).padStart(2, '0'), ls: { get: (k, d) => k in L ? L[k] : d, set: (k, v) => { L[k] = J(v); } }, pushSync: () => sent.push(B.plans.pub()) };
  const V = rd('v4/forecast-view.js'), a = V.indexOf("var PK='alkyon-v4-plans';"), t = V.match(/^function today\(\)\{.*$/m)[0];
  new Function('B', 'ls', 'st', t + '\n' + V.slice(a, V.indexOf('\nvar pmMemo', a)))(B, B.ls, st);
  const c = vm.createContext({ window: { AK: B, addEventListener() {} }, document: { addEventListener() {} }, navigator: {}, setTimeout: () => 0, Math, Date, Promise, Object, JSON, isFinite }); vm.runInContext(rd('v4/prefetch.js'), c);
  return { B, L, st, sent }; }
const names = e => J(e.L['alkyon-v4-plans']).map(x => x.name), ls = e => J(e.B.plans.list()).map(x => x.name);
test('πριν φορτώσει η Πρόγνωση: το πλάνο φαίνεται, η λήψη πριν την έξοδο το βρίσκει, τα παλιά όχι', () => { const e = load([P(-1, 'χθες'), P(0, 'σήμερα'), P(1, 'αύριο'), P(4, 'σε 4')]); assert.deepEqual(ls(e), ['σήμερα', 'αύριο', 'σε 4']); assert.equal(e.B.prefetch.due().name, 'σήμερα'); assert.equal(load([P(1, 'αύριο')]).B.prefetch.due().name, 'αύριο'); assert.equal(load([P(3, 'μακριά')]).B.prefetch.due(), null); });
test('πριν φορτώσει η Πρόγνωση: νέο πλάνο ή ακύρωση δεν σβήνει τα άλλα, και στον server πάνε όλα', () => { const e = load([P(-2, 'προχθές'), P(-1, 'χθες'), P(0, 'σήμερα'), P(2, 'μεθαύριο')]); e.B.plans.set(iso(1), { lat: 34.7, lon: 32.4, name: 'νέο', dep: 7 }); assert.deepEqual(names(e), ['χθες', 'σήμερα', 'νέο', 'μεθαύριο'], 'το χθεσινό μένει: τόπος με ώρα πίσω'); assert.equal(e.sent.at(-1).length, 3, 'όχι περασμένα στον server'); assert.equal(e.L['alkyon-v4-plans'][2].dep, 7); e.B.plans.set(iso(0), null); assert.deepEqual(names(e), ['χθες', 'νέο', 'μεθαύριο']); });
test('με φορτωμένη Πρόγνωση όπως πριν· τόπος με μέρα μπροστά δεν σβήνει το σημερινό, με μέρα πίσω κρατά και το χθεσινό του', () => {
  const A = () => [P(-1, 'χθες'), P(0, 'σήμερα'), P(1, 'αύριο')]; assert.deepEqual(ls(load(A(), iso(0) + 'T10:00')), ['σήμερα', 'αύριο']); assert.deepEqual(ls(load(A(), iso(-1) + 'T22:00')), ['χθες', 'σήμερα', 'αύριο']);
  const e = load(A(), iso(1) + 'T02:00'); e.B.plans.set(iso(3), { lat: 1, lon: 2, name: 'νέο' }); assert.deepEqual(names(e), ['χθες', 'σήμερα', 'αύριο', 'νέο']); assert.deepEqual(ls(e), ['σήμερα', 'αύριο', 'νέο']); });

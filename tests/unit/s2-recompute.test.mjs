/* s2-recompute (6/12/2026, 1.14.165, Dinos 17:26 «(α)»): παλιά ψάρια ξαναϋπολογίζονται όταν το κύμα της περιοχής κουρδιστεί/αλλάξει. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { ROOT } from './harness.mjs';
const SRC = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const load = () => { const g = {}; g.window = g; vm.createContext(g); vm.runInContext(SRC('v4/pdyn.js'), g); return g.AlkyonPdyn; };
test('pdynOf records the tuned wave used; s2Stale flags first tuning, peak shift ≥ 15′ or amplitude ≥ 0.1, and loss of tuning', () => {
  const P = load(), b = { lat: 34.7, lon: 33.0, pdyn: { v: 1, model: {} } };
  assert.equal(P.s2Stale(b), false, 'no tuning, computed with average');
  P.setTune({ '34|33': { n: 8, amp: 0.8, pk: 9.6, ok: 1 } }); assert.equal(P.s2Stale(b), true, 'first tuning');
  const o = P.pdynOf(b, [], Date.UTC(2026, 11, 3, 6)); assert.deepEqual(JSON.parse(JSON.stringify(o.s2)), { amp: 0.8, pk: 9.6, n: 8 });
  b.pdyn.s2 = o.s2; assert.equal(P.s2Stale(b), false);
  P.setTune({ '34|33': { n: 9, amp: 0.82, pk: 9.7, ok: 1 } }); assert.equal(P.s2Stale(b), false, 'small change');
  P.setTune({ '34|33': { n: 12, amp: 0.8, pk: 9.3, ok: 1 } }); assert.equal(P.s2Stale(b), true, 'peak moved 18′');
  P.setTune({ '34|33': { n: 12, amp: 0.95, pk: 9.6, ok: 1 } }); assert.equal(P.s2Stale(b), true, 'amplitude +0.15');
  P.setTune(null); assert.equal(P.s2Stale(b), true, 'tuning gone → back to average');
  assert.equal(P.s2Stale({ lat: 34.7, lon: 33, pdyn: { v: 1, na: 1 } }), false, 'no-data catches stay');
});
test('job: stale catches join the queue (same daily cap); tuning restarts the job; What’s new 1.14.165', () => {
  const S = SRC('v4/pdyn.js'); assert.match(S, /var needs=\[s2Stale\];/); assert.match(S, /setTune\(mergeTune\(c,commGet\(\),modelGet\(\)\)\); if\(!navigator\.webdriver\) start\(60000\);/);   /* s2-model 1.14.168: + κύμα του μοντέλου */   /* s2-all 1.14.166: μαζί με το κύμα της κοινότητας */
  assert.match(SRC('v4/help.js'), /\['1\.14\.165',\[T\('Πίεση: όταν το καθημερινό κύμα κουρδιστεί/);
  const v = SRC('version.js').match(/ALKYON_VERSION='([\d.]+)'/)[1]; assert.ok(SRC('v4/sw.js').includes("'alkyon4-" + v + "'"));
});

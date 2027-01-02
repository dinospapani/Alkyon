// m-fishctx-start β1 (21/12/2026): ζώνη «Πού · Πώς · Από πού» στην Έναρξη + «Άλλο σκάφος» με προσωρινά αυστηρά όρια.
// Το payload ασφαλείας δεν αλλάζει (golden)· το «Άλλο σκάφος» δεν γίνεται εγγραφή σκάφους και δεν χαλαρώνει ποτέ από συγχρονισμό.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { FakeServer, device, ROOT } from './harness.mjs';

const SRC = f => fs.readFileSync(path.join(ROOT, f), 'utf8'), J = x => JSON.parse(JSON.stringify(x));
const BOAT = { boat: { name: 'CAPTAIN SOU', len: 7.6 } }, LIM = { wind: 25, wave: 2.2, gust: 32 }, OTH = { wind: 10, wave: 0.5, gust: 15 };
function mk(srv, seed) {
  const d = device(srv); if (seed) { d.ls.set('alkyon-boat', BOAT); d.ls.set('alkyon-limits', LIM); }
  d.load('v4/fishctx.js'); d.load('v4/vessels.js'); d.V = d.ctx.AK.vessels; d.lim = () => J(d.ls.get('alkyon-limits', null));
  d.startOther = () => { const sn = d.V.startSnapOther(); d.ls.set('alkyon-safe', Object.assign({ active: true, id: 's1', start: Date.now() - 6e5, prof: 'boat' }, sn)); d.V.mirrorMain(); return sn; };
  d.end = () => { d.ls.set('alkyon-safe', Object.assign({}, d.ls.get('alkyon-safe', {}), { active: false })); d.V.applyPending(); };
  return d;
}

test('Ασφάλεια (μπλοκάρει το release): payload safety_trips / safeLoc / args του ▶ ίδια με το main', () => {
  const s = SRC('v4/trip.js'), h = x => crypto.createHash('sha256').update(x || '').digest('hex').slice(0, 16);
  const fn = name => { const i = s.indexOf('\nfunction ' + name + '('); const j = s.indexOf('\nfunction ', i + 5); return s.slice(i, j); };
  assert.equal(h(fn('pushTrip')), '2ab75fd3b84ed581' /* δηλωμένη αλλαγή DOT-398-FINAL-1: μία γραμμή, έλεγχος πριν από την πρώτη «ενεργή» (gate)· πριν: δηλωμένη αλλαγή m14 (Μ1.57, DOT-M14-REVIEW-01): μόνο ο έλεγχος της απάντησης· το payload φυλάγεται στο m14-trip-ack */); assert.equal(h(fn('safeLoc')), '81f02266162b91c1');
  assert.equal(h(s.match(/var args=\{prof:tProf[^\n]*?\};/)[0]), 'c26fbc46e9465769');
});

test('«Άλλο σκάφος»: στιγμιότυπο 10/15/0,5 χωρίς εγγραφή σκάφους· τα όρια της εξόδου = στιγμιότυπο, στον server πάνε του ★', async () => {
  const srv = new FakeServer(), a = mk(srv, true); a.V.migrate(); await a.sync();
  const n0 = a.V.list().length, sn = a.startOther();
  assert.equal(sn.vesselId, null); assert.equal(sn.vesselSnap.other, 1); assert.deepEqual(J(sn.vesselSnap.limits), OTH);
  assert.deepEqual(J(a.V.tripLimits()), OTH); assert.deepEqual(a.lim(), OTH);
  assert.equal(a.V.list().length, n0, 'κανένα νέο σκάφος'); assert.equal(a.V.main().limits.wind, 25);
  assert.equal(a.V.blobLimits(a.lim()).wind, 25, 'ό,τι ανεβαίνει = όρια του ★');
});

test('«Άλλο σκάφος»: χαλάρωση του ★ τοπικά ή από άλλη συσκευή, συγχρονισμός και επανεκκίνηση ΔΕΝ χαλαρώνουν την έξοδο· τέλος → πίσω στο ★', async () => {
  const srv = new FakeServer(), a = mk(srv, true); a.V.migrate(); await a.sync(); const b = mk(srv); await b.sync(); await b.sync();
  a.startOther();
  b.V.setLimits(b.V.main().id, { wind: 30, gust: 40, wave: 3 }); await b.sync(); await a.sync(); await a.sync();
  assert.deepEqual(a.lim(), OTH); assert.deepEqual(J(a.V.tripLimits()), OTH);
  a.ls.set('alkyon-limits', { wind: 28, gust: 35, wave: 2.5 }); a.V.fromLocal(); assert.deepEqual(a.lim(), OTH, 'η παλιά κάρτα ορίων δεν χαλαρώνει');
  a.V.mirrorMain(); assert.deepEqual(a.lim(), OTH, 'επανεκκίνηση');
  a.end(); assert.ok(a.lim().wind >= 25, 'μετά την έξοδο ισχύει ό,τι έχει το ★'); assert.equal(a.V.tripLimits(), null);
});

test('Κώδικας: η ζώνη είναι πίσω από fishzone ΚΑΙ fishstart· το tProf μένει η μηχανή· η έξοδος γράφει ctx μόνο όταν δεν ξεκινά από ρολόι', () => {
  const s = SRC('v4/trip.js'), f = SRC('v4/flags.js');
  assert.match(f, /fishzone:'/); assert.match(s, /B\.flag\('fishstart'\)&&B\.flag\('fishzone'\)/);
  assert.match(s, /function zProf\(\)\{ return zW!=='sea'\?'lake':zH==='spear'\?'spear':zP==='shore'\?'shore':'boat'; \}/);
  assert.match(s, /if\(startCtx&&!o\.fromWatch\)\{ s\.ctx=/);
  assert.match(s, /startCtx\.p==='other'&&B\.vessels\.startSnapOther/);
  assert.match(s, /if\(zGear\(zH\)&&zP==='shore'\) zP=null/, 'εργαλεία: πάντα από σκάφος');
  assert.match(s, /if\(zOn\(\)&&zNeed\(\)\)\{ zOpen=true; zDraw\(\); B\.toast\(/, 'χωρίς ρητή επιλογή σκάφους το ▶ δεν ξεκινά');
  assert.match(s, /var zv=!o\.fromWatch&&\(s\.prof==='boat'\|\|\(\(s\.prof==='spear'\|\|s\.prof==='shore'\)&&!!startCtx\)\)/, 'ψαροντούφεκο από τη ζώνη: όρια του σκάφους που διάλεξες (m-start-c, δηλωμένη: + Στεριά με την κάρτα «Ακτή»)');
});

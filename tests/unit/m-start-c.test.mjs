// m-start-c (21/12/2026): Έναρξη — η Ακτή παίρνει τα όρια της κάρτας «Ακτή» (αν υπάρχει)· το «Άλλο σκάφος» έχει όρια που βάζει ο χρήστης μόνο για αυτή την έξοδο.
// Το payload ασφαλείας δεν αλλάζει (golden). Στον server ανεβαίνουν πάντα τα όρια του ★.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { FakeServer, device, ROOT } from './harness.mjs';

const SRC = f => fs.readFileSync(path.join(ROOT, f), 'utf8'), J = x => JSON.parse(JSON.stringify(x));
const BOAT = { boat: { name: 'CAPTAIN SOU', len: 7.6 } }, LIM = { wind: 25, wave: 2.2, gust: 32 };
function mk(srv) {
  const d = device(srv); d.ls.set('alkyon-boat', BOAT); d.ls.set('alkyon-limits', LIM);
  d.load('v4/fishctx.js'); d.load('v4/vessels.js'); d.V = d.ctx.AK.vessels; d.lim = () => J(d.ls.get('alkyon-limits', null));
  d.begin = (sn, prof) => { d.ls.set('alkyon-safe', Object.assign({ active: true, id: 's1', start: Date.now() - 6e5, prof }, sn)); d.V.mirrorMain(); };
  d.end = () => { d.ls.set('alkyon-safe', Object.assign({}, d.ls.get('alkyon-safe', {}), { active: false })); d.V.applyPending(); };
  return d;
}

test('Ασφάλεια (μπλοκάρει το release): payload safety_trips / safeLoc / args του ▶ ίδια με το main', () => {
  const s = SRC('v4/trip.js'), h = x => crypto.createHash('sha256').update(x || '').digest('hex').slice(0, 16);
  const fn = name => { const i = s.indexOf('\nfunction ' + name + '('); const j = s.indexOf('\nfunction ', i + 5); return s.slice(i, j); };
  assert.equal(h(fn('pushTrip')), '2501ac60c22a75af' /* δηλωμένη αλλαγή DOT-398-FINAL-1: μία γραμμή, έλεγχος πριν από την πρώτη «ενεργή» (gate)· πριν: δηλωμένη αλλαγή m14 (Μ1.57, DOT-M14-REVIEW-01): μόνο ο έλεγχος της απάντησης· το payload φυλάγεται στο m14-trip-ack */); assert.equal(h(fn('safeLoc')), '81f02266162b91c1');
  assert.equal(h(s.match(/var args=\{prof:tProf[^\n]*?\};/)[0]), 'c26fbc46e9465769');
});

test('«Άλλο σκάφος»: χωρίς όρια = 10/15/0,5· με όρια του χρήστη = αυτά, μέσα στα εύρη της οθόνης Σκάφη, ριπές ≥ άνεμος', () => {
  const a = mk(new FakeServer()); a.V.migrate();
  assert.deepEqual(J(a.V.startSnapOther().vesselSnap.limits), { wind: 10, gust: 15, wave: 0.5 });
  assert.deepEqual(J(a.V.startSnapOther({ wind: 18, gust: 24, wave: 1.2 }).vesselSnap.limits), { wind: 18, gust: 24, wave: 1.2 });
  assert.deepEqual(J(a.V.startSnapOther({ wind: 99, gust: 5, wave: 9 }).vesselSnap.limits), { wind: 30, gust: 30, wave: 2.5 });
  assert.deepEqual(J(a.V.startSnapOther({ wind: 1, gust: 1, wave: 0.01 }).vesselSnap.limits), { wind: 6, gust: 10, wave: 0.3 });
  assert.deepEqual(J(a.V.startSnapOther({ wind: 'x', gust: null }).vesselSnap.limits), { wind: 10, gust: 15, wave: 0.5 });
  const sn = a.V.startSnapOther({ wind: 18, gust: 24, wave: 1.2 }); assert.equal(sn.vesselId, null); assert.equal(sn.vesselSnap.other, 1);
});

test('«Άλλο σκάφος» με δικά σου όρια: ισχύουν στην έξοδο, δεν γίνονται εγγραφή σκάφους, στον server πάνε του ★, μετά την έξοδο γυρίζει το ★', async () => {
  const srv = new FakeServer(), a = mk(srv); a.V.migrate(); await a.sync(); const n0 = a.V.list().length;
  a.begin(a.V.startSnapOther({ wind: 18, gust: 24, wave: 1.2 }), 'boat');
  assert.deepEqual(a.lim(), { wind: 18, wave: 1.2, gust: 24 }); assert.equal(a.V.list().length, n0);
  const up = a.V.blobLimits(a.lim()); assert.deepEqual([up.wind, up.gust, up.wave], [25, 32, 2.2]);
  a.end(); assert.deepEqual(a.lim(), LIM);
});

test('Ακτή: έξοδος με την κάρτα «Ακτή» → όρια της κάρτας (όχι του ★)· μόνο αυστηρότερα μέσα στην έξοδο· το ★ δεν αλλάζει', async () => {
  const srv = new FakeServer(), a = mk(srv); a.V.migrate(); await a.sync();
  const sid = a.V.add('shore', ''); assert.ok(sid); assert.deepEqual(J(a.V.limOf(a.V.get(sid).limits)), { wind: 18, gust: 28, wave: 1 });
  assert.equal(a.V.main().id, a.V.LID);
  const sn = a.V.startSnap(sid); assert.equal(sn.vesselId, sid); assert.equal(sn.vesselSnap.kind, 'shore');
  a.begin(sn, 'shore'); assert.deepEqual(a.lim(), { wind: 18, wave: 1, gust: 28 });
  assert.equal(a.V.setLimits(sid, { wave: 1.5 }), 'later'); assert.equal(a.lim().wave, 1);          // πιο χαλαρό: μετά την έξοδο
  assert.equal(a.V.setLimits(sid, { wave: 0.6 }), 'now'); assert.equal(a.lim().wave, 0.6);           // αυστηρότερο: αμέσως
  assert.equal(a.V.canDel(sid), 'trip');
  const up = a.V.blobLimits(a.lim()); assert.deepEqual([up.wind, up.gust, up.wave], [25, 32, 2.2]);
  a.end(); assert.deepEqual(a.lim(), LIM); assert.deepEqual(J(a.V.limOf(a.V.main().limits)), { wind: 25, gust: 32, wave: 2.2 });
});

test('Κώδικας Έναρξης: Ακτή από τη ζώνη παίρνει την κάρτα «Ακτή»· τα όρια του «Άλλο σκάφος» περνούν από τη ζώνη στο στιγμιότυπο· χωρίς ζώνη όπως πριν', () => {
  const s = SRC('v4/trip.js');
  assert.match(s, /var zv=!o\.fromWatch&&\(s\.prof==='boat'\|\|\(\(s\.prof==='spear'\|\|s\.prof==='shore'\)&&!!startCtx\)\);/);
  assert.match(s, /startSnapOther\(startCtx\.ol\)/);
  assert.match(s, /if\(!startVsl&&\(tProf==='shore'\|\|\(tProf==='spear'&&zP==='shore'\)\)&&shRec\(\)\) startVsl=shRec\(\)\.id;/);
  assert.match(s, /function shRec\(\)/);
  assert.ok(!/alkyon-trip-other/.test(s), 'τα όρια ξένου σκάφους δεν αποθηκεύονται για την επόμενη φορά');
  assert.match(SRC('v4/map.css'), /\.tsz \.tszolb\{[^}]*width:44px;height:44px/);
});

test('ChatGPT P1 · Ακτή και δεύτερη συσκευή: αυστηρότερο όριο της κάρτας από άλλο κινητό περνά στην έξοδο· πιο χαλαρό όχι· το ★ ανέγγιχτο', async () => {
  const srv = new FakeServer(), a = mk(srv); a.V.migrate(); const sid = a.V.add('shore', ''); await a.sync();
  const b = device(srv); b.load('v4/fishctx.js'); b.load('v4/vessels.js'); b.V = b.ctx.AK.vessels; await b.sync(); await b.sync();
  a.begin(a.V.startSnap(sid), 'shore'); assert.equal(a.lim().wave, 1);
  b.V.setLimits(sid, { wave: 0.6 }); await b.sync(); await a.sync(); a.V.afterSync(); assert.equal(a.lim().wave, 0.6, 'αυστηρότερο από άλλη συσκευή');
  b.V.setLimits(sid, { wave: 2.0, wind: 30 }); await b.sync(); await a.sync(); a.V.afterSync(); assert.equal(a.lim().wave, 0.6); assert.equal(a.lim().wind, 18, 'χαλαρότερο από άλλη συσκευή δεν περνά στην έξοδο');
  assert.deepEqual(J(a.V.limOf(a.V.main().limits)), { wind: 25, gust: 32, wave: 2.2 });
  a.end(); assert.deepEqual(a.lim(), LIM);
});

test('ChatGPT P1 · κώδικας: «Άλλο σκάφος» — πρώτο ▶ κλείνει τη ζώνη· χαλαρότερα από 10/15/0,5 ζητούν επιβεβαίωση· Ακτή χωρίς κάρτα γράφει ότι ισχύει το ★', () => {
  const s = SRC('v4/trip.js');
  assert.match(s, /if\(zOpen\)\{ zOpen=false; zDraw\(\);[^\n]*return; \}\n\s*var sg7=/);
  assert.match(s, /\(OL7\.wind>10\|\|OL7\.gust>15\|\|OL7\.wave>0\.5\)&&olOk!==sg7&&B\.ask/);
  assert.match(s, /Δεν έχεις ορίσει όρια Ακτής · ισχύουν τα όρια του ★ /);
});

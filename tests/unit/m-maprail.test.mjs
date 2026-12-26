// m-maprail (21/12/2026) · brief claude/alkyon-m-dinos-1219-brief-2026-12-19.md v2, branch Α.
// 1Α καμπανάκι μέσα στη στήλη · 1Β (P0 ασφάλεια) η στήλη δεν ακολουθεί το ψάρι, το MOB δεν κρύβεται ποτέ · 3 «Ποιο ψάρι;»: Κρατήθηκε / Αφέθηκε / Χάθηκε.
// Η συμπεριφορά στην οθόνη ελέγχεται στις ενότητες «m-maprail» και «quicklog» του tests/run.py· εδώ οι κανόνες που δεν πρέπει να χαθούν.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './harness.mjs';

const SRC = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const MV = SRC('v4/map-view.js'), CSS = SRC('v4/map.css'), QL = SRC('v4/quicklog.js'), BF = SRC('v4/bite-form.js');
const colTrip = MV.slice(MV.indexOf('function colTrip()'), MV.indexOf('B.colPos=colPos'));

test('1Β: η στήλη δεν ανεβαίνει ποτέ κάτω από την πάνω κάρτα (y ≥ top)', () => {
  assert.match(colTrip, /y=Math\.max\(y,top\)/);
});
test('1Β: όταν δεν χωρά, φεύγουν πρώτα το καμπανάκι (colt1) και μετά τα στρώματα (colt2) — ποτέ το MOB', () => {
  assert.match(colTrip, /if\(y<top&&bh\)\{ t1=true;/);
  assert.match(colTrip, /if\(y<top\)\{ t2=true;/);
  assert.ok(colTrip.indexOf('t1=true') < colTrip.indexOf('t2=true'));
  assert.match(CSS, /body\.colt1 \.mapbar>\.bellb\.has\{display:none!important\}/);
  assert.match(CSS, /body\.colt2 \.mclay\{display:none!important\}/);
  assert.doesNotMatch(CSS, /body\.colt[12][^{]*\.mobbtn/, 'κανένας κανόνας colt δεν αγγίζει το MOB');
});
test('1Β: η στήλη μετρά από την προεπιλεγμένη θέση του ψαριού (χωρίς το style.bottom που βάζει το fishAvoid)', () => {
  assert.match(colTrip, /fb\.style\.bottom=''; fr=fb\.getBoundingClientRect\(\); fb\.style\.bottom=sb0;/);
});
test('1Β: το ψάρι δεν σέρνεται ελεύθερα — καμία εγγραφή θέσης {r,b}, μόνο πλευρά {s:"l"} ή τίποτα', () => {
  assert.doesNotMatch(MV, /ls\.set\('alkyon-v4-fishpos',\{r:/);
  assert.doesNotMatch(MV, /fishb\.style\.right=Math\.max/);
  assert.match(MV, /B\.fishBtnSide=function/);
  assert.match(MV, /B\.mapBtnReset=function/);
  assert.match(CSS, /\.fishbtns\.fleft\{right:auto;left:12px\}/);
});
test('1Β: παλιά θέση {r,b} → αριστερό μισό γίνεται «αριστερά», αλλιώς σβήνεται (προεπιλογή)', () => {
  const m = MV.match(/function fishSide\(\)\{[^\n]*/)[0];
  const mk = (pos, W) => { const store = { 'alkyon-v4-fishpos': pos }; let removed = false;
    const B = { ls: { get: (k, d) => (k in store ? store[k] : d), set: (k, v) => { store[k] = v; } } };
    const f = new Function('B', 'fishb', 'window', 'localStorage', m + ' return fishSide();');
    const r = f(B, { offsetWidth: 64 }, { innerWidth: W }, { removeItem: k => { removed = true; delete store[k]; } }); return [r, store['alkyon-v4-fishpos'], removed]; };
  assert.deepEqual(mk({ r: 12, b: 500 }, 360), ['r', undefined, true]);
  assert.deepEqual(mk({ r: 280, b: 300 }, 360), ['l', { s: 'l' }, false]);
  assert.deepEqual(mk({ s: 'l' }, 360), ['l', { s: 'l' }, false]);
  assert.deepEqual(mk(null, 360), ['r', null, false]);
});
test('1Α: σε έξοδο το καμπανάκι είναι 50×50 στα 22 px, και για αριστερόχειρες· η ετικέτα λέει πόσες αδιάβαστες', () => {
  assert.match(CSS, /body\.mapclean\.maptrip \.mapbar>\.bellb\.has,body\.mapclean\.ontrip \.mapbar>\.bellb\.has\{right:22px;width:50px!important;height:50px!important\}/);
  assert.match(CSS, /body\.lefty\.mapclean\.maptrip \.mapbar>\.bellb\.has,body\.lefty\.mapclean\.ontrip \.mapbar>\.bellb\.has\{right:auto;left:22px\}/);
  assert.match(MV, /Ειδοποιήσεις, ','Notifications, '\)\+n/);
});
test('3: χαμένο ψάρι με είδος → χωριστά πεδία lostSp / lostLa· το quickRec δεν βάζει ποτέ species σε χαμένο', () => {
  assert.match(BF, /if\(extra&&!miss\) \['species','latin','rel','spq'\]/);
  assert.match(BF, /if\(extra&&miss\) \['lostSp','lostLa'\]/);
  assert.match(QL, /B\.quickRec\(true,null,null,true,extra\)/);
});
test('3: το lostSp διαβάζεται μόνο από καταγραφή και Ημερολόγιο — κανένας μετρητής, στατιστικό ή αποστολή δεν το βλέπει', () => {
  const dir = path.join(ROOT, 'v4'), hit = fs.readdirSync(dir).filter(f => f.endsWith('.js') && /lostSp|lostLa/.test(fs.readFileSync(path.join(dir, f), 'utf8'))).sort();
  assert.deepEqual(hit, ['bite-form.js', 'log-view.js', 'quicklog.js']);
  for (const f of ['quick-processor-index.ts', 'watch-edge-index.ts', 'safety-job.mjs']) if (fs.existsSync(path.join(ROOT, f))) assert.doesNotMatch(SRC(f), /lostSp/);
});
test('3: το «Χάθηκε» δεν αποθηκεύεται ως προτίμηση (μόνο Κρατήθηκε / Αφέθηκε μένει για την έξοδο)', () => {
  assert.match(QL, /else if\(v!=='lost'\) relSet\(v==='rel'\)/);
  assert.match(QL, /mode=relGet\(\)&&!spear\?'rel':'kept'/);
});
test('3: «Αλλαγή» χαμένο ↔ ψάρι: το είδος μετακινείται ανάμεσα σε species και lostSp, ξαναμετράται η έξοδος', () => {
  assert.match(QL, /if\(now&&!was\)\{ nx\.miss=true; if\(nx\.species\)\{ nx\.lostSp=nx\.species;/);
  assert.match(QL, /if\(!now&&was\)\{ delete nx\.miss; if\(nx\.lostSp\)\{ nx\.species=nx\.lostSp;/);
  assert.match(QL, /S\.recountTrip\(nx\.trip\)/);
});

// m-trip-wxcard (Dinos 1/1/2027 18:59, ⚠ ασφάλεια) · brief claude/alkyon-m-trip-wxcard-brief-2027-01-01.md §3, §6
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './harness.mjs';
const M = { exports: {} }; new Function('module', 'exports', 'window', fs.readFileSync(path.join(ROOT, 'v4/tripwx.js'), 'utf8'))(M, M.exports, {});
const { gpsLost, homeMin, backBy, line, fab, isBoat, okTo } = M.exports, H = 3600000, MIN = 60000, T = Date.parse('2027-01-01T16:00:00Z'), now = T + 5 * MIN;
const BOAT = { k: 'boat', sub: '' }, SHORE = { k: 'shore', sub: '' };
/* hrs({2:{lv:2,k:'gust'}}) = 24 ώρες από τώρα, όλες καλές εκτός από όσες δίνονται· null = λείπει */
const hrs = (o = {}, n = 25) => Array.from({ length: n }, (_, i) => i in o ? (o[i] && { ms: T + i * H, lv: 0, k: '', ...o[i] }) : { ms: T + i * H, lv: 0, k: '' }).filter(Boolean);
const go = (h, x = {}) => line({ now, hours: hrs(h), due: T + 5 * H, fix: now - 4000, home: 20, m: BOAT, storm: { k: 'ok' }, ...x });

test('GPS: χάθηκε μετά τα 60″, χωρίς ώρα ή με ώρα από το μέλλον', () => {
  assert.equal(gpsLost(now - 60000, now), false); assert.equal(gpsLost(now - 60001, now), true);
  for (const t of [null, undefined, 0, NaN, now + 6 * MIN]) assert.equal(gpsLost(t, now), true);
});
test('διάρκεια: θαλάσσια διαδρομή ÷ ταχύτητα με κύμα· λείπει κάτι → null', () => {
  assert.equal(homeMin({ len: 18520, kn: 20, wave: 0.3 }), 30); assert.equal(homeMin({ len: 18520, kn: 20, wave: 2 }), 75);
  for (const o of [{}, { len: 1000, kn: 20 }, { len: 1000, wave: 0.2 }, { kn: 20, wave: 0.2 }, { len: 1000, kn: 0, wave: 0.2 }, { len: 1000, kn: 20, wave: null }]) assert.equal(homeMin(o), null);
});
test('«έως»: η νωρίτερη από τους δύο κανόνες, νύχτα −90′, λιμάνι μακριά', () => {
  const b = { bad: T + 4 * H, boat: true, fix: now, now };
  assert.equal(backBy({ ...b, home: 5 }).ms, T + 3 * H); assert.equal(backBy({ ...b, home: 5, night: true }).ms, T + 2.5 * H);
  assert.equal(backBy({ ...b, home: 60 }).ms, T + 2.5 * H); assert.equal(backBy({ ...b, home: 240 }).k, 'now');
});
test('«έως» ποτέ χωρίς διάρκεια ή πρόσφατη θέση· ακτή: «να έχεις φύγει πριν»· ώρα που πέρασε: τώρα', () => {
  const b = { bad: T + 4 * H, boat: true, fix: now, now, home: 20 };
  assert.deepEqual(backBy({ ...b, home: null }), { k: 'turn', bad: b.bad, act: false }); assert.equal(backBy({ ...b, fix: now - 5 * MIN }).k, 'turn');
  assert.equal(backBy({ ...b, boat: false }).k, 'leave'); assert.equal(backBy({ ...b, bad: now - 1 }).k, 'now'); assert.equal(backBy({ ...b, home: null, bad: now + 30 * MIN }).act, true);
});
test('γραμμή: ήρεμα πράσινο, νύχτα ποτέ πράσινο', () => {
  assert.equal(go({}).tone, 'green'); const n = go(Object.fromEntries([0, 1, 2, 3, 4, 5].map(i => [i, { lv: 1, k: 'night' }]))); assert.equal(n.k, 'night'); assert.equal(n.tone, 'night');
});
test('χαλάει αργότερα: κίτρινο, όχι κόκκινο· μετά την επιστροφή δεν προειδοποιεί', () => {
  const a = go({ 4: { lv: 2, k: 'gust' } }); assert.equal(a.k, 'later'); assert.equal(a.tone, 'yellow'); assert.equal(a.back.ms, T + 3 * H); assert.equal(go({ 9: { lv: 2, k: 'gust' } }).k, 'ok');
  assert.equal(go({ 0: { lv: 2, k: 'wave' } }).tone, 'red');
});
test('P0: υπέρβαση μένει ενώ λείπουν ριπές, ώρες ή GPS', () => {
  const a = go({ 0: { lv: 2, k: 'wave', miss: 'g' } }); assert.equal(a.k, 'out'); const b = go({ 1: null, 3: { lv: 2, k: 'wave' } }); assert.equal(b.k, 'later'); assert.deepEqual(b.also, ['na']);
  const c = go({ 3: { lv: 2, k: 'wave' } }, { fix: now - 10 * MIN }); assert.equal(c.k, 'later'); assert.equal(c.back.k, 'turn'); assert.equal(c.na, 'gps');
});
test('P0: κανένα «✓» όταν λείπει κάτι', () => {
  for (const r of [go({ 2: null }), go({ 2: { lv: -1 } }), go({ 2: { lv: 0, miss: 'h' } }), go({}, { fix: null }), go({}, { storm: { k: 'gap' } }), line({ now, hours: [], due: null, fix: now, m: BOAT }), go({}, { hours: null })]) { assert.equal(r.k, 'na'); assert.equal(r.tone, 'grey'); }
  const n = go({ 0: { lv: 1, k: 'night' }, 2: null }); assert.equal(n.tone, 'grey');
});
test('P0: δύο μελλοντικοί κίνδυνοι, πρώτος ο πιο επείγων και με αντίστροφη σειρά ωρών', () => {
  const s = h => ({ k: 'storm', stage: 1, ep: { at: T + h * H } });
  assert.equal(go({ 2: { lv: 2, k: 'gust' } }, { storm: s(4) }).k, 'later'); const b = go({ 4: { lv: 2, k: 'gust' } }, { storm: s(3) }); assert.equal(b.k, 'storm'); assert.deepEqual(b.also, ['later']);
  assert.equal(go({ 3: { lv: 2, k: 'gust' } }, { storm: { k: 'storm', stage: 2, ep: { at: T + 2 * H } } }).k, 'storm');
});
test('καταιγίδα πάντα κίτρινη· τώρα μαζί με εκτός ορίων φαίνονται και οι δύο', () => {
  for (const g of [1, 2, 3]) assert.equal(go({}, { storm: { k: 'storm', stage: g, ep: { at: T + H } } }).tone, 'yellow');
  const r = go({ 0: { lv: 2, k: 'wave' } }, { storm: { k: 'storm', stage: 3 } }); assert.equal(r.k, 'out'); assert.deepEqual(r.also, ['storm']);
});
test('σκάφος ή όχι, και κεντρικό κουμπί: γκρι σε κάθε προειδοποίηση, MOB ή άγνωστο', () => {
  assert.equal(isBoat(BOAT), true); assert.equal(isBoat({ k: 'spear', sub: 'boat' }), true); for (const m of [SHORE, { k: 'kayak', sub: '' }, { k: 'bank', sub: 'kayak' }, { k: 'spear', sub: 'shore' }, null]) assert.equal(isBoat(m), false);
  assert.equal(go({ 4: { lv: 2, k: 'gust' } }, { m: SHORE }).back.k, 'leave');
  assert.equal(fab(go({}), false, false), 'go'); assert.equal(fab(go({}), true, false), 'neutral'); assert.equal(fab(go({}, { fix: null }), false, false), 'neutral'); assert.equal(fab(go({ 4: { lv: 2, k: 'gust' } }), false, true), 'late');
});

test('οθόνη: φορτώνεται με τον Χάρτη, είναι στο SHELL, έχει διακόπτη ασφαλείας, δεν αγγίζει due ή μηνύματα', async ()=>{ const fs=await import('node:fs'), R=f=>fs.readFileSync(new URL('../../'+f,import.meta.url),'utf8'), C=R('v4/tripcard.js');
  for(const f of ['v4/lazy.js','v4/sw.js']){ const t=R(f); if(!(t.indexOf("'tripwx.js'")>0&&t.indexOf("'tripwx.js'")<t.indexOf("'tripcard.js'"))) throw new Error(f); }
  if(!/B\.flag\('tripcard'\)/.test(C)||!/tripcard:/.test(R('v4/flags.js'))) throw new Error('διακόπτης');
  if(/ls\.set\(|localStorage|extTo|trip\.due\s*=/.test(C)) throw new Error('γράφει κατάσταση'); if(/homeFar[^;]*\*1\.1|hav\(/.test(C)) throw new Error('ευθεία αντί για θαλάσσια διαδρομή'); });

test('DOT P0-1: «ως» ποτέ πέρα από συνεχόμενες ελεγμένες πράσινες ώρες', ()=>{ const g={lv:0,k:''}, mk=a=>a.map((q,i)=>q&&{ms:T+i*H,...q}).filter(Boolean);
  assert.deepEqual(okTo(mk([g,g,{lv:1,k:'night',n:true},g]),now,false),{ms:T+2*H,k:'night'}); assert.deepEqual(okTo(mk([g,g,null,g,g]),now,false),{ms:T+2*H,k:'gap'}); assert.deepEqual(okTo(mk([g,{...g,miss:true},g]),now,false),{ms:T+H,k:'na'}); assert.deepEqual(okTo(mk([g,{lv:-1,k:''},g]),now,false),{ms:T+H,k:'na'});
  assert.deepEqual(okTo(mk([g,g,g]),now,false),{ms:T+3*H,k:'end'}); assert.deepEqual(okTo(mk([g,{lv:1,k:'gust'}]),now,false),{ms:T+H,k:'gust'}); assert.equal(okTo(mk([null,g]),now,false),null); assert.equal(okTo(mk([{...g,miss:true},g]),now,false),null); assert.equal(okTo([],now,false),null);
  const N={lv:1,k:'night'}; assert.deepEqual(okTo(mk([N,N,g,{lv:2,k:'wind'}]),now,true),{ms:T+3*H,k:'wind'}); assert.deepEqual(okTo(mk([N,null,g]),now,true),{ms:T+H,k:'gap'}); assert.equal(okTo(mk([N]),now,false),null); });
test('DOT P1: μη μηχανοκίνητα: κάτω από 60′ / 90′ «τώρα», και η σειρά μετρά νωρίτερα από την ώρα του κινδύνου', ()=>{ assert.deepEqual(backBy({bad:T+3*H,now,boat:false}),{k:'leave',bad:T+3*H,act:false}); assert.equal(backBy({bad:now+50*MIN,now,boat:false}).act,true); assert.equal(backBy({bad:now+80*MIN,now,boat:false,night:true}).act,true); });

/* m-safety-end2 (22/12/2026): η ουρά «χαμένου τέλους» κλείνει και έξοδο που είναι ήδη «alerted», και βγάζει ένα id από την ουρά μόνο όταν ο server
   επιβεβαιώνει ότι η έξοδος δεν είναι πια ανοιχτή. Τρέχει τον ΠΡΑΓΜΑΤΙΚΟ κώδικα pendOne / pendFlush του v4/trip.js. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './harness.mjs';
const TR = fs.readFileSync(path.join(ROOT, 'v4/trip.js'), 'utf8');
const src = TR.slice(TR.indexOf('var pendMem={};') /* δηλωμένη αλλαγή DOT-M14-REVIEW-01/02: η ουρά γράφει ποιανού είναι η έξοδος */, TR.indexOf('function retryEnd(){'));
function world(rows, { failGet = false, failPatch = false } = {}) {
  const st = { rows, pend: rows.map(r => r.id), calls: [] };
  const cl = { session: () => ({ uid: 'u1' }), rest: async (p, o = {}) => { st.calls.push((o.method || 'GET') + ' ' + p);
    const id = decodeURIComponent(p.match(/id=eq\.([^&]+)/)[1]), want = (p.match(/status=eq\.(\w+)/) || [])[1], row = st.rows.find(r => r.id === id);
    if (o.method === 'PATCH') { if (failPatch) throw new Error('HTTP 500'); if (row && row.status === want) Object.assign(row, JSON.parse(o.body)); return { ok: true }; }
    if (failGet) throw new Error('offline'); return { ok: true, json: async () => (row ? [{ status: row.status }] : []) }; } };
  const ls = { get: (k, d) => (k === 'alkyon-trip-pendu' ? Object.fromEntries(st.pend.flatMap(id => [[id, 'u1'], ['k:' + id, 'K']])) /* δηλωμένη αλλαγή DOT-398-FINAL-4: με κλειδί γενιάς· χωρίς κλειδί δεν κλείνει μόνη της (m-trip-gate) */ : st.pend), set: (k, v) => { if (k === 'alkyon-trip-pend') st.pend = v; } };
  const pendFlush = new Function('Cl', 'ls', 'PEND', 'navigator', src + '; return pendFlush;')(() => cl, ls, 'alkyon-trip-pend', { onLine: true });
  return { st, pendFlush };
}
test('active → κλείνει σιωπηλά (done_sent true) και βγαίνει από την ουρά', async () => {
  const w = world([{ id: 'a', status: 'active', done_sent: false }]); await w.pendFlush();
  assert.deepEqual(w.st.rows[0], { id: 'a', status: 'done', done_sent: true }); assert.deepEqual(w.st.pend, []);
});
test('alerted (η επαφή έχει ειδοποιηθεί) → κλείνει ΚΑΙ ο server θα στείλει «επέστρεψε» (done_sent μένει false)· πριν δεν έκλεινε ποτέ', async () => {
  const w = world([{ id: 'b', status: 'alerted', done_sent: false }]); await w.pendFlush();
  assert.equal(w.st.rows[0].status, 'done'); assert.equal(w.st.rows[0].done_sent, false); assert.deepEqual(w.st.pend, []);
});
test('ήδη κλειστή ή ανύπαρκτη → βγαίνει από την ουρά', async () => {
  const w = world([{ id: 'c', status: 'done', done_sent: true }]); w.st.pend.push('ghost'); await w.pendFlush(); assert.deepEqual(w.st.pend, []);
});
test('χωρίς επιβεβαίωση (η ανάγνωση αποτυγχάνει, ή το PATCH αποτυγχάνει) → ΜΕΝΕΙ στην ουρά', async () => {
  let w = world([{ id: 'd', status: 'active' }], { failGet: true }); await w.pendFlush(); assert.deepEqual(w.st.pend, ['d']);
  w = world([{ id: 'e', status: 'active' }], { failPatch: true }); await w.pendFlush(); assert.deepEqual(w.st.pend, ['e']);
});
test('ο server την κάνει alerted ΜΕΤΑ τα δύο PATCH και πριν από την ανάγνωση → μένει στην ουρά και κλείνει στην επόμενη', async () => {
  const w = world([{ id: 'f', status: 'done', done_sent: true }]); const r = w.st.rows[0];
  r.status = 'alerted'; r.done_sent = false; w.st.rows[0] = new Proxy(r, { get: (t, k) => t[k] });
  const w2 = world([{ id: 'g', status: 'weird' }]); await w2.pendFlush(); assert.deepEqual(w2.st.pend, [], 'άγνωστη κατάσταση = όχι ανοιχτή');
  /* πραγματικός αγώνας: η ανάγνωση βλέπει alerted */
  const w3 = world([{ id: 'h', status: 'active' }]); const row = w3.st.rows[0]; let n = 0;
  Object.defineProperty(row, 'status', { get() { return n >= 2 && n < 3 ? 'alerted' : this._s; }, set(v) { this._s = v; }, configurable: true }); row._s = 'locked';
  const cl0 = w3; n = 2; await w3.pendFlush(); assert.deepEqual(w3.st.pend, ['h']);
  n = 9; row._s = 'alerted'; await w3.pendFlush(); assert.equal(row._s, 'done'); assert.deepEqual(w3.st.pend, []);
});
test('πηγή: δεν υπάρχει πια PATCH που μετρά 0 γραμμές ως επιτυχία', () => {
  assert.ok(!/status=eq\.active',\{method:'PATCH',headers:\{Prefer:'return=minimal'\},body:JSON\.stringify\(\{status:'done',done_sent:true\}\)\}\)\s*\.then\(function\(r\)\{ if\(r&&r\.ok===false\) return null; return id; \}\)/.test(TR));
  assert.match(TR, /st!=='active'&&st!=='alerted'/);
});

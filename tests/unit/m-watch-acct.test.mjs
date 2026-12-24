/* m-watch-acct (24/12/2026, Μ10.06, Dinos «Ναι» 06:38): ο κωδικός ρολογιού δένεται με λογαριασμό στο κινητό.
   Εκτελεί το πραγματικό v4/garmin.js με ψεύτικο AK. ΔΕΝ δοκιμάζει πραγματικό ρολόι ούτε πραγματικούς λογαριασμούς. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SRC = fs.readFileSync(path.join(ROOT, 'v4/garmin.js'), 'utf8');
const K = 'alkyon-v4-watch', KM = 'alkyon-v4-watch-u';
const tick = () => new Promise(r => setImmediate(r));
const settle = async () => { for (let i = 0; i < 8; i++) await tick(); };

/* rest: συνάρτηση (path, opt) → {ok, json} ή ρίχνει. watch: null = web χωρίς ρολόι, αλλιώς {app, linkOk} */
function mk(o = {}) {
  const store = Object.assign({}, o.ls || {});
  const ls = { get: (k, d) => (k in store && store[k] != null ? JSON.parse(JSON.stringify(store[k])) : d), set: (k, v) => { store[k] = v == null ? null : JSON.parse(JSON.stringify(v)); } };
  const st = { uid: o.uid || '', email: o.email || '', links: [], rest: [], asks: [], toasts: [], timers: [], askAnswer: o.askAnswer !== false, handlers: {}, emits: [] };
  const rest = o.rest || (() => Promise.resolve({ ok: true, json: () => Promise.resolve([]) }));
  const cloud = { session: () => (st.uid ? { uid: st.uid, email: st.email, token: 't' } : null), rest: (p, opt) => { st.rest.push([p, opt && opt.method || 'GET']); return rest(p, opt, st); }, sync: () => {} };
  const B = { h: () => ({ append() {}, replaceChildren() {}, querySelector: () => null }), T: a => a, EN: false, LANG: 'el', ls, cloud,
    on: (n, f) => { (st.handlers[n] = st.handlers[n] || []).push(f); }, emit: (n, d) => { st.emits.push([n, d]); (st.handlers[n] || []).forEach(f => f(d)); },
    ask: (q) => { st.asks.push(q); return Promise.resolve(st.askAnswer); }, toast: m => st.toasts.push(m), lastPos: () => o.pos || null, garmin: null };
  const win = { AK: B };
  if (o.watch) win.AKN = { platform: 'android', watch: { link: x => { st.links.push(x.code); return Promise.resolve({ ok: o.watch.linkOk !== false }); }, status: () => Promise.resolve({ watches: 1, app: o.watch.app == null ? 1 : o.watch.app }) } };
  const sT = (f, ms) => { st.timers.push({ f, ms }); return st.timers.length; };
  const ctx = vm.createContext({ window: win, setTimeout: sT, clearTimeout: () => {}, setInterval: () => 0, Date, Math, JSON, Object, Array, Promise, String, Uint8Array, isFinite, encodeURIComponent, crypto: { getRandomValues: a => { for (let i = 0; i < a.length; i++) a[i] = (i * 37 + st.rest.length * 11) % 256; return a; } } });
  vm.runInContext(SRC, ctx);
  return { B, st, store, G: B.garminAcct, ctx };
}
const ownRow = uid => () => Promise.resolve({ ok: true, json: () => Promise.resolve([{ user_id: uid }]) });
const emptyRow = () => Promise.resolve({ ok: true, json: () => Promise.resolve([]) });

test('ο κωδικός του Α είναι αδρανής όταν μπει ο Β: ούτε code(), ούτε αποστολή στο ρολόι, ούτε ppos, ούτε DELETE', async () => {
  const now = Date.now();
  const x = mk({ uid: 'B', watch: {}, askAnswer: false, pos: { lat: 34.7, lon: 33.0, t: now }, ls: { [KM]: { by: { A: { code: 'AAAA2222', at: 1 } }, last: 'A', asked: {} } } });
  assert.equal(x.B.garmin.code(), null); assert.equal(x.G.state(), 'none'); assert.equal(x.G.foreign(), true); assert.equal(x.G.needTake(), true);
  await x.G.boot(); await settle(); x.B.watchPpos(); await settle();
  assert.deepEqual(x.st.links, [], 'κανένας κωδικός δεν στάλθηκε στο ρολόι');
  assert.ok(!x.st.rest.some(r => /records/.test(r[0])), 'η θέση του κινητού δεν γράφεται «για το ρολόι»');
  assert.ok(!x.st.rest.some(r => r[1] === 'DELETE'), 'ο ξένος κωδικός δεν σβήνεται στον server');
  assert.equal(x.store[KM].by.A.code, 'AAAA2222', 'ούτε τοπικά');
});

test('ο Α γυρίζει και βρίσκει τον κωδικό του, και αφού ο Β έφτιαξε δικό του· ο καθένας βλέπει μόνο τον δικό του', async () => {
  const x = mk({ uid: 'B', watch: {}, askAnswer: true, ls: { [KM]: { by: { A: { code: 'AAAA2222', at: 1 } }, last: 'A', asked: {} } } });
  await x.G.boot(); await settle();   /* ερώτηση μία φορά → «Ναι» → νέος κωδικός του Β, στέλνεται */
  assert.equal(x.st.asks.length, 1); assert.match(x.st.asks[0], /άλλον λογαριασμό/);
  const cb = x.B.garmin.code(); assert.ok(cb && cb !== 'AAAA2222'); assert.deepEqual(x.st.links, [cb]);
  assert.equal(x.store[KM].last, 'B'); assert.equal(x.store[KM].by.A.code, 'AAAA2222');
  assert.ok(x.st.rest.some(r => r[1] === 'POST' && /watch_links/.test(r[0])));
  x.st.uid = 'A'; assert.equal(x.B.garmin.code(), 'AAAA2222'); assert.equal(x.G.needTake(), true, 'το ρολόι το έχει τώρα ο Β: ο Α δεν το παίρνει πίσω χωρίς επιβεβαίωση');
  x.st.links.length = 0; await x.G.boot(); await settle(); assert.deepEqual(x.st.links, [], 'ο κωδικός του Α δεν ξαναστέλνεται μόνος του');
  x.st.uid = 'B'; assert.equal(x.B.garmin.code(), cb); await x.G.boot(); await settle(); assert.deepEqual(x.st.links, [cb], 'ο Β (τελευταίος) ξαναστέλνει κανονικά');
});

test('παλιά εγγραφή χωρίς uid: δική μου → δένεται και στέλνεται· δεν ρωτά τίποτα', async () => {
  const x = mk({ uid: 'A', watch: {}, rest: ownRow('A'), ls: { [K]: { code: 'OLD23456', at: 5 } } });
  assert.equal(x.G.state(), 'check'); assert.equal(x.B.garmin.code(), null, 'πριν από τον έλεγχο δεν δίνεται');
  assert.equal(await x.G.boot(), 'own'); await settle();
  assert.equal(x.B.garmin.code(), 'OLD23456'); assert.deepEqual(x.st.links, ['OLD23456']); assert.equal(x.store[K], null); assert.equal(x.store[KM].by.A.at, 5);
  assert.match(x.st.rest[0][0], /watch_links\?code=eq\.OLD23456&select=user_id&limit=1/); assert.equal(x.st.asks.length, 0);
});

test('παλιά εγγραφή: 200 με άδεια λίστα ή άλλο user_id → ξένη, μένει στο κινητό αδρανής· ο πραγματικός κάτοχος τη βρίσκει μετά', async () => {
  for (const rest of [emptyRow, ownRow('Z')]) {
    const x = mk({ uid: 'B', watch: {}, askAnswer: false, rest, ls: { [K]: { code: 'OLD23456', at: 5 } } });
    assert.equal(await x.G.boot(), 'none'); await settle();
    assert.equal(x.B.garmin.code(), null); assert.equal(x.G.foreign(), true); assert.deepEqual(x.st.links, []);
    assert.equal(x.store[K].code, 'OLD23456'); assert.deepEqual(x.store[K].no, { B: 1 });
    assert.equal(x.st.asks.length, 1, 'ρωτά μία φορά');
  }
  const y = mk({ uid: 'B', watch: {}, askAnswer: false, rest: (p, o, st) => (st.uid === 'A' ? ownRow('A')() : emptyRow()), ls: { [K]: { code: 'OLD23456', at: 5 } } });
  await y.G.boot(); await settle(); y.st.uid = 'A'; assert.equal(y.G.state(), 'check');
  assert.equal(await y.G.check(), 'own'); assert.equal(y.B.garmin.code(), 'OLD23456');
});

test('παλιά εγγραφή: 401 / 5xx / σφάλμα δικτύου / απάντηση που δεν είναι λίστα = άγνωστο: τίποτα δεν γράφεται, δεν στέλνεται, ξαναδοκιμάζει', async () => {
  const cases = [() => Promise.reject(new Error('HTTP 401')), () => Promise.reject(new Error('Failed to fetch')), () => Promise.resolve({ ok: false, status: 500 }),
    () => Promise.resolve({ ok: true, json: () => Promise.resolve({ message: 'x' }) }), () => { throw new Error('sync throw'); }];
  for (const rest of cases) {
    const x = mk({ uid: 'A', watch: {}, rest, ls: { [K]: { code: 'OLD23456', at: 5 } } });
    const n0 = x.st.timers.length;
    assert.equal(await x.G.boot(), 'check'); await settle();
    assert.equal(x.B.garmin.code(), null); assert.deepEqual(x.st.links, []); assert.deepEqual(x.store[K], { code: 'OLD23456', at: 5 }); assert.equal(x.store[KM], undefined);
    assert.equal(x.st.asks.length, 0, 'στο άγνωστο δεν ρωτά'); assert.ok(x.st.timers.length > n0, 'νέα προσπάθεια προγραμματίστηκε');
    assert.ok(x.st.timers[x.st.timers.length - 1].ms >= 15000);
  }
});

test('αλλαγή λογαριασμού στη μέση του ελέγχου: η απάντηση για τον Α δεν δένει τίποτα στον Β', async () => {
  let release; const gate = new Promise(r => { release = r; });
  const x = mk({ uid: 'A', watch: {}, rest: () => gate.then(() => ({ ok: true, json: () => Promise.resolve([{ user_id: 'A' }]) })), ls: { [K]: { code: 'OLD23456', at: 5 } } });
  const p = x.G.check(); x.st.uid = 'B'; release(); await p; await settle();
  assert.deepEqual(x.store[K], { code: 'OLD23456', at: 5 }); assert.equal(x.store[KM], undefined); assert.equal(x.B.garmin.code(), null); assert.deepEqual(x.st.links, []);
});

test('αλλαγή λογαριασμού ενώ φτιάχνεται κωδικός: δεν γράφεται και δεν στέλνεται', async () => {
  let release; const gate = new Promise(r => { release = r; });
  const x = mk({ uid: 'B', watch: {}, askAnswer: true, rest: (p, o) => (o && o.method === 'POST' ? gate.then(() => ({ ok: true })) : emptyRow()), ls: { [KM]: { by: { A: { code: 'AAAA2222', at: 1 } }, last: 'A', asked: {} } } });
  await x.G.boot(); await settle(); assert.equal(x.st.asks.length, 1);
  x.st.uid = 'A'; release(); await settle();
  assert.equal(x.store[KM].by.B, undefined); assert.deepEqual(x.st.links, []); assert.equal(x.store[KM].last, 'A');
});

test('ερώτηση μία φορά ανά λογαριασμό· «Όχι τώρα» δεν φτιάχνει κωδικό· μόνο ρολόι (χωρίς ξένο κωδικό) → ουδέτερη ερώτηση', async () => {
  const x = mk({ uid: 'B', watch: {}, askAnswer: false, ls: { [KM]: { by: { A: { code: 'AAAA2222', at: 1 } }, last: 'A', asked: {} } } });
  await x.G.boot(); await settle(); await x.G.boot(); await settle();
  assert.equal(x.st.asks.length, 1); assert.equal(x.B.garmin.code(), null); assert.ok(!x.st.rest.some(r => r[1] === 'POST'));
  const y = mk({ uid: 'C', watch: { app: 1 }, askAnswer: true });
  await y.G.boot(); await settle();
  assert.equal(y.st.asks.length, 1); assert.match(y.st.asks[0], /Βρέθηκε ρολόι με το Alkyon/); assert.doesNotMatch(y.st.asks[0], /άλλον λογαριασμό/);
  assert.ok(y.B.garmin.code()); assert.deepEqual(y.st.links, [y.B.garmin.code()]);
  const z = mk({ uid: 'C', watch: { app: 0 } }); await z.G.boot(); await settle(); assert.equal(z.st.asks.length, 0, 'χωρίς ρολόι με την εφαρμογή και χωρίς ξένο κωδικό: καμία ερώτηση');
  const w = mk({ uid: 'C' }); await w.G.boot(); await settle(); assert.equal(w.st.asks.length, 0, 'web χωρίς ρολόι: καμία ερώτηση');
});

test('χωρίς λογαριασμό: κανένας κωδικός, καμία αποστολή, καμία ερώτηση· η αλλαγή λογαριασμού ξανατρέχει τον έλεγχο', async () => {
  const x = mk({ uid: '', watch: {}, ls: { [KM]: { by: { A: { code: 'AAAA2222', at: 1 } }, last: 'A', asked: {} } } });
  assert.equal(x.G.state(), 'out'); assert.equal(x.B.garmin.code(), null); await x.G.boot(); await settle();
  assert.deepEqual(x.st.links, []); assert.equal(x.st.asks.length, 0);
  const n0 = x.st.timers.length; x.st.uid = 'A'; x.B.emit('store', 'alkyon-sess'); assert.equal(x.st.timers.length, n0 + 1);
  x.st.timers[x.st.timers.length - 1].f(); await settle(); assert.deepEqual(x.st.links, ['AAAA2222'], 'ο Α ξαναμπήκε και ήταν ο τελευταίος: ο κωδικός του ξαναστέλνεται');
  x.B.emit('store', 'alkyon-bites'); assert.equal(x.st.timers.length, n0 + 1, 'άλλες αλλαγές του store δεν ξαναξεκινούν τον έλεγχο');
});

test('παλιά εγγραφή ΜΕ uid (π.χ. από tests): δική μου → μεταφέρεται· άλλου → ξένη χωρίς ερώτηση στον server', async () => {
  const x = mk({ uid: 'u', watch: {}, ls: { [K]: { code: 'ABCD2345', at: 9, uid: 'u' } } });
  assert.equal(x.B.garmin.code(), 'ABCD2345'); assert.equal(x.store[K], null); assert.equal(x.store[KM].last, 'u');
  const y = mk({ uid: 'v', watch: {}, askAnswer: false, ls: { [K]: { code: 'ABCD2345', at: 9, uid: 'u' } } });
  assert.equal(y.G.state(), 'none'); assert.equal(y.G.foreign(), true); await y.G.boot(); await settle();
  assert.ok(!y.st.rest.some(r => /select=user_id/.test(r[0]))); assert.equal(y.store[K].code, 'ABCD2345');
});

test('πηγή: η οθόνη διαβάζει μόνο μέσω own(), ο ξένος κωδικός δεν σβήνεται, η αποστολή περνά από επιβεβαίωση', () => {
  assert.doesNotMatch(SRC, /var st=ls\.get\(K,null\)/); assert.match(SRC, /function paint\(err\)\{ var st=own\(\), ws=wstate\(\);/);
  assert.equal((SRC.match(/ls\.set\(K,/g) || []).length, 3, 'το K γράφεται μόνο στη μεταφορά / στο «όχι δικός μου»');
  assert.doesNotMatch(SRC, /ls\.set\(K,\{code:code,at:Date\.now\(\)\}\)/);
  assert.match(SRC, /function sendNow\(code\)\{ return takeOk\(\)\.then\(/);
  assert.match(SRC, /if\(st&&st\.code&&W\(\)\)\{ if\(!hold\) push\(st\.code\);/);
  assert.match(SRC, /if\(ws==='check'\)\{[^\n]*\n[^\n]*class:'note gmchk'/);
  assert.match(SRC, /B\.garmin=\{sheet:sheet,code:function\(\)\{ var s=own\(\); return s&&s\.code; \}\};/);
  for (const t of ['Ελέγχω τη σύνδεση του ρολογιού…', 'Checking the watch link…', 'Not now', 'Όχι τώρα', 'Your watch may be saving catches to another account.']) assert.ok(SRC.includes(t), t);
});

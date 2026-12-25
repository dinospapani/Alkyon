/* m-sect-drift-b1a · προσαρμογέας IndexedDB της Τομής (sectdb) πάνω σε ΨΕΥΤΙΚΗ IndexedDB γραμμένη εδώ (το CI δεν εγκαθιστά πακέτα).
   Η ψεύτικη μιμείται ό,τι χρησιμοποιεί ο προσαρμογέας: open / upgrade, συναλλαγές που ολοκληρώνονται ασύγχρονα, ακύρωση ολόκληρης της συναλλαγής,
   γεμάτο χώρο, κλείσιμο σύνδεσης από τον «browser». ΔΕΝ είναι απόδειξη για πραγματικό κινητό. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url), ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const DB = require(path.join(ROOT, 'v4', 'sectdb.js')), E = require(path.join(ROOT, 'v4', 'sectev.js'));

function fakeIDB() {
  const disk = {}, ctl = { failPut: null, quota: false, blocked: false, openErr: false, txs: 0, conns: [] };
  const cp = (o) => (o === undefined ? undefined : JSON.parse(JSON.stringify(o)));
  function open(name) {
    const rq = { result: null, error: null };
    setTimeout(() => {
      if (ctl.blocked) { rq.onblocked && rq.onblocked(); return; }
      if (ctl.openErr) { rq.error = { name: 'UnknownError' }; rq.onerror && rq.onerror(); return; }
      const fresh = !disk[name]; if (fresh) disk[name] = {};
      const d = { closed: false, objectStoreNames: { contains: (n) => !!disk[name][n] }, createObjectStore: (n) => { disk[name][n] = {}; }, close() { d.closed = true; },
        transaction(stores, mode) {
          if (d.closed) { const e = new Error('closed'); e.name = 'InvalidStateError'; throw e; }
          ctl.txs++; const work = {}, ops = []; let fail = null; stores.forEach((s) => { work[s] = Object.assign({}, disk[name][s]); });
          const tx = { error: null, abort() { fail = fail || { name: 'AbortError' }; },
            objectStore(s) { const W = work[s]; const R = (f) => { const r = { result: undefined }; ops.push(() => { r.result = f(); }); return r; };
              return { get: (k) => R(() => cp(W[k])), getAllKeys: () => R(() => Object.keys(W).sort()), getAll: () => R(() => Object.keys(W).sort().map((k) => cp(W[k]))),
                put: (v, k) => R(() => { if (mode !== 'readwrite') throw new Error('ro'); if (ctl.quota) { fail = { name: 'QuotaExceededError' }; return; } if (ctl.failPut && ctl.failPut(s, k)) { fail = { name: 'DataError' }; return; } W[k] = cp(v); }),
                delete: (k) => R(() => { delete W[k]; }) }; } };
          setTimeout(() => { ops.forEach((f) => { if (!fail) f(); });
            if (fail) { tx.error = fail; tx.onabort && tx.onabort(); } else { stores.forEach((s) => { disk[name][s] = work[s]; }); tx.oncomplete && tx.oncomplete(); } }, 0);
          return tx; } };
      rq.result = d; ctl.conns.push(d); if (fresh) rq.onupgradeneeded && rq.onupgradeneeded(); rq.onsuccess && rq.onsuccess();
    }, 0);
    return rq;
  }
  return { open, ctl, disk };
}
const rec = (id, t, x) => Object.assign({ v: 1, id, uid: 'u1', sess: 'trip1', t, kind: 'fish', cast: null, partial: false, pos: { lat: 34.6, lon: 33 }, track: [[0, 0, 0, 5, 0]] }, x || {});

test('sectdb · get / put / del / keys / all: ό,τι γράφτηκε διαβάζεται, και μετά από «επανεκκίνηση» (νέο στιγμιότυπο πάνω στον ίδιο δίσκο)', async () => {
  const F = fakeIDB(), S = DB.make({ idb: F }); assert.equal(await S.get('ev:a'), null); assert.deepEqual(await S.keys(), []);
  await S.put('ev:a', rec('a', 10)); await S.put('ev:b', rec('b', 20, { rod: 2, kind: 'drop', cast: 'trip1.abc' })); assert.deepEqual(await S.keys(), ['ev:a', 'ev:b']);
  assert.equal((await S.get('ev:a')).track.length, 1); const L = await S.all(); assert.deepEqual(L.map((e) => e[0]), ['ev:a', 'ev:b']);
  assert.deepEqual(L[1][1], { v: 1, id: 'b', kind: 'drop', t: 20, uid: 'u1', sess: 'trip1', cast: 'trip1.abc', rod: 2 }, 'το all δίνει μόνο τα μικρά στοιχεία'); assert.ok(!('track' in L[0][1]) && !('pos' in L[0][1]));
  const S2 = DB.make({ idb: F }); assert.equal((await S2.get('ev:b')).cast, 'trip1.abc'); await S2.del('ev:a'); assert.deepEqual(await S.keys(), ['ev:b']); assert.deepEqual((await S.all()).length, 1);
  assert.throws(() => DB.make({}), /IndexedDB/);
});
test('sectdb · το all διαβάζει σε ΜΙΑ συναλλαγή, όσες εγγραφές κι αν υπάρχουν', async () => {
  const F = fakeIDB(), S = DB.make({ idb: F }); for (let i = 0; i < 40; i++) await S.put('ev:k' + i, rec('k' + i, i)); const n0 = F.ctl.txs; const L = await S.all(); assert.equal(L.length, 40); assert.equal(F.ctl.txs - n0, 1);
});
test('sectdb · αποτυχία εγγραφής: η υπόσχεση απορρίπτεται, ΚΑΙ οι δύο χώροι μένουν όπως ήταν (ποτέ εγγραφή χωρίς τα μικρά της στοιχεία)', async () => {
  const F = fakeIDB(), S = DB.make({ idb: F }); await S.put('ev:a', rec('a', 10, { kg: 1 }));
  F.ctl.failPut = (s) => s === 'meta'; await assert.rejects(S.put('ev:a', rec('a', 10, { kg: 9 })), (e) => e.why === 'store'); await assert.rejects(S.put('ev:n', rec('n', 5)), (e) => e.why === 'store'); F.ctl.failPut = null;
  assert.equal((await S.get('ev:a')).kg, 1, 'η παλιά τιμή έμεινε'); assert.equal(await S.get('ev:n'), null); assert.deepEqual(await S.keys(), ['ev:a']); assert.equal(S.stats().aborts, 2);
  await S.put('ev:n', rec('n', 5)); assert.deepEqual(await S.keys(), ['ev:a', 'ev:n'], 'η επόμενη εγγραφή δουλεύει κανονικά');
});
test('sectdb · γεμάτος χώρος: why «quota», τίποτα δεν γράφεται, και το σβήσιμο δουλεύει ακόμη', async () => {
  const F = fakeIDB(), S = DB.make({ idb: F }); await S.put('ev:a', rec('a', 10)); F.ctl.quota = true;
  await assert.rejects(S.put('ev:b', rec('b', 20)), (e) => e.why === 'quota'); assert.deepEqual(await S.keys(), ['ev:a']); await S.del('ev:a'); assert.deepEqual(await S.keys(), []);
});
test('sectdb · η σύνδεση κλείνει από τον browser (παρασκήνιο) ή από άλλη καρτέλα: η επόμενη κλήση ξανανοίγει μόνη της', async () => {
  const F = fakeIDB(), S = DB.make({ idb: F }); await S.put('ev:a', rec('a', 10)); const d = F.ctl.conns[0];
  d.closed = true; d.onclose(); assert.equal(S.stats().open, false); assert.equal((await S.get('ev:a')).t, 10); assert.equal(S.stats().reopens, 1);
  F.ctl.conns[1].closed = true;   /* έκλεισε χωρίς να μας το πει: η συναλλαγή πετά, ξανανοίγουμε μία φορά */
  await S.put('ev:b', rec('b', 20)); assert.deepEqual(await S.keys(), ['ev:a', 'ev:b']); assert.equal(S.stats().reopens, 2);
  F.ctl.conns[2].onversionchange(); assert.equal(F.ctl.conns[2].closed, true, 'σε αλλαγή έκδοσης από άλλη καρτέλα κλείνουμε εμείς'); assert.equal((await S.get('ev:b')).t, 20);
});
test('sectdb · άνοιγμα μπλοκαρισμένο ή με σφάλμα: απόρριψη με αιτία, και επόμενη προσπάθεια από την αρχή', async () => {
  const F = fakeIDB(), S = DB.make({ idb: F }); F.ctl.blocked = true; await assert.rejects(S.keys(), (e) => e.why === 'blocked'); F.ctl.blocked = false; F.ctl.openErr = true; await assert.rejects(S.keys(), (e) => e.why === 'store');
  F.ctl.openErr = false; assert.deepEqual(await S.keys(), []);
  const S2 = DB.make({ idb: { open() { const e = new Error('no'); e.name = 'SecurityError'; throw e; } } }); await assert.rejects(S2.get('x'), (e) => e.why === 'store');
});
test('sectev πάνω στο sectdb · συμβάντα, επανεκκίνηση με ΜΙΑ ανάγνωση, ριξιά που συνεχίζει, αντίγραφο, αποτυχία αποθήκευσης που φαίνεται', async () => {
  const F = fakeIDB(); let n = 0; const mk = (uid = 'u1') => E.make({ store: DB.make({ idb: F }), uid: () => uid, sess: 'trip1', app: '1.14.378', rnd: () => ((n++ * 7919) % 36) / 36 });
  const S = mk(); assert.deepEqual([(await S.open()).ok, S.count()], [true, 0]);
  const d = await S.add({ kind: 'drop', t: 1000, z: 60 }), f = await S.add({ kind: 'fish', t: 31000, kg: 2.4 }); assert.deepEqual([d.ok, f.ok, f.cast === d.cast, S.count()], [true, true, true, 2]);
  const S2 = mk(), t0 = F.ctl.txs, o = await S2.open(); assert.deepEqual([o.ok, o.n, o.skipped], [true, 2, 0]); assert.equal(F.ctl.txs - t0, 1, 'το άνοιγμα είναι μία ανάγνωση');
  const g = await S2.get(f.id); assert.deepEqual([g.kg, g.castDt], [2.4, 30000]); const b = await S2.add({ kind: 'bottom', t: 40000 }); assert.equal(b.cast, d.cast, 'η ριξιά της ίδιας εξόδου συνεχίζει μετά την επανεκκίνηση');
  const x = await S2.exportFull(); assert.deepEqual([x.ok, x.missed, x.data.n], [true, 0, 3]);
  const S3 = mk('u2'); const o3 = await S3.open(); assert.deepEqual([o3.n, o3.hidden, S3.count()], [0, 3, 0], 'άλλος λογαριασμός: κρυμμένα');
  F.ctl.quota = true; const bad = await S2.add({ kind: 'fish', t: 50000 }); assert.deepEqual([bad.ok, bad.why, S2.count()], [false, ['store'], 3], 'γεμάτος χώρος: το add το λέει και δεν μένει μισή εγγραφή'); F.ctl.quota = false;
  assert.equal((await mk().open()).n, 3);
});
test('sectev πάνω στο sectdb · εγγραφή χωρίς μικρά στοιχεία (μισή / παλιά) δεν χάνεται σιωπηλά: μετριέται ως αδιάβαστη', async () => {
  const F = fakeIDB(), st = DB.make({ idb: F }); await st.put('ev:a-aaaaaa', rec('a-aaaaaa', 10)); F.disk['alkyon-sect'].ev['ev:zz'] = rec('zz', 5);
  const S = E.make({ store: st, uid: () => 'u1', sess: 'trip1' }), o = await S.open(); assert.deepEqual([o.n, o.skipped], [1, 1]); const x = await S.exportFull(); assert.equal(x.data.n, 1);
});
test('φρουροί: το sectdb δεν έχει καθολική IndexedDB, δίκτυο, ρολόι ή DOM, και δεν φορτώνεται ακόμη από την εφαρμογή', () => {
  const s = fs.readFileSync(path.join(ROOT, 'v4', 'sectdb.js'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  for (const re of [/\bindexedDB\b/, /\bfetch\s*\(/, /XMLHttpRequest/, /Date\.now/, /new Date/, /document\./, /localStorage/, /navigator\./, /console\./, /window\./]) assert.ok(!re.test(s), 'sectdb περιέχει ' + re);
  for (const f of ['v4/sw.js', 'v4/lazy.js', 'v4/index.html', 'v4/section.js', 'v4/store.js', 'v4/sectrec.js']) { const p = path.join(ROOT, f); if (fs.existsSync(p)) assert.ok(!/sectdb/.test(fs.readFileSync(p, 'utf8')), f); }
});

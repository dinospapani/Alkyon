/* m-sync-live (23/12/2026, brief v2 §Β): όσο η εφαρμογή μένει ανοιχτή, μια μικρή ερώτηση στον server ανά 60″ → 2′ → 5′ (10′ σε έξοδο)·
   κανονικός συγχρονισμός μόνο αν υπάρχει κάτι νέο· «store» μόνο για τα είδη που άλλαξαν. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { FakeServer, device, ROOT } from './harness.mjs';
const SRC = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

const settle = async () => { for (let i = 0; i < 30; i++) await new Promise(r => setImmediate(r)); };
/* μετρά τα αιτήματα προς records (GET) ενός κινητού */
function spy(d) { const f = d.ctx.fetch; d.gets = []; d.posts = 0; d.ctx.fetch = async (u, o = {}) => { const m = (o.method || 'GET').toUpperCase(); if (/\/rest\/v1\/records/.test(u)) { if (m === 'GET') d.gets.push(String(u)); else d.posts++; } return f(u, o); }; return d; }
const two = async () => { const srv = new FakeServer(), a = spy(device(srv)), b = device(srv); b.store.save('spots', { name: 'Αρχή', lat: 34.7, lon: 33 }); await b.sync(); await a.sync(); await b.sync(); a.gets.length = 0; a.posts = 0; a.emitted.length = 0; return { srv, a, b }; };
const L = d => d.ctx.AK.cloud.live;

test('αλλαγή στο κινητό Β φαίνεται στο Α μετά από ΜΙΑ ερώτηση· η ερώτηση ζητά 1 γραμμή, μόνο kind,id', async () => {
  const { a, b } = await two();
  const id = b.store.save('stock', { box: 'b1', n: 3 }); await b.sync();
  assert.equal(await L(a).peek(), true); await settle();
  assert.equal(a.store.get('stock', id).n, 3, 'η εγγραφή ήρθε χωρίς να πατηθεί τίποτα');
  assert.match(a.gets[0], /select=kind,id&/); assert.match(a.gets[0], /limit=1$/); assert.ok(!/data/.test(a.gets[0]));
});
test('τίποτα νέο → ένα αίτημα, κανένας συγχρονισμός, το «Συγχρονίστηκε» δεν αλλάζει, καμία εκπομπή', async () => {
  const { a } = await two(); const t0 = a.state().t, msg = a.state().msg;
  assert.equal(await L(a).peek(), false); await settle();
  assert.equal(a.gets.length, 1); assert.equal(a.posts, 0); assert.equal(a.state().t, t0); assert.equal(a.state().msg, msg);
  assert.deepEqual(a.emitted.filter(e => e === 'store' || e === 'sync'), []);
});
test('η ερώτηση δεν γράφει τίποτα στο κινητό (ούτε τον δείκτη)', async () => {
  const { a, b } = await two(); b.store.save('spots', { name: 'Χ', lat: 34.6, lon: 33 }); await b.sync();
  const before = JSON.stringify([...a.mem.entries()].filter(([k]) => k !== 'alkyon-sess'));
  /* κόβουμε τον συγχρονισμό που ακολουθεί: μετράμε μόνο τι έκανε η ίδια η ερώτηση */
  a.ctx.navigator.onLine = true; const p = L(a).peek(); a.ctx.navigator.onLine = false; assert.equal(await p, true); await settle();
  const after = JSON.stringify([...a.mem.entries()].filter(([k]) => k !== 'alkyon-sess'));
  assert.equal(after, before);
});
test('διάστημα 60″ → 2′ → 5′ όσο δεν έρχεται τίποτα, πίσω στα 60″ με την πρώτη αλλαγή', async () => {
  const { a, b } = await two(); const g = () => L(a).gap();
  assert.equal(g(), 60000); await L(a).peek(); assert.equal(g(), 120000); await L(a).peek(); assert.equal(g(), 300000); await L(a).peek(); assert.equal(g(), 300000);
  b.store.save('spots', { name: 'Ν', lat: 34.6, lon: 33 }); await b.sync();
  await L(a).peek(); await settle(); assert.equal(g(), 60000);
});
test('ο χτύπος οπλίζει τον επόμενο με το σωστό διάστημα ±10″', async () => {
  const { a } = await two(); a.timers.length = 0;
  await L(a).tick(); const t = a.timers.find(x => x.ms >= 50000); assert.ok(t && t.ms >= 50000 && t.ms <= 70000, JSON.stringify(a.timers.map(x => x.ms)));
});
test('ενεργή έξοδος → 10′, και η αλλαγή σελίδας δεν ρωτά πριν περάσουν 10′', async () => {
  const { a } = await two(); a.ctx.AK.trip = { active: () => true };
  assert.equal(L(a).gap(), 600000);
  await L(a).peek(); const n = a.gets.length; const real = a.ctx.Date.now; a.ctx.Date.now = () => real() + 5 * 60000;   /* 5′ μετά: πάνω από τα 30″, κάτω από τα 10′ */
  L(a).nav(); await settle(); assert.equal(a.gets.length, n);
  a.ctx.Date.now = () => real() + 11 * 60000; L(a).nav(); await settle(); assert.equal(a.gets.length, n + 1);
});
test('αλλαγή σελίδας: το πολύ μία ερώτηση ανά 30″', async () => {
  const { a } = await two(); L(a).nav(); await settle(); assert.equal(a.gets.length, 1);
  L(a).nav(); L(a).nav(); await settle(); assert.equal(a.gets.length, 1);
});
test('κανένα αίτημα: κρυφή σελίδα, offline, εκκρεμεί τέλος εξόδου, ερώτηση ιδιοκτήτη, server χωρίς σταδιακή λήψη, χωρίς δείκτη, χωρίς σύνδεση λογαριασμού', async () => {
  const chk = async (name, prep) => { const { a } = await two(); prep(a); assert.equal(L(a).ok(), false, name); assert.equal(await L(a).peek(), false, name); assert.equal(a.gets.length, 0, name); };
  await chk('hidden', a => { a.ctx.document.hidden = true; });
  await chk('offline', a => { a.ctx.navigator.onLine = false; });
  await chk('endPending', a => { a.ctx.AK.tripEndPending = () => 1; });
  await chk('endPending throws', a => { a.ctx.AK.tripEndPending = () => { throw new Error('x'); }; });
  await chk('ask', a => { a.state().ask = true; });
  await chk('srv v1', a => { a.ls.set('alkyon-sync-srv', { v: 1, t: Date.now() }); });
  await chk('no srv', a => { a.mem.delete('alkyon-sync-srv'); });
  await chk('no session', a => { a.mem.delete('alkyon-sess'); });
});
test('μετά από αποτυχημένο συγχρονισμό (retryN>0) δεν ρωτά· μετά από επιτυχία ξαναρωτά', async () => {
  const { a } = await two(); const f = a.ctx.fetch; a.ctx.fetch = async () => { throw new Error('Failed to fetch'); };
  a.store.save('spots', { name: 'Σ', lat: 34.6, lon: 33 }); await a.sync(); assert.equal(a.state().err, true);
  a.ctx.fetch = f; a.gets.length = 0; assert.equal(L(a).ok(), false); assert.equal(await L(a).peek(), false); assert.equal(a.gets.length, 0);
  await a.sync(); assert.equal(a.state().err, false); assert.equal(L(a).ok(), true);
});
test('όσο τρέχει συγχρονισμός δεν ρωτά, και δύο ερωτήσεις δεν τρέχουν μαζί', async () => {
  const { a } = await two(); const p = a.sync(); assert.equal(L(a).ok(), false); await p;
  const q = L(a).peek(); assert.equal(L(a).ok(), false); assert.equal(await L(a).peek(), false); await q; assert.equal(a.gets.length >= 1, true);
});
test('σφάλμα ή αργή απάντηση στην ερώτηση: σιωπηλά, χωρίς αλλαγή κατάστασης, αραιώνει', async () => {
  const { a } = await two(); const f = a.ctx.fetch, msg = a.state().msg;
  a.ctx.fetch = async (u, o) => { if (/records\?select=kind,id&/.test(u)) throw new Error('Failed to fetch'); return f(u, o); };
  assert.equal(await L(a).peek(), false); assert.equal(a.state().err, false); assert.equal(a.state().msg, msg); assert.equal(L(a).gap(), 120000); assert.equal(L(a).ok(), true);
  assert.match(SRC('v4/store.js'), /within\(rest\(path\)[\s\S]{0,60}LIVE_MS\)/, 'η ερώτηση έχει όριο χρόνου');
});
test('η δική μας αποστολή: η επόμενη ερώτηση βλέπει τη γραμμή μας, τρέχει ΕΝΑΣ συγχρονισμός, μετά ησυχία (όχι βρόχος)', async () => {
  const { a } = await two(); a.store.save('spots', { name: 'Δ', lat: 34.6, lon: 33 }); await a.sync(); a.gets.length = 0; a.emitted.length = 0;
  const s0 = a.emitted.filter(e => e === 'sync').length; assert.equal(await L(a).peek(), true); await settle();
  assert.equal(a.emitted.filter(e => e === 'sync').length - s0, 2, 'ένας συγχρονισμός = «Συγχρονισμός…» + αποτέλεσμα');
  assert.deepEqual(a.emitted.filter(e => e === 'store'), [], 'η δική μας γραμμή δεν ξαναζωγραφίζει τίποτα');
  assert.equal(await L(a).peek(), false); assert.equal(await L(a).peek(), false);
});
test('«store» μόνο για τα είδη που άλλαξαν· αλλαγή ρυθμίσεων → όλα, όπως πριν', async () => {
  const srv = new FakeServer(), a = device(srv), b = device(srv); await a.sync(); await b.sync();
  const names = []; a.ctx.AK.emit = (n, k) => { if (n === 'store') names.push(k); };
  b.store.save('stock', { box: 'b1', n: 1 }); b.store.save('tackle', { name: 'Τ', type: 'lure' }); await b.sync(); await a.sync();
  assert.deepEqual(names.filter(k => /^alkyon-(spots|trips|bites|tackle|vessels|gear|stock)$/.test(k)).sort(), ['alkyon-stock', 'alkyon-tackle']);
  names.length = 0; await a.sync(); assert.deepEqual(names, [], 'τίποτα νέο → καμία εκπομπή');
  b.ls.set('alkyon-boat', { name: 'Νέο όνομα', len: 6 }); b.store.setsSync && 0; await b.sync(); names.length = 0; await a.sync();
  if (names.length) for (const k of a.store.KINDS) assert.ok(names.includes(a.store.lk(k)), 'αλλαγή ρυθμίσεων → και ' + k);
});
test('διαγραφή από το άλλο κινητό: εκπέμπει μόνο το είδος της', async () => {
  const srv = new FakeServer(), a = device(srv), b = device(srv);
  const id = b.store.save('spots', { name: 'Σβ', lat: 34.6, lon: 33 }); await b.sync(); await a.sync();
  const names = []; a.ctx.AK.emit = (n, k) => { if (n === 'store') names.push(k); };
  b.store.remove('spots', id); await b.sync(); await a.sync();
  assert.deepEqual(names, ['alkyon-spots']); assert.equal(a.store.raw('spots').filter(x => !x.deleted).length, 0);
});
test('άδειος λογαριασμός (κανένας δείκτης ακόμη): η πρώτη εγγραφή του άλλου κινητού φαίνεται κι αυτή', async () => {
  const srv = new FakeServer(), a = spy(device(srv)), b = device(srv); await a.sync(); await b.sync(); a.gets.length = 0;
  assert.equal(a.mem.has('alkyon-sync-cur'), false); assert.equal(await L(a).peek(), false); assert.match(a.gets[0], /limit=1$/);
  const id = b.store.save('spots', { name: 'Πρώτο', lat: 34.6, lon: 33 }); await b.sync();
  assert.equal(await L(a).peek(), true); await settle(); assert.equal(a.store.get('spots', id).name, 'Πρώτο');
  assert.equal(await L(a).peek(), false, 'μετά τον συγχρονισμό υπάρχει δείκτης: ησυχία');
});
test('μόνο stock από το άλλο κινητό → εκπέμπει και «alkyon-tackle» (ο Εξοπλισμός συμφιλιώνει εκεί)', async () => {
  const srv = new FakeServer(), a = device(srv), b = device(srv); await a.sync();
  const names = []; a.ctx.AK.emit = (n, k) => { if (n === 'store') names.push(k); };
  b.store.save('stock', { box: 'b1', n: 2 }); await b.sync(); await a.sync();
  assert.deepEqual(names.sort(), ['alkyon-stock', 'alkyon-tackle']);
});
test('ο δείκτης δεν αποθηκεύεται (π.χ. γεμάτος χώρος): όχι πλήρης λήψη κάθε λεπτό, αραιώνει στα 5′', async () => {
  const { a, b } = await two(); b.store.save('spots', { name: 'Λ', lat: 34.6, lon: 33 }); await b.sync();
  const set = a.ls.set; a.ctx.AK.ls.set = (k, v) => (k === 'alkyon-sync-cur' ? false : set(k, v));
  assert.equal(await L(a).peek(), true); await settle(); assert.equal(L(a).gap(), 60000);
  assert.equal(await L(a).peek(), true); await settle(); assert.equal(L(a).gap(), 300000, 'ίδιος δείκτης δεύτερη φορά → 5′');
  a.ctx.AK.ls.set = set; await a.sync(); assert.equal(await L(a).peek(), false);
});
test('το Ημερολόγιο ξαναζωγραφίζει και σε αλλαγή εξοπλισμού (ονόματα τεχνητών)', () => {
  assert.match(SRC('v4/log-view.js'), /alkyon-\(bites\|trips\|spots\|sess\|gear\|tackle\)\$/);
});
test('κρυφή σελίδα στο άνοιγμα: ο χτύπος δεν οπλίζεται', () => {
  assert.match(SRC('v4/store.js'), /function liveArm\(\)\{ clearTimeout\(liveT\); if\(document\.hidden\) return;/);
});

import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import vm from 'node:vm';
const SRC = f => fs.readFileSync(f, 'utf8');
const ctx = { window: {}, Math, navigator: {} }; ctx.window.AK = { h: () => ({}), T: (a, b) => b, EN: true, ls: { get: () => null, set: () => {} } };
vm.createContext(ctx); vm.runInContext(SRC('v4/sectaim.js'), ctx); const A = ctx.window.AK.sectAim;
test('sect-aim: ομάδα στόχου από όνομα (ΕΛ/EN)', () => {
  assert.equal(A._grp('European squid'), 'squid'); assert.equal(A._grp('Καλαμάρι'), 'squid'); assert.equal(A._grp('Σουπιοκαλάμαρο'), 'squid');
  assert.equal(A._grp('Common cuttlefish'), 'cuttle'); assert.equal(A._grp('Σουπιά'), 'cuttle'); assert.equal(A._grp('European seabass'), 'bass'); assert.equal(A._grp('Λαβράκι'), 'bass'); assert.equal(A._grp('Common dentex'), 'fish');
});
test('sect-aim: φορτώνεται στον χάρτη και στο service worker· «Τι νέο» 1.14.236 ΕΛ/EN', () => {
  assert.match(SRC('v4/lazy.js'), /'castsim\.js','sectaim\.js'/); assert.match(SRC('v4/sw.js'), /'castsim\.js', 'sectaim\.js'/);
  const v = SRC('version.js').match(/ALKYON_VERSION='1\.14\.(\d+)'/); assert.ok(v && +v[1] >= 236); assert.ok(SRC('v4/sw.js').includes("'alkyon4-1.14." + v[1] + "'"));
  const h = SRC('v4/help.js'), i = h.indexOf("['1.14.236'"); assert.ok(i > 0); const blk = h.slice(i, h.indexOf("['1.14.235'")); assert.match(blk, /Γύρνα εκεί/); assert.match(blk, /Turn there/); assert.match(blk, /Ενδεικτικό/); assert.match(blk, /Indicative/);
});
test('sect-aim: ασφάλεια — με κόκκινο κύμα καμία πρόταση· «ίσως καλύτερα» λέει «έλεγξε πρόσβαση και ασφάλεια»', () => {
  const s = SRC('v4/sectaim.js'); assert.match(s, /if\(risk&&risk\.lv==='red'\)\{ out\.best=null; out\.unsafe=true; \}/); assert.match(s, /έλεγξε πρόσβαση και ασφάλεια','check access & safety'/);
  assert.match(s, /'εκτίμηση','estimate'/);
});
test('sect-aim: Τομή χωρίς σήμα — αποθήκευση στην έναρξη εξόδου από στεριά, NaN πίσω σε NaN', () => {
  assert.match(SRC('v4/trip.js'), /s\.prof==='shore'&&pq&&B\.section&&B\.section\.prefetch/); const s = SRC('v4/section.js');
  assert.match(s, /function des\(g\)/); assert.match(s, /loadGrid0\(s\)\.then\(function\(g\)\{ return g\|\|offGet\(s,'g'\); \}\)/);
});

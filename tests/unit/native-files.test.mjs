/* native-files (5/12/2026, 1.14.134): αρχεία μέσα από τον WebView (Android και iPhone).
   - native.js: το αρχείο γράφεται στην cache σε κομμάτια (base64 ανά κομμάτι, πολλαπλάσιο του 3) και ανοίγει το μενού του συστήματος
   - B.saveFile (v4/core.js): μία συνάρτηση για κάθε «κατέβασμα» · 'shared' | 'cancel' | 'dl'
   - αντίγραφο, CSV, GPX/KML, εξοπλισμός, κάρτα: όλα από το B.saveFile· η κάρτα σε JPEG, φτιαγμένη μία φορά */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './harness.mjs';
const SRC = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

/* Ψεύτικο Capacitor: καταγράφει writeFile/appendFile/share, ώστε να ελεγχθεί η γραφή σε κομμάτια χωρίς κινητό */
function loadNative({ cancel = false } = {}) {
  const files = {}, calls = [];
  const FS = {
    writeFile: async o => { calls.push(['write', o.path, o.data.length]); files[o.path] = Buffer.from(o.data, 'base64'); return { uri: 'file:///cache/' + o.path }; },
    appendFile: async o => { calls.push(['append', o.path, o.data.length]); files[o.path] = Buffer.concat([files[o.path], Buffer.from(o.data, 'base64')]); },
    getUri: async o => ({ uri: 'file:///cache/' + o.path }),
    readdir: async () => ({ files: [{ name: 'old.json', type: 'file', mtime: Date.now() - 2 * 3600000 }, { name: 'new.json', type: 'file', mtime: Date.now() - 60000 },
      { name: String(Date.now() - 2 * 3600000), type: 'directory', mtime: Date.now() - 2 * 3600000 }, { name: String(Date.now() - 60000), type: 'directory', mtime: Date.now() - 60000 }, { name: 'keep', type: 'directory', mtime: 1 }] }),
    rmdir: async o => { calls.push(['rmdir', o.path, !!o.recursive]); },
    deleteFile: async o => { calls.push(['delete', o.path]); },
  };
  const Share = { share: async o => { calls.push(['share', o]); if (cancel) throw new Error('Share canceled'); return {}; } };
  const plugins = { Filesystem: FS, Share };
  class FileReader { readAsDataURL(b) { b.arrayBuffer().then(ab => { this.result = 'data:x;base64,' + Buffer.from(ab).toString('base64'); this.onload(); }); } }
  const navigator = {}, window = {
    Capacitor: { isNativePlatform: () => true, getPlatform: () => 'android', registerPlugin: n => plugins[n] || {} },
  };
  const document = { documentElement: { classList: { add() {} } }, addEventListener() {} };
  const location = { origin: 'https://localhost', href: 'https://localhost/v4/index.html' };
  /* μόνο το κομμάτι της κοινοποίησης: από την αρχή ως το τέλος του μπλοκ if(ShareP&&FS){…} */
  const src = SRC('native.js'), a = src.indexOf("var ShareP=reg('Share')"), b = src.indexOf('window.AKN._writeChunked=writeChunked;');
  assert.ok(a > 0 && b > a, 'native.js: share block found');
  const code = "'use strict';var C=window.Capacitor;var reg=function(n){ try{ return C.registerPlugin(n); }catch(e){ return null; } };window.AKN={};"
    + src.slice(a, src.indexOf('}', b) + 1);
  new Function('window', 'navigator', 'document', 'location', 'FileReader', 'Blob', 'File', code)(window, navigator, document, location, FileReader, Blob, File);
  return { window, navigator, files, calls };
}

test('native-files: big file is written in 3 MiB chunks (write + append), bytes identical, Greek intact', async () => {
  const N = loadNative();
  const txt = '{"a":"Σφυρίδα ' + 'αβγδε'.repeat(700000) + '"}';   /* ~7 MB UTF-8: τα ελληνικά είναι 2 bytes, άρα ένα κόψιμο στο κείμενο θα τα χαλούσε */
  const bl = new Blob([txt], { type: 'application/json' });
  const uri = await N.window.AKN._writeChunked('share/x.json', bl);
  assert.equal(uri, 'file:///cache/share/x.json');
  const kinds = N.calls.map(c => c[0]);
  assert.equal(kinds[0], 'write'); assert.ok(kinds.filter(k => k === 'append').length >= 2, 'appends: ' + kinds);
  assert.ok(N.calls.every(c => c[2] <= Math.ceil(3 * 1048576 / 3) * 4), 'every chunk ≤ 3 MiB of bytes');
  assert.equal(N.files['share/x.json'].toString('utf8'), txt);
});

test('native-files: small file in one write; empty file still written', async () => {
  const N = loadNative();
  await N.window.AKN._writeChunked('share/s.csv', new Blob(['a;b\r\n1;2']));
  await N.window.AKN._writeChunked('share/e.csv', new Blob([]));
  assert.deepEqual(N.calls.map(c => c[0]), ['write', 'write']);
  assert.equal(N.files['share/s.csv'].toString(), 'a;b\r\n1;2');
});

test('native-files: share writes the file, sweeps only share/ files older than 1 h, cancel → AbortError', async () => {
  const N = loadNative();
  assert.equal(N.window.AKN.files, true);
  await N.navigator.share({ files: [new File(['x'], 'alkyon-2026-12-05.json', { type: 'application/json' })], title: 'Alkyon backup' });
  assert.deepEqual(N.calls.filter(c => c[0] === 'delete').map(c => c[1]), ['share/old.json']);
  const sh = N.calls.find(c => c[0] === 'share')[1];
  assert.equal(sh.files.length, 1); assert.match(sh.files[0], /^file:\/\/\/cache\/share\/\d{13}\/alkyon-2026-12-05\.json$/); assert.equal(sh.title, 'Alkyon backup');
  /* m-share-name (25/12/2026): ο χρόνος στον φάκελο, το όνομα του αρχείου καθαρό· παλιοί φάκελοι (πάνω από 1 ώρα) σβήνονται, ο πρόσφατος και ό,τι δεν είναι δικός μας φάκελος μένουν */
  assert.ok(sh.files[0].endsWith('/alkyon-2026-12-05.json')); const rd = N.calls.filter(c => c[0] === 'rmdir'); assert.equal(rd.length, 1); assert.match(rd[0][1], /^share\/\d{13}$/); assert.equal(rd[0][2], true);
  const N2 = loadNative(); await N2.navigator.share({ files: [new File(['a'], 'x.csv'), new File(['b'], 'x.csv')] }); const f2 = N2.calls.find(c => c[0] === 'share')[1].files; assert.equal(f2.length, 2); assert.notEqual(f2[0], f2[1]); assert.ok(f2[0].endsWith('/x.csv') && f2[1].endsWith('/1-x.csv')); const N3 = loadNative(); await N3.navigator.share({ files: [new File(['a'], 'a.png'), new File(['b'], '2-a.png'), new File(['c'], 'a.png')] }); const f3 = N3.calls.find(c => c[0] === 'share')[1].files; assert.equal(new Set(f3).size, 3); /* δύο αρχεία με το ίδιο όνομα: το δεύτερο δεν γράφει πάνω στο πρώτο */
  const C = loadNative({ cancel: true });
  await assert.rejects(C.navigator.share({ files: [new File(['x'], 'a.jpg')] }), e => e.name === 'AbortError');
});

test('native-files: B.saveFile → native share in the app, <a download> on the web; cancel → «cancel»', async () => {
  const src = SRC('v4/core.js'), a = src.indexOf('window.AK.saveFile=function'), b = src.indexOf("return Promise.resolve('dl'); };", a);
  const fn = src.slice(a, b + "return Promise.resolve('dl'); };".length);
  const run = (win, nav, doc) => { const w = Object.assign({ AK: {} }, win); new Function('window', 'navigator', 'document', 'URL', 'setTimeout', fn)(w, nav, doc, { createObjectURL: () => 'blob:1', revokeObjectURL() {} }, f => f()); return w.AK.saveFile; };
  const shared = [];
  const app = run({ AKN: { files: true } }, { share: async d => { shared.push(d); } }, null);
  assert.equal(await app('alkyon-bites.csv', '﻿a;b', 'text/csv;charset=utf-8', 'CSV'), 'shared');
  assert.equal(shared[0].files[0].name, 'alkyon-bites.csv'); assert.equal(shared[0].title, 'CSV');
  assert.deepEqual([...Buffer.from(await shared[0].files[0].arrayBuffer())].slice(0, 4), [0xef, 0xbb, 0xbf, 0x61], 'BOM kept for Excel');
  const appC = run({ AKN: { files: true } }, { share: async () => { const e = new Error('x'); e.name = 'AbortError'; throw e; } }, null);
  assert.equal(await appC('a.json', '{}', 'application/json'), 'cancel');
  let clicked = null; const doc = { body: { appendChild() {} }, createElement: () => ({ click() { clicked = this.download; }, remove() {} }) };
  const web = run({}, { share: async () => { throw new Error('must not share on the web'); } }, doc);
  assert.equal(await web('alkyon-2026-12-05.json', '{}', 'application/json'), 'dl'); assert.equal(clicked, 'alkyon-2026-12-05.json');
});

test('native-files: every file save goes through B.saveFile (no <a download> left in backup, CSV, GPX/KML, tackle, card)', () => {
  const tc = SRC('v4/tackle-core.js'), tv = SRC('v4/tackle-view.js'), dt = SRC('v4/datatools.js'), cd = SRC('v4/cards.js'), pv = SRC('v4/profile-view.js');
  for (const [n, s] of [['tackle-core', tc], ['tackle-view', tv], ['datatools', dt], ['cards', cd]]) assert.doesNotMatch(s, /download:|\.download=/, n + ': <a download> left');
  assert.match(tc, /return B\.saveFile\(name,JSON\.stringify\(data\),'application\/json'/);
  assert.match(tc, /if\(how!=='cancel'\) ls\.set\('alkyon-lastbackup',Date\.now\(\)\)/, 'cancelled backup is not «Last»');
  assert.match(tv, /B\.saveFile\('alkyon-tackle-'\+today\(\)\+'\.json'/);
  assert.match(dt, /B\.saveFile\(name,txt,'text\/csv;charset=utf-8',name\)/);
  assert.match(dt, /function saveFile\(name,txt,type\)\{ B\.saveFile\(name,txt,type,name\)/);
  assert.match(pv, /how==='cancel'\?T\('Το αντίγραφο δεν αποθηκεύτηκε: έκλεισες το μενού\.','The backup was not saved: you closed the menu\.'\)/);
  assert.match(pv, /Θα ανοίξει το μενού του κινητού/); assert.match(pv, /Your phone’s menu will open/);
});

test('native-files: card is JPEG 0.9, built once and reused by Share and Save; no PNG data URL', () => {
  const cd = SRC('v4/cards.js');
  assert.match(cd, /function blobOf\(cv\)\{ if\(!cv\._bl\) cv\._bl=new Promise\(function\(r\)\{ cv\.c\.toBlob\(r,'image\/jpeg',0\.9\); \}\); return cv\._bl; \}/);
  assert.doesNotMatch(cd, /toDataURL\('image\/png'\)|'image\/png'|\.png'/);
  assert.match(cd, /'alkyon-fish\.jpg'/); assert.match(cd, /'alkyon-trip\.jpg'/); assert.match(cd, /'alkyon-'\+y\+'\.jpg'/);
});

test('native-files: version 1.14.134 and «What\'s new» + «How it works» ΕΛ/EN', () => {
  const H = SRC('v4/help.js');
  const v = SRC('version.js').match(/ALKYON_VERSION='1\.14\.(\d+)'/); assert.ok(v && +v[1] >= 134, 'version ≥ 1.14.134'); assert.match(SRC('v4/sw.js'), new RegExp('alkyon4-1\\.14\\.' + v[1]));
  assert.match(H, /\['1\.14\.134',\[T\('Στην εφαρμογή \(Android και iPhone\), «Δημιουργία αντιγράφου»/);
  assert.match(H, /CSV export and the Tackle «Save to file» now open your phone’s menu/);
  assert.match(H, /Αντίγραφο και αρχεία \(Προφίλ › Δεδομένα › Αντίγραφο ασφαλείας/); assert.match(H, /Backup and files \(Profile › Data › Backup/);
});

// screen-rule 1.14.203 (Φάση I, κανόνας οθονών, Dinos 8/12 14:14 «Ναι»)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const R = f => readFileSync(new URL('../../' + f, import.meta.url), 'utf8');

test('B.sheet: o.page → κλάση aspage, ← στη θέση του ✕, χωρίς σύρσιμο', () => {
  const u = R('v4/ui.js');
  assert.match(u, /o\.page\?' aspage':''/);
  assert.match(u, /if\(o\.page&&!bk\)\{ x=h\('button',\{class:'iconbtn shback'/);
  assert.match(u, /touchstart',function\(e\)\{ if\(o\.page\) return;/);
});
test('Εισαγωγή και Βυθόμετρο ανοίγουν με page:true', () => {
  assert.match(R('v4/import-view.js'), /B\.sheet\(\{page:true,/);
  assert.match(R('v4/sounder.js'), /B\.sheet\(\{page:true,/);
});
test('CSS: .sheet.aspage όλη η οθόνη, από δεξιά, χωρίς λαβή', () => {
  const c = R('v4/app.css');
  assert.match(c, /\.sheet\.aspage\{top:0;max-height:none;height:100dvh;border-radius:0;transform:translateX\(100%\)/);
  assert.match(c, /\.sheet\.aspage\.on\{transform:none\}/);
  assert.match(c, /\.sheet\.aspage>\.grab\{display:none\}/);
});
test('έκδοση 1.14.203 και «Τι νέο» ΕΛ/EN', () => {
  assert.match(R('version.js'), /ALKYON_VERSION='1\.14\.(20[3-9]|2[1-9]\d|[3-9]\d\d)'/); /* m-fcd-days: και 1.14.3xx (η 1.14.300 έσπαγε το test) */
  assert.match(R('v4/sw.js'), /alkyon4-1\.14\.(20[3-9]|2[1-9]\d|[3-9]\d\d)/);
  const hp = R('v4/help.js'); const i = hp.indexOf("['1.14.203'");
  assert.ok(i > 0); const e = hp.slice(i, i + 600);
  assert.match(e, /Βυθόμετρο/); assert.match(e, /Sounder/);
});
test('1.14.204: Δεδομένα (Αντίγραφο, GPX/KML, CSV, Έλεγχος) ως σελίδα', () => {
  const p = R('v4/profile-view.js');
  assert.match(p, /function pageOf\(title,body\)\{ return B\.sheet\(\{page:true,/);
  for (const t of ['Αντίγραφο ασφαλείας','Εξαγωγή σε Excel \\(CSV\\)','Έλεγχος και συμπλήρωση']) assert.match(p, new RegExp("pageOf\\(T\\('"+t));
  assert.match(R('v4/datatools.js'), /B\.sheet\(\{page:true,title:T\('Εξαγωγή σε GPX/);
  const hp = R('v4/help.js'); const i = hp.indexOf("['1.14.204'"); assert.ok(i > 0);
  assert.match(hp.slice(i, i + 500), /Backup/);
});
test('1.14.205: Ειδοποιήσεις — οι δοκιμές στο τέλος', () => {
  const a = R('v4/alerts-view.js'); const i = a.indexOf("class:'acts altest'") /* m-notif-ux3 (δηλωμένο): η κλάση μπαίνει πια στη δημιουργία του στοιχείου */, j = a.indexOf("href:'#inbox',style:{marginTop:'12px'}");
  assert.ok(i > 0 && j > i);
  const hp = R('v4/help.js'); const k = hp.indexOf("['1.14.205'"); assert.ok(k > 0);
  assert.match(hp.slice(k, k + 400), /Test notification/);
});

// m-topcard-fix (Dinos 16/12 12:47 «Επιλογή α»): διορθώσεις της πάνω κάρτας του χάρτη (12 σημεία)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const R = p => readFileSync(new URL('../../' + p, import.meta.url), 'utf8');

test('#7 Bft από τον ίδιο στρογγυλεμένο αριθμό με τους κόμβους (3,6 kn = 4 kn = 2 Bft)', () => {
  const src = R('units.js'); const m = src.match(/function bft\(w\)\{[^\n]*?\}(?= \/\*)/);
  assert.ok(m, 'bft'); const bft = vm.runInNewContext('(' + m[0] + ')');
  assert.equal(bft(3.6), 2); assert.equal(bft(3.4), 1); assert.equal(bft(0.4), 0); assert.equal(bft(10.6), 4); assert.equal(bft(27.5), 7);
});

test('#11 η κάρτα παίρνει χρώματα από το θέμα (ανοιχτό, σκούρο, Ήλιος) και ο καμβάς τα διαβάζει', () => {
  const C = R('v4/map.css');
  assert.match(C, /:root\{--wt-bg:#fff;/); /* m-fc-fix2 #5α (δηλωμένη): 100% αδιαφανής */
  assert.match(C, /:root\[data-theme=dark\]\{--wt-bg:#0a1620/);
  assert.match(C, /:root\[data-theme=sun\]\{--wt-bg:#fff;[^}]*--wt-ink:#000/);
  assert.match(C, /:root\[data-theme=sun\] \.wxtop\{border:2px solid #000/);
  const X = R('v4/wxtop.js');
  assert.match(X, /RGB=css\('--wt-rgb','255,255,255'\), NIGHT=css\('--wt-night'/);
  assert.match(X, /c\.strokeStyle=css\('--wt-wave','#fff'\)/);
});

test('#1 η κάρτα πάνω από τα στρώματα του χάρτη· #10 περίγραμμα Ήλιου σε όλα τα κουμπιά της στήλης', () => {
  const C = R('v4/map.css'); assert.match(C, /\.wxtop\{z-index:60\}/);
  assert.match(C, /:root\[data-theme=sun\] body\.mapclean :is\(\.mclay,\.mapbar button,\.seabar button\)\{border:2px solid #000!important\}/);
});

test('#9 σταθερή στήλη: θέση από το μέγιστο ύψος της κάρτας, όχι από τον ελεύθερο χώρο· σβήνει κάτω από φύλλα', () => {
  const V = R('v4/map-view.js');
  assert.match(V, /mh=B\.wxTop&&B\.wxTop\.maxH\?B\.wxTop\.maxH\(\):193, y=Math\.round\(st\+mh\+12\)/);
  assert.match(V, /function colHide\(yb\)/);
  assert.match(R('v4/wxtop.js'), /B\.wxTop=\{check:check,maxH:maxH,/);
  assert.match(R('v4/map.css'), /body\.mapclean\.colhide:not\(\.ontrip\):not\(\.maptrip\) :is\(\.mapbar,\.mclay\)\{opacity:0;pointer-events:none\}/);
});

test('#12 «Τα όριά μου ⚙», ✓/!/✕ σε κάθε αλλαγή, αιτία με λόγια', () => {
  const X = R('v4/wxtop.js');
  assert.match(X, /mk\('button','wtlimb',/); assert.match(X, /function limWhy\(s,i\)/); assert.match(X, /function okUntil\(lv,ms,SD,nw\)/);
  assert.match(X, /q\[0\]===2\?'✕':q\[0\]===1\?'!':'✓'/); /* m-wx-7days-2 (δηλωμένη): τα σύμβολα ζωγραφίζονται μετά τη διαγράμμιση */
  assert.match(X, /T\('Μέσα στα όριά σου ως ','Within your limits until '\)/);
  assert.match(X, /zone\.setAttribute\('aria-description'/);
});

test('#6 (Α) κάρτα σημείου: κύμα από το ίδιο μοντέλο/ώρα με την πάνω κάρτα, χωρίς εκτίμηση ακτής', () => {
  const V = R('v4/map-view.js');
  assert.match(V, /sw=S2\.seriesAt\?S2\.seriesAt\(wcLL\.lat,wcLL\.lng\):null, W=window\.AlkyonWindMap, hr=W&&W\.hour\?W\.hour\(\):null/);
  assert.doesNotMatch(V, /T\('στην ακτή ≈ ','at the shore ≈ '\)/); /* ΔΗΛΩΜΕΝΗ ΑΛΛΑΓΗ m-map-wxcard-d (Dinos 25/12 18:05): κρυφή ώσπου να διορθωθεί ο υπολογισμός */
});

test('#3 πηγές χάρτη μέσα στην κάρτα (© πηγές), όχι γραμμή κάτω από το μενού· #2 γραμμή κατάστασης', () => {
  const X = R('v4/wxtop.js'); assert.match(X, /mk\('button','wtcred','© '\+T\('πηγές','sources'\)\)/); assert.match(X, /function sbSync\(\)/);
  const C = R('v4/map.css'); assert.match(C, /body\.wxtopon \.omcred\{display:none!important\}/); assert.match(C, /body\.wxtopon \.sbbg\{background:var\(--wt-bgs\)!important\}/);
});

test('#4/#5 ετικέτες ωρών μακριά από δείκτη/άκρες· μπάρες ανέμου τουλάχιστον 1/4 του ύψους', () => {
  const X = R('v4/wxtop.js');
  assert.match(X, /if\(x-7<0\|\|x\+7>Wd\|\|Math\.abs\(x-px\)<16\|\|Math\.abs\(x-X\(Date\.now\(\)\)\)<12\) continue;/);
  assert.match(X, /var hw=sp>=1\?Math\.max\(0\.25\*BH,/);
});

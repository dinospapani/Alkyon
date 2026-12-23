// m-notif-ux3 (Dinos 23/12/2026 «Ό,τι προτείνεις»): η σελίδα Ειδοποιήσεις σε γραμμές που ανοίγουν.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const R = (p) => readFileSync(new URL('../../' + p, import.meta.url), 'utf8');
const av = R('v4/alerts-view.js'), css = R('v4/app.css');
const draw = av.slice(av.indexOf('function draw(){'), av.indexOf('root.replaceChildren(page);'));

test('ux3: οι γραμμές είναι details.card.fold και θυμούνται αν είναι ανοιχτές (μόνο σε αυτή τη συσκευή)', () => {
  assert.match(av, /var AOK='alkyon-v4-alopen';/);
  assert.match(av, /h\('details',\{class:'card fold algrp'/);
  assert.match(av, /d\.open=O\[key\]!=null\?!!O\[key\]:!!defOpen;/, 'αποθηκευμένη επιλογή πρώτα, αλλιώς η προεπιλογή');
  assert.match(av, /o\[key\]=d\.open\?1:0; ls\.set\(AOK,o\);/, 'γράφεται και το «την έκλεισα», όχι μόνο το «άνοιξα»');
  assert.doesNotMatch(R('v4/store.js'), /alkyon-v4-alopen/, 'δεν συγχρονίζεται');
});

test('ux3: σειρά και ονόματα των γραμμών· μόνο οι τοποθεσίες ανοιχτές από την αρχή', () => {
  const keys = [...draw.matchAll(/grp\('([a-z]+)',T\('([^']+)','([^']+)'\),\w+,\[[^\]]*\](,true)?/g)].map((m) => [m[1], m[2], !!m[4]]);
  assert.deepEqual(keys.map((k) => k[0]), ['pl', 'lim', 'gd', 'sea', 'wxc', 'fish', 'comm', 'quiet'] /* m-notif-ux4 (δηλωμένο): η 9η γραμμή «Ρυθμίσεις εξόδου» πήγε στο Προφίλ */);
  assert.deepEqual(keys.filter((k) => k[2]).map((k) => k[0]), ['pl']);
  assert.equal(keys[0][1], 'Οι τοποθεσίες μου'); assert.equal(keys[1][1], 'Τα γενικά μου όρια'); assert.equal(keys[3][1], 'Όσο είμαι στη θάλασσα');
  assert.match(draw, /grp\('sea',[^\n]*\[CK\.wx,CK\.zone\]\)/, 'καιρός κατά το ψάρεμα και απαγορευμένες περιοχές μένουν στις Ειδοποιήσεις');
  assert.doesNotMatch(draw, /grp\('trip',/, 'm-notif-ux4: οι ρυθμίσεις εξόδου δεν είναι πια γραμμή των Ειδοποιήσεων');
});

test('ux3: κλειστή προειδοποίηση καιρού ή απαγορευμένων φαίνεται και σε κλειστή γραμμή', () => {
  assert.match(draw, /T\('Καιρός: ΚΛΕΙΣΤΟ','Weather: OFF'\)\); if\(!o\) w=true;/);
  assert.match(draw, /T\('Απαγορευμένες περιοχές: ΚΛΕΙΣΤΟ','Restricted areas: OFF'\)\); if\(!z\) w=true;/);
  assert.match(av, /sm\.classList\.toggle\('warn',!!\(r&&r\.warn\)\)/);
  assert.match(css, /\.algrp>summary \.algh\.warn\{color:var\(--poor/);
});

test('ux3: η γραμμή κατάστασης ξαναγράφεται χωρίς να ξαναχτίζεται η σελίδα· το dim δεν μπαίνει ποτέ στο details', () => {
  assert.match(av, /d\.addEventListener\('change',rp\); d\.addEventListener\('click',rp\);/);
  const g = av.slice(av.indexOf('function grp('), av.indexOf('function goodCard('));
  assert.doesNotMatch(g, /dim/);
  assert.match(css, /\.algrp>\.alin\.dim\{opacity:\.55;pointer-events:none\}/);
  assert.match(draw, /put\('acts',h\('div',\{class:'acts altest'\}/, 'τα κουμπιά δοκιμής δεν γίνονται ποτέ αχνά');
});

test('ux3: «Τα όριά μου» μέσα στην καλή μέρα ανοίγει πρώτα τη γραμμή των ορίων· ποτέ «ασφαλές» στα νέα κείμενα', () => {
  assert.match(av, /dd=el&&el\.closest\?el\.closest\('details'\):null; if\(dd\) dd\.open=true;/);
  const asm = draw.slice(draw.indexOf('/* m-notif-ux3: οι ομάδες'));
  assert.doesNotMatch(asm.replace(/\/\*[\s\S]*?\*\//g, ''), /ασφαλ|\bsafe/i);
});

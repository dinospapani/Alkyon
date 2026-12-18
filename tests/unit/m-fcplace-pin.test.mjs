// m-fcplace-pin (Dinos 17/12/2026 05:29 / 15:42 «Ναι»): σημάδι του τόπου πρόγνωσης στον Χάρτη
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const R = p => readFileSync(new URL('../../' + p, import.meta.url), 'utf8');
const MV = R('v4/map-view.js'), CSS = R('v4/map.css'), DL = R('v4/dlsnames.js'), HL = R('v4/help.js');

test('μόνο όταν ο τόπος δεν είναι «Η θέση μου»· ένα layer, ποτέ δύο σημάδια', () => {
  assert.ok(MV.includes("if(!id||id==='gps') return null;"));
  assert.ok(MV.includes('if(gFcp){ map.removeLayer(gFcp); gFcp=null; fcpMk=null; }'), 'πριν από κάθε σχέδιο φεύγει το παλιό');
  assert.ok(/className:'mk fcpmk'/.test(MV) && !/className:'mk fcpmk[^']*\b(me|mpin)\b/.test(MV), 'δικό του σχήμα, όχι GPS/σημάδι πατήματος');
  assert.ok(!/fcpMk=L\.marker\([^;]*draggable:true/.test(MV), 'δεν σέρνεται');
});

test('κεντράρισμα μία φορά ανά αλλαγή τόπου (alkyon-v4-fcpseen), όχι σε κάθε άνοιγμα, όχι πάνω σε μετάβαση σε σημείο', () => {
  assert.ok(MV.includes("seen=ls.get('alkyon-v4-fcpseen',null); if(seen===sg) return; ls.set('alkyon-v4-fcpseen',sg);"));
  assert.ok(MV.includes('if(seen==null||!p||pend) return;'), 'πρώτη φορά μετά την ενημέρωση: χωρίς άλμα· όχι πάνω σε B.mapGo');
  assert.equal((MV.match(/drawFcp\(\); fcpCenter\(\);/g) || []).length, 3, 'πρώτο άνοιγμα, ξανά άνοιγμα, resume');
});

test('φύλλο: «Άνοιγμα Πρόγνωσης», «Αλλαγή σημείου» (m-fcpoint: δηλωμένη αλλαγή όρου) = fcMapPick, «Χρήση της θέσης μου», στεριά με τον υπάρχοντα έλεγχο, χωρίς σκοτεινό φόντο', () => {
  for (const t of ['Άνοιγμα Πρόγνωσης ›', 'Open Forecast ›', 'Αλλαγή σημείου', 'Change point', 'Χρήση της θέσης μου', 'Use my location', 'Σημείο πρόγνωσης · ', 'Forecast point · ']) assert.ok(MV.includes(t), t);
  assert.ok(MV.includes('B.fcMapPick(); },120)') && MV.includes('land=isLandAt(lat,lon)') && MV.includes("cls:'pmsheet fcpsheet'"));
});

test('η ετικέτα κερδίζει στα τοπωνύμια και στα ονόματα σημείων· στόχος αφής 44 px· γράμματα ≥ 12 px· Βοήθεια ΕΛ/EN', () => {
  assert.ok(DL.includes('fb=B.fcpBox&&B.fcpBox(); if(fb) boxes.push(fb);'));
  assert.ok(MV.includes('var fb=B.fcpBox&&B.fcpBox(); if(fb)'), 'declutter: πρώτα το σημάδι');
  const sec = CSS.slice(CSS.indexOf('/* m-fcplace-pin'));
  assert.ok(sec.includes('width:44px;height:44px'));
  for (const m of sec.matchAll(/font:\s*\d+\s+(\d+(?:\.\d+)?)px/g)) assert.ok(+m[1] >= 12, m[0]);
  assert.ok(HL.includes('Σημάδι τόπου πρόγνωσης:') && HL.includes('Forecast place marker:'));
});

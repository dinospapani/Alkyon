/* m-emg-b1 (Μ1.25 / Μ1.46 · Dinos 24/12/2026 16:24 «τα official … να βρούμε τις πηγές και να τα βάλουμε», 16:41 «Ναι» στην παρτίδα 1):
   αριθμοί έκτακτης ανάγκης με επίσημη πηγή της ίδιας της χώρας, από το claude/alkyon-emergency-numbers-batch1-2026-12-24.md.
   Μπήκαν ΜΟΝΟ όσα έχουν «ΝΑΙ» χωρίς όρο και αλλάζουν κάτι στο αρχείο: Κύπρος 1441, Ισπανία 900 202 202, Τουρκία 112, Ισραήλ 100 / 101 / 102. */
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
const J=p=>JSON.parse(fs.readFileSync(new URL('../../'+p,import.meta.url),'utf8')), E=J('packs/emergency.json').c, O=J('tools/emergency/official.json');
test('Κύπρος: το 1441 επαληθευμένο με πηγή gov.cy, ΜΕΤΑ τον πλήρη αριθμό +357 24643005 (το 1441 ίσως δεν καλείται από ξένη SIM)', ()=>{
  const s=E.cy.sea; assert.equal(s[0].tel,'+35724643005'); assert.equal(s[1].tel,'1441'); assert.equal(s[1].v,true); assert.match(s[1].src.u,/^https:\/\/www\.gov\.cy\/jrcc\/contact\/$/); assert.match(s[1].n[0],/μέσα στην Κύπρο/); assert.match(s[1].n[1],/within Cyprus/);
  assert.equal(E.cy.call[0],'112'); assert.equal(E.cy.subs['CY-N'].v,false); });
test('Ισπανία: Salvamento Marítimo 900 202 202 επαληθευμένο από τη σελίδα του ίδιου του φορέα· το 112 μένει πρώτο', ()=>{
  assert.equal(E.es.call[0],'112'); assert.equal(E.es.sea[0].tel,'900202202'); /* όπως το δημοσιεύει ο φορέας· οι γραμμές 900 ίσως δεν καλούνται με +34 */ assert.equal(E.es.sea[0].v,true); assert.match(E.es.sea[0].src.u,/salvamentomaritimo\.es\/conocenos/); assert.match(E.es.sea[0].note[0],/ξένη SIM· τότε 112/); assert.match(E.es.sea[0].note[1],/foreign SIM/); });
test('Τουρκία: μόνο το 112 (112.gov.tr), χωρίς το ανεπίσημο 911· το 158 δεν εμφανίζεται πια', ()=>{
  assert.deepEqual(E.tr.call,['112']); assert.equal(E.tr.v,true); assert.ok(E.tr.src.every(x=>/112\.gov\.tr/.test(x.u))); assert.equal(E.tr.amb,undefined);
  assert.equal(E.tr.sea,undefined); /* Dinos 25/12 10:01: το 158 φεύγει (ο ιστότοπος της Ακτοφυλακής δεν το γράφει πια, το 112 τη φτάνει) */ assert.match(E.tr.note[0],/Ακτοφυλακή/); });
test('Ισραήλ: 100 / 101 / 102 από gov.il· το 112 του ανεπίσημου καταλόγου δεν παίρνει ✓ (φεύγει από τη λίστα)', ()=>{
  assert.deepEqual(E.il.call,['100']); assert.equal(E.il.police,'100'); assert.equal(E.il.amb,'101'); assert.equal(E.il.fire,'102'); assert.equal(E.il.v,true); assert.ok(E.il.src.every(x=>/gov\.il/.test(x.u)));
  /* το πρώτο κουμπί λέει «Αστυνομία» όταν ο πρώτος αριθμός είναι της αστυνομίας και υπάρχουν χωριστοί 101 / 102 */
  assert.match(fs.readFileSync(new URL('../../v4/sosnear.js',import.meta.url),'utf8'),/e\.police&&e\.police===e\.call\[0\]&&\(e\.amb\|\|e\.fire\)\)\?T\('Αστυνομία \(έκτακτη ανάγκη\)','Police \(emergency\)'\)/); });
test('χώρα με v:true δεν κρατά αριθμούς από τον ανεπίσημο κατάλογο όταν γράφεται με only:true· καμία άλλη χώρα δεν άλλαξε κατάσταση', ()=>{
  for(const [iso,o] of Object.entries(O.c)) if(o.only){ assert.ok(!E[iso].src.some(x=>/wikipedia/.test(x.u)),iso); assert.equal(E[iso].checked,'2026-12-24',iso); }
  /* όσα ΔΕΝ μπήκαν (ΑΝΑΜΟΝΗ / θέλουν τη λέξη του Dinos) μένουν «χωρίς επαλήθευση» */
  assert.equal(E.lb.v,false); assert.equal(E.eg.v,false); assert.equal(E.me.sea[0].v,false);
  const ver=Object.entries(E).filter(([k,e])=>e.v).map(([k])=>k).sort();
  assert.deepEqual(ver,['at','be','bg','cy','cz','de','dk','ee','es','fi','fr','gr','hr','hu','ie','il','it','jp','kr','lt','lu','lv','mt','nl','pl','pt','ro','se','si','sk','tr']); assert.equal(Object.keys(E).length,240); });

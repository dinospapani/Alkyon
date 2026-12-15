// sect-c 1.14.230: πίνακας βυθού ειδών (SPHAB) χωριστά από το SPKB · κανένας βαθμός δεν διαβάζει SPHAB
import { test } from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import vm from 'node:vm';
const ctx={window:{}}; vm.createContext(ctx);
vm.runInContext(fs.readFileSync('v4/sphab.js','utf8'),ctx); vm.runInContext(fs.readFileSync('knowledge.js','utf8'),ctx);
const H=ctx.window.SPHAB, K=ctx.window.SPKB;
test('sect-c: κάθε είδος του SPKB έχει βυθό με πηγή FishBase/SeaLifeBase', ()=>{ for(const k of K){ const h=H[k.l]; assert.ok(h,k.l); assert.ok(h.hab.length>0); assert.match(h.src,/^(FishBase|SeaLifeBase)$/); } });
test('sect-c: εγκεκριμένες αποφάσεις 9/12 16:26 (λαβράκι χωρίς surf · παλαμίδα μόνο open · χταπόδι/θράψαλο μόνο βάθος + βυθός)', ()=>{
  assert.ok(!H['Dicentrarchus labrax'].hab.includes('surf')); assert.deepEqual([...H['Sarda sarda'].hab],['open']); assert.equal(H['Sarda sarda'].d,undefined);
  for(const l of ['Octopus vulgaris','Todarodes sagittatus']){ assert.ok(Array.isArray(H[l].d)); assert.equal(H[l].m,undefined); assert.equal(H[l].tod,undefined); assert.ok(H[l].n&&H[l].en); }
  /* score-gate 1.14.284 (δηλωμένη αλλαγή): το χταπόδι μπαίνει στο SPKB (πηγή για ώρα/θερμοκρασία: Anim Biotelem 2024, σχέδιο εγκεκριμένο 14/12 20:44)· το θράψαλο μένει μόνο βάθος + βυθός */
  assert.ok(K.some(k=>k.l==='Octopus vulgaris')); assert.ok(!K.some(k=>k.l==='Todarodes sagittatus')); });
test('sect-c: κανένας βαθμός δεν διαβάζει SPHAB (forecast/advise/bestspot)', ()=>{ for(const f of ['forecast.js','v4/advise.js','v4/bestspot.js','v4/forecast-view.js']) assert.ok(!fs.readFileSync(f,'utf8').includes('SPHAB'),f); });

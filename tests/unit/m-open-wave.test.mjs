/* m-open-wave: Έναρξη, προειδοποίηση καιρού και επιστροφή κρίνουν με το κύμα ανοιχτά όταν ψαρεύεις από σκάφος· από στεριά μένει το τοπικό */
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
const S=f=>fs.readFileSync(new URL('../../v4/'+f,import.meta.url),'utf8');
const fn=(s,n)=>{ const i=s.indexOf('function '+n+'('); let d=0; for(let k=s.indexOf('{',i);k<s.length;k++){ if(s[k]==='{')d++; else if(s[k]==='}'&&!--d) return s.slice(i,k+1); } };
const L={wind:16,gust:28,wave:0.6}, q={wind:8,gust:12,wave:0.4,waveOff:1.0};
const C=S('core.js'), LW=fn(C,'limWave'), CORE=(prof,side)=>new Function('AK','prof',fn(C,'fromBoat')+LW+fn(C,'limBad')+'return {fromBoat,limWave,limBad};')({fishSide:()=>side},()=>prof);
test('ένας έλεγχος «από σκάφος»: βάρκα ναι· στεριά, λίμνη, ψαροντούφεκο από στεριά όχι',()=>{ for(const [p,s,w] of [['boat','boat',true],['shore','shore',false],['lake','shore',false],['spear','shore',false],['spear','boat',true]]) assert.equal(CORE(p,s).fromBoat(),w,p+s); });
test('limBad: η πρόγνωση είπε μέσα (Προφίλ στεριά), έξοδος με σκάφος, ανοιχτά πάνω από το όριο → εκτός· το safe:false μένει πάντα',()=>{ const {limBad}=CORE('boat'), h={...q,safe:true}; assert.equal(limBad(h,L,true),true); assert.equal(limBad(h,L,false),false); assert.equal(limBad({...h,safe:false},L,false),true); assert.equal(limBad({...h,waveOff:null},L,true),false); });
test('Έναρξη: σκάφος με όριο 0,6 m, ανοιχτά 1,0 → εκτός· στεριά, λίμνη, ψαροντούφεκο από στεριά όχι',()=>{ const T=S('trip.js'), line=T.match(/^ {2}function sBoat\(.*$/m)[0], f=(p,z)=>new Function('q','L','tProf','zP',line+fn(T,'vOv0')+'return vOv0(q,L);')(q,L,p,z);
  assert.equal(f('boat','v1'),true); assert.equal(f('spear','v1'),true); assert.equal(f('spear','shore'),false); assert.equal(f('shore','shore'),false); assert.equal(f('lake',null),false); });
test('Έναρξη, Σχέδιο, μπάρα εξόδου: κανένα «✓» μόνο από το safe',()=>{ assert.match(S('trip.js'),/B\.limBad\(hs\[i\],Lx,sBoat\(\)\)/); assert.match(S('plan.js'),/B\.limBad\(q,PL,p\.prof==='boat'\)/); const M=S('map-view.js'); assert.doesNotMatch(M,/hs\[(i|j|i2)\]\.safe===false/); assert.match(M,/function meBad\(q\)/); });
test('προειδοποίηση και επιστροφή: ίδιος έλεγχος',()=>{ assert.match(S('sea-tools.js'),/function seaW\(x\)\{ return B\.limWave\(x,B\.fromBoat\(\)\)\|\|0; \}/);
  const T=S('smart.js'), now=new Date().toISOString().slice(0,16), f={nowLocal:now,days:[{hours:[{t:now.slice(0,13)+':00',wind:10,gust:12,wave:0.7,waveOff:1.6}]}]}, run=land=>new Function('ls','B','landTrip',fn(T,'badIn')+'return badIn();')({get:()=>({t:Date.now(),f})},CORE('boat'),()=>land);
  assert.equal(run(false).wave,1.6); assert.equal(run(true),null); });

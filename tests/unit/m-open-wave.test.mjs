/* m-open-wave: Έναρξη, προειδοποίηση καιρού και επιστροφή κρίνουν με το κύμα ανοιχτά όταν ψαρεύεις από σκάφος· από στεριά μένει το τοπικό */
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
const S=f=>fs.readFileSync(new URL('../../v4/'+f,import.meta.url),'utf8');
const fn=(s,n)=>{ const i=s.indexOf('function '+n+'('); let d=0; for(let k=s.indexOf('{',i);k<s.length;k++){ if(s[k]==='{')d++; else if(s[k]==='}'&&!--d) return s.slice(i,k+1); } };
const L={wind:16,gust:28,wave:0.6}, q={wind:8,gust:12,wave:0.4,waveOff:1.0};
test('Έναρξη: σκάφος με όριο 0,6 m, ανοιχτά 1,0 → εκτός· από στεριά όχι',()=>{ const T=S('trip.js'), f=p=>new Function('q','L','tProf',fn(T,'seaW')+fn(T,'vOv0')+'return vOv0(q,L);')(q,L,p);
  assert.equal(f('boat'),true); assert.equal(f('spear'),true); assert.equal(f('shore'),false); });
test('χωρίς waveOff μένει το wave',()=>{ const T=S('trip.js'); assert.equal(new Function('q','tProf',fn(T,'seaW')+'return seaW(q);')({wave:0.4,waveOff:null},'boat'),0.4); });
test('προειδοποίηση: έξοδος από σκάφος → ανοιχτά, έξοδος από στεριά → τοπικό',()=>{ const T=S('sea-tools.js'), f=(on,prof,last)=>new Function('x','B','ls','tripOn',fn(T,'seaW')+'return seaW(x);')(q,{trip:{state:()=>({prof})}},{get:()=>last||''},()=>on);
  assert.equal(f(true,'boat'),1); assert.equal(f(true,'shore'),0.4); assert.equal(f(false,'','shore'),0.4); assert.equal(f(false,''),1); });
test('επιστροφή: ανοιχτά 1,6 m, τοπικό 0,7 → κακός καιρός με 1,6',()=>{ const T=S('smart.js'), now=new Date().toISOString().slice(0,16), f={nowLocal:now,days:[{hours:[{t:now.slice(0,13)+':00',wind:10,gust:12,wave:0.7,waveOff:1.6}]}]};
  const r=new Function('ls',fn(T,'badIn')+'return badIn();')({get:()=>({t:Date.now(),f})}); assert.equal(r&&r.wave,1.6); });

/* m-rain-verdict (βίντεο Dinos 27/12): μόνο με Βροχή η πάνω κάρτα έκρινε με το μειωμένο κύμα ακτής (q.wave) και έβγαζε «✓» εκεί που η κάτω κάρτα έγραφε «✕» (κύμα ανοιχτά) */
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
const SRC=f=>fs.readFileSync(new URL('../../'+f,import.meta.url),'utf8');
const W=SRC('v4/wxtop.js'), X=SRC('v4/wxfx.js');
const fn=(s,n)=>{ const i=s.indexOf('function '+n+'('); let d=0,j=s.indexOf('{',i); for(let k=j;k<s.length;k++){ if(s[k]==='{')d++; else if(s[k]==='}'&&!--d) return s.slice(i,k+1); } };
const L={wind:16,gust:28,wave:1.2}, HR=3600000;
function run(hours,o={}){ const f=new Function('pfc','L','O','var B={nightStrict:function(){return !!O.night;},nightLims:function(l){return {wind:10,gust:15,wave:0.5};}}; function landPt(){return !!O.land;} function edgeSt(){return O.edge||"";} function sunAlt(){return O.night?-10:30;} return (function(){ function cross(){return {lat:35,lng:32};} function pfOk(){return true;} function lims(){return L;} function seaPt(){return true;} function pfOld(){return !!O.old;} function pfWOld(){return !!O.wold;} function unc(){return {past:false,d:0};} function codeAt(c){return c;} function level(L,w,g,h){ return w>L.wind||g>L.gust||h>L.wave?2:0; }'+fn(W,'miss')+fn(W,'lvFix')+fn(W,'lvMap0')+' return lvMap0(null); })()'); return f({tz:0,days:[{hours}]},L,o); }
const q=(h,wave,waveOff)=>({t:`2026-12-27T${h}:00Z`,wind:13,gust:23,wave,waveOff,period:5,code:3});
test('κύμα ακτής 0,5 m, ανοιχτά 1,3 m, όριο 1,2 → ✕, όχι ✓',()=>{ const o=run([q('09',0.5,1.3)]); assert.deepEqual(Object.values(o),[2]); });
test('στεριά / βράχια / άγνωστη ακτή: ποτέ ✓· το ✕ μένει',()=>{ for(const o of [{land:1},{edge:'edge'},{edge:'unk'}]) assert.deepEqual(Object.values(run([q('09',0.4,null),q('10',0.5,1.3)],o)),[2]); });
test('m-wind-fresh Ε2: πρόγνωση σημείου άνω των 6 ωρών → κανένα ✓· το ✕ μένει',()=>{ assert.deepEqual(Object.values(run([q('09',0.4,0.9),q('10',0.5,1.3)],{old:1})),[2]); });
test('αυστηρά όρια νύχτας μετρούν και μόνο με Βροχή',()=>{ assert.deepEqual(Object.values(run([q('09',0.4,null)],{night:1})),[2]); });
test('χωρίς waveOff μένει το wave· waveOff μέσα στο όριο → ✓',()=>{ assert.deepEqual(Object.values(run([q('09',1.3,null),q('10',0.4,null),q('11',0.4,0.9)])),[2,0,0]); });
test('η αποθήκη του σημείου κρατά το κύμα ανοιχτά',()=>{ const r=new Function('fc','function r1(v){return v;}'+fn(X,'wOf')+fn(X,'cfPack')+'return cfPack(fc);')({tz:0,days:[{hours:[q('09',0.5,1.3),q('10',0.7,null),q('11',null,null)]}]}); assert.deepEqual(r.map(a=>a[4]),[1.3,0.7,null]); });
test('παλιά αποθήκη (με το μειωμένο κύμα) μετρά ως παλιά και ζητιέται ξανά',()=>{ assert.match(X,/if\(e\.v!==8\) e\.cut=1/); assert.match(X,/o\.v=8/); });
test('παλιά αποθήκη χωρίς σήμα: κύμα άγνωστο, ποτέ το μειωμένο',()=>{ const h=new Function('e','function lims(){return {wave:1.2};}'+fn(W,'hfc')+'return hfc(e);'), r=[[Date.now(),13,23,180,0.5,5,3]]; assert.equal(h({cut:1,h:r}).days[0].hours[0].wave,null); assert.equal(h({h:r}).days[0].hours[0].wave,0.5); assert.equal(h({cut:1,h:[[Date.now(),13,23,180,1.4,5,3]]}).days[0].hours[0].wave,1.4); });
test('η ετικέτα «υπολογίζουμε ως εδώ» είναι πάνω από τα βέλη ρεύματος',()=>{ assert.match(SRC('v4/ownzone.js'),/zIndexOffset:\d+/); });
test('m-map-offwx: κύμα της πρόγνωσης άνω των 3 ωρών → κανένα ✓ και με μόνο Βροχή· το ✕ μένει',()=>{ assert.deepEqual(Object.values(run([q('09',0.4,0.9),q('10',0.5,1.3)],{wold:1})),[2]); });

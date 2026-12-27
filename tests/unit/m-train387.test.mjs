/* train-387 */
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
const S=f=>fs.readFileSync(new URL('../../'+f,import.meta.url),'utf8');
test('μειωμένο κύμα ακτής υπάρχει ΜΟΝΟ μαζί με το κύμα ανοιχτά (waveOff): ποτέ ψεύτικο «✓» επειδή λείπει',()=>{
  const s=S('forecast.js'), i=s.indexOf('const localWave='), lw=s.slice(i,s.indexOf('\n  /* 1.14.87',i)), m=s.match(/wave:\(\(\)=>\{ const lw=localWave[\s\S]*?waveOff:localWave\(mm,ws,nn\(at\('wind_direction_10m',i\)\)\)!=null\?nn\(mm\.wave\):null/)[0];
  const f=new Function('EXP','mm','ws','dir',lw+';const nn=v=>v==null?null:v, at=()=>dir, i=0; return {'+m+'};'); let red=0;
  for(const km of [0.5,3,10,19,25]) for(const wave of [null,0.1,0.6,1.3,2.5]) for(const ww of [null,0,0.4,1.2]) for(const sw of [null,0,0.3,1]) for(const ws of [null,0,5,15,30]) for(const dir of [null,0,180]){ const r=f({r:{dirs:Array(16).fill({km})},hs:(u,k)=>0.03*u*Math.sqrt(k)},{wave,ww,sw},ws,dir); if(r.wave!==wave){ red++; assert.equal(r.waveOff,wave); } }
  assert.ok(red>100); });
test('τέλος εξόδου: «Στρώματα» και καμπανάκι ξαναφαίνονται',()=>{ assert.match(S('v4/map-view.js'),/if\(trip\) return colTrip\(\); \['colt1','colt2','colt3','colt4','colt5','colover','colopp'\]\.forEach/); }); // ΔΗΛΩΜΕΝΗ ΑΛΛΑΓΗ m-trip-gear: και η νέα κλάση colt5 (κρυμμένο κουμπί εργαλείων) καθαρίζει μετά την έξοδο
test('ο σταυρός ξαναζωγραφίζεται όταν αλλάζει το σημείο του',()=>{ assert.match(S('v4/wxfx.js'),/&&B\.crossDraw\) setTimeout/); assert.match(S('v4/map-view.js'),/B\.crossDraw=function\(\)\{ crossSync\(\); \}/); });
test('παλιός άνεμος κρίνεται από την ώρα των δεδομένων (8 ώρες), και νέο πλέγμα με ίδιες ώρες δεν παίρνει παλιές τιμές',()=>{ const s=S('v4/wxtop.js');
  const m=s.match(/stale:function\(\)\{ try\{([\s\S]*?)\}catch\(e\)\{ return false; \} \}/)[1]; const f=(meta,q=false,o=false)=>new Function('W','quietOn','qOldH','QOLD',m)(()=>({meta:()=>meta}),()=>q,()=>o,1);
  const ago=h=>new Date(Date.now()-h*36e5).toISOString(); assert.equal(f({src:'cache',at:ago(9)}),true); assert.equal(f({src:'cache',at:ago(4)}),false); assert.equal(f({src:'direct',at:null}),false); assert.equal(f({src:'direct',at:null},false,true),true); assert.equal(f({src:'cache',at:ago(4)},false,true),false); assert.equal(f({src:'cache',at:'χχ'},false,true),true); assert.equal(f({src:'stale',at:ago(1)}),true); assert.equal(f({src:'direct',at:null},true,true),true);
  assert.match(s,/serKey===key&&ser\.t===hs\) return ser/); });
test('μόνο Βροχή και καταιγίδα κοντά: η μαζεμένη κάρτα το γράφει, δεν λέει σκέτο «Χωρίς βροχή»',()=>{ assert.match(S('v4/wxcard.js'),/x\.th==='n'\?T\('Καταιγίδα κοντά'/); });
test('παλιός άνεμος: ούτε η πάνω κάρτα γράφει «✓», το «✕» μένει',()=>{ const W=S('v4/wxtop.js'), i=W.indexOf('function lvMap(s){'), k=W.indexOf('function lvMap0(s){'), f=new Function('var gs=[4]; function sdMap(){return {};} function dayKey(){return 0;} function gSt(s,m){return gs.indexOf(m)>=0;} function sdUnk(){return false;}'+W.slice(i,W.indexOf('\n',i))+'\n'+W.slice(k,W.indexOf('\n',k))+'}\nreturn lvMap;')(); assert.deepEqual(f({ms:[1,2,3,4],lv:[0,1,2,0],old:true}),{1:-1,2:1,3:2,4:1}); assert.match(W,/old:oldW\}/); });
test('λιμάνι πολύ μακριά: δεν δίνει απόσταση, χρόνο, «δεν προλαβαίνεις»· ταξίδι που ξεκίνησε από αυτό το κρατά',()=>{ const s=S('v4/smart.js'), g=s.match(/function distKm\([\s\S]*?\n/)[0], h=s.match(/function homeFar\([\s\S]*?\n/)[0], R=s.match(/[ ,]R=[^,;]+/)[0].slice(1);
  const mk=(t)=>new Function('B','var '+R+';'+g+h+'return homeFar;')({trip:{track:()=>t||null}}); const lon={lat:51.5,lon:0.5}, paf={lat:34.75,lon:32.4}, kas={lat:36.15,lon:29.59};
  assert.equal(mk()(paf,lon),true); assert.equal(mk()(paf,{lat:34.7,lon:33.05}),false); assert.equal(mk({id:'a',pts:[[34.75,32.41]]})(kas,paf),false); assert.equal(mk({pts:[]})(kas,paf),true); assert.equal(mk()(paf,null),false);
  assert.match(S('v4/storm-trip.js'),/B\.homeFar\(p,hm\)/); });
test('m-cross-keep: επιστροφή στο σημείο χωρίς δεύτερο πήδημα· δάχτυλο κάτω → περιμένει και μετά ακυρώνει· σύρσιμο ακυρώνει',async()=>{ const s=S('v4/map-view.js'), i=s.indexOf('var ckR=0'), j=s.indexOf('B.crossDraw=function(){ crossSync(); };',i), src=s.slice(i,j); let pans=[], y=100, last=null; const L={}, T=[];
  const B={crossXY:{x:0,y:100,rot:0},crossToLL:(x,yy)=>({x,y:yy})}; B.crossAt=()=>{ const o=B.crossXY.y; B.crossKeep(o,y,'1x1'); B.crossXY={x:0,y,rot:0}; };
  const map={panBy:p=>pans.push(p[1]),getSize:()=>({x:0,y:0}),latLngToContainerPoint:l=>l,project:l=>l,unproject:p=>({x:p[0],y:p[1]})};
  const doc={addEventListener:(n,f)=>{ (L[n]=L[n]||[]).push(f); },body:{classList:{contains:c=>c==='mapon'||c==='mapclean'}}};
  const st=(f,ms)=>{ T.push(f); return T.length; }, ct=n=>{ if(n) T[n-1]=null; }, run=n=>{ while(n--){ const q=T.splice(0); q.forEach(f=>f&&f()); } };
  const A=new Function('B','map','document','setTimeout','clearTimeout','root','pk','crossSync',src+';return {crossCen,ckStop};')(B,map,doc,st,ct,true,null,()=>{});
  const down=()=>L.pointerdown.forEach(f=>f()), up=()=>L.pointerup.forEach(f=>f()); down(); up(); B.crossAt(); 
  y=180; B.crossAt(); run(3); assert.deepEqual(pans,[-80]); y=100; A.crossCen({x:0,y:0},5); run(5); assert.deepEqual(pans,[-80]);
  y=180; down(); B.crossAt(); run(20); assert.equal(pans.length,1); run(200); up(); run(5); assert.equal(pans.length,1); y=100; B.crossAt(); A.ckStop(); run(5); assert.equal(pans.length,1); });

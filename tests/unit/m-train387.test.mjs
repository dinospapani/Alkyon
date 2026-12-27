/* train-387 */
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
const S=f=>fs.readFileSync(new URL('../../'+f,import.meta.url),'utf8');
test('μειωμένο κύμα ακτής υπάρχει ΜΟΝΟ μαζί με το κύμα ανοιχτά (waveOff): ποτέ ψεύτικο «✓» επειδή λείπει',()=>{
  const s=S('forecast.js'), i=s.indexOf('const localWave='), lw=s.slice(i,s.indexOf('\n  /* 1.14.87',i)), m=s.match(/wave:\(\(\)=>\{ const lw=localWave[\s\S]*?waveOff:localWave\(mm,ws,nn\(at\('wind_direction_10m',i\)\)\)!=null\?nn\(mm\.wave\):null/)[0];
  const f=new Function('EXP','mm','ws','dir',lw+';const nn=v=>v==null?null:v, at=()=>dir, i=0; return {'+m+'};'); let red=0;
  for(const km of [0.5,3,10,19,25]) for(const wave of [null,0.1,0.6,1.3,2.5]) for(const ww of [null,0,0.4,1.2]) for(const sw of [null,0,0.3,1]) for(const ws of [null,0,5,15,30]) for(const dir of [null,0,180]){ const r=f({r:{dirs:Array(16).fill({km})},hs:(u,k)=>0.03*u*Math.sqrt(k)},{wave,ww,sw},ws,dir); if(r.wave!==wave){ red++; assert.equal(r.waveOff,wave); } }
  assert.ok(red>100); });
test('τέλος εξόδου: «Στρώματα» και καμπανάκι ξαναφαίνονται',()=>{ assert.match(S('v4/map-view.js'),/if\(trip\) return colTrip\(\); \['colt1','colt2','colt3','colt4','colover','colopp'\]\.forEach/); });
test('ο σταυρός ξαναζωγραφίζεται όταν αλλάζει το σημείο του',()=>{ assert.match(S('v4/wxfx.js'),/&&B\.crossDraw\) setTimeout/); assert.match(S('v4/map-view.js'),/B\.crossDraw=function\(\)\{ crossSync\(\); \}/); });
test('παλιός άνεμος κρίνεται από την ώρα των δεδομένων (8 ώρες), και νέο πλέγμα με ίδιες ώρες δεν παίρνει παλιές τιμές',()=>{ const s=S('v4/wxtop.js');
  const m=s.match(/stale:function\(\)\{ try\{([\s\S]*?)\}catch\(e\)\{ return false; \} \}/)[1]; const f=(meta,q=false,o=false)=>new Function('W','quietOn','qOldH','QOLD',m)(()=>({meta:()=>meta}),()=>q,()=>o,1);
  const ago=h=>new Date(Date.now()-h*36e5).toISOString(); assert.equal(f({src:'cache',at:ago(9)}),true); assert.equal(f({src:'cache',at:ago(4)}),false); assert.equal(f({src:'direct',at:null}),false); assert.equal(f({src:'stale',at:ago(1)}),true); assert.equal(f({src:'direct',at:null},true,true),true);
  assert.match(s,/serKey===key&&ser\.t===hs\) return ser/); });
test('μόνο Βροχή και καταιγίδα κοντά: η μαζεμένη κάρτα το γράφει, δεν λέει σκέτο «Χωρίς βροχή»',()=>{ assert.match(S('v4/wxcard.js'),/x\.th==='n'\?T\('Καταιγίδα κοντά'/); });

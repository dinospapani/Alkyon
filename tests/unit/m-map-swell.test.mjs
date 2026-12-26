/* m-map-swell (Dinos 26/12/2026 00:36): στον Χάρτη το swell κοντά στην ακτή έβγαινε στο μισό, γιατί μοντέλο χωρίς swell (ECMWF WAM) μετρούσε ως 0 */
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import vm from 'node:vm';
const rd=f=>fs.readFileSync(new URL('../../'+f,import.meta.url),'utf8');
const S=rd('seastate.js');
/* ο αληθινός κώδικας: πυρήνας + seastate.js ως το σημείο που ζητά χάρτη Leaflet (γυρίζει μόνο του χωρίς αυτόν) */
const ctx={atob,console,Math,Date,Object,Promise,isFinite,parseInt,setTimeout,navigator:{onLine:true},localStorage:{getItem(){return null;},setItem(){}},document:{querySelector(){return null;},createElement(){return {style:{},setAttribute(){},appendChild(){}};},head:{appendChild(){}},documentElement:{lang:'el'},getElementById(){return null;}},
  fetch:async u=>({ok:true,json:async()=>JSON.parse(rd(u.split('/').pop()))})}; ctx.window=ctx; ctx.ALKYON_BASE=''; vm.createContext(ctx);
vm.runInContext(rd('seastate-core.js'),ctx); vm.runInContext(S,ctx);
const SS=ctx.AlkyonSeaState, SC=ctx.AlkyonSeaCore;
const T0='2026-12-27T11:00', L={la0:34,la1:36,lo0:33,lo1:35,nla:3,nlo:3};
const m=(name,h,sh,sd,st,o)=>Object.assign({name,L,t:[T0],h:Array(9).fill([h]),tp:Array(9).fill([6]),wd:Array(9).fill([180]),sh:Array(9).fill([sh]),sd:Array(9).fill([sd]),st:Array(9).fill([st])},o);
const MF=m('MF',1.1,1.0,180,8), EC=m('EC',1.1,null,null,null);
const cell=await SC.cellLoad(34.975,33.985), W5={sp:5,dir:180}, W15={sp:15,dir:180};
const at=(waves,w=W5,cl=cell)=>SS.calc(cl,34.975,33.985,w,[],SS.prep(T0,{wind:null,waves}));
const near=(a,b,e=0.011)=>assert.ok(Math.abs(a-b)<=e,a+' ≠ '+b);
test('το σημείο είναι σε κελί ακτής κάτω από 2 km (εκεί δεν μετρά το ύψος του μοντέλου)',()=>{ assert.ok(cell); assert.ok(SC.distKm(cell)<2); });
test('μοντέλο χωρίς swell δεν μοιράζει στη μέση: 1 + null = 1',()=>{ const a=at([MF]), b=at([EC,MF]); near(b.swell.h,1); near(b.hs,a.hs); near(b.swellEff,a.swellEff); assert.equal(b.noSwell,false); assert.ok(a.hs>0.8,'όχι ψεύτικη μπουνάτσα'); assert.equal(Math.round(b.tSwell),8); });
test('πραγματικό 0 μετρά κανονικά: 1 + 0 = 0,5, και χωρίς διεύθυνση',()=>{ near(at([MF,m('Z',0.2,0,90,4)]).swell.h,0.5); near(at([MF,m('Z',0.2,0,null,null)]).swell.h,0.5); });
test('δύο μοντέλα με swell: μέσος όρος όπως πριν',()=>{ near(at([MF,m('B',0.9,0.6,180,7)]).swell.h,0.8); });
test('ύψος χωρίς διεύθυνση = άγνωστο, όχι βοριάς',()=>{ const r=at([MF,m('X',1.0,0.9,null,7)]); near(r.swell.h,1); near(r.swell.dir,180,0.5); });
test('κανένα swell: το κύμα ανοιχτά με ένδειξη, ποτέ 0,1 m',()=>{ for(const ws of [[EC],[EC,m('E2',0.9,null,null,null)]]){ const r=at(ws), mm=ws.reduce((q,x)=>q+x.h[0][0],0)/ws.length; assert.equal(r.noSwell,true); assert.equal(r.unc,true); assert.equal(r.swell,null); near(r.hs,mm); assert.equal(r.capped,false); assert.ok(r.lo<=r.windSea+1e-6); assert.ok(r.hi>=r.hs&&r.lo<=r.hs); near(r.wdir,180,0.5); near(r.period,6); } });
test('κανένα swell και δυνατός άνεμος: ποτέ κάτω από το κύμα ανέμου',()=>{ const r=at([m('E',0.2,null,null,null)],W15); assert.ok(r.hs>=r.windSea-1e-6&&r.hi>=r.hs); });
test('λείπει ολόκληρος πίνακας swell: ίδιο με null, χωρίς σφάλμα',()=>{ const no=m('N',1.1,1,1,1,{sh:Array(9).fill(undefined),sd:Array(9).fill(undefined),st:Array(9).fill(undefined)}); near(at([MF,no]).swell.h,1); assert.equal(at([no]).noSwell,true); });
test('ανά κόμβο και ώρα: κόμβοι με κενό swell δεν κατεβάζουν τους διπλανούς',()=>{ const sh=Array(9).fill(0).map((_,i)=>[i%2?null:1]); const st=sh.map(v=>[v[0]==null?null:8]), r=at([m('P',1.1,1,180,8,{sh,st})]); near(r.swell.h,1); near(r.tSwell,8); near(r.swell.dir,180,0.5); assert.equal(r.noSwell,false); });
test('περίοδος swell: ένας κόμβος με τιμή και οι άλλοι κενοί = η τιμή του',()=>{ const st=Array(9).fill(0).map((_,i)=>[i===4?9:null]), r=at([m('Q',1.1,1,180,8,{st})]); near(r.swell.h,1); near(r.tSwell,9); });
test('χωρίς κανένα μοντέλο: όπως πριν (όχι noSwell)',()=>{ const r=at([]); assert.equal(r.noSwell,false); assert.ok(r.hs>=0); });
test('ποτέ κάτω από πριν: κάθε συνδυασμός με null ≥ την τιμή που έβγαινε με 0',()=>{ for(const [h,s,d] of [[0.5,0.3,90],[1.5,1.2,180],[2.5,2.2,225],[1,0.8,0]]) for(const w of [W5,W15]){ const M=m('M',h,s,d,8), o=at([M,m('Z',h,0,0,0)],w), n=at([M,m('Z',h,null,null,null)],w); assert.ok(n.hs>=o.hs-1e-6,JSON.stringify([h,s,d,w.sp,o.hs,n.hs])); } });
test('το φύλλο σημείου και οι πληροφορίες το λένε',()=>{ assert.match(rd('v4/map-view.js'),/else if\(r\.noSwell\) row\('Swell',T\('λείπουν στοιχεία/); assert.match(S,/if\(r\.noSwell\) main\.push/); });

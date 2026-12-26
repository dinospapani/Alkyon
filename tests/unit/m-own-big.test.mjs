/* m-own-big + m-own-zone (Dinos 26/12/2026 18:56) */
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import path from 'node:path'; import {fileURLToPath} from 'node:url'; import {build} from '../../tools/own_zone_build.mjs';
const R=path.join(path.dirname(fileURLToPath(import.meta.url)),'../..'), rd=f=>fs.readFileSync(path.join(R,f),'utf8');
const cut=(s,a,b)=>s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)));
const C=EN=>{ const s=rd('v4/wxcard.js'); return new Function('T','esc','vtxt',cut(s,'function ownCell(','function updTxt(')+'return {ownCell,ownLine};')((a,b)=>EN?b:a,x=>String(x).replace(/</g,'&lt;'),v=>v.toFixed(1).replace('.',EN?'.':',')+' m'); };
test('αριθμός Alkyon: ποτέ χωρίς «ίσως ψηλότερο» ή «πάνω από όριο»· χωρίς εκτίμηση «–» με λόγο',()=>{
  const {ownCell,ownLine}=C(false), t=h=>h.replace(/<[^>]+>/g,'|');
  assert.match(t(ownCell({v:0.6,n:'≈ 0,6 m'},null)),/Κύμα Alkyon.*≈.*0,6.*m.*ίσως ψηλότερο/); assert.match(t(ownCell({v:0.2,n:'< 0,3 m'},null)),/&lt;.*0,3/);
  assert.match(ownCell({v:1.1,n:'≈ 1,1 m',warn:true},null),/own warn.*πάνω από όριο/); assert.match(ownLine({v:1.1,warn:true},null,6,false),/δοκιμή, ίσως ψηλότερο/);
  for(const [o,w,x] of [[{v:null},null,/χωρίς αριθμό/],[null,'late',/ως 72 ώρες/],[null,'load',/φορτώνει/],[null,'miss',/λείπουν στοιχεία/]]){ const h=t(ownCell(o,w)); assert.match(h,/\|–\|/); assert.match(h,x); assert.doesNotMatch(h,/\d,\d/); }
  assert.match(ownLine({v:.6},null,6,true),/Περίοδος ανοιχτά 6 s · Alkyon: δοκιμή · όρια από τα ανοιχτά/); assert.doesNotMatch(ownLine({v:.6},null,6,false),/όρια από/); assert.match(ownLine({v:null},null,6,true),/δεν δίνουμε αριθμό εδώ, κοίτα τα ανοιχτά/); assert.match(ownLine({v:.6,hi:true},null,6,true),/πάνω από τα ανοιχτά/); assert.match(ownLine(null,'late',0,true),/^Alkyon: μόνο ως 72 ώρες$/);
  for(const s of [ownCell({v:.6,n:'≈ 0,6 m'},null)+ownLine({v:.6},null,6,true)]) assert.doesNotMatch(s,/επαληθευμ|ασφαλ|ακριβ/i); });
test('κάτω από το 30 % των ανοιχτών (≥ 0,5 m) → κανένας αριθμός',()=>{ const s=rd('v4/waveat.js'); let W; const f=new Function('window','B','waveNow','fmt',cut(s,'function waveOwn(','/* m-own-big: γιατί')+'return waveOwn;')({AlkyonSeaCore:{ALG:'w2a'}},{T:a=>a},()=>W,v=>v.toFixed(1)+' m');
  const g=(v,o,m)=>{ W={src:'coast',w2:true,spot:v,open:m||o}; return f(0,0,0,o,1.5).v; }; assert.equal(g(0.35,1.2),null); assert.equal(g(0.4,1.2),0.4); assert.equal(g(0.14,0.5),null); assert.equal(g(0.1,0.4),0.1); assert.equal(g(0.4,1.2,1.5),null); });
test('σταυρός: «ανοιχτά» δίπλα στο κύμα μόνο όταν χρειάζεται',()=>{ const s=rd('v4/wxpill.js'); assert.match(s,/o\.off\?T\(' ανοιχτά',' open sea'\)/); assert.match(s,/off:!!\(own\|\|\(B\.ownZone&&B\.ownZone\.shown\(\)\)\)/); });
test('τελείες: το αρχείο ταιριάζει με τα πλακίδια ακτής cx_*',async()=>{ const f=rd('v4/data/own-zone.json'); assert.equal(await build(),f,'τρέξε: node tools/own_zone_build.mjs'); assert.ok(f.length<30000); });
test('τελείες: πότε φαίνονται, και αποκωδικοποίηση',()=>{ const AK={T:a=>a}; new Function('window','document','setInterval','setTimeout','MutationObserver',rd('v4/ownzone.js'))({AK,addEventListener(){}},{body:{classList:{contains:()=>false}},addEventListener(){}},()=>0,()=>1,class{observe(){}});
  const H=3600000, now=1e6*H+5e5, ok={sea:true,trip:false,flag:true,w2:true,ms:now,now,z:10}, w=o=>AK.ownZone._want({...ok,...o}); assert.equal(w({}),true); for(const o of [{sea:false},{trip:true},{flag:false},{w2:false},{ms:null},{ms:now-2*H},{ms:now+73*H},{z:7},{z:14}]) assert.equal(w(o),false,JSON.stringify(o)); assert.equal(w({ms:now+71*H}),true);
  const d=AK.ownZone._decode(JSON.parse(rd('v4/data/own-zone.json'))); assert.ok(d.length>10&&d.every(l=>l.every(q=>q[0]>33&&q[0]<=42&&q[1]>18&&q[1]<36))); assert.ok(d.some(l=>l.some(q=>q[0]>34.7&&q[0]<35.2&&q[1]>32&&q[1]<32.35)),'δυτική Κύπρος'); assert.deepEqual(AK.ownZone._decode({v:2}),[]);
  const O={local:(x,y)=>({x:200+.6*(x-100)-.8*(y-90),y:150+.8*(x-100)+.6*(y-90)})}, p=O.local(37,260), q=AK.ownZone._scr(p,null,O); assert.ok(Math.abs(q.x-37)<1e-6&&Math.abs(q.y-260)<1e-6);
  const src=rd('v4/ownzone.js'); assert.match(src,/if\(at\)\{/); assert.match(src,/όχι όριο ασφαλείας/); });
test('διακόπτης, φόρτωση, SHELL',()=>{ assert.match(rd('v4/flags.js'),/ownzone:/); assert.match(rd('v4/lazy.js'),/'ownzone\.js'/); assert.match(rd('v4/sw.js'),/'ownzone\.js'/); });

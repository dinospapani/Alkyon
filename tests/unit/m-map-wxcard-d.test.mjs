/* m-map-wxcard-d (Dinos 25/12/2026 17:52, 18:05): κύμα που άλλαζε μόνο του, άνεμος στη μισή οθόνη, γυρισμένος χάρτης */
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import vm from 'node:vm';
const rd=f=>fs.readFileSync(new URL('../../'+f,import.meta.url),'utf8');
const S=rd('seastate.js'), i0=S.indexOf('function keep4(rs)'), i1=S.indexOf('window.AlkyonSeaState.stateAt=');
const latS=S.slice(S.indexOf('function latSample('),S.indexOf('/* προετοιμασία για τη χρονική στιγμή'));
const j0=S.indexOf('window.AlkyonSeaState.seriesAt='), j1=S.indexOf('window.AlkyonSeaState.ready=');
const ctx={window:{AlkyonSeaState:{},__ndSeaRegs:[]},REG:null,Math,Date,Object,isFinite}; Object.assign(ctx,{setInterval(){},navigator:{},document:{}}); vm.createContext(ctx);
vm.runInContext('var REG=null;'+latS+S.slice(i0,i1)+S.slice(i1,S.indexOf('\n',i1))+'\n'+S.slice(j0,j1),ctx);
const L={la0:34,la1:36,lo0:32,lo1:34,nla:3,nlo:3}, T0=['2026-12-27T11:00'], b={s:34,n:36,w:32,e:34};
const wm=(name,h)=>({name,L,t:T0,h:Array(9).fill([h]),tp:Array(9).fill([5]),wd:Array(9).fill([0])});
const reg=(o)=>Object.assign({b,at:Date.now(),t0:Date.now(),done:true,fail:{},waves:[]},o);
const at=()=>{ const r=ctx.window.AlkyonSeaState.seriesAt(35,33); return [r&&+r.h[0].toFixed(3),ctx.window.AlkyonSeaState.stateAt(35,33).st]; };
test('η έτοιμη περιοχή μένει ώσπου να γίνει έτοιμη και η νέα (1,3 → 1,2 → 1,1 δεν ξαναγίνεται)',()=>{
  const old=reg({waves:[wm('A',1.2),wm('B',1.4)]}), nw=reg({done:false,waves:[]}); ctx.window.__ndSeaRegs=[nw,old];
  assert.deepEqual(at(),[1.3,'']); nw.waves.push(wm('A',1.2)); assert.deepEqual(at(),[1.3,'']); nw.waves.push(wm('B',1.0)); nw.done=true; assert.deepEqual(at(),[1.1,'']); });
test('πρώτη φόρτωση: «load», μετά τα 12″ «part», με τη χειρότερη τιμή',()=>{
  const r=reg({done:false,waves:[]}); ctx.window.__ndSeaRegs=[r]; assert.equal(ctx.window.AlkyonSeaState.stateAt(35,33).st,'load');
  r.waves.push(wm('A',0.9)); assert.deepEqual(at(),[0.9,'load']); r.t0-=13000; assert.deepEqual(at(),[0.9,'part']); r.waves.push(wm('B',0.5)); assert.deepEqual(at(),[0.9,'part']); r.done=true; assert.deepEqual(at(),[0.7,'']); });
test('αποτυχία λήψης = λείπει· μοντέλο που δεν καλύπτει την περιοχή ΔΕΝ λείπει',()=>{
  ctx.window.__ndSeaRegs=[reg({waves:[wm('A',0.8)],fail:{B:1}})]; assert.equal(at()[1],'part');
  ctx.window.__ndSeaRegs=[reg({waves:[wm('A',0.8)]})]; assert.equal(at()[1],'');
  ctx.window.__ndSeaRegs=[reg({waves:[wm('A',0.8),wm('C',0.6)],fail:{B:1}})]; assert.equal(at()[1],'','το εφεδρικό καλύπτει την αποτυχία');
  ctx.window.__ndSeaRegs=[]; assert.equal(ctx.window.AlkyonSeaState.seriesAt(35,33),null); });
test('διαφωνία, μοντέλο που τελειώνει νωρίτερα, παλιό κύμα: δεν περνούν ως πλήρη',()=>{
  const sr=()=>ctx.window.AlkyonSeaState.seriesAt(35,33); ctx.window.__ndSeaRegs=[reg({waves:[wm('A',0.4),wm('B',1.4)]})]; assert.ok(Math.abs(sr().h[0]-0.9)<1e-9&&Math.abs(sr().hx[0]-1.4)<1e-9&&!sr().part[0]);
  const T2=[T0[0],'2026-12-27T12:00'], w2=(n,a)=>({name:n,L,t:T2,h:Array(9).fill(a),tp:Array(9).fill([5,5]),wd:Array(9).fill([0,0])}); ctx.window.__ndSeaRegs=[reg({waves:[w2('A',[0.5,0.6]),w2('B',[0.7,null])]})]; assert.deepEqual([...sr().part],[false,true]);
  const nocov=w2('B',[null,null]); ctx.window.__ndSeaRegs=[reg({waves:[w2('A',[0.5,0.6]),nocov]})]; assert.deepEqual([...sr().part],[false,false]);
  ctx.window.__ndSeaRegs=[reg({t0:Date.now()-9*3600e3,waves:[wm('A',0.4),wm('B',0.5)]})]; assert.equal(ctx.window.AlkyonSeaState.stateAt(35,33).st,'old'); });
test('5 συνεχόμενες αποτυχίες (αδύναμο σήμα): η έτοιμη πρόγνωση μένει',()=>{ const good=reg({waves:[wm('A',1.2),wm('B',1.4)]}); let rs=[good]; for(let i=0;i<5;i++){ rs.unshift(reg({waves:i%2?[wm('A',0.2)]:[],fail:{A:1,B:1}})); ctx.keep4(rs); } assert.equal(rs.length,4); assert.ok(rs.includes(good)); ctx.window.__ndSeaRegs=rs; assert.deepEqual(at(),[1.3,'']); });
test('μισοφορτωμένο μοντέλο: ζητιέται το εφεδρικό, και νέα προσπάθεια σε 5′ χωρίς ανοιχτό Κύμα',()=>{ assert.match(S,/i>=2&&R\.waves\.filter\(function\(x\)\{ return !R\.fail\[x\.name\]; \}\)\.length>=2/); assert.match(S,/if\(!regFull\(R\)\) R\.at=Date\.now\(\)-3300000/); assert.match(S,/setInterval\(function\(\)\{ try\{ if\(!REG\|\|!REG\.done/); });
test('wxtop: όσο φορτώνει ούτε «✓» ούτε «!», το «✕» μένει· με μοντέλο που λείπει ποτέ «✓»',()=>{ const W=rd('v4/wxtop.js');
   /* δηλωμένη αλλαγή m-map-offwx: παλιά στοιχεία («od») */ assert.match(W,/if\(wq\.st==='load'&&lvv<2\)\{ lvv=-1; od=false; \}/); assert.match(W,/mi=wq\.st==='old'\?'o':wq\.st==='part'\|\|\(sw\.part&&sw\.part\[k\]\)\?'m':[^;]*>Lh\.wave\?'d'\+sw\.hx\[k\]\.toFixed\(2\):''; if\(l0===0&&\(mi==='q'\|\|mi==='o'\)\)\{ od=true; lvv=-1; \}[^\n]*? lvv=lvFix\(/); assert.match(W,/'\|'\+wq\.key;/); });
test('άνεμος: ο καμβάς ακολουθεί το resize του ΧΑΡΤΗ και ξαναμετρά όταν φαίνεται ξανά',()=>{ const W=rd('windmap.js');
  assert.match(W,/map\.on\('resize',refit\)/); assert.match(W,/if\(shown\) refit\(\)/); assert.match(rd('v4/bgmem.js'),/AlkyonWindMap\.refit\(\)/); });
test('μία μετατροπή γωνίας για σταυρό, καιρό, βάθος και αποθήκευση· καμία επιστροφή στο κέντρο του χάρτη',()=>{ const M=rd('v4/map-view.js'), X=rd('v4/wxfx.js');
  assert.match(X,/B\.crossToLL=function/); assert.match(M,/function crossLLNow\(\)[^\n]*B\.crossToLL\(o\.x,o\.y,o\.rot\)/); assert.match(M,/function underCross\(ll,z\)[^\n]*B\.crossToLL/); assert.ok(!/rot\?map\.getCenter\(\)/.test(X)); });
test('η εκτίμηση ακτής δεν γράφεται πουθενά στον Χάρτη',()=>{ for(const f of ['v4/wxcard.js','v4/wxpill.js','v4/map-view.js']) assert.ok(!/Κύμα ακτής ≈|στην ακτή ≈ ','at|low\.push\(ct\)/.test(rd(f)),f); });

/* m-map-wxcard-c (25/12/2026): ανοιχτή κάτω κάρτα καιρού: γιατί σταματά το «✓», τι έρχεται αργότερα τη μέρα, εικονίδια στον σταυρό. */
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import vm from 'node:vm';
const R=p=>fs.readFileSync(new URL('../../'+p,import.meta.url),'utf8'), HR=3600000, BOLT='⚡\uFE0E', nb=s=>s.replace(/\u00a0/g,' ');
function load(EN,file='v4/wxcard.js'){ const AK={EN,T:(a,b)=>EN?b:a,ls:{get:(k,d)=>d,set(){}},arrowSvg:()=>'<svg data-a=""></svg>',wxTop:{fmt:{wind:k=>Math.round(k)+' kn',wave:m=>m.toFixed(1)+' m',hour:()=>'Τετ 14:00'}}};
  const w={AK,addEventListener(){},requestAnimationFrame(){ return 1; }};
  const ctx={window:w,document:{body:{classList:{contains:()=>false,toggle(){}}},documentElement:{style:{setProperty(){}}},createElement:()=>({style:{},setAttribute(){},append(){},addEventListener(){},classList:{toggle(){}}}),addEventListener(){}},requestAnimationFrame:()=>1,setInterval(){},setTimeout(){},clearTimeout(){},MutationObserver:class{ observe(){} },isFinite,isNaN,Date,Math,String,Number};
  vm.createContext(ctx); vm.runInContext(R(file),ctx); return AK; }
const D=['Κυρ','Δευ','Τρί','Τετ','Πέμ','Παρ','Σάβ'], hl=(ms)=>{ const d=new Date(ms); return D[d.getDay()]+' '+String(d.getHours()).padStart(2,'0')+':00'; };
/* 3 μέρες από Σάβ 26/12/2026 00:00· φως 07–16· fn(ώρα από την αρχή) → {lv,k} ή null */
function ser(fn,n=72){ const t0=new Date(2026,11,26).getTime(), ms=[], h=[]; for(let i=0;i<n;i++){ ms.push(t0+i*HR); h.push(0.4); }
  return {s:{ms,h},at:i=>{ const H=i%24, q=fn(i); if(q) return q; return H<7||H>16?{lv:1,k:'night',n:true}:{lv:0,k:''}; }}; }
const no=()=>false, W={lv:2,k:'wave'};

test('μόνο νύχτα: «ως το σκοτάδι (17:00)», χωρίς «μετά»· αν ο καιρός χαλάει ως 3 ώρες μετά το σκοτάδι, το λέει', ()=>{ const C=load(false).wxCard; let {s,at}=ser(()=>null);
  assert.equal(C._okLine(s,10,at,no,hl),'✓ Μέσα στα όριά σου ως το σκοτάδι (17:00)');
  ({s,at}=ser(i=>i>=19&&i<24?W:null)); assert.equal(C._okLine(s,10,at,no,hl),'✓ Μέσα στα όριά σου ως το σκοτάδι (17:00) · μετά κύμα');
  ({s,at}=ser(i=>i>=22&&i<24?W:null)); assert.equal(C._okLine(s,10,at,no,hl),'✓ Μέσα στα όριά σου ως το σκοτάδι (17:00)'); });
test('καιρός: «ως Σάβ 14:00 · μετά …», πρώτη η καταιγίδα· κενό: «μετά χωρίς δεδομένα»· μέρες 5–7: «ενδεικτικό»', ()=>{ const C=load(false).wxCard;
  for(const [k,t] of [['wave','κύμα'],['wind','άνεμος'],['gust','ριπές'],['steep','κοντό κύμα'],['cap','πιθανή καταιγίδα']]){ const {s,at}=ser(i=>i===14?{lv:1,k}:null); assert.equal(C._okLine(s,10,at,no,hl),'✓ Μέσα στα όριά σου ως Σάβ 14:00 · μετά '+t); }
  let {s,at}=ser(i=>i===14?{lv:1,k:'gust'}:i===16?{lv:2,k:'storm'}:null); assert.match(C._okLine(s,10,at,no,hl),/μετά καταιγίδα$/);
  ({s,at}=ser(i=>i===13?{lv:-1,k:''}:null)); assert.equal(C._okLine(s,10,at,no,hl),'✓ Μέσα στα όριά σου ως Σάβ 13:00 · μετά χωρίς δεδομένα');
  ({s,at}=ser(()=>null,13)); assert.equal(C._okLine(s,10,at,no,hl),'✓ Μέσα στα όριά σου ως Σάβ 13:00 · μετά χωρίς δεδομένα');
  ({s,at}=ser(()=>null)); assert.match(C._okLine(s,10,at,()=>true,hl),/· ενδεικτικό$/); s.h[10]=null; assert.match(C._okLine(s,10,at,no,hl),/^✓ Άνεμος και ριπές μέσα/); });
test('νύχτα μέσα στα όρια: και το πρώτο «!» και το «✕» της ΙΔΙΑΣ μέρας, μόνο μετά την επιλεγμένη ώρα', ()=>{ const C=load(false).wxCard;
  let {s,at}=ser(i=>i>=8&&i<12?{lv:1,k:'gust'}:i>=12&&i<20?W:null); assert.equal(nb(C._later(s,3,at,no)),' · ! από 08 · ✕ από 12'); assert.equal(C._later(s,21,at,no),''); assert.equal(C._later(s,27,at,no),'');
  assert.equal(nb(C._later(s,3,at,()=>true)),' · ✕ αργότερα'); /* μέρες 5–7: ποτέ ώρα */
  ({s,at}=ser(i=>i===15?{lv:2,k:'storm'}:i===9?{lv:1,k:'gust'}:null)); assert.equal(nb(C._later(s,3,at,no)),' · ✕ '+BOLT+' αργότερα'); assert.ok(!/\d/.test(C._later(s,3,at,no)));
  const v=C._verdict({lv:1,k:'night',L:{},later:' · ✕ από 12'}); assert.equal(v.cls,'night'); assert.equal(v.txt,'☾ Νύχτα · μέσα στα όρια · ✕ από 12'); });
test('«ενδεικτικό» μέσα στο συμπέρασμα· εκτός ορίων ποτέ «ως το σκοτάδι»', ()=>{ const C=load(false).wxCard, L={wind:14,gust:24,wave:0.9};
  assert.match(C._verdict({lv:2,k:'wave',h:1.4,L,ind:true}).txt,/· ενδεικτικό$/); assert.match(C._verdict({lv:1,k:'steep',h:0.6,tp:3,L,ind:true}).txt,/3 s · ενδεικτικό$/); assert.ok(!/σκοτάδι/.test(C._verdict({lv:2,k:'wave',h:1.4,L,until:'night'}).txt)); });
test('αγγλικά', ()=>{ const C=load(true).wxCard, {s,at}=ser(i=>i>=18&&i<20?W:null); assert.equal(C._okLine(s,10,at,no,hl),'✓ Within your limits until dark (17:00) · then waves'); });
test('ετικέτα σταυρού: εικονίδιο πριν από κάθε τιμή μόνο όταν ζητηθεί· η κάρτα, το μενού και το βέλος ρεύματος στον κώδικα', ()=>{ const P=load(false,'v4/wxpill.js').wxPill, o={w:5,d:90,g:8,h:0.4,hd:200,cur:{kn:0.6,dir:120},lv:0,cz:{k:'',lv:0},dh:0,ms:0};
  assert.equal(P._build({...o,ic:1}).html.split('class="wpi"').length,4); assert.ok(!/wpi/.test(P._build(o).html)); assert.ok(!/wpi/.test(P._build({...o,ic:1,mini:true}).html));
  const m=R('v4/map-view.js'); assert.match(m,/classList\.contains\('wxcardopen'\)\); \}/); assert.match(m,/B\.mapTool=\{loc:/); assert.match(m,/visibility=o&&/); /* κρύβεται στη ζωγραφική, δεν σβήνει από το curData */
  const t=R('v4/wxtop.js'); assert.match(t,/limSheet:function\(\)\{ stopPlay\(\)/); assert.match(t,/info:function\(\)\{ stopPlay\(\)/); assert.match(t,/function okUntil\(lv,ms,SD,nw\)/); });
test('κριτές: μέρα που περνά το όριο βεβαιότητας → «αργότερα»· κενό αργότερα το λέει· νύχτα με «!» ποτέ «ως το σκοτάδι»· παλιά δεδομένα από τα μεταδεδομένα', ()=>{ const C=load(false).wxCard;
  let {s,at}=ser(i=>i>=12&&i<20?W:null); const lim=s.ms[6]; assert.equal(nb(C._later(s,3,at,m=>m>=lim)),' · ✕ αργότερα');
  ({s,at}=ser(i=>i===12?{lv:-1,k:''}:null)); assert.equal(C._later(s,3,at,no),' · αργότερα χωρίς δεδομένα');
  ({s,at}=ser(i=>i<5?{lv:1,k:'gust',n:true}:null)); assert.equal(C._until(s,3,at),null);
  assert.match(R('v4/wxcard.js'),/function isStale\(W\)\{ try\{ return !!W\.stale\(\)/); assert.match(R('v4/wxpill.js'),/Wt\.stale\(\)/); });

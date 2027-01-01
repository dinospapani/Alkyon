/* m-map-wxcard β + γ (25/12/2026): κάρτα καιρού ΚΑΤΩ (v4/wxcard.js), πίσω από τη ρύθμιση alkyon-v4-wxcard. Καθαρές συναρτήσεις: 7 μέρες, σύμβολο μέρας, συμπέρασμα ώρας. */
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import vm from 'node:vm';
const R=p=>fs.readFileSync(new URL('../../'+p,import.meta.url),'utf8');
function load(EN){ const AK={EN,T:(a,b)=>EN?b:a,wxTop:{fmt:{wind:k=>Math.round(k)+' kn',wave:m=>(EN?m.toFixed(1):m.toFixed(1).replace('.',','))+' m',hour:()=>EN?'Wed 14:00':'Τετ 14:00'}}};
  const w={AK,addEventListener(){},requestAnimationFrame(){ return 1; }};
  const ctx={window:w,document:{body:{classList:{contains:()=>false,toggle(){}}},documentElement:{style:{setProperty(){}}},createElement:()=>({style:{},setAttribute(){},append(){},addEventListener(){},classList:{toggle(){}}}),addEventListener(){}},requestAnimationFrame:()=>1,setInterval(){},setTimeout(){},clearTimeout(){},MutationObserver:class{ observe(){} },isFinite,Date,Math,String,Number};
  vm.createContext(ctx); vm.runInContext(R('v4/wxcard.js'),ctx); return AK.wxCard; }
const HR=3600000;
/* 8 μέρες ωριαία από τοπικά μεσάνυχτα 23/12/2026· lv(h, μέρα) δίνει την κρίση */
function ser(fn){ const t0=new Date(2026,11,23,0,0,0,0).getTime(), ms=[], lv=[], k=[], nn=[]; for(let i=0;i<8*24;i++){ const m=t0+i*HR, d=new Date(m), day=Math.round((new Date(d.getFullYear(),d.getMonth(),d.getDate()).getTime()-t0)/(24*HR)), q=fn(d.getHours(),day)||{lv:0,k:''}; ms.push(m); lv.push(q.lv); k.push(q.k||''); nn.push(!!q.n); } return {t0,s:{ms},at:i=>({lv:lv[i],k:k[i],n:nn[i]})}; }
const noUnc=()=>({ind:false}), noSd=()=>false, BOLT='⚡\uFE0E';

test('7 μέρες από σήμερα· τμήματα 07–10 / 10–14 / 14–17', ()=>{ const C=load(false), {t0,s,at}=ser(()=>({lv:0})); const D=C._model(s,t0,at,noUnc,noSd);
  assert.equal(D.length,7); assert.equal(JSON.stringify(Array.from(C.SEG).map(a=>Array.from(a))),'[[7,10],[10,14],[14,17]]');
  D.forEach((d,i)=>{ assert.equal(d.ms,new Date(2026,11,23+i).getTime()); assert.deepEqual([...d.segs],[0,0,0]); assert.equal(d.lv,0); assert.equal(d.at,null); assert.equal(d.past,false); });
  assert.equal(C._daySym(D[0]).t,'✓'); assert.equal(C._daySym(D[0]).c,'ok'); });

test('η μέρα παίρνει τη χειρότερη ώρα 07–17 και γράφει την ώρα που αρχίζει (όχι όταν είναι έτσι από το πρωί)', ()=>{ const C=load(false);
  let {t0,s,at}=ser((h,d)=>d===1&&h>=14?{lv:1,k:'gust'}:d===2&&h>=13&&h<15?{lv:2,k:'storm'}:d===3?{lv:2,k:'wave'}:{lv:0}); let D=C._model(s,t0,at,noUnc,noSd);
  assert.deepEqual([...D[1].segs],[0,0,1]); assert.equal(D[1].at,14); assert.equal(C._daySym(D[1]).t,'!'); assert.equal(C._daySym(D[1]).h,14); assert.equal(C._daySym(D[1]).c,'warn');
  assert.deepEqual([...D[2].segs],[1,2,2]); /* μέρα με καταιγίδα: κανένα πράσινο τμήμα */ assert.equal(D[2].at,null); assert.equal(C._daySym(D[2]).t,'✕'+BOLT); assert.equal(C._daySym(D[2]).h,null); assert.equal(C._daySym(D[2]).c,'bad'); assert.equal(D[2].hms,new Date(2026,11,25,13).getTime());
  assert.deepEqual([...D[3].segs],[2,2,2]); assert.equal(D[3].at,null); assert.equal(C._daySym(D[3]).t,'✕'); assert.equal(C._daySym(D[3]).c,'bad'); });

test('νύχτα και ώρες εκτός 07–17 ΔΕΝ μετράνε στη μέρα', ()=>{ const C=load(false), {t0,s,at}=ser(h=>h<7||h>=17?{lv:2,k:'wind',n:true}:{lv:0}); const D=C._model(s,t0,at,noUnc,noSd); D.forEach(d=>{ assert.equal(d.lv,0); assert.deepEqual([...d.segs],[0,0,0]); }); });

test('σήμερα: ό,τι πέρασε είναι γκρι (−2)· αν πέρασαν όλες οι ώρες της μέρας, «–» χωρίς κρίση', ()=>{ const C=load(false), {t0,s,at}=ser(h=>h<12?{lv:2,k:'wave'}:{lv:0});
  let D=C._model(s,t0+12*HR,at,noUnc,noSd); assert.deepEqual([...D[0].segs],[-2,0,0]); assert.equal(D[0].lv,0); /* το κόκκινο πρωί πέρασε: δεν βάφει τη μέρα */
  D=C._model(s,t0+11*HR,at,noUnc,noSd); assert.deepEqual([...D[0].segs],[-2,2,0]); assert.equal(D[0].lv,2); assert.equal(D[0].at,null); /* κόκκινο από την πρώτη ώρα που απομένει → χωρίς ώρα */
  D=C._model(s,t0+19*HR,at,noUnc,noSd); assert.deepEqual([...D[0].segs],[-2,-2,-2]); assert.equal(D[0].past,true); assert.equal(C._daySym(D[0]).t,'–'); assert.equal(D[1].past,false); });

test('ώρες χωρίς δεδομένα ή χωρίς συμπέρασμα: «?», ποτέ «✓»', ()=>{ const C=load(false), {t0,s,at}=ser((h,d)=>d===6?{lv:-1}:{lv:0}); s.ms=s.ms.slice(0,5*24); const D=C._model(s,t0,at,noUnc,noSd);
  assert.deepEqual([...D[5].segs],[-1,-1,-1]); assert.equal(D[5].lv,-1); assert.equal(C._daySym(D[5]).t,'?'); assert.equal(C._daySym(D[5]).c,'na'); assert.equal(C._daySym(D[4]).t,'✓'); });

test('μία πράσινη ώρα και οι υπόλοιπες χωρίς συμπέρασμα → «?», όχι «✓»· μια προειδοποίηση μένει και με κενά', ()=>{ const C=load(false);
  let {t0,s,at}=ser((h,d)=>d===1?(h===9?{lv:0}:{lv:-1}):d===2?(h===11?{lv:1,k:'gust'}:{lv:-1}):{lv:0}); const D=C._model(s,t0,at,noUnc,noSd);
  assert.equal(D[1].lv,-1); assert.equal(C._daySym(D[1]).t,'?'); assert.equal(D[2].lv,1); assert.equal(C._daySym(D[2]).t,'!'); });

test('καταιγίδα: ισόβαθμο «✕» νωρίτερα δεν την κρύβει· καταιγίδα σε όποια ώρα της μέρας (05, 19, 02) τη βάφει', ()=>{ const C=load(false);
  let {t0,s,at}=ser((h,d)=>d===1?(h===10?{lv:2,k:'wave'}:h===13?{lv:2,k:'storm'}:{lv:0}):d===2&&h===5?{lv:2,k:'storm'}:d===3&&h===19?{lv:2,k:'storm'}:d===4&&h===2?{lv:2,k:'storm'}:{lv:0}); const D=C._model(s,t0,at,noUnc,noSd);
  assert.equal(D[1].k,'storm'); assert.equal(D[1].at,null); assert.equal(D[1].hms,new Date(2026,11,24,13).getTime()); assert.equal(D[1].sms,new Date(2026,11,24,13).getTime()); /* το άγγιγμα ανοίγει στην καταιγίδα (13:00), όχι στο κύμα των 10:00 */ assert.equal(C._daySym(D[1]).t,'✕'+BOLT); assert.equal(C._daySym(D[1]).c,'bad');
  assert.equal(D[2].lv,2); assert.equal(D[2].k,'storm'); assert.equal(D[2].hms,new Date(2026,11,25,5).getTime()); assert.equal(D[2].sms,new Date(2026,11,25,5).getTime()); assert.equal(C._daySym(D[2]).c,'bad');
  assert.equal(D[3].lv,2); assert.equal(D[3].hms,new Date(2026,11,26,19).getTime()); assert.equal(C._daySym(D[3]).t,'✕'+BOLT); assert.deepEqual([...D[3].segs],[1,1,1]);
  assert.equal(D[4].lv,2); assert.equal(C._daySym(D[4]).t,'✕'+BOLT); assert.equal(D[5].lv,0); });

test('16:59 → η ώρα 16:00 μετρά ακόμη (now = αρχή της τρέχουσας ώρας)· μέρες 5–7 χωρίς ώρα', ()=>{ const C=load(false);
  let {t0,s,at}=ser((h,d)=>h===16?{lv:2,k:'wind'}:{lv:0}); let D=C._model(s,t0+16*3600000,at,ms=>({ind:ms>=t0+96*3600000}),noSd);
  assert.deepEqual([...D[0].segs],[-2,-2,2]); assert.equal(D[0].lv,2); assert.equal(D[1].at,16); assert.equal(C._daySym(D[1]).h,16); assert.equal(D[5].lv,2); assert.equal(D[5].at,null); assert.equal(C._daySym(D[5]).h,null); });

test('μέρες 5–7: «ενδεικτικό»· πιθανή καταιγίδα της μέρας → «⚡?», ποτέ «✓» και ποτέ «✕» από αυτήν', ()=>{ const C=load(false), {t0,s,at}=ser((h,d)=>d===5?{lv:1,k:'cap'}:{lv:0});
  const D=C._model(s,t0,at,ms=>({ind:ms>=t0+96*HR}),ms=>ms>=t0+5*24*HR&&ms<t0+7*24*HR);
  assert.equal(D[3].ind,false); assert.equal(D[4].ind,true); assert.equal(C._daySym(D[5]).t,BOLT+'?'); assert.equal(C._daySym(D[5]).c,'warn'); assert.equal(C._daySym(D[6]).t,BOLT+'?'); assert.equal(C._daySym(D[6]).c,'warn'); assert.equal(C._daySym(D[4]).t,'✓?'); assert.equal(C._daySym(D[4]).c,'okind'); /* ενδεικτική μέρα: ποτέ σκέτο ✓, ούτε πράσινο */ assert.equal(C._daySym(D[3]).t,'✓'); });

test('συμπέρασμα: «Ριπές 6 · όριο 7» (όχι «6/7»), με «ως …»· ίδιο νούμερο → «στο όριό σου» / «λίγο πάνω»', ()=>{ const C=load(false), L={wind:14,gust:24,wave:0.9};
  let v=C._verdict({lv:1,k:'gust',g:21,L,until:'Τετ 17:00'}); assert.equal(v.cls,'warn'); assert.equal(v.txt,'! Ριπές 21 kn · όριο 24 kn · πρόγνωση: μέσα στα όρια από Τετ 17:00'); assert.ok(!/✓/.test(v.txt)); assert.equal(C._verdict({lv:1,k:'gust',g:21,L,until:'night'}).txt,'! Ριπές 21 kn · όριο 24 kn · ως το σκοτάδι'); assert.match(C._verdict({lv:1,k:'sday',L}).txt,/Καταιγίδα αυτή τη μέρα · η ώρα μπορεί να αλλάξει/); assert.ok(!/\d\/\d/.test(v.txt));
  v=C._verdict({lv:2,k:'wave',h:1.4,L,until:''}); assert.equal(v.cls,'bad'); assert.equal(v.txt,'✕ Κύμα 1,4 m · όριο 0,9 m');
  v=C._verdict({lv:2,k:'wind',w:14.3,L}); assert.equal(v.txt,'✕ Άνεμος 14 kn · λίγο πάνω από το όριό σου');
  v=C._verdict({lv:1,k:'gust',g:23.8,L}); assert.equal(v.txt,'! Ριπές 24 kn · στο όριό σου'); });

test('συμπέρασμα: καταιγίδα πάντα «✕ ⚡»· νύχτα σκούρο μπλε «☾», όχι κεχριμπαρί· ώρα που πέρασε χωρίς κρίση· χωρίς δεδομένα «?»', ()=>{ const C=load(false), L={wind:14,gust:24,wave:0.9};
  let v=C._verdict({lv:2,k:'storm',L,until:'Τρί 16:00'}); assert.equal(v.cls,'bad'); assert.equal(v.txt,'✕ '+BOLT+' Καταιγίδα · η ώρα μπορεί να αλλάξει'); assert.ok(!/Τρί 16:00|ως |από /.test(v.txt)); /* καταιγίδα: ποτέ ώρα λήξης */
  v=C._verdict({lv:1,k:'night',L}); assert.equal(v.cls,'night'); assert.match(v.txt,/^☾ Νύχτα/);
  v=C._verdict({past:true,lv:2,k:'storm',L}); assert.equal(v.cls,'past'); assert.ok(!/✕|✓|!/.test(v.txt));
  v=C._verdict({lv:-1,k:'',L}); assert.equal(v.cls,'na'); assert.match(v.txt,/^\? /);
  v=C._verdict({lv:0,k:'',L,ok:'✓ Μέσα στα όριά σου ως Πέμ 18:00'}); assert.equal(v.cls,'ok'); assert.equal(v.txt,'✓ Μέσα στα όριά σου ως Πέμ 18:00');
  v=C._verdict({lv:1,k:'cap',L}); assert.ok(v.txt.startsWith('! '+BOLT+' Πιθανή καταιγίδα')); assert.ok(!/✕/.test(v.txt));
  v=C._verdict({lv:1,k:'miss',L,why:'! Χωρίς δεδομένα ριπών'}); assert.equal(v.txt,'! Χωρίς δεδομένα ριπών'); });

test('αγγλικά', ()=>{ const C=load(true), L={wind:14,gust:24,wave:0.9};
  assert.equal(C._verdict({lv:1,k:'gust',g:21,L,until:'Wed 17:00'}).txt,'! Gusts 21 kn · limit 24 kn · forecast: within limits from Wed 17:00'); assert.equal(C._verdict({lv:2,k:'storm',L,until:'Wed 17:00'}).txt,'✕ '+BOLT+' Thunderstorm · timing may change'); assert.match(C._verdict({lv:1,k:'night',L}).txt,/^☾ Night/); });

test('ύψος μπάρας = πόσο κοντά στο όριο (το χειρότερο από άνεμο, ριπές, κύμα)', ()=>{ const C=load(false), L={wind:10,gust:20,wave:1};
  assert.equal(C._ratio(5,10,0.9,L),0.9); assert.equal(C._ratio(12,null,null,L),1.2); assert.equal(C._ratio(null,null,null,L),0); });

test('δεμένη στη ρύθμιση του σταυρού, φορτώνεται με τον Χάρτη, η πάνω κάρτα κρύβεται μόνο εκτός εξόδου και τίποτα δεν γυρίζει μόνο του', ()=>{
  const c=R('v4/wxcard.js'), css=R('v4/map.css'), top=R('v4/wxtop.js');
  assert.match(c,/function enabled\(\)\{[^}]*B\.wxPill\.on\(\)/); assert.match(c,/\(!\(bc\('ontrip'\)\|\|bc\('maptrip'\)\)\|\|tcWant\(\)\)/);
  assert.match(R('v4/lazy.js'),/'wxpill\.js','wxcard\.js'/); assert.match(R('v4/sw.js'),/'wxpill\.js', 'wxcard\.js'/);
  assert.match(css,/body\.wxcardon \.wxtop:not\(\.trip\)\{display:none\}/); assert.match(css,/body\.mapon\.wxcardon[^{]*\.omcred\{display:flex!important/); /* η αναφορά πηγής μένει ορατή */
  assert.ok(!/setTimeout\([^)]*(now|setOpen)\(/.test(c)); /* κανένα χρονόμετρο που γυρίζει στο «τώρα» ή κλείνει την κάρτα */
  assert.match(top,/to:function\(ms\)\{ stopPlay\(\); stopFling\(\);/); assert.match(top,/if\(bc\('wxcardon'\)\) return false;/);
  assert.match(R('v4/wxpill.js'),/var mini=!!\(B\.wxCard&&B\.wxCard\.open&&B\.wxCard\.open\(\)\), bo=\{[^\n]*mini:mini/); assert.match(R('v4/wxfx.js'),/wc\.bottom-70<bot/); });

test('με ανοιχτή την κάτω κάρτα η ετικέτα του σταυρού δείχνει μόνο ώρα και σύμβολο (Βήμα 0 §4.2)', ()=>{ const st={}; const AK={EN:false,T:a=>a,ls:{get:(k,d)=>k in st?st[k]:d,set:(k,v)=>{ st[k]=v; }},arrowSvg:()=>'<svg></svg>',wxTop:{fmt:{wind:k=>Math.round(k)+' kn',wave:m=>m.toFixed(1)+' m',hour:()=>'Τετ 14:00'}}};
  const w={AK,addEventListener(){},requestAnimationFrame(){ return 1; }}; const ctx={window:w,document:{body:{classList:{contains:()=>false}},createElement:()=>({style:{},setAttribute(){}}),addEventListener(){}},requestAnimationFrame:()=>1,setInterval(){},setTimeout(){},clearTimeout(){},MutationObserver:class{ observe(){} },isFinite,Date,Math,String,Number};
  vm.createContext(ctx); vm.runInContext(R('v4/wxpill.js'),ctx); const o={w:5,d:90,g:22,h:0.4,hd:200,cur:{kn:0.6,dir:120},lv:1,cz:{k:'gust',lv:1},dh:26,ms:Date.UTC(2026,11,23,12)};
  const full=AK.wxPill._build(o).html.replace(/<[^>]+>/g,''), mini=AK.wxPill._build(Object.assign({mini:true},o)).html.replace(/<[^>]+>/g,'');
  assert.match(full,/kn/); assert.match(full,/ριπές/); assert.equal(mini,'Τετ 14:00·!'); });

test('σειρά που τελειώνει στις 09:00 της 7ης μέρας, ή ώρες 08–15 χωρίς συμπέρασμα → τμήμα και μέρα «?», όχι πράσινα', ()=>{ const C=load(false);
  let {t0,s,at}=ser((h,d)=>d===2&&h>=8&&h<15?{lv:-1}:{lv:0}); s.ms=s.ms.slice(0,6*24+10); const D=C._model(s,t0,at,noUnc,noSd);
  assert.deepEqual([...D[6].segs],[0,-1,-1]); assert.equal(D[6].lv,-1); assert.equal(C._daySym(D[6]).t,'?'); assert.deepEqual([...D[2].segs],[-1,-1,-1]); assert.equal(C._daySym(D[2]).t,'?'); });

test('«μέσα στα όρια από»: θέλει ΤΡΕΙΣ συνεχόμενες ώρες ✓· νύχτα → «ως το σκοτάδι»· κενό → τίποτα', ()=>{ const C=load(false), HRs=3600000, mk=a=>({s:{ms:a.map((_,i)=>i*HRs)},at:j=>a[j]}), ok={lv:0,k:''}, w={lv:1,k:'gust'}, x={lv:2,k:'wave'}, ni={lv:1,k:'night',n:true}, un={lv:-1,k:''};
  let q=mk([w,w,ok,w,ok,ok,ok,ok]); assert.equal(C._until(q.s,0,q.at),4*HRs); /* η μόνη πράσινη ώρα στο 2 δεν μετρά */
  q=mk([w,ok,ok,x]); assert.equal(C._until(q.s,0,q.at),null); q=mk([w,w,x,x,ni]); assert.equal(C._until(q.s,0,q.at),null); /* χειροτερεύει πριν το σκοτάδι: όχι «ως το σκοτάδι» */ q=mk([w,{lv:2,k:'storm'},ok,ok,ok]); assert.equal(C._until(q.s,0,q.at),null); q=mk([w,{lv:1,k:'wind',n:true},ok,ok,ok]); assert.equal(C._until(q.s,0,q.at),'night'); /* νύχτα με άνεμο: σταματά εκεί, δεν περνά στην επόμενη μέρα */ q=mk([w,w,ni,ok,ok,ok]); assert.equal(C._until(q.s,0,q.at),'night'); q=mk([w,un,ok,ok,ok]); assert.equal(C._until(q.s,0,q.at),null);
  q=mk([w,ok,ok,ok]); q.s.ms[3]=5*HRs; assert.equal(C._until(q.s,0,q.at),null); /* ώρες που δεν είναι διαδοχικές */ });

test('ώρα με φως έξω από το 07–17 εκτός ορίων → η μέρα «! 18ω», όχι «✓»· νυχτερινή ώρα δεν μετρά· μέρα με καταιγίδα δεν δίνει σκέτο ✓ σε καμία ώρα (στον κώδικα)', ()=>{ const C=load(false);
  const {t0,s,at}=ser((h,d)=>d===1&&h===18?{lv:2,k:'wind',n:false}:d===2&&h===19?{lv:2,k:'wind',n:true}:{lv:0}); const D=C._model(s,t0,at,noUnc,noSd);
  assert.equal(D[1].lv,1); assert.equal(D[1].k,'ext'); assert.equal(C._daySym(D[1]).t,'!'); assert.equal(C._daySym(D[1]).h,18); assert.deepEqual([...D[1].segs],[0,0,0]); assert.equal(D[2].lv,0); assert.equal(C._daySym(D[2]).t,'✓');
  const c=R('v4/wxcard.js'); assert.match(c,/if\(\(q\.lv===0\|\|q\.a\)&&SDAY\[dayStart\(s\.ms\[i\]\)\]\) return \{lv:1,k:'sday'/); assert.match(c,/if\(d\.storm&&d\.sms!=null\) W\.to\(d\.sms\)/); assert.match(R('v4/wxpill.js'),/B\.wxCard\.stormDay\(ms\)\)\{ lvv=1; cz=\{k:'cap',lv:1\}/); });

test('νύχτα μέσα στο 07–17 (Αθήνα τον Δεκέμβρη στις 07:00) με καιρό μέσα στα όρια δεν βάφει τη μέρα «!»', ()=>{ const C=load(false), {t0,s,at}=ser(h=>h===7?{lv:1,k:'night',n:true}:{lv:0}); let D=C._model(s,t0,at,noUnc,noSd); assert.deepEqual([...D[1].segs],[0,0,0]); assert.equal(D[1].lv,0); assert.equal(C._daySym(D[1]).t,'✓');
  const all=ser(()=>({lv:1,k:'night',n:true})); D=C._model(all.s,all.t0,all.at,noUnc,noSd); assert.equal(D[1].past,true); assert.equal(C._daySym(D[1]).t,'–'); /* όλες οι ώρες νύχτα: ποτέ «✓» */ });

test('σήμερα: καταιγίδα που μόλις πέρασε (ως 3 ώρες) δεν σβήνει· σήμερα 17:00 με «✕» στις 18 (φως) → «! 18», όχι «–»', ()=>{ const C=load(false);
  let {t0,s,at}=ser((h,d)=>d===0&&h===9?{lv:2,k:'storm'}:{lv:0}); let D=C._model(s,t0+10*3600000,at,noUnc,noSd); assert.equal(D[0].storm,true); assert.equal(D[0].lv,1); assert.equal(C._daySym(D[0]).t,BOLT+'?'); assert.ok(![...D[0].segs].includes(0));
  D=C._model(s,t0+14*3600000,at,noUnc,noSd); assert.equal(D[0].storm,false); assert.equal(C._daySym(D[0]).t,'✓');
  ({t0,s,at}=ser((h,d)=>d===0&&h===18?{lv:2,k:'wind',n:false}:{lv:0})); D=C._model(s,t0+17*3600000,at,noUnc,noSd); assert.equal(C._daySym(D[0]).t,'!'); assert.equal(C._daySym(D[0]).h,18); });

test('παλιά δεδομένα: κανένα «✓» στις μέρες και στο συμπέρασμα, καμία «μέσα στα όρια από» (στον κώδικα)', ()=>{ const c=R('v4/wxcard.js');
  assert.match(c,/if\(staleR&&sy\.c==='ok'\|\|staleR&&sy\.c==='okind'\) sy=\{t:'\?',h:null,c:'na'\}/); assert.match(c,/\(isStale\(W\)\|\|q\.a\)\)\{ if\(q\.a\|\|q\.lv===0\|\|q\.k==='night'\) v=\{cls:'na'/) /* m-map-offwx (δηλωμένη αλλαγή): και όταν παλιές είναι μόνο οι ριπές ή το κύμα */; assert.match(R('v4/map.css'),/\.wxcard \.wcstale\{[^}]*background:#F5C542/); });

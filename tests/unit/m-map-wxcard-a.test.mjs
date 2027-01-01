/* m-map-wxcard α (22/12/2026): ετικέτα καιρού στον σταυρό + βάθος (v4/wxpill.js), πίσω από τη ρύθμιση alkyon-v4-wxcard. */
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import vm from 'node:vm';
const R=p=>fs.readFileSync(new URL('../../'+p,import.meta.url),'utf8');
function load(EN){ const st={}; const AK={EN,T:(a,b)=>EN?b:a,ls:{get:(k,d)=>k in st?st[k]:d,set:(k,v)=>{ st[k]=v; }},
    arrowSvg:(d)=>'<svg data-d="'+d+'"></svg>',wxTop:{fmt:{wind:k=>Math.round(k)+' kn',wave:m=>m.toFixed(1)+' m',hour:()=>EN?'Wed 14:00':'Τετ 14:00'}}};
  const w={AK,addEventListener(){},requestAnimationFrame(){ return 1; }};
  const ctx={window:w,document:{body:{classList:{contains:()=>false}},createElement:()=>({style:{},setAttribute(){}}),addEventListener(){}},requestAnimationFrame:()=>1,setInterval(){},setTimeout(){},clearTimeout(){},MutationObserver:class{ observe(){} },isFinite,Date,Math,String,Number};
  vm.createContext(ctx); vm.runInContext(R('v4/wxpill.js'),ctx); return {P:AK.wxPill,st}; }
const txt=h=>h.replace(/<svg[^>]*><\/svg>/g,'→').replace(/<[^>]+>/g,'');
const NOW={w:5,d:90,g:8,h:0.4,hd:200,cur:{kn:0.6,dir:120},lv:0,cz:{k:'',lv:0},dh:0,ms:Date.UTC(2026,11,23,12)};

test('m-wxcard-on: μόνιμη για όλους, και όπου είχε αποθηκευτεί «κλειστή»· μόνο το test κλειδί την κλείνει', ()=>{ let q=load(false); assert.equal(q.P.on(),true); assert.equal(q.P.KEY,'alkyon-v4-wxcard'); q=load(false); q.st['alkyon-v4-wxcard']=false; assert.equal(q.P.on(),true); q=load(false); q.st['alkyon-v4-wxcard-test']=true; assert.equal(q.P.on(),false); });
test('τώρα, μέσα στα όρια: ✓ + άνεμος + κύμα + ρεύμα, χωρίς ώρα και χωρίς ριπές', ()=>{ const {P}=load(false); const r=P._build(NOW);
  assert.equal(txt(r.html),'✓καιρός·→5 kn·→0.4 m·→0,6 kn'); assert.equal(r.cls,'ok'); assert.ok(!/ριπές/.test(r.html)); assert.match(r.say,/^ο καιρός είναι μέσα στα όριά σου, άνεμος 5 kn, κύμα 0,4 m, ρεύμα 0,6 kn$/); });
test('εκτός τώρα: σκούρα, η ώρα μπροστά, το ρεύμα φεύγει', ()=>{ const {P}=load(true); const r=P._build({...NOW,dh:26});
  assert.match(r.cls,/^away /); assert.ok(txt(r.html).startsWith('Wed 14:00·✓weather·')); assert.ok(!/0\.6 kn/.test(r.html)); });
test('ριπές ΜΟΝΟ όταν φταίνε, δίπλα στον άνεμο', ()=>{ const {P}=load(true); const r=P._build({...NOW,g:22,lv:1,cz:{k:'gust',lv:1}});
  assert.match(txt(r.html),/5 kn gusts 22 kn/); assert.match(r.html,/class="wpg warn"/); assert.equal(r.cls,'warn'); assert.match(r.say,/gusts 22 kn/);
  const w=P._build({...NOW,g:22,lv:1,cz:{k:'wave',lv:1}}); assert.ok(!/gusts/.test(w.html)); assert.match(w.html,/class="wpv warn"[^>]*>.*0\.4 m/); });
test('κύμα πάνω από το όριο: ✕ και χρωματισμένη η τιμή του κύματος, όχι του ανέμου', ()=>{ const {P}=load(false); const r=P._build({...NOW,h:1.4,lv:2,cz:{k:'wave',lv:2}});
  assert.equal(r.cls,'bad'); assert.match(r.html,/<span class="wpv bad">[^·]*1\.4 m/); assert.match(r.html,/<span class="wpv">[^·]*5 kn/); assert.match(r.say,/^εκτός ορίων/); });
test('καταιγίδα: ⚡ δίπλα στο σύμβολο· πιθανή καταιγίδα: «!» με ⚡', ()=>{ const {P}=load(false);
  assert.match(txt(P._build({...NOW,lv:2,cz:{k:'storm',lv:2}}).html),/^✕ ⚡·/); const c=P._build({...NOW,lv:1,cz:{k:'cap',lv:1}}); assert.match(txt(c.html),/^! ⚡·/); assert.match(c.say,/πιθανή καταιγίδα/); });
test('νύχτα χωρίς άλλο πρόβλημα: ☾, όχι «!»', ()=>{ const {P}=load(false); const r=P._build({...NOW,lv:1,cz:{k:'night',lv:1}}); assert.match(txt(r.html),/^☾·/); assert.match(r.html,/class="wps night"/); assert.match(r.say,/^νύχτα/); });
test('ώρα που πέρασε: γκρι, «πέρασε» αντί για σύμβολο, τιμές ναι, κρίση όχι', ()=>{ const {P}=load(false); const r=P._build({...NOW,dh:-5,lv:0,cz:{k:'',lv:0}});
  assert.match(txt(r.html),/^Τετ 14:00·πέρασε·/); assert.match(r.cls,/^away past na$/); assert.match(r.html,/class="wps past"/); assert.ok(!/✓/.test(r.html)); assert.match(r.say,/ώρα που πέρασε/);
  const b=P._build({...NOW,dh:-5,g:30,lv:2,cz:{k:'gust',lv:2}}); assert.ok(!/✕|ριπές|!/.test(txt(b.html))); });
test('ανεπαρκή δεδομένα (όχι παρελθόν): «?», ποτέ ☾ ή ✓· μέρες 5–7: «ενδεικτική» στο aria και κλάση ind', ()=>{ const {P}=load(false); const r=P._build({...NOW,dh:120,lv:-1,cz:{k:'',lv:-1},ind:true});
  assert.match(txt(r.html),/·\?·/); assert.ok(!/✓|☾/.test(r.html)); assert.match(r.cls,/^away ind na$/); assert.match(r.say,/χωρίς συμπέρασμα.*ενδεικτική εκτίμηση/); });
test('στεριά: χωρίς κύμα και χωρίς ρεύμα', ()=>{ const {P}=load(true); const r=P._build({...NOW,land:true}); assert.equal(txt(r.html),'✓weather·→5 kn'); });
test('χωρίς δεδομένα ριπών: το λέει στο aria', ()=>{ const {P}=load(true); const r=P._build({...NOW,g:null,lv:1,cz:{k:'miss',lv:1}}); assert.match(r.say,/no gust data/); });
test('βάθος: «βάθος ≈ 42 m», τίποτα σε στεριά / χωρίς τιμή', ()=>{ const {P}=load(true); assert.equal(P._depTxt(42.4),'depth ≈ 42 m'); assert.equal(P._depTxt(null),''); assert.equal(P._depTxt(0),''); });
test('πηγαίος κώδικας: φορτώνεται με τον χάρτη, είναι στο SHELL, διακόπτης στις ρυθμίσεις, το B.wxTop δίνει cause', ()=>{
  assert.match(R('v4/lazy.js'),/'wxtop\.js','wxpill\.js'/); assert.match(R('v4/sw.js'),/'wxtop\.js', 'wxpill\.js'/);
  assert.doesNotMatch(R('v4/profile-view.js'),/Νέα κάρτα καιρού|alkyon-v4-wxcard/); /* m-wxcard-on: χωρίς διακόπτη */
  const t=R('v4/wxtop.js'); assert.match(t,/function cause\(s,i\)/); assert.match(t,/cause:function\(s2,i\)\{ return cause\(s2,i\); \}/); assert.match(t,/B\.wxPill\) B\.wxPill\.sync\(\)/);
  assert.match(R('v4/map.css'),/\n\.wxpill\{[^}]*pointer-events:auto;touch-action:none/); assert.match(R('v4/map.css'),/\.wxpill\{[^}]*max-width:calc\(100vw - 16px\)/); });
test('το cause κρατά τη σειρά ελέγχων του limWhy (καταιγίδα, πάνω από όριο, απότομο, κοντά, ⚡ μέρας, ελλιπή, νύχτα)', ()=>{ const t=R('v4/wxtop.js'); const a=t.indexOf('function cause(s,i)'), b=t.indexOf('function limWhy(s,i)'); assert.ok(a>0&&b>a);
  const c=t.slice(a,b); const ord=['storm','wave','wind','gust','steep','wave','gust','wind','cap','miss','night'].map(k=>"k:'"+k+"'"); let pos=0; for(const k of ord){ const i=c.indexOf(k,pos); assert.ok(i>=0,'σειρά '+k); pos=i+1; } });
test('χωρίς συμπέρασμα (lv −1) δεν γράφεται αιτία: ούτε ριπές ούτε ⚡ δίπλα στο «?»', ()=>{ const {P}=load(false); const r=P._build({...NOW,dh:110,g:30,lv:-1,cz:{k:'gust',lv:2}}); assert.ok(!/ριπές|⚡|✕/.test(txt(r.html))); assert.match(txt(r.html),/·\?·/);
  const c=P._build({...NOW,dh:110,lv:-1,cz:{k:'cap',lv:1}}); assert.ok(!/⚡/.test(c.html)); });
test('βάθος στα ρηχά με ένα δεκαδικό· πηγαίος κώδικας: νέο σημείο σβήνει το παλιό βάθος, lv = max με την αιτία, στεριά όπως το seaPt', ()=>{ const {P}=load(true); assert.equal(P._depTxt(1.46),'depth ≈ 1.5 m'); assert.equal(P._depTxt(0.4),'depth ≈ 0.4 m');
  const p=R('v4/wxpill.js'); assert.match(p,/depKey=k; depVal=undefined;/); assert.match(p,/Math\.max\(s\.lv\[i\],cz\.lv\)/); assert.match(p,/ld===1\|\|ld===true/); /* m-depth-land (δηλωμένη): σε στεριά / άκρη το κενό είναι απάντηση, δεν ξαναρωτά */ assert.match(p,/if\(d==null&&!\(depL&&\(depL\.k==='land'\|\|depL\.k==='edge'\)\)\) depKey='';/); });

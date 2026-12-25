/* Alkyon · m-sect-calc (24/12/2026, brief m-sect-core Βήμα 3 · Η17, Dinos 23/12 21:53 «Ναι σε όλα»): αισθητήρια βυθομέτρου και δέσμη.
   Καθαρή λογική, χωρίς DOM ή αποθήκευση. Φορτώνεται μόνο από την οθόνη της Τομής (m-sect-beam). Αριθμοί στο sectcfg.js (beam).
   Κανόνες:
   1. Πλάτος δέσμης = 2 × βάθος × εφ(γωνία / 2), ακέραια μέτρα, πάντα με «~». CHIRP (η γωνία αλλάζει με τη συχνότητα) → εύρος «~7–11 m».
      Έλλειψη (άλλη γωνία κατά μήκος / εγκάρσια) → δύο πλάτη. Χωρίς γωνία → ΚΑΝΕΝΑΣ αριθμός (ποτέ γενική γωνία).
   2. Η λέξη είναι «δέσμη». Ο αριθμός είναι ΥΠΟΛΟΓΙΣΜΟΣ από δύο πηγές (γωνία × βάθος): η έξοδος γράφει και τις δύο, το κανάλι και την αναφορά dB.
   3. Εγγραφή αισθητηρίου χωρίς πηγή κατασκευαστή ή ημερομηνία ελέγχου απορρίπτεται. Εδώ υπάρχει ΕΝΑ αισθητήριο (για τα tests)·
      η λίστα των ~60 μπαίνει αργότερα, αφού τη δει ο Dinos (Μ6.20).
   Για την οθόνη (όχι εδώ): η δέσμη −3 dB δεν είναι άκρη ανίχνευσης· σε πλαγιά το βάθος που γράφει το βυθόμετρο είναι το ρηχότερο μέσα στη δέσμη·
   το αισθητήριο απέχει 2–5 m από την κεραία GPS. */
(function(root,factory){ var node=(typeof module==='object'&&module.exports), A=root&&root.AK||{},
    geo=node?require('./sectgeo.js'):(root.AKSectGeo||A.sectGeo), cfg=node?require('./sectcfg.js'):(root.AKSectCfg||A.sectCfg);
  if(!geo||!cfg) throw new Error('sectsnd: λείπουν sectgeo.js / sectcfg.js (φορτώνονται πρώτα)'); var S=factory(geo,cfg);
  if(node) module.exports=S; else { root.AKSectSnd=S; if(root.AK) root.AK.sectSnd=S; } })(this,function(G,CFG){
'use strict';
var D2R=Math.PI/180, B=CFG.beam;
var BEAMS={cone:1,ellipse:1,fan:1,multi:1,live:1};   /* κώνος · έλλειψη · βεντάλια (πλάγια / κάτω σάρωση) · multibeam · live */
var DRAWN={cone:1,ellipse:1};                         /* μόνο αυτά σχεδιάζονται ως δέσμη· τα άλλα μόνο ως κείμενο */
var DBS={'-3':1,'-10':1,unknown:1};
var POS={stern:1,mid:1,bow:1};
function ang(a){ return G.num(a)&&a>=B.angMin&&a<=B.angMax; }
function pair(p,f){ return Array.isArray(p)&&p.length===2&&f(p[0])&&f(p[1]); }
function str(s){ return typeof s==='string'&&s.trim().length>0; }
/* πραγματική ημερομηνία ΕΕΕΕ-ΜΜ-ΗΗ (όχι 31 Φεβρουαρίου). Αν είναι στο μέλλον δεν ελέγχεται εδώ: το αρχείο δεν διαβάζει ρολόι. */
function dateOk(s){ var m=typeof s==='string'?/^(20\d\d)-(\d\d)-(\d\d)$/.exec(s):null; if(!m) return false; var y=+m[1], mo=+m[2], d=+m[3];
  var dim=[31,(y%4===0&&y%100!==0)||y%400===0?29:28,31,30,31,30,31,31,30,31,30,31]; return mo>=1&&mo<=12&&d>=1&&d<=dim[mo-1]; }
/* έλεγχος μιας εγγραφής (ένα ΚΑΝΑΛΙ ενός αισθητηρίου) → λίστα λαθών· άδεια λίστα = δεκτή.
   khz: [από, ως]· fa / ps: γωνία −dB κατά μήκος / εγκάρσια, [στο κάτω άκρο συχνότητας, στο πάνω]· κώνος: fa = ps. */
function valid(r){ var e=[]; if(!r||typeof r!=='object') return ['rec'];
  if(!str(r.id)||!/^[a-z0-9-]+$/.test(r.id)) e.push('id');
  if(!str(r.brand)) e.push('brand'); if(!str(r.model)) e.push('model'); if(!str(r.ch)) e.push('ch');
  if(!Array.isArray(r.alias)||!r.alias.every(str)) e.push('alias');
  if(!pair(r.khz,function(x){ return G.num(x)&&x>0; })||r.khz[0]>r.khz[1]) e.push('khz');
  if(!BEAMS[r.beam]) e.push('beam');
  if(!pair(r.fa,ang)) e.push('fa'); if(!pair(r.ps,ang)) e.push('ps');
  if(r.beam==='cone'&&pair(r.fa,ang)&&pair(r.ps,ang)&&(r.fa[0]!==r.ps[0]||r.fa[1]!==r.ps[1])) e.push('cone');
  if(!DBS[String(r.db)]) e.push('db');
  if(typeof r.draw!=='boolean'||(r.draw&&!DRAWN[r.beam])) e.push('draw');
  if(!str(r.src)||!/^https:\/\/[a-z0-9.-]+\.[a-z]{2,}\//i.test(r.src)) e.push('src');             /* χωρίς πηγή κατασκευαστή δεν μπαίνει */
  if(!dateOk(r.checked)) e.push('checked');
  return e; }
/* Airmar TM275LH-W. Πηγή: σελίδα προϊόντος Airmar (Low 42–65 kHz, 25°–16°· High Wide 150–250 kHz, 25° σταθερή), ελέγχθηκε 24/12/2026.
   Η σελίδα ΔΕΝ γράφει σε ποια στάθμη dB ορίζεται η γωνία → 'unknown'. */
var AIRMAR='https://www.airmar.com/Product/TM275LHW', AL=function(){ return ['TM275LH-W','TM275LHW','TM275C-LHW','TM275','275']; };
var LIST=[
  {id:'airmar-tm275lhw-low',brand:'Airmar',model:'TM275LH-W',alias:AL(),ch:'Low',khz:[42,65],fa:[25,16],ps:[25,16],db:'unknown',beam:'cone',draw:true,src:AIRMAR,checked:'2026-12-24'},
  {id:'airmar-tm275lhw-highwide',brand:'Airmar',model:'TM275LH-W',alias:AL(),ch:'High Wide',khz:[150,250],fa:[25,25],ps:[25,25],db:'unknown',beam:'cone',draw:true,src:AIRMAR,checked:'2026-12-24'}
];
if(Object.freeze) LIST.forEach(function(r){ Object.freeze(r.alias); Object.freeze(r.khz); Object.freeze(r.fa); Object.freeze(r.ps); Object.freeze(r); }), Object.freeze(LIST);
function norm(s){ return String(s==null?'':s).toLowerCase().replace(/[^a-z0-9]/g,''); }
/* αναζήτηση με ό,τι γράφει ο χρήστης («275», «tm275lhw», «TM275LH-W», «airmar 275») → εγγραφές (όλα τα κανάλια) */
function find(q,list){ var n=norm(q); if(n.length<2) return []; var words=String(q).toLowerCase().split(/\s+/).map(norm).filter(function(w){ return w.length>0; });
  return (list||LIST).filter(function(r){ var hay=[r.id,r.brand,r.model].concat(r.alias||[]).map(norm), all=hay.join(' ');
    return hay.some(function(h){ return h.indexOf(n)>=0; })||(words.length>1&&words.every(function(w){ return all.indexOf(w)>=0; })); }); }
function byId(id,list){ var L=list||LIST, i; for(i=0;i<L.length;i++) if(L[i].id===id) return L[i]; return null; }
function widest(r){ return Math.max(r.fa[0],r.fa[1],r.ps[0],r.ps[1]); }
/* όλα τα κανάλια του ίδιου μοντέλου, το φαρδύτερο πρώτο (αυτό είναι η προεπιλογή)· σε ισοπαλία η ψηλότερη συχνότητα */
function channels(rec,list){ if(!rec||typeof rec!=='object') return []; return (list||LIST).filter(function(r){ return r.brand===rec.brand&&r.model===rec.model; })
  .sort(function(a,b){ return widest(b)-widest(a)||b.khz[1]-a.khz[1]; }); }
/* ρύθμιση χρήστη «Βυθόμετρο»: αισθητήριο από τη λίστα Ή δική του γωνία Ή τίποτα («Δεν το ξέρω» → κανένας αριθμός) */
function defaults(){ return {sensor:null,angleDeg:null,pos:'stern',anchorOn:true,driftOn:false}; }
function validSetting(s,list){ var e=[]; if(!s||typeof s!=='object') return ['setting'];
  if(s.sensor!=null&&!byId(s.sensor,list)) e.push('sensor');
  if(s.angleDeg!=null&&!ang(s.angleDeg)) e.push('angleDeg');
  if(s.sensor!=null&&s.angleDeg!=null) e.push('both');
  if(!POS[s.pos]) e.push('pos');
  if(typeof s.anchorOn!=='boolean') e.push('anchorOn'); if(typeof s.driftOn!=='boolean') e.push('driftOn');
  return e; }
function wOf(z,a){ return 2*z*Math.tan(a*D2R/2); }
function span(z,a2){ var lo=wOf(z,Math.min(a2[0],a2[1])), hi=wOf(z,Math.max(a2[0],a2[1])), rl=Math.round(lo), rh=Math.round(hi);
  return {lo:lo,hi:hi,txt:rh<1?'< 1 m':(rl===rh||rl<1?'~'+rh+' m':'~'+rl+'–'+rh+' m')}; }
function fail(w,inp){ return {ok:false,why:[w],label:null,ch:null,db:null,angSrc:null,depthSrc:null,fa:null,ps:null,wideM:null,edgeM:null,txt:null,draw:false,calcV:CFG.calcV,in:inp}; }
/* o: {depthM, depthSrc:'chart'|'mine', rec (εγγραφή αισθητηρίου) | angleDeg (δική του γωνία)} */
function beam(o){ o=o||{}; var inp={depthM:o.depthM,depthSrc:o.depthSrc||null,rec:o.rec?o.rec.id:null,angleDeg:o.angleDeg==null?null:o.angleDeg};
  if(!G.num(o.depthM)||o.depthM<=0) return fail('bad-input',inp);
  if(o.depthSrc!=='chart'&&o.depthSrc!=='mine') return fail('bad-input',inp);
  if(o.rec&&o.angleDeg!=null) return fail('bad-input',inp);   /* αισθητήριο Ή δική του γωνία, ποτέ και τα δύο */
  var fa, ps, ch=null, db='unknown', asrc, draw=true;
  if(o.rec){ if(valid(o.rec).length) return fail('bad-rec',inp); if(!DRAWN[o.rec.beam]) return fail('text-only',inp);
    fa=o.rec.fa; ps=o.rec.beam==='ellipse'?o.rec.ps:null; ch=o.rec.ch; db=String(o.rec.db); asrc='sensor'; draw=o.rec.draw; }
  else if(o.angleDeg!=null){ if(!ang(o.angleDeg)) return fail('bad-input',inp); fa=[o.angleDeg,o.angleDeg]; ps=null; asrc='mine'; }
  else return fail('no-angle',inp);
  var a=span(o.depthM,fa), b=ps?span(o.depthM,ps):null, wide=Math.max(a.hi,b?b.hi:0);
  return {ok:true,why:[],label:'calc',ch:ch,db:db,angSrc:asrc,depthSrc:o.depthSrc,fa:a,ps:b,wideM:wide,edgeM:Math.round(wide*B.edgeK),
    txt:b?a.txt+' × '+b.txt:a.txt,draw:draw,calcV:CFG.calcV,in:inp}; }
/* ρύθμιση από την αποθήκη: σκουπίδια ή άγνωστο αισθητήριο → null = δεν σχεδιάζεται τίποτα (το κλειδί ΔΕΝ σβήνεται: ίσως το ξέρει νεότερη έκδοση).
   sensor και angleDeg null = ο χρήστης είπε «Δεν το ξέρω» → ενδεικτική δέσμη χωρίς μέτρα (Η5) */
function clean(s){ if(!s||typeof s!=='object') return null; var o=defaults(); o.sensor=s.sensor==null?null:s.sensor; o.angleDeg=s.angleDeg==null?null:s.angleDeg; if(s.anchorOn!==undefined) o.anchorOn=s.anchorOn; if(s.driftOn!==undefined) o.driftOn=s.driftOn; return validSetting(o).length?null:o; }
/* τι σχεδιάζει η οθόνη· k = μισό πλάτος ανά μέτρο βάθους. Μέτρα ΠΟΤΕ για ενδεικτική δέσμη ή για βάθος αδρού χάρτη (βάθος βυθομέτρου: πάντα) */
function view(s,o){ s=clean(s); if(!s||!o||!G.num(o.z)||o.z<=0) return null; var own=o.src==='mine', rec=s.sensor!=null?byId(s.sensor):null, guess=!rec&&s.angleDeg==null, b=guess?null:beam({depthM:o.z,depthSrc:own?'mine':'chart',rec:rec||undefined,angleDeg:s.angleDeg}); if(b&&(!b.ok||!b.draw)) return null;
  var k=function(w){ return w/2/o.z; }, g=Math.tan(B.guessDeg*D2R/2); return {z:o.z,own:own,guess:guess,k0:guess?g:k(b.fa.lo),k1:guess?g:k(b.wideM),ke:(guess?g:k(b.wideM))*B.edgeK,wideM:guess?null:b.wideM,txt:guess||(!own&&o.coarse)?null:b.txt,side:guess||(!own&&o.coarse)?null:Math.max(1,Math.round(b.wideM/2))}; }
/* κύκλος της δέσμης στον χάρτη από πάνω: μόνο όταν η διάμετρος φαίνεται (≥ minPx). Γυρίζει ακτίνα σε px, ΟΧΙ δεύτερο αριθμό μέτρων. */
function beamCircle(widthM,mPerPx,was){ if(!G.num(widthM)||widthM<=0||!G.num(mPerPx)||mPerPx<=0) return {draw:false,rPx:0};
  var d=widthM/mPerPx; return d>=(was?B.offPx:B.minPx)?{draw:true,rPx:d/2}:{draw:false,rPx:0}; }
return {BEAMS:BEAMS,LIST:LIST,valid:valid,find:find,byId:byId,channels:channels,defaults:defaults,validSetting:validSetting,beam:beam,beamCircle:beamCircle,clean:clean,view:view};
});

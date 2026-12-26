/* Alkyon · m-sect-drift-a (25/12/2026, brief m-section-v3 Η14 · Dinos 24/12 16:48 «Ναι σε όλα» σημείο 4): τοπική βάση συμβάντων της νέας Τομής βυθού.
   Κάθε «Έριξα», «Πάτωσε / Δεν πάτωσε», «Τσίμπησε» (χωρίς ψάρι), «Ψάρι», «Έχασα», «Σκάλωσε», με το ντριφτ εκείνης της στιγμής και ίχνος στιγμάτων
   από −preSec ως +postSec γύρω του. Σκοπός: «Πέρασμα από στόχο», «Παραγωγική περιοχή», και ρύθμιση των αριθμών με πραγματικά δεδομένα.
   Καθαρή λογική: χωρίς DOM, ρολόι ή δίκτυο. ΔΕΝ φορτώνεται ακόμη από την εφαρμογή· ο προσαρμογέας IndexedDB γράφεται μαζί με την οθόνη.
   ΙΔΙΩΤΙΚΟΤΗΤΑ: οι εγγραφές έχουν θέση (σημεία ψαρέματος). Μένουν ΜΟΝΟ στη συσκευή: αυτό το αρχείο δεν έχει συγχρονισμό, server ή αναφορές σφαλμάτων,
   και κανένα μήνυμα σφάλματος δεν περιέχει θέση. exportAnon(): μόνο μέτρα από κάθε συμβάν, χρόνοι από το «Έριξα» της ίδιας ριξιάς, βάθος σε κλάσεις.
   ΜΟΝΗ εξαίρεση: exportFull(), το αντίγραφο ασφαλείας του ίδιου του χρήστη με συντεταγμένες, μόνο με ρητό πάτημά του (Dinos 25/12 06:55).
   make({store, uid, sess, app, rnd?}) → {open, add, tick, flush, patch, undo, remove, wipe, purgeOthers, list, get, exportAnon, pending, count, failed}.
     store: {get(k) → Promise<αντικείμενο | null>, put(k, αντικείμενο), del(k), keys() → Promise<[k]>}. ΟΛΕΣ οι εγγραφές περνούν από μία σειριακή ουρά
       (η αποθήκη δεν έχει συναλλαγές)· ό,τι σβήστηκε δεν ξαναγράφεται από εκκρεμές κλείσιμο παραθύρου.
     uid: συνάρτηση → ο λογαριασμός ΤΩΡΑ ('' = χωρίς συνεδρία: τίποτα δεν γράφεται και τίποτα δεν φαίνεται). Ελέγχεται σε κάθε κλήση.
       Εγγραφές άλλου λογαριασμού δεν φαίνονται και ΔΕΝ σβήνονται μόνες τους· τις σβήνει μόνο το purgeOthers() (απόφαση της οθόνης / του Dinos, Ε6.14).
     sess: ταυτότητα της εξόδου / συνεδρίας (ο αριθμός ντριφτ επαναλαμβάνεται από έξοδο σε έξοδο).
   Χρόνος: t = χρόνος GPS σε ms (η κλίμακα του sectrack· σε κενό στιγμάτων ο καλών δίνει «τελευταίο στίγμα + μονότονο dt»).
   add() γράφει ΑΜΕΣΩΣ την εγγραφή με το πριν-παράθυρο (partial: true)· το tick() τη συμπληρώνει στα +postSec· αν η εφαρμογή κλείσει ενδιάμεσα, μένει το πριν.
   Ριξιά (cast): «Έριξα» ανοίγει νέα για το καλάμι του (rod 1–8, ή ένα καλάμι χωρίς αριθμό)· τα επόμενα συμβάντα του ίδιου καλαμιού δένονται με αυτή.
   Γνωστά όρια: δύο στιγμιότυπα πάνω στην ίδια αποθήκη (δύο καρτέλες) δεν συντονίζονται· το ίχνος πριν είναι 180 s (σε μάχη 5 λεπτών το σημείο της τσιμπιάς
   είναι στο δικό του συμβάν «Τσίμπησε», όχι στο ίχνος του «Ψάρι»)· χωρίς συνεδρία (uid κενό) δεν γράφεται και δεν διαβάζεται τίποτα. ΑΝΟΙΧΤΟ για τον προσαρμογέα (Μ6.24): «τελευταίος γνωστός λογαριασμός» μόνο για γράψιμο σε ληγμένη συνεδρία, ΠΟΤΕ μετά από ρητή αποσύνδεση.
   Όρια: τίποτα δεν δοκιμάστηκε σε συσκευή ή με πραγματική αποθήκη· το μέγεθος (ως ~10.000 συμβάντα × ως 240 στίγματα) είναι εκτίμηση. */
(function(root,factory){ var node=(typeof module==='object'&&module.exports), A=root&&root.AK||{},
    geo=node?require('./sectgeo.js'):(root.AKSectGeo||A.sectGeo), cfg=node?require('./sectcfg.js'):(root.AKSectCfg||A.sectCfg);
  if(!geo||!cfg) throw new Error('sectev: λείπουν sectgeo.js / sectcfg.js (φορτώνονται πρώτα)'); var X=factory(geo,cfg);
  if(node) module.exports=X; else { root.AKSectEv=X; if(root.AK) root.AK.sectEv=X; } })(this,function(G,CFG){
'use strict';
var V=1, PRE='ev:', HAS=Object.prototype.hasOwnProperty;
var KINDS={drop:0,bottom:0,nobottom:0,up:0,bite:1,fish:1,lost:1,snag:1};   /* 1 = «κύριο»: φεύγει τελευταίο· up = «ανέβασα άδειο» */
var ANC={gps:1,rope:1};   /* m-sect-anchor: ποια άγκυρα (mode 'anchor' σκέτο δεν τις ξεχωρίζει) */
/* m-sect-cast: πόσα μέτρα ρίχνει ο ψαράς και, ΜΟΝΟ αν την έβαλε ο ίδιος, προς τα πού */
/* βολή που ΔΗΛΩΣΕ ο ψαράς: m = πόσο ρίχνει συνήθως, brg = η κατεύθυνση που είχε βάλει με το χέρι στην οθόνη. Δεν είναι μέτρηση: δεν βγαίνει θέση ψαριού από αυτά */
function sanPass(x){ if(!x||typeof x!=='object') return null; var d=numIn(x.d,0,2000,0), o; if(d==null) return null; o={d:d}; var m=numIn(x.m,0,500,0), e=numIn(x.e,0,500,0); if(m!=null&&e!=null){ o.m=m; o.e=e; } return o; }   /* πέρασμα από στόχο: απόσταση από τον στόχο στο «Έριξα» και προβλεπόμενη απόκλιση ± σφάλμα· ποτέ η θέση του στόχου */
/* m-sect-fish: «Ψάρι από κάτω». Μόνο δηλώσεις του ψαρά: ρίψη n, δηλωμένη μετατόπιση m / b, πετονιά l / k, προηγούμενη απάντηση a. Ποτέ η θέση του ψαριού */
var FANS={line:1,turn:1,fell:1,more:1,back:1,ok:1,skip:1,stay:1,nogo:1,side:1,fix:1};
function sanFa(x){ if(!x||typeof x!=='object') return null; var n=numIn(x.n,1,99,0), m=numIn(x.m,0,500,0), v, o; if(n==null||m==null) return null; o={n:n,m:m}; if((v=numIn(x.b,0,360,0))!=null) o.b=v%360; if((v=numIn(x.l,0,360,0))!=null) o.l=v%360; if((v=numIn(x.k,0,2,0))!=null) o.k=v; if((v=numIn(x.w,0,360,0))!=null) o.w=v%360; if((v=numIn(x.v,0,30,0))!=null) o.v=v; if(IN(FANS,x.a)) o.a=x.a; return o; }
function sanThr(x){ if(!x||typeof x!=='object') return null; var m=numIn(x.m,5,200,0), b=numIn(x.brg,0,360,0), o; if(m==null) return null; o={m:m}; if(b!=null) o.brg=b%360; if(b!=null&&x.src==='phone'){ o.src='phone'; if(x.chk===1||x.chk===0) o.chk=x.chk; var mn=numIn(x.min,0,180,0); if(mn!=null) o.min=mn; } else if(b!=null&&x.src==='saved') o.src='saved'; else if(b==null&&x.src==='alt') o.src='alt'; return o; }   /* min: πόσα λεπτά πριν από το «Έριξα» κλείδωσε η κατεύθυνση */
var PHASE={fall:1,bottom:1,up:1}, MODE={free:1,drogue:1,motor:1,gear:1,anchor:1,shore:1}, ZSRC={chart:1,mine:1,sounder:1}, DST={none:1,settling:1,estimating:1,stable:1,lost:1}, TRUST={confirmed:1,single:1};
var SESS=/^[A-Za-z0-9][A-Za-z0-9_-]{0,39}$/, IDRE=/^[a-z0-9]{1,12}-[a-z0-9]{6}$/, WORD=/^[a-z0-9][a-z0-9_-]{0,23}$/;   /* κωδικοί από κλειστές λίστες της οθόνης (είδος ψαριού, τύπος / χρώμα τεχνητού): ποτέ ελεύθερο κείμενο */
function IN(set,x){ return typeof x==='string'&&HAS.call(set,x); }   /* λέξη από κλειστή λίστα: ποτέ πίνακας ή αντικείμενο που «μοιάζει» με λέξη */
var TMAX=4e12, APPRE=/^[A-Za-z0-9._-]{0,24}$/;   /* t: ms GPS ως το έτος ~2096· app: μόνο αριθμός έκδοσης, ποτέ ελεύθερο κείμενο */
function ll(p){ return !!p&&G.num(p.lat)&&G.num(p.lon)&&Math.abs(p.lat)<=90&&Math.abs(p.lon)<=180; }
function rnd(v,dp){ var m=Math.pow(10,dp||0); return Math.round(v*m)/m; }
function numIn(v,lo,hi,dp){ return G.num(v)&&v>=lo&&v<=hi?rnd(v,dp):null; }
function word(v){ return typeof v==='string'&&WORD.test(v)?v:null; }
/* μόνο γνωστά πεδία, μόνο αριθμοί μέσα σε όρια και λέξεις από λίστες */
function sanRig(r){ if(!r||typeof r!=='object') return null; var o={}, k=word(r.kind), w=numIn(r.w,1,3000,1), pe=numIn(r.pe,0.1,12,1); if(k) o.kind=k; if(w!=null) o.w=w; if(pe!=null) o.pe=pe; return (k||w!=null)?o:null; }
function sanDrift(d){ if(!d||typeof d!=='object'||!IN(DST,d.state)) return null; var o={state:d.state}, kn=numIn(d.kn,0,10,2), dir=numIn(d.dir,0,360,0), e=numIn(d.dirErr,0,180,0);
  if(kn!=null) o.kn=kn; if(dir!=null) o.dir=dir%360; if(e!=null) o.dirErr=e; if(IN(TRUST,d.trust)) o.trust=d.trust; if(d.src==='live'||d.src==='prev') o.src=d.src; return o; }
function sanExtra(x){ var o={}, v; if(!x||typeof x!=='object') return o;
  if((v=word(x.sp))) o.sp=v; if((v=numIn(x.lenCm,1,500,0))!=null) o.lenCm=v; if((v=numIn(x.kg,0.01,800,2))!=null) o.kg=v;
  if(x.lure&&typeof x.lure==='object'){ var t=word(x.lure.type), c=word(x.lure.color); if(t||c){ o.lure={}; if(t) o.lure.type=t; if(c) o.lure.color=c; } }
  if(x.wind&&typeof x.wind==='object'){ var wk=numIn(x.wind.kn,0,80,0), wd=numIn(x.wind.dir,0,360,0); if(wk!=null){ o.wind={kn:wk}; if(wd!=null) o.wind.dir=wd%360; } }
  if(x.zone&&typeof x.zone==='object'){ var zl=numIn(x.zone.lo,1,1500,0), zh=numIn(x.zone.hi,1,1500,0); if(zl!=null&&zh!=null&&zh>zl) o.zone={lo:zl,hi:zh}; }   /* m-sect-drift-b2c: η ζώνη στόχου, τι έγραφε η γραμμή της τη στιγμή του πατήματος, και πόσα s πριν δόθηκε το «ρίξε» */
  if((v=word(x.cue))) o.cue=v; if((v=numIn(x.cueAgo,0,3600,0))!=null) o.cueAgo=v;
  if((v=numIn(x.lt,0,3,0))!=null&&typeof x.lt==='number') o.lt=v;   /* m-sect-tilt: πόσο έμενε πίσω η πετονιά στην τσιμπιά, δήλωση: 0 κάθετα · 1 λίγο · 2 πολύ · 3 αλλού */
  return o; }
/* ίχνος: στίγματα [{t, lat, lon, acc, gap}] → γραμμές [dt σε δέκατα s, x σε μισά m, y σε μισά m, ακρίβεια m ή null, 1 αν πριν από το στίγμα υπήρχε κενό] ως προς το συμβάν */
function rows(fixes,t,pos){ var pl=G.plane(pos.lat,pos.lon); return fixes.map(function(f){ var q=pl.toXY(f.lat,f.lon); return [Math.round((f.t-t)/100),Math.round(q.x*2),Math.round(q.y*2),G.num(f.acc)?Math.round(f.acc):null,f.gap?1:0]; }); }
/* αραίωση ως max γραμμές: ομοιόμορφα στη σειρά, κρατώντας πάντα πρώτη, τελευταία, την πιο κοντινή στο συμβάν και όσες σημαδεύουν κενό */
function thin(R,max){ var n=R.length; if(n<=max) return R; var keep={}, i, z=0, best=Infinity; keep[0]=1; keep[n-1]=1;
  for(i=0;i<n;i++){ if(R[i][4]) keep[i]=1; if(Math.abs(R[i][0])<best){ best=Math.abs(R[i][0]); z=i; } } keep[z]=1;
  var fixed=Object.keys(keep).length, left=Math.max(0,max-fixed), step=n/Math.max(1,left); for(i=0;i<left;i++) keep[Math.min(n-1,Math.floor(i*step+step/2))]=1;
  var out=R.filter(function(r,ix){ return keep[ix]; }); if(out.length<=max) return out;
  /* πάρα πολλά κενά: σκληρό όριο, κρατώντας άκρα και το στίγμα του συμβάντος */
  var zr=R[z], m=out.length, pick=[]; for(i=0;i<max;i++) pick.push(out[Math.round(i*(m-1)/(max-1))]); if(pick.indexOf(zr)<0){ var bi=0; for(i=1;i<pick.length-1;i++) if(Math.abs(pick[i][0]-zr[0])<Math.abs(pick[bi||1][0]-zr[0])) bi=i; pick[bi||1]=zr; pick.sort(function(a,b){ return a[0]-b[0]; }); } return pick; }
/* ---------- σωσμένες βολές της Ακτής (m-sect-shore-f): χωριστές εγγραφές «ln:», ποτέ συγχρονισμός, ποτέ στην ανώνυμη εξαγωγή ----------
   {v, id, uid, at, me:{lat,lon}, acc, hand?, brg, m, phone?, band?, mk? | mark?, side?, gap?, night?, stand?}. mark / stand = ελεύθερο κείμενο του ψαρά, ως 40 χαρακτήρες */
var LPRE='ln:', LMAX=100, LMK={light:1,cape:1,isle:1,lamp:1,house:1,rock:1}, LSIDE={left:1,on:1,right:1}, LGAP={bit:1,fist:1};
function ltxt(s){ if(typeof s!=='string') return null; s=s.replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069]/g,' ').replace(/\s+/g,' ').trim(); s=Array.from(s).slice(0,40).join('').trim(); return s||null; }
function cleanLine(r,u){ if(!r||typeof r!=='object'||!INT(r.v,V)||r.v<1||typeof r.id!=='string'||!IDRE.test(r.id)||!ll(r.me)||!G.num(r.at)||!(r.at>=0)||r.at>TMAX) return null; var b=numIn(r.brg,0,360,0), m=numIn(r.m,10,200,0), a=numIn(r.acc,0,100,0), v, o; if(b==null||m==null) return null;
  o={v:V,id:r.id,uid:u,at:r.at,me:{lat:r.me.lat,lon:r.me.lon},acc:a==null?15:a,brg:b%360,m:m}; if(r.hand===true) o.hand=true; if(r.phone===true){ o.phone=true; if((v=numIn(r.band,0,60,0))!=null) o.band=v; }
  if((v=ltxt(r.mark))) o.mark=v; else if(IN(LMK,r.mk)) o.mk=r.mk; if(o.mark||o.mk){ if(IN(LSIDE,r.side)){ o.side=r.side; if(r.side!=='on'&&IN(LGAP,r.gap)) o.gap=r.gap; } if(r.night===0||r.night===1) o.night=r.night; } if((v=ltxt(r.stand))) o.stand=v; return o; }
function INT(v,max){ return G.num(v)&&Math.round(v)===v&&Math.abs(v)<=max; }
function zClass(z){ if(!G.num(z)) return null; var s=z<50?5:z<200?10:50, lo=Math.floor(z/s)*s; return lo+'-'+(lo+s); }

function make(opt){ opt=opt||{}; var c={}, k; for(k in CFG.ev) c[k]=CFG.ev[k]; for(k in opt) if(HAS.call(c,k)&&G.num(opt[k])) c[k]=opt[k];
  var store=opt.store, uidOf=typeof opt.uid==='function'?opt.uid:function(){ return opt.uid||''; }, sess=typeof opt.sess==='string'&&SESS.test(opt.sess)?opt.sess:'s0', app=typeof opt.app==='string'&&APPRE.test(opt.app)?opt.app:'', R=typeof opt.rnd==='function'?opt.rnd:Math.random;
  if(!store||typeof store.get!=='function'||typeof store.put!=='function'||typeof store.del!=='function'||typeof store.keys!=='function') throw new Error('sectev: λείπει η αποθήκη');
  var idx=Object.create(null), pend=Object.create(null), skip=Object.create(null), dead=Object.create(null), rods=Object.create(null), opening=null, q=Promise.resolve(), last=null, skipped=0;
  function chain(fn){ var p=q.then(fn,fn); q=p.then(function(){},function(){}); return p; }   /* σειριακή ουρά· μια αποτυχία δεν σταματά τις επόμενες */
  function me(){ var u=uidOf(); return typeof u==='string'?u:''; }
  function meta(r){ return {id:r.id,t:r.t,kind:r.kind,uid:r.uid,sess:r.sess,cast:r.cast||null,rod:r.rod||0,key:!!KINDS[r.kind]}; }
  function all(){ return Object.keys(idx).map(function(i){ return idx[i]; }); }
  function mine(){ var u=me(); return u?all().filter(function(m){ return m.uid===u; }):[]; }
  /* σβήσιμο από την αποθήκη· ό,τι δεν σβήστηκε μένει στη λίστα dead: δεν ξαναφαίνεται και ξαναδοκιμάζεται στο επόμενο σβήσιμο / άνοιγμα */
  function del(key){ return store.del(key).then(function(){ delete dead[key]; return true; },function(){ dead[key]=1; return false; }); }
  function retryDead(){ return Object.keys(dead).reduce(function(p,key){ return p.then(function(){ return del(key); }); },Promise.resolve()); }
  function rnd6(){ var s=''; for(var i=0;i<6;i++) s+='abcdefghijklmnopqrstuvwxyz0123456789'.charAt(Math.floor(R()*36)%36); return s; }
  /* μία φορά· το add μπορεί να κληθεί αμέσως μετά (η εγγραφή του μπαίνει στην ουρά πίσω από το διάβασμα) */
  function open(){ if(opening) return opening; opening=chain(function(){ skipped=0;
      function take(key,r){ var okv=r&&typeof r==='object'&&G.num(r.v)&&r.v<=V&&typeof r.id==='string'&&PRE+r.id===key&&IN(KINDS,r.kind)&&G.num(r.t)&&typeof r.uid==='string'&&!!r.uid;
        if(!okv){ skipped++; skip[key]=r&&typeof r==='object'&&typeof r.uid==='string'?r.uid:''; return; }   /* νεότερο ή άγνωστο σχήμα: δεν φαίνεται και δεν σβήνεται μόνο του· το «σβήσε όλα» του ίδιου λογαριασμού το σβήνει */
        if(!idx[r.id]) idx[r.id]=meta(r);
        if(r.kind==='drop'&&r.sess===sess&&r.uid===me()&&typeof r.cast==='string'){ var rd=r.rod||0; if(!rods[rd]||rods[rd].t<r.t) rods[rd]={cast:r.cast,t:r.t,prev:null}; } }   /* μετά από επανεκκίνηση στην ίδια έξοδο, η τελευταία ριξιά κάθε καλαμιού συνεχίζει */
      function mineKey(x){ return typeof x==='string'&&x.indexOf(PRE)===0&&!dead[x]; }
      /* αποθήκη με all(): ΜΙΑ ανάγνωση, μόνο τα μικρά στοιχεία κάθε εγγραφής ([κλειδί, {v,id,kind,t,uid,sess,cast,rod}]), χωρίς τα ίχνη· αλλιώς κλειδί-κλειδί */
      function byKeys(ks){ return ks.reduce(function(p,key){ return p.then(function(){ return Promise.resolve().then(function(){ return store.get(key); }).then(function(r){ take(key,r); },function(){ skipped++; skip[key]=null; }); }); },Promise.resolve()); }
      function slow(){ return store.keys().then(function(ks){ return byKeys(ks.filter(mineKey)); }); }
      /* all() που αποτυγχάνει ή δεν γυρίζει πίνακα: εφεδρεία στην αργή διαδρομή (ένα χαλασμένο κλειδί δεν κλειδώνει όλη τη βάση).
         Κλειδί χωρίς μικρά στοιχεία: διαβάζεται ολόκληρο, ώστε να καταλήξει όπου θα κατέληγε και στην αργή διαδρομή (κρυμμένο άλλου λογαριασμού, ή αδιάβαστο). */
      var read=typeof store.all==='function'
        ?function(){ return Promise.resolve().then(function(){ return store.all(); }).then(function(L){ if(!Array.isArray(L)) return slow(); var miss=[];
            L.forEach(function(e){ if(!Array.isArray(e)||!mineKey(e[0])) return; if(e[1]==null) miss.push(e[0]); else take(e[0],e[1]); }); return byKeys(miss); },slow); }
        :slow;
      return retryDead().then(read).then(function(){ var u=me();
      return {ok:true,why:[],n:mine().length,hidden:all().filter(function(m){ return m.uid!==u; }).length,skipped:skipped}; },function(){ opening=null; return {ok:false,why:['store'],n:0,hidden:0,skipped:0}; }); }); return opening; }   /* αποτυχία: το επόμενο open() ξαναδιαβάζει, και ως τότε το add γυρίζει not-open */
  function cap(keep){ var M=mine().filter(function(m){ return m.id!==keep; }).sort(function(a,b){ return a.t-b.t; }), out=[], keyN=M.filter(function(m){ return m.key; }).length+(keep&&idx[keep]&&idx[keep].key?1:0), n=M.length+(keep&&idx[keep]?1:0), i;   /* keep: η εγγραφή που μόλις γράφτηκε δεν σβήνεται ποτέ από το όριο (αλλιώς το add θα έλεγε «εντάξει» για κάτι που χάθηκε) */
    for(i=0;i<M.length&&n>c.maxEvents;i++) if(!M[i].key){ out.push(M[i].id); n--; }
    for(i=0;i<M.length&&(keyN>c.maxKey||n>c.maxEvents);i++) if(M[i].key&&out.indexOf(M[i].id)<0){ out.push(M[i].id); keyN--; n--; }
    return out.reduce(function(p,id){ return p.then(function(){ delete idx[id]; delete pend[id]; return del(PRE+id); }); },Promise.resolve()).then(function(){ return out.length; },function(){ return out.length; }); }
  /* e: {kind, t, rod?, phase?, rig?, z?, zSrc?, mode?, motor?, drift?, seq?, …sanExtra}· x: {tracker} (sectrack.tracker της οθόνης).
     Θέση = το τελευταίο στίγμα ΠΡΙΝ ή ΠΑΝΩ στο t (και για συμβάν που δηλώνεται με ώρα λίγο πίσω). Ως maxFixAgeMs: θέση και ίχνος. Ως staleFixMs: θέση με σημάδι
     posStale, χωρίς ίχνος. Πιο παλιά: χωρίς θέση. Στις δύο τελευταίες, το πρώτο στίγμα που θα έρθει μέσα σε lateFixMs γίνεται η θέση (posLateMs). */
  function add(e,x){ var u=me(); if(!u) return Promise.resolve({ok:false,why:['no-user'],id:null}); if(!opening) return Promise.resolve({ok:false,why:['not-open'],id:null});
    if(!e||typeof e!=='object'||!IN(KINDS,e.kind)) return Promise.resolve({ok:false,why:['bad-kind'],id:null}); if(!G.num(e.t)||!(e.t>=0)||e.t>TMAX) return Promise.resolve({ok:false,why:['no-now'],id:null});
    var rod=numIn(e.rod,1,8,0)||0;
    if(last&&last.kind===e.kind&&last.rod===rod&&e.t-last.t>=0&&e.t-last.t<c.dupMs&&idx[last.id]) return Promise.resolve({ok:true,why:[],id:last.id,cast:idx[last.id].cast,pos:last.pos,dup:true,dropped:0});   /* διπλό πάτημα */
    var tr=x&&x.tracker, W=tr&&typeof tr.window==='function'?tr.window(c.preSec,e.t).filter(function(f){ return f.t<=e.t; }):[], lf=W.length?W[W.length-1]:null;
    if(!lf&&tr&&typeof tr.last==='function'){ var l0=tr.last(); if(l0&&l0.t<=e.t) lf=l0; }
    var age=lf?e.t-lf.t:null, fresh=lf!=null&&age<=c.maxFixAgeMs&&ll(lf), stale=!fresh&&lf!=null&&age<=c.staleFixMs&&ll(lf), pos=fresh||stale?{lat:lf.lat,lon:lf.lon}:null;
    var R0=rods[rod]||null, undoRod=R0;
    if(e.kind==='drop'){ R0=rods[rod]={cast:sess+'.'+rnd6(),t:e.t,prev:undoRod}; }
    var r={v:V,id:Math.max(0,Math.floor(e.t)).toString(36)+'-'+rnd6(),uid:u,sess:sess,t:e.t,kind:e.kind,cast:R0?R0.cast:null,partial:true,
      fixAgeMs:age!=null?numIn(age,0,864e5,0):null,pos:pos,acc:pos&&G.num(lf.acc)?Math.round(lf.acc):null,cfgV:CFG.v,calcV:CFG.calcV,dataV:CFG.dataV,app:app,cover:{pre:0,post:0},track:null}, v;
    if(rod) r.rod=rod; if(stale) r.posStale=true;
    if(R0&&e.t>=R0.t&&e.t-R0.t<=864e5) r.castDt=e.t-R0.t;   /* ms από το «Έριξα» της ριξιάς, μέσα στην ίδια την εγγραφή: μένει σωστό κι αν το «Έριξα» σβηστεί αργότερα (όριο πλήθους) */
    if(IN(PHASE,e.phase)) r.phase=e.phase; if(IN(MODE,e.mode)) r.mode=e.mode; if(r.mode==='shore'&&ll(e.hand)) r.hand={lat:e.hand.lat,lon:e.hand.lon};   /* πού είπε ο ψαράς ότι στέκεται· το pos μένει του GPS. ΟΧΙ στο sanExtra: αυτό περνά και στην ανώνυμη εξαγωγή */
    if(IN(ANC,e.anc)) r.anc=e.anc; if(e.kind==='drop'&&e.pass){ var ps=sanPass(e.pass); if(ps) r.pass=ps; } if(e.kind==='drop'&&e.fa){ var fa=sanFa(e.fa); if(fa) r.fa=fa; } if(e.kind==='drop'&&e.thr){ var th=sanThr(e.thr); if(th) r.thr=th; } if(typeof e.motor==='boolean') r.motor=e.motor;
    if((v=numIn(e.seq,0,1e6,0))!=null) r.seq=v; if((v=numIn(e.z,0.5,1500,1))!=null){ r.z=v; if(IN(ZSRC,e.zSrc)) r.zSrc=e.zSrc; }
    if((v=sanRig(e.rig))) r.rig=v; if((v=sanDrift(e.drift))) r.drift=v; v=sanExtra(e); for(var kx in v) r[kx]=v[kx];
    if(fresh){ W=W.filter(function(f){ return ll(f); }); r.track=thin(rows(W,e.t,pos),c.trackMax); r.cover.pre=Math.round((e.t-W[0].t)/1000); }
    idx[r.id]=meta(r); pend[r.id]={t:e.t,pos:fresh?pos:null,pre:r.track?r.track.slice():[],wait:!fresh}; last={id:r.id,t:e.t,kind:e.kind,rod:rod,pos:!!pos,undoRod:e.kind==='drop'?undoRod:undefined};
    return chain(function(){ if(!idx[r.id]) return {ok:false,why:['gone'],id:r.id};
      return store.put(PRE+r.id,r).then(function(){ return cap(r.id); }).then(function(n){ return {ok:true,why:[],id:r.id,cast:r.cast,pos:!!pos,stale:!!stale,dup:false,dropped:n}; },function(){ delete idx[r.id]; delete pend[r.id]; return {ok:false,why:['store'],id:null}; }); }); }
  function rewrite(id,fn){ return chain(function(){ if(!idx[id]) return false;   /* σβήστηκε στο μεταξύ: δεν ξαναγράφεται */
      return store.get(PRE+id).then(function(r){ if(!r||!idx[id]) return false; fn(r); return store.put(PRE+id,r).then(function(){ return !!idx[id]; }); }).catch(function(){ return false; }); }); }
  function close(id,tr,now,force){ var p=pend[id]; if(!p) return Promise.resolve(false); delete pend[id];
    if(p.wait){ var L=tr&&typeof tr.window==='function'?tr.window(c.lateFixMs/1000+5,Math.min(Math.max(now,p.t),p.t+c.lateFixMs)).filter(function(f){ return f.t>p.t&&f.t<=p.t+c.lateFixMs&&ll(f); }):[];
      return rewrite(id,function(r){ if(L.length){ r.pos={lat:L[0].lat,lon:L[0].lon}; r.posLateMs=Math.round(L[0].t-p.t); r.acc=G.num(L[0].acc)?Math.round(L[0].acc):null; delete r.posStale; } r.partial=true; }); }   /* χωρίς ίχνος: πάντα «ελλιπές» */
    var W=tr&&typeof tr.window==='function'?tr.window(c.postSec+5,Math.min(Math.max(now,p.t),p.t+c.postSec*1000)).filter(function(f){ return f.t>p.t&&f.t<=p.t+c.postSec*1000&&ll(f); }):[];
    var post=rows(W,p.t,p.pos), cov=W.length?Math.round((W[W.length-1].t-p.t)/1000):0, full=!force&&now>=p.t+c.postSec*1000&&cov>=c.postSec-10;
    return rewrite(id,function(r){ r.track=thin(p.pre.concat(post),c.trackMax); r.cover.post=cov; r.partial=!full; }); }
  /* σε κάθε χτύπο (ή αραιότερα): κλείνει τα παράθυρα που ωρίμασαν. Ρολόι πάνω από backTolMs πίσω → κλείνουν ως ελλιπή με ό,τι υπάρχει */
  function due(p,now){ return now>=p.t+(p.wait?c.lateFixMs:c.postSec*1000)||now<p.t-c.backTolMs; }
  function tick(now,tr){ if(!G.num(now)) return Promise.resolve(0); var ids=Object.keys(pend).filter(function(id){ return due(pend[id],now); });
    return Promise.all(ids.map(function(id){ return close(id,tr,now,now<pend[id].t); })).then(function(a){ return a.filter(Boolean).length; }); }
  function flush(now,tr){ var ids=Object.keys(pend); return Promise.all(ids.map(function(id){ return close(id,tr,G.num(now)?now:pend[id].t,true); })).then(function(a){ return a.filter(Boolean).length; }); }
  function own(id){ var m=idx[id]; return !!m&&!!me()&&m.uid===me(); }
  function remove(id){ if(!own(id)) return Promise.resolve(false); delete idx[id]; delete pend[id]; if(last&&last.id===id) last=null; return chain(function(){ return retryDead().then(function(){ return del(PRE+id); }); }); }
  function undo(now){ if(!last||!G.num(now)||now-last.t>c.undoMs||now<last.t-c.backTolMs||!own(last.id)) return Promise.resolve(false);
    if(last.kind==='drop'){ if(last.undoRod) rods[last.rod]=last.undoRod; else delete rods[last.rod]; }   /* αναίρεση διπλού «Έριξα»: γυρίζει η προηγούμενη ριξιά του καλαμιού */
    return remove(last.id); }
  function patch(id,x){ if(!own(id)) return Promise.resolve(false); var v=sanExtra(x), un=!!x&&x.lt===null; if(!Object.keys(v).length&&!un) return Promise.resolve(false); return rewrite(id,function(r){ for(var kx in v) r[kx]=v[kx]; if(un) delete r.lt; }); }   /* lt:null = ο ψαράς ξεπάτησε την απάντηση */
  /* γυρίζει πόσα σβήστηκαν ΠΡΑΓΜΑΤΙΚΑ από την αποθήκη· failed() λέει πόσα περιμένουν ξανά */
  function drop(pick){ return chain(function(){ var keys=pick(); keys.forEach(function(key){ var id=key.slice(PRE.length); delete idx[id]; delete pend[id]; delete skip[key]; }); last=null;   /* τα κλειδιά υπολογίζονται ΜΕΣΑ στην ουρά: μετά το άνοιγμα και μετά από κάθε εκκρεμή εγγραφή */
      return retryDead().then(function(){ return keys.reduce(function(p,key){ return p.then(function(n){ return del(key).then(function(ok){ return n+(ok?1:0); }); }); },Promise.resolve(0)); }); }); }
  /* όλες οι εγγραφές «ln:» της αποθήκης, και οι αδιάβαστες (r null: δεν ξέρουμε τίνος είναι, άρα δεν σβήνονται από κανένα «σβήσε όλα») */
  function lnAll(){ return store.keys().then(function(ks){ return ks.filter(function(k){ return typeof k==='string'&&k.indexOf(LPRE)===0; }).reduce(function(p,k){ return p.then(function(out){ return Promise.resolve().then(function(){ return store.get(k); }).then(function(r){ out.push([k,r]); return out; },function(){ out.push([k,null]); return out; }); }); },Promise.resolve([])); }); }
  function lnDrop(n,pick){ return chain(function(){ return lnAll().then(function(L){ return L.filter(function(e){ return pick(!e[1]?null:typeof e[1].uid==='string'?e[1].uid:''); }).reduce(function(p,e){ return p.then(function(k){ return del(e[0]).then(function(ok){ return k+(ok?1:0); }); }); },Promise.resolve(n)); },function(){ return n; }); }); }
  function lnMine(u){ return lnAll().then(function(L){ var bad=0, out=[]; L.forEach(function(e){ var r=e[1]; if(!r){ bad++; return; } if(r.uid!==u) return; var o=cleanLine(r,u); if(o&&LPRE+o.id===e[0]) out.push(o); else bad++; }); out.sort(function(a,b){ return b.at-a.at; }); out.bad=bad; return out; }); }
  function lines(){ var u=me(); if(!u||!opening) return Promise.resolve([]); return chain(function(){ return lnMine(u); }); }
  /* x: τα πεδία χωρίς id· με id (αναίρεση σβησίματος) ξαναγράφεται η ίδια. Δεν πατά υπάρχουσα */
  function lineAdd(x,now){ var u=me(); if(!u) return Promise.resolve({ok:false,why:['no-user']}); if(x&&x.uid&&x.uid!==u) return Promise.resolve({ok:false,why:['user-changed']}); if(!opening) return Promise.resolve({ok:false,why:['not-open']}); var r={}, k; for(k in x) r[k]=x[k]; r.v=V; if(!r.id){ if(!G.num(now)) return Promise.resolve({ok:false,why:['no-now']}); r.at=Math.floor(now); r.id=Math.max(0,r.at).toString(36)+'-'+rnd6(); } r=cleanLine(r,u); if(!r) return Promise.resolve({ok:false,why:['bad']});
    return chain(function(){ if(me()!==u) return {ok:false,why:['user-changed']}; return lnMine(u).then(function(L){ if(L.some(function(q){ return q.id===r.id; })) return {ok:true,why:[],line:r}; if(L.length>=LMAX) return {ok:false,why:['full']}; return store.put(LPRE+r.id,r).then(function(){ return {ok:true,why:[],line:r}; }); }).catch(function(){ return {ok:false,why:['store']}; }); }); }
  function lineDel(id){ var u=me(); if(!u||typeof id!=='string'||!IDRE.test(id)) return Promise.resolve(false); return chain(function(){ return store.get(LPRE+id).then(function(r){ if(!r||r.uid!==u) return false; return del(LPRE+id); }).catch(function(){ return false; }); }); }
  function wipe(){ var u=me(); if(!u) return Promise.resolve(0); rods=Object.create(null);   /* «σβήσε όλα»: του τωρινού λογαριασμού, ΚΑΙ όσες δικές του εγγραφές δεν διαβάστηκαν (νεότερο σχήμα): έχουν θέση */
    return drop(function(){ return all().filter(function(m){ return m.uid===u; }).map(function(m){ return PRE+m.id; }).concat(Object.keys(skip).filter(function(key){ return skip[key]===u||skip[key]===''; })); }).then(function(n){ return lnDrop(n,function(x){ return x===u||x===''; }); }); }   /* '' = χαλασμένη εγγραφή χωρίς λογαριασμό */
  function purgeOthers(){ var u=me(); if(!u) return Promise.resolve(0); return drop(function(){ return all().filter(function(m){ return m.uid!==u; }).map(function(m){ return PRE+m.id; }); }).then(function(n){ return lnDrop(n,function(x){ return x!=null&&x!==u&&x!==''; }); }); }   /* ποτέ αυτόματα· χωρίς συνεδρία δεν σβήνει τίποτα */
  function list(o){ o=o||{}; var M=mine().filter(function(m){ return (!o.kind||m.kind===o.kind)&&(!G.num(o.since)||m.t>=o.since)&&(!o.cast||m.cast===o.cast)&&(!o.sess||m.sess===o.sess); }).sort(function(a,b){ return a.t-b.t; });
    if(G.num(o.limit)&&o.limit>0) M=M.slice(-o.limit); return M.map(function(m){ return {id:m.id,t:m.t,kind:m.kind,sess:m.sess,cast:m.cast,rod:m.rod}; }); }
  function get(id){ if(!own(id)) return Promise.resolve(null); return chain(function(){ return store.get(PRE+id).then(function(r){ return r&&idx[id]?r:null; },function(){ return null; }); }); }
  /* εξαγωγή χωρίς θέση: καμία συντεταγμένη, ημερομηνία, ταυτότητα λογαριασμού ή εξόδου. Χρόνος = ms από το «Έριξα» της ίδιας ριξιάς (null όταν δεν υπάρχει).
     Βάθος σε κλάσεις (η ακριβής σειρά βαθών μαζί με κατευθύνσεις θα μπορούσε να ταιριαστεί με δημόσιο χάρτη βάθους)· το ίχνος σε μέτρα από το ίδιο το συμβάν.
     Κάθε πεδίο ξαναπερνά από τον καθαρισμό: ό,τι άλλο έχει η αποθήκη (παλιά έκδοση, πειραγμένη εγγραφή) δεν βγαίνει. */
  function exportAnon(){ var M=mine().sort(function(a,b){ return a.t-b.t; }), castIx=Object.create(null), n=0;
    M.forEach(function(m){ if(m.cast&&castIx[m.cast]==null) castIx[m.cast]=++n; });
    return chain(function(){ return M.reduce(function(p,m){ return p.then(function(out){ return store.get(PRE+m.id).then(function(r){ if(!r||!idx[m.id]||!IN(KINDS,r.kind)) return out;
        var cv=r.cover||{}, o={kind:r.kind,cast:m.cast?castIx[m.cast]:null,dtMs:numIn(r.castDt,0,864e5,0),partial:!!r.partial,cover:{pre:numIn(cv.pre,0,3600,0)||0,post:numIn(cv.post,0,3600,0)||0},acc:numIn(r.acc,0,10000,0),
          fixAgeMs:numIn(r.fixAgeMs,0,864e5,0),track:Array.isArray(r.track)?r.track.filter(function(w){ return Array.isArray(w)&&w.length===5&&INT(w[0],36000)&&INT(w[1],40000)&&INT(w[2],40000)&&(w[3]===null||INT(w[3],10000))&&(w[4]===0||w[4]===1); }):null}, v;
        if(IN(PHASE,r.phase)) o.phase=r.phase; if(IN(MODE,r.mode)) o.mode=r.mode; if(IN(ANC,r.anc)) o.anc=r.anc; if(r.kind==='drop'&&r.fa&&sanFa(r.fa)) o.fa=sanFa(r.fa); if(r.kind==='drop'&&r.thr&&sanThr(r.thr)) o.thr=sanThr(r.thr); if(r.kind==='drop'&&r.pass&&sanPass(r.pass)) o.pass=sanPass(r.pass); if(typeof r.motor==='boolean') o.motor=r.motor; if((v=numIn(r.seq,0,1e6,0))!=null) o.seq=v; if((v=numIn(r.rod,1,8,0))) o.rod=v;
        if(r.posStale===true) o.posStale=true; if((v=numIn(r.posLateMs,0,864e5,0))!=null) o.posLateMs=v;
        if((v=sanRig(r.rig))) o.rig=v; if((v=sanDrift(r.drift))) o.drift=v; v=sanExtra(r); for(var kx in v) o[kx]=v[kx];
        if((v=numIn(r.z,0.5,1500,1))!=null){ o.zClass=zClass(v); if(IN(ZSRC,r.zSrc)) o.zSrc=r.zSrc; } out.push(o); return out; },function(){ return out; }); }); },Promise.resolve([]))
      .then(function(ev){ return {format:'alkyon-sect-events',v:V,app:app,cfgV:CFG.v,calcV:CFG.calcV,dataV:CFG.dataV,units:{track:'[ds, m/2 east, m/2 north, acc m, gap]'},events:ev}; }); }); }
  /* ---------- αντίγραφο ασφαλείας (Dinos 25/12 06:55 «Ναι», Ε6.14) ----------
     exportFull(): ΟΛΑ τα συμβάντα του τωρινού λογαριασμού ΜΕ συντεταγμένες και χρόνους, για αρχείο του ίδιου του χρήστη. Καλείται ΜΟΝΟ από ρητό πάτημα·
     η οθόνη προειδοποιεί ότι το αρχείο έχει σημεία ψαρέματος. Δεν έχει ταυτότητα λογαριασμού. importFull(): τα ξαναβάζει στον τωρινό λογαριασμό·
     κάθε εγγραφή ξαναπερνά από καθαρισμό, ό,τι υπάρχει ήδη (ίδιο id) δεν πατιέται, ό,τι δεν έχει το σχήμα μετριέται ως bad. Το αρχείο δεν δένεται με λογαριασμό:
     όποιος το έχει μπορεί να το φορτώσει (η οθόνη το λέει). Συμβάν που σβήστηκε ξαναγυρίζει από παλιό αντίγραφο (γνωστό όριο). */
  function cleanRec(r,u){ if(!r||typeof r!=='object'||!INT(r.v,V)||r.v<1||typeof r.id!=='string'||!IDRE.test(r.id)||!IN(KINDS,r.kind)||!G.num(r.t)||!(r.t>=0)||r.t>TMAX) return null;
    var cv=r.cover||{}, o={v:V,id:r.id,uid:u,sess:typeof r.sess==='string'&&SESS.test(r.sess)?r.sess:'s0',t:r.t,kind:r.kind,cast:null,partial:r.partial!==false,
      fixAgeMs:numIn(r.fixAgeMs,0,864e5,0),pos:ll(r.pos)?{lat:r.pos.lat,lon:r.pos.lon}:null,acc:numIn(r.acc,0,10000,0),cfgV:numIn(r.cfgV,0,1e6,0),calcV:numIn(r.calcV,0,1e6,0),dataV:numIn(r.dataV,0,1e6,0),app:typeof r.app==='string'&&APPRE.test(r.app)?r.app:'',
      cover:{pre:numIn(cv.pre,0,3600,0)||0,post:numIn(cv.post,0,3600,0)||0},track:null}, v;
    if(typeof r.cast==='string'&&/^[A-Za-z0-9._-]{1,48}$/.test(r.cast)&&r.cast.indexOf(o.sess+'.')===0) o.cast=r.cast;   /* η ριξιά ανήκει στην έξοδο της εγγραφής */
    if(o.pos&&Array.isArray(r.track)) o.track=r.track.filter(function(w){ return Array.isArray(w)&&w.length===5&&INT(w[0],36000)&&INT(w[1],40000)&&INT(w[2],40000)&&(w[3]===null||INT(w[3],10000))&&(w[4]===0||w[4]===1); }).slice(0,c.trackMax);
    if((v=numIn(r.rod,1,8,0))) o.rod=v; if(o.pos&&r.posStale===true) o.posStale=true; if(o.pos&&(v=numIn(r.posLateMs,0,864e5,0))!=null) o.posLateMs=v; if((v=numIn(r.castDt,0,864e5,0))!=null) o.castDt=v;
    if(IN(PHASE,r.phase)) o.phase=r.phase; if(IN(MODE,r.mode)) o.mode=r.mode; if(o.mode==='shore'&&ll(r.hand)) o.hand={lat:r.hand.lat,lon:r.hand.lon}; if(IN(ANC,r.anc)) o.anc=r.anc; if(r.kind==='drop'&&r.fa&&sanFa(r.fa)) o.fa=sanFa(r.fa); if(r.kind==='drop'&&r.thr&&sanThr(r.thr)) o.thr=sanThr(r.thr); if(r.kind==='drop'&&r.pass&&sanPass(r.pass)) o.pass=sanPass(r.pass); if(typeof r.motor==='boolean') o.motor=r.motor; if((v=numIn(r.seq,0,1e6,0))!=null) o.seq=v;
    if((v=numIn(r.z,0.5,1500,1))!=null){ o.z=v; if(IN(ZSRC,r.zSrc)) o.zSrc=r.zSrc; } if((v=sanRig(r.rig))) o.rig=v; if((v=sanDrift(r.drift))) o.drift=v; v=sanExtra(r); for(var kx in v) o[kx]=v[kx]; return o; }
  function hidden(){ var u=me(); return all().filter(function(m){ return m.uid!==u; }).length; }   /* ζωντανό: πόσα συμβάντα άλλου λογαριασμού υπάρχουν κρυμμένα */
  /* missed: δικά του συμβάντα που ΔΕΝ μπήκαν στο αντίγραφο (δεν διαβάστηκαν ή δεν πέρασαν τον καθαρισμό)· τότε ok:false, και η οθόνη δεν λέει «έτοιμο». */
  function exportFull(){ var u=me(); if(!u) return Promise.resolve({ok:false,why:['no-user'],data:null,missed:0}); if(!opening) return Promise.resolve({ok:false,why:['not-open'],data:null,missed:0});
    return chain(function(){ if(me()!==u) return {ok:false,why:['user-changed'],data:null,missed:0};
      var M=all().filter(function(m){ return m.uid===u; }).sort(function(a,b){ return a.t-b.t; }), missed=Object.keys(skip).filter(function(key){ return skip[key]===u||skip[key]===null; }).length;
      return M.reduce(function(p,m){ return p.then(function(out){ return Promise.resolve().then(function(){ return store.get(PRE+m.id); }).then(function(r){ var o=idx[m.id]&&r&&r.uid===u?cleanRec(r,u):null; if(o){ delete o.uid; out.push(o); } else if(idx[m.id]) missed++; return out; },function(){ missed++; return out; }); }); },Promise.resolve([]))
        .then(function(ev){ return lnMine(u).then(function(L){ missed+=L.bad; return [ev,L]; },function(){ missed++; return [ev,[]]; }); }).then(function(two){ var ev=two[0], ln=two[1].map(function(o){ delete o.uid; return o; }); if(me()!==u) return {ok:false,why:['user-changed'],data:null,missed:0};
          return {ok:!missed,why:missed?['missed']:[],missed:missed,data:{format:'alkyon-sect-backup',v:V,app:app,hasPositions:true,n:ev.length,t0:ev.length?ev[0].t:null,t1:ev.length?ev[ev.length-1].t:null,events:ev,lines:ln}}; }); }); }
  /* Η επαναφορά ΔΕΝ σβήνει ποτέ υπάρχον συμβάν: μετρά τον ελεύθερο χώρο (maxEvents, maxKey), βάζει τα νεότερα του αρχείου που χωρούν και μετρά τα υπόλοιπα ως over.
     Αρχείο με περισσότερες εγγραφές από maxEvents: too-big, πριν γραφτεί οτιδήποτε. dry:true = μόνο μέτρηση (προεπισκόπηση της οθόνης), χωρίς εγγραφή.
     added / skipped (υπάρχει ήδη) / bad (άκυρο σχήμα) / over (δεν χωρά) / failed (η αποθήκη αρνήθηκε). Αν αλλάξει λογαριασμός στη μέση: σταματά (user-changed). */
  function importFull(d,o2){   /* o2: {now (υποχρεωτικό), dry} */ var u=me(), dry=!!(o2&&o2.dry), Z={added:0,skipped:0,bad:0,over:0,failed:0,dropped:0};
    function no(w){ var r={ok:false,why:[w]}; for(var kz in Z) r[kz]=Z[kz]; return Promise.resolve(r); }
    if(!u) return no('no-user'); if(!opening) return no('not-open');
    if(typeof d==='string'){ try{ d=JSON.parse(d); }catch(e){ d=null; } }
    if(!d||typeof d!=='object'||d.format!=='alkyon-sect-backup'||!INT(d.v,V)||d.v<1||!Array.isArray(d.events)) return no('bad-file');
    if(d.events.length>c.maxEvents) return no('too-big');
    var now=o2&&o2.now; if(!G.num(now)||now<0||now>TMAX) return no('no-now');   /* ο καλών δίνει το «τώρα» (ms, ίδια κλίμακα με το t): συμβάν πάνω από μία μέρα στο μέλλον είναι άκυρο, αλλιώς θα έδιωχνε τα πραγματικά από το όριο πλήθους */
    return chain(function(){ var res={ok:true,why:[],dry:dry}; for(var kz in Z) res[kz]=Z[kz]; if(me()!==u){ res.ok=false; res.why=['user-changed']; return res; }
      if(d.n!==undefined&&d.n!==d.events.length) res.why.push('n-mismatch');   /* το αρχείο δηλώνει άλλο πλήθος: πιθανόν κομμένο */
      var cand=[], seen=Object.create(null);
      d.events.forEach(function(r){ var o=cleanRec(r,u); if(!o||o.t>now+864e5){ res.bad++; return; } var key=PRE+o.id; if(seen[o.id]||idx[o.id]||skip[key]!==undefined||dead[key]){ res.skipped++; return; } seen[o.id]=1; cand.push(o); });
      cand.sort(function(a,b){ return b.t-a.t; });   /* τα νεότερα πρώτα: αν δεν χωρούν όλα, μένουν έξω τα παλαιότερα του αρχείου */
      var M=mine(), room=c.maxEvents-M.length, keyRoom=c.maxKey-M.filter(function(m){ return m.key; }).length;
      return cand.reduce(function(p,o){ return p.then(function(){ if(me()!==u){ if(res.ok){ res.ok=false; res.why.push('user-changed'); } return; }
          var isKey=!!KINDS[o.kind], key=PRE+o.id; if(room<=0||(isKey&&keyRoom<=0)){ res.over++; return; }
          return Promise.resolve().then(function(){ return store.get(key); }).then(function(x){ if(x){ res.skipped++; return; }   /* και ό,τι υπάρχει στην αποθήκη χωρίς να φαίνεται (άλλου λογαριασμού) δεν πατιέται */
            room--; if(isKey) keyRoom--; if(dry){ res.added++; return; }
            return Promise.resolve().then(function(){ return store.put(key,o); }).then(function(){ idx[o.id]=meta(o); res.added++;
              if(o.kind==='drop'&&o.sess===sess&&typeof o.cast==='string'){ var rd=o.rod||0; if(!rods[rd]||rods[rd].t<o.t) rods[rd]={cast:o.cast,t:o.t,prev:null}; } },function(){ room++; if(isKey) keyRoom++; res.failed++; res.ok=false; if(res.why.indexOf('store')<0) res.why.push('store'); }); },
            function(){ res.failed++; res.ok=false; if(res.why.indexOf('store')<0) res.why.push('store'); }); }); },Promise.resolve()).then(function(){ return lnIn(d,u,dry,now,res); }).then(function(){ return res; }); }); }
  /* σωσμένες βολές του αρχείου: χωριστό μέτρημα res.ln· παλιό αρχείο χωρίς lines → κανένα res.ln. Υπάρχουσα (και κρυμμένη άλλου) δεν πατιέται */
  function lnIn(d,u,dry,now,res){ if(!Array.isArray(d.lines)) return; var R=res.ln={added:0,skipped:0,bad:0,over:0,failed:0}, cand=[], seen=Object.create(null); if(res.why.indexOf('user-changed')>=0) return;
    d.lines.forEach(function(r){ var o=cleanLine(r,u); if(!o||o.at>now+864e5){ R.bad++; return; } if(seen[o.id]){ R.skipped++; return; } seen[o.id]=1; cand.push(o); }); cand.sort(function(a,b){ return b.at-a.at; });
    return lnAll().then(function(A){ var have=Object.create(null), n=0; A.forEach(function(e){ have[e[0]]=1; if(e[1]&&e[1].uid===u) n++; });
      return cand.reduce(function(p,o){ return p.then(function(){ if(me()!==u){ if(res.ok){ res.ok=false; res.why.push('user-changed'); } return; } if(have[LPRE+o.id]){ R.skipped++; return; } if(n>=LMAX){ R.over++; return; } n++; if(dry){ R.added++; return; } return store.put(LPRE+o.id,o).then(function(){ R.added++; },function(){ n--; R.failed++; res.ok=false; if(res.why.indexOf('store')<0) res.why.push('store'); }); }); },Promise.resolve()); },function(){ R.failed=cand.length; if(cand.length){ res.ok=false; res.why.push('store'); } }); }
  return {lines:lines,lineAdd:lineAdd,lineDel:lineDel,open:open,add:add,tick:tick,flush:flush,patch:patch,undo:undo,remove:remove,wipe:wipe,purgeOthers:purgeOthers,list:list,get:get,exportAnon:exportAnon,exportFull:exportFull,importFull:importFull,hidden:hidden,
    pending:function(){ return Object.keys(pend).length; },count:function(){ return mine().length; },failed:function(){ return Object.keys(dead).length; },unread:function(){ return Object.keys(skip).filter(function(key){ return skip[key]===null; }).length; },cfg:c}; }
/* αποθήκη στη μνήμη (tests, ή όταν δεν υπάρχει IndexedDB): αντίγραφα μέσα-έξω, όπως μια πραγματική αποθήκη */
function memStore(){ var m={}; function cp(o){ return o==null?null:JSON.parse(JSON.stringify(o)); }
  return {get:function(k){ return Promise.resolve(cp(m[k])); },put:function(k,v){ m[k]=cp(v); return Promise.resolve(); },del:function(k){ delete m[k]; return Promise.resolve(); },keys:function(){ return Promise.resolve(Object.keys(m)); },_raw:m}; }
/* διαγραφή λογαριασμού: σβήνει τα συμβάντα και τις βολές ΜΟΝΟ αυτού του λογαριασμού από το κινητό, χωρίς ανοιχτή οθόνη */
function wipeFor(u,st){ if(!u) return Promise.resolve({ok:true,left:0}); var e=make({store:st,uid:function(){ return u; },sess:'del'}), end=function(x){ try{ if(st.close) st.close(); }catch(q){} return x; }; return e.open().then(function(o){ if(!o.ok) throw new Error('open'); return e.wipe(); }).then(function(){ return e.lines(); }).then(function(L){ var n=e.count()+e.failed()+L.length; return end({ok:n===0,left:n}); }).catch(function(){ return end({ok:false,left:null}); }); }   /* ποτέ «ok» όταν η αποθήκη αρνήθηκε */
return {V:V,wipeFor:wipeFor,LMAX:LMAX,cleanLine:cleanLine,ltxt:ltxt,KINDS:Object.keys(KINDS),make:make,memStore:memStore,thin:thin,rows:rows,zClass:zClass,sanExtra:sanExtra,sanRig:sanRig,sanDrift:sanDrift};
});

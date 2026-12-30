/* Alkyon 4 · Πρόγνωση
   Μία κατάσταση (state) και μία συνάρτηση σχεδίασης. Ξαναζωγραφίζει μόνο όταν αλλάζει κάτι (τοποθεσία, δεδομένα, επιλογή),
   χωρίς επαναλαμβανόμενους ελέγχους. Το μοντέλο βαθμού είναι το ίδιο με την κλασική έκδοση (../forecast.js). */
(function(){
'use strict';
/* shore-section 1.14.214: «Τομή βυθού» από την Πρόγνωση → Χάρτης (φορτώνει το section.js μαζί με τον χάρτη) και ανοίγει στη θέση */
window.AK.openSection=function(lat,lon){ var B0=window.AK; if((location.hash||'')!=='#map') location.hash='#map'; var n=0; (function wait(){ var m=window.AlkyonCore&&window.AlkyonCore.map&&window.AlkyonCore.map(); if(B0.section&&m){ setTimeout(function(){ B0.section.open(lat,lon); },300); return; } if(++n<60) setTimeout(wait,200); })(); };
var B=window.AK, h=B.h, s=B.s, T=B.T, EN=B.EN, ls=B.ls, U=window.AlkyonUnits, PF=window.PF;

/* ---------- κατάσταση ---------- */
var st={view:'today',day:null,hour:null,fc:null,t:0,err:'',loading:false,place:null,note:''};
var root=null;

/* ---------- τοποθεσίες (κοινές με την κλασική: alkyon-places, alkyon-fcsel) ---------- */
function saved(){ var a=ls.get('alkyon-places',[]); return Array.isArray(a)?a:[]; }
/* m-fcpoint (Dinos 17/12 20:07 «Ναι», brief claude/alkyon-m-fcpoint-bestspots-brief-2026-12-17.md §Α): «Σημείο πρόγνωσης» / «Forecast point».
   Το όνομα ενός σημείου από τον χάρτη είναι ΚΛΕΙΔΙ (kind:'fcpoint'), όχι κείμενο: η ετικέτα φτιάχνεται στη γλώσσα του UI («Πρόγνωση · <τοπωνύμιο ≤1 km>»).
   Το name μένει «Σημείο πρόγνωσης» μόνο για παλιές εκδόσεις και για τον server. Η μετατροπή των παλιών ονομάτων («Spot χάρτη», «Σημείο χάρτη», «Map point»…)
   γίνεται σε ΚΑΘΕ άνοιγμα (όχι μία φορά όπως το alkyon-mpfix3, που ο συγχρονισμός λογαριασμού μπορούσε να ξαναφέρει τα παλιά ονόματα). */
var FCPN=/^(Spot χάρτη|Σημείο χάρτη|Map point|Σημείο πρόγνωσης|Forecast point|Τόπος πρόγνωσης|Forecast place)$/i;
B.fcpIs=function(p){ return !!(p&&!p.gps&&p.id!=='gps'&&(p.kind==='fcpoint'||(!p.kind&&FCPN.test(String(p.name||'').trim())))); }; /* m-wave-1a #3: ρητό διαφορετικό kind (π.χ. port) δεν γίνεται ποτέ σημείο πρόγνωσης από το όνομα */
function fcpMig(){ try{ var a=ls.get('alkyon-places',[]); if(!Array.isArray(a)) return; var ch=false;
  a.forEach(function(p){ if(p&&!p.kind&&B.fcpIs(p)){ p.kind='fcpoint'; p.name='Σημείο πρόγνωσης'; ch=true; } }); if(ch) ls.set('alkyon-places',a); }catch(e){} }
fcpMig();
/* ετικέτα: επίσημο τοπωνύμιο ΤΚΧ ≤ 1 km → «Πρόγνωση · Λατσί»· αλλιώς «Σημείο πρόγνωσης». Χωρίς πρόθεση/άρθρο (ποτέ «Ανοιχτά …», «Πρόγνωση εδώ», «Spot») */
var fcpLd=0; window.addEventListener('alkyon-dlsnear',function(){ try{ if(/^#forecast/.test(location.hash||'#forecast')&&st.fc) draw(); }catch(e){} });
B.fcpLabel=function(p){ if(!B.dlsNames&&B.loadScripts&&!fcpLd){ fcpLd=1; B.loadScripts(['dlsnames.js']).then(function(){ try{ if(B.dlsNames&&B.dlsNames.near) B.dlsNames.near(+p.lat,+p.lon,1); }catch(e){} }).catch(function(){ fcpLd=0; }); }
  var n=B.dlsNames&&B.dlsNames.near?B.dlsNames.near(+p.lat,+p.lon,1):null; return n?T('Πρόγνωση · ','Forecast · ')+n.name:T('Σημείο πρόγνωσης','Forecast point'); };
B.fcpTitle=function(p){ return B.fcpIs(p)?B.fcpLabel(p):(p&&p.name)||''; };
function gpsPlace(){ var p=B.lastPos(); return p?{id:'gps',name:T('Η θέση μου','My location'),lat:p.lat,lon:p.lon,gps:true}:{id:'gps',name:T('Η θέση μου','My location'),gps:true}; }
function allPlaces(){ return [gpsPlace()].concat(saved()); }
function current(){ var id=ls.get('alkyon-fcsel','gps'), a=allPlaces(); return a.filter(function(p){ return p.id===id; })[0]||a[0]; }
function pid(lat,lon){ return 'p'+Math.round(lat*100)+'_'+Math.round(lon*100); }
/* m-dam-fc (Λ1): σε φράγμα η σελίδα κρίνει ως Λίμνη από όχθη, ό,τι κι αν ψαρεύει συνήθως ο χρήστης: χωρίς κύμα θάλασσας, θαλασσινά είδη, σκάφος.
   ΜΟΝΟ αυτή η σελίδα: το Προφίλ, η έξοδος που τρέχει και οι έλεγχοι ασφαλείας της συνεχίζουν με το B.prof(). */
function DM(p){ return B.damPl?B.damPl(p):null; }
function FP(){ return root&&DM(st.place||current())?'lake':B.prof(); }
function select(id){ st.nav=null; st.shown=null; if(B.fcAdvSet) B.fcAdvSet(null,null); ls.set('alkyon-fcsel',id); st.day=null; st.hour=null; st.view='today'; load(false); }
function addPlace(name,lat,lon){
  var a=saved(), id=pid(lat,lon);
  if(!a.some(function(p){ return p.id===id; })){ var o0={id:id,name:name,lat:+(+lat).toFixed(4),lon:+(+lon).toFixed(4),watch:false}; if(B.fcpIs(o0)){ o0.kind='fcpoint'; o0.name='Σημείο πρόγνωσης'; } a.unshift(o0); /* 1.10.7: νέα περιοχή χωρίς ειδοποιήσεις· τις ανοίγεις με το 🔔 */ ls.set('alkyon-places',a.slice(0,10)); }
  select(id);
}
function delPlace(id){ ls.set('alkyon-places',saved().filter(function(p){ return p.id!==id; })); if(ls.get('alkyon-fcsel','gps')===id) select('gps'); }

/* είδος-στόχος από «Τι να ψαρέψω» της κλασικής έκδοσης */
/* 1.14.29: χλωροφύλλη τώρα (για τον δείκτη που μαθαίνει): από τη διαφάνεια του δορυφόρου (Kd490) που ήδη φέρνει η «Ορατότητα νερού»· Morel: Kd490 = 0,0166 + 0,0773·Chl^0,6715 */
/* 3/12: η ίδια πηγή με τα Best Spots (B.clarity.chlAt: δορυφόρος, αλλιώς η σάρωση των Best Spots ≤ 3 km) */
function chlNow(p){ return B.clarity&&B.clarity.chlAt?B.clarity.chlAt(p.lat,p.lon,true):null; }
/* 1.14.30: θερμοκλινές τώρα (για τον δείκτη): από το προφίλ θερμοκρασίας που ήδη φέρνει η κάρτα θερμοκλινούς (μοντέλο Copernicus) */
function thdNow(p){ return B.clarity&&B.clarity.thdAt?B.clarity.thdAt(p.lat,p.lon,true):null; }
function spk0(){ return ls.get('alkyon-advsp','')||''; } /* κλειδί μνήμης: το διαβάζει και ο Χάρτης, μένει το επιλεγμένο είδος */
function spCfg(p){ var n=ls.get('alkyon-advsp',''); if(!n||DM(p||st.place||current())) return null; /* m-dam-fc: τα είδη με δικό τους Δείκτη είναι της θάλασσας → γενικός */ var e=(window.SPKB||[]).filter(function(k){ return k.n===n; })[0]; return e?{n:e.n,l:e.l,sst:e.sst}:{n:n}; }

/* διόρθωση κύματος από τις δικές σου παρατηρήσεις (ίδιος κανόνας με την κλασική, alkyon-seaobs) */
function waveFactor(lat,lon){
  var a=ls.get('alkyon-seaobs',[]); if(!Array.isArray(a)) return 1;
  /* m-wave-nolow (Dinos 26/12 15:54, ασφάλεια): οι απαντήσεις μιλούν για αφρούς, δηλαδή άνεμο, όχι ύψος· φουσκοθαλασσιά χωρίς αφρούς φαίνεται «πιο ήρεμη».
     Γι' αυτό δεν ΧΑΜΗΛΩΝΟΥΝ ποτέ το κύμα: το «πιο ήρεμη» (−1) μετρά όπως το «όπως έλεγε» (1). Η εγγραφή στο κινητό μένει όπως ήταν. */
  var V={'-1':1,'0':1,'1':1.3}, now=Date.now(), sw=0, sv=0, n=0;
  var ALG=window.AlkyonSeaCore&&window.AlkyonSeaCore.ALG;
  /* m-coastwave-2: «ήταν πιο πολύ» (f=1) για εκτίμηση ΑΚΤΗΣ παλιάς έκδοσης δεν μετρά πια (η νέα τιμή έχει ήδη ανέβει, αλλιώς διπλή αύξηση)· όλα τα άλλα όπως πριν */
  if(ALG==='w2a') a=a.filter(function(o){ return !(o&&+o.f===1&&o.src==='coast'&&o.alg!==ALG); }); /* κλειστός διακόπτης coastw2: μετρούν όλες, όπως πριν */
  a.forEach(function(o){ var dy=(lat-o.lat)*111.2, dx=(lon-o.lon)*111.2*Math.cos(lat*Math.PI/180); if(Math.sqrt(dx*dx+dy*dy)>15) return;
    var w=Math.pow(0.5,(now-o.t)/(180*86400000)); sw+=w; sv+=w*(V[String(o.f)]||1); n++; });
  if(n<2||!sw) return 1; var avg=sv/sw, f=1+(avg-1)*n/(n+2); return Math.max(1,Math.min(1.5,f));
}

/* cond-v2 Α4 (Στάδιο Α, Dinos 14/12 19:01): η διόρθωση εφαρμόζεται στο ΤΕΛΙΚΟ κύμα. Πριν κλιμακωνόταν μόνο το wave_height, ενώ το localWave
   (άνεμος από στεριά) χρησιμοποιεί swell_wave_height/wind_wave_height → η διόρθωση χανόταν σιωπηλά. Τώρα κλιμακώνονται και τα τρία (το localWave είναι γραμμικό σε αυτά). */
function wfFetch(f){ if(!(f>0)||Math.abs(f-1)<0.03) return null; var K=['wave_height','swell_wave_height','wind_wave_height'];
  return function(url,o){ return fetch(url,o).then(function(r){ if(!/marine-api/.test(url)||!r.ok) return r;
    return r.json().then(function(j){ try{ K.forEach(function(k){ var a=j.hourly&&j.hourly[k]; if(Array.isArray(a)) j.hourly[k]=a.map(function(v){ return typeof v==='number'?Math.round(v*f*100)/100:v; }); }); }catch(e){} return {ok:true,status:200,json:function(){ return Promise.resolve(j); }}; }); }); }; }
B.waveFactor=waveFactor; B.wfFetch=wfFetch;
/* m-wave-nolow, μία φορά μετά την ενημέρωση: πρόγνωση που γράφτηκε από παλιά έκδοση (χωρίς wf) ενώ υπάρχουν απαντήσεις «πιο ήρεμη» μπορεί να έχει χαμηλωμένο κύμα, και η Έναρξη τη διαβάζει.
   Το κύμα της σβήνεται (→ «λείπει το κύμα», ποτέ «✓»), ο άνεμος μένει και χωρίς σήμα, και με wf:0 ξαναζητιέται αμέσως. */
function fcUnlow(){ try{ var c=ls.get('alkyon-fc7',null), a=ls.get('alkyon-seaobs',[]); if(!c||!c.fc||c.wf!=null||!Array.isArray(a)||!a.some(function(o){ return o&&+o.f===-1; })) return false;
  (c.fc.days||[]).concat(c.fc.past||[]).forEach(function(d){ if(!d) return; d.avgWave=null; (d.hours||[]).forEach(function(q){ if(!q) return; q.wave=null; q.waveOff=null; }); }); c.wf=0; ls.set('alkyon-fc7',c); return true; }catch(e){ return false; } }
B.fcUnlow=fcUnlow; fcUnlow();

/* ---------- φόρτωση ---------- */
/* m-fcpin (25/12/2026, Dinos 12:29 «Ναι»): ΕΝΑ αίτημα πρόγνωσης ανά κλειδί (σημείο + είδος), κοινό για τη σελίδα (load) και το παρασκήνιο (B.fcBg).
   Κάθε αίτημα έχει αριθμό: στη μνήμη γράφει μόνο το τελευταίο του κλειδιού του, και μόνο αν το σημείο και το είδος είναι ακόμη τα επιλεγμένα
   (Α → Β → Α με απαντήσεις σε αντίστροφη σειρά: μένει η πρόγνωση του Α). Με άλλα όρια ή άλλη διόρθωση κύματος δεν ξαναχρησιμοποιείται το τρέχον αίτημα.
   Η αποτυχία κρατιέται στο ίδιο κλειδί, άρα αποτυχία του Β δεν φαίνεται και δεν μπλοκάρει το Α. */
var RQ={}, RN=0, RF={}, RE=0;
window.addEventListener('online',function(){ RE++; RF={}; }); /* γύρισε το σήμα: το αίτημα που ξεκίνησε χωρίς σήμα δεν μετρά πια ως «σε εξέλιξη» (πριν από τους άλλους ακροατές του online) */
function rqLim(){ try{ return JSON.stringify(PF.lims()); }catch(e){ return ''; } } /* με άλλα όρια ή άλλη διόρθωση κύματος η απάντηση δεν ισχύει */
function rqSame(r,p){ var d=Math.abs(r.la-p.lat)+Math.abs(r.lo-p.lon); return r.e===RE&&!!r.dm===!!DM(p)&&d<(p.gps?0.02:1e-6)&&r.lm===rqLim()&&rqWf(r,p); }
function rqWf(r,p){ return Math.abs(r.wf-waveFactor(p.lat,p.lon))<0.01; } /* η διόρθωση κύματος «γερνά» με την ώρα: τα τελευταία δεκαδικά αλλάζουν μόνα τους */
/* αποθηκευμένη με άλλα όρια (π.χ. αλλαγή σκάφους): ο αριθμός φαίνεται, αλλά δεν μετρά ως φρέσκια */
function limOk(c){ return c.wf!==0&&(!c.lm||c.lm===rqLim()); } /* wf:0 = καθαρίστηκε από το fcUnlow → θέλει νέα */
function damOk(c,p){ return !!(c.fc&&c.fc.dam)===!!DM(p); } /* πρόγνωση φράγματος από παλιά έκδοση (με κύμα θάλασσας) → νέα */
function rqKey(id,spk){ return id+'|'+(spk||''); }
/* m-dam-fc: χωρίς είδος το PF ξαναδιαβάζει μόνο του το αποθηκευμένο (θαλασσινό) είδος και το Προφίλ· σε φράγμα δίνουμε ρητά «κανένα είδος» και «Λίμνη» */
function spPF(p){ return DM(p||st.place||current())?{n:''}:spCfg(p); }
function pkPF(q){ return q&&DM(st.place||current())?Object.assign({},q,{prof:'lake'}):q; }
function rqNow(){ return rqKey(current().id,spk0()); }
function rqLive(k){ var r=RQ[k]; return r&&Date.now()-r.t<90e3?r:null; } /* πάνω από 90″ (κινητό που «πάγωσε»): δεν περιμένουμε άλλο */
/* φράγμα: δεν ζητιέται κύμα, νερό θάλασσας, παλίρροια (το μοντέλο έδινε της κοντινής ακτής) */
function damFetch(url,o){ return /marine-api/.test(url)?Promise.resolve({ok:true,status:200,json:function(){ return Promise.resolve({hourly:{time:[]}}); }}):fetch(url,o); }
function fcAsk(p,sp){ var dm=!!DM(p); if(dm) sp=null; var spk=spk0(), k=rqKey(p.id,spk), f=waveFactor(p.lat,p.lon), ff=dm?damFetch:wfFetch(f);
  var cur=rqLive(k); if(cur&&rqSame(cur,p)) return cur.pr;
  var r={n:++RN,t:Date.now(),e:RE,lm:rqLim(),wf:f,la:p.lat,lo:p.lon,dm:dm}; RQ[k]=r;
  function last(){ return RQ[k]===r; }
  r.pr=PF.getForecast(p.lat,p.lon,ff,dm?{days:7,sp:{n:''},prof:'lake',ens:true,learn:false}:{days:7,sp:sp,ens:true,chl:chlNow(p),thd:thdNow(p)}).then(function(fc){
    if(dm) fc.dam=1; var c={id:p.id,sp:spk,t:Date.now(),fc:fc}, mine=last(); if(mine){ delete RQ[k]; delete RF[k]; }
    if(mine&&rqNow()===k&&r.lm===rqLim()&&rqWf(r,current())&&dm===!!DM(current())){ c.w=1; ls.set('alkyon-fc7',{id:c.id,sp:c.sp,t:c.t,la:r.la,lo:r.lo,lm:r.lm,wf:r.wf,fc:fc}); saveHist(p,fc); fc._sp=dm?'':spk; try{ B.emit('store','alkyon-fc7'); }catch(e){} }
    try{ B.emit('fcst',k); }catch(e){} return c;
  },function(e){ if(last()){ delete RQ[k]; if(r.e===RE) RF[k]=Date.now(); } try{ B.emit('fcst',k); }catch(x){} throw e; });
  try{ B.emit('fcst',k); }catch(e){} return r.pr; }
/* κατάσταση της πρόγνωσης του επιλεγμένου σημείου και είδους (για την πινέζα του Χάρτη): t = ώρα της αποθηκευμένης (0 = καμία) · busy · fail = ώρα τελευταίας αποτυχίας */
B.fcState=function(){ var p=current(), spk=spk0(), k=rqKey(p.id,spk), c=ls.get('alkyon-fc7',null), ok=!!(c&&c.fc&&c.id===p.id&&(c.sp||'')===spk);
  var r=rqLive(k); return {key:k,id:p.id,sp:spk,t:ok&&limOk(c)&&damOk(c,p)?c.t||0:0,busy:!!(r&&p.lat!=null&&rqSame(r,p)),fail:RF[k]||0}; };
var busy=null;
/* m-near-fc (Μ13.30α, κινητό Dinos 30/12 02:19): ο Έλεγχος έγραφε ✓ (πρόγνωση ως 25 km, ως 24 ώρες), αλλά η «Η θέση μου» έψαχνε την ακριβή διεύθυνση και δεν άνοιγε. Χωρίς σήμα ανοίγει η πρόγνωση που έχουμε για το ΚΟΝΤΙΝΟ σημείο,
   με το όνομα, την απόσταση και την ώρα της. Όλη η σελίδα κρίνει για εκείνο το σημείο (st.place), ποτέ σαν να ήταν η θέση σου. Με άλλα όρια από τότε μετρά το αυστηρότερο. */
function offNear(p){ if(!p||p.lat==null) return false; var L=[], c=ls.get('alkyon-fc7',null), f=ls.get('alkyon-v4-planfc',null), now=Date.now(), n0=function(v){ return typeof v==='number'&&isFinite(v); };
  if(f&&f.fc) L.push({fc:f.fc,t:f.t,la:f.lat,lo:f.lon,sp:f.sp||'',lm:f.lm}); if(c&&c.fc&&c.wf!==0) L.push({fc:c.fc,t:c.t,la:c.la,lo:c.lo,sp:c.sp||'',lm:c.lm,id:c.id});
  L=L.filter(function(x){ return n0(x.la)&&n0(x.lo)&&n0(x.t)&&x.t<=now+3600e3&&now-x.t<=864e5&&!!x.fc.dam===!!DM(p)&&(x.fc.days||[]).length&&x.fc.nowLocal; }).map(function(x){ x.km=kmTo([p.lat,p.lon],[x.la,x.lo]); return x; }).filter(function(x){ return x.km<=25; }).sort(function(a,b){ return a.km-b.km; });
  var x=L[0]; if(!x) return false; var pl=x.id&&x.id!=='gps'?saved().filter(function(q){ return q.id===x.id; })[0]:(B.plans?B.plans.list():[]).filter(function(q){ return q.lat!=null&&kmTo([q.lat,q.lon],[x.la,x.lo])<0.1; })[0], fc=JSON.parse(JSON.stringify(x.fc)), nk=nearKnown(x.la,x.lo);
  if(x.lm!==rqLim()){ var Lm=LIM(), lk=FP()==='lake', bt=FP()==='boat'; (fc.days||[]).concat(fc.past||[]).forEach(function(d){ var hit=false; (d&&d.hours||[]).forEach(function(q){ if((q.wind!=null&&q.wind>Lm.wind)||(q.gust!=null&&q.gust>Lm.gust)||(!lk&&q.wave!=null&&q.wave>Lm.wave)||(B.limBad&&B.limBad(q,Lm,bt))){ if(q.safe!==false&&d.win&&q.hr>=d.win.s&&q.hr<=d.win.e) hit=true; q.safe=false; } });
      if(hit){ var rb=bestRun(d.hours.filter(function(q){ return d.date!==fc.nowLocal.slice(0,10)||q.hr>=+fc.nowLocal.slice(11,13); })); d.win=rb?{s:rb.s,e:rb.e}:null; if(rb) d.best=rb.best; d.safe=d.safe&&!!rb; } }); }
  st.place={id:'near',name:pl&&pl.name||(nk&&nk.km<15?nk.name:'')||T('Αποθηκευμένο σημείο','Saved spot'),lat:x.la,lon:x.lo,kind:pl&&pl.kind||'near'}; st.near={km:x.km,t:x.t,name:st.place.name}; fc._sp=x.sp; st.fc=fc; st.t=x.t; return true; }
B.fcOffNear=offNear; /* για τα tests */
function load(force){
  var p=current(); st.place=p; st.err=''; st.note=''; busy={}; /* m-fcpin: απάντηση για προηγούμενο σημείο δεν αλλάζει πια τη σελίδα, ούτε όταν το νέο έχει φρέσκια πρόγνωση */
  if(p.gps&&p.lat==null){ st.fc=null; st.loading=true; draw(); var gl=busy; B.locate().then(function(pos){ if(busy!==gl) return; /* διάλεξες άλλο σημείο στο μεταξύ */ if(pos) load(force); else { st.loading=false; st.err='nopos'; draw(); } }); return; }
  var sp=spCfg(p), spk=spk0(), dmp=!!DM(p), cache=ls.get('alkyon-fc7',null); st.near=null; if(cache&&p.gps&&(cache.la==null||cache.lo==null||kmTo([p.lat,p.lon],[cache.la,cache.lo])>3)) cache=null; /* χωρίς γνωστό σημείο δεν ξέρουμε πού ισχύει. «Η θέση μου» από άλλο σημείο δεν δείχνεται σαν εδώ· χωρίς σήμα την ανοίγει το offNear, με απόσταση και ώρα */
  var fresh=cache&&cache.id===p.id&&(cache.sp||'')===spk&&cache.fc&&limOk(cache)&&damOk(cache,p)&&Date.now()-cache.t<3600e3;
  /* m-fc-fix3 A1: όχι αποθηκευμένη πρόγνωση άλλου είδους (έδειχνε «60 όλα τα ψάρια» μετά από αλλαγή είδους) → κατάσταση φόρτωσης */
  if(cache&&cache.id===p.id&&cache.fc&&(cache.sp||'')===spk&&damOk(cache,p)){ st.fc=cache.fc; st.fc._sp=dmp?'':spk; st.t=cache.t; } else { st.fc=null; }
  if(fresh&&!force){ st.loading=false; draw(); return; }
  if(!st.fc&&navigator.onLine===false) offNear(p);
  st.loading=true; st.loadAt=Date.now(); draw();
  var my=busy={};
  fcAsk(p,sp).then(function(c){ var fc=c.fc;
    if(busy!==my) return; fc._sp=dmp?'':spk; /* m-fc-dol: το είδος αυτής της πρόγνωσης, όχι ό,τι γράφει εκείνη τη στιγμή η μνήμη */ if(st.near){ st.place=p; st.near=null; } /* ήρθε η πρόγνωση του σημείου που διάλεξες: φεύγει η κοντινή */ st.fc=fc; st.t=c.t; st.loading=false; draw();
  }).catch(function(){
    if(busy!==my) return; st.loading=false;
    if(!st.fc) offNear(p);
    if(st.near) st.note=''; else if(st.fc) st.note=T('Δεν φορτώθηκε νέα πρόγνωση. Βλέπεις την τελευταία που αποθηκεύτηκε.','No new forecast. Showing the last saved one.');
    else st.err='net';
    draw();
  });
}

/* ---------- βοηθητικά ---------- */
/* m-good 1.14.287: όρια από εκατοστημόρια (score-config2 levels: Καλή = p80, Μέτρια = διάμεσος)· η «Πολύ καλή» (p90) φαίνεται μόνο στη φράση της μέρας */
function LVS(){ return (window.AlkyonScore&&window.AlkyonScore.levels?window.AlkyonScore.levels():{vgood:59,good:56,fair:50}); }
function lvl(sc){ var L=LVS(); return sc>=L.good?'good':sc>=L.fair?'fair':'poor'; }
function verdict(d){
  if(!d.safe&&d._dol) return dolNm()+dolTx();
  if(!d.safe&&d.why==='closed') return T('Απαγορεύεται για ερασιτέχνες εδώ','Closed to recreational anglers here');
  if(!d.safe) return d.why==='night'?T('Δεν μένει φως σήμερα','No daylight left today'):T('Δεν συνιστάται έξοδος','Not a day to go out');
  var L=LVS(); return d.best>=L.vgood?T('Πολύ καλή μέρα για ψάρεμα','Very good day for fishing'):d.best>=L.good?T('Καλή μέρα για ψάρεμα','Good day for fishing'):d.best>=L.fair?T('Μέτρια μέρα','Fair day'):T('Δύσκολη μέρα','Tough day');
}
/* v31z539: τα όρια ασφαλείας του χρήστη (όχι σταθερά 14 kn / 0,9 m / 24 kn) */
function LIM(){ try{ return PF.lims(); }catch(e){ return {wind:14,wave:0.9,gust:24}; } }
/* γιατί μια ώρα είναι πάνω από τα όρια: «άνεμος 15 kn (όριό σου 14)» */
function overWhy(q,w){ if(q._dam===true) return T('κλειστό φράγμα','reservoir closed'); if(q._dam==='—') return T('άγνωστο ωράριο φράγματος','reservoir hours unknown'); if(q._dam&&!w) return T('εκτός ωραρίου φράγματος (','outside reservoir hours (')+q._dam+')'; var L=LIM(), r=[];
  if(q.code!=null&&q.code>=95&&q._stq!==5) r.push(q._stq===3?T('πιθανή καταιγίδα ⚡ (λιγότερο βέβαιη)','possible thunderstorm ⚡ (less certain)'):T('καταιγίδα με κεραυνούς ⚡ (μείνε στη στεριά)','thunderstorm with lightning ⚡ (stay ashore)'));
  if(q._ngt) r.push(T('νύχτα (αυστηρότερα όρια νύχτας)','night (stricter night limits)'));
  /* αν στρογγυλεμένα βγαίνουν ίδια (π.χ. 0,92 και 0,9 m), γράφει «λίγο πάνω από το όριό σου» */
  function one(lab,v,lim,f){ var a=f(v), b=f(lim); r.push(lab+(a===b?T('λίγο πάνω από το όριο (',' just over the limit (')+b+')':a+T(' (όριό σου ',' (your limit ')+b+')')); }
  if(q.wind!=null&&q.wind>L.wind) one(T('άνεμος ','wind '),q.wind,L.wind,U.wind);
  if(q.gust!=null&&q.gust>L.gust) one(T('ριπές ','gusts '),q.gust,L.gust,U.wind);
  var qv=FP()==='lake'?null:(wvV(q,st.fc)!=null?wvV(q,st.fc):q.wave); /* m-fc-fix2 #2: το κύμα που φαίνεται */
  if(qv!=null&&qv>L.wave) one(T('κύμα ','waves '),qv,L.wave,U.wave);
  else if(FP()!=='lake'&&q.wave!=null&&q.wave>L.wave) one(T('κύμα ανοιχτά ','offshore waves '),q.wave,L.wave,U.wave); /* m-fc-fish: εκτός ορίων από το κύμα ανοιχτά (πρόγνωση) ενώ στο σημείο φαίνεται μικρότερο — να λέει πάντα γιατί */
  return r.join(', '); }
function unsafeWhy(d){
  var w=d.wx||{}, r=[], L=LIM();
  if(w.windMax!=null&&w.windMax>L.wind) r.push(T('άνεμος έως ','wind up to ')+U.wind(w.windMax));
  if(w.waveMax!=null&&w.waveMax>L.wave&&FP()!=='lake') r.push(T('κύμα έως ','waves up to ')+U.wave(w.waveMax));
  if(w.gustMax!=null&&w.gustMax>L.gust) r.push(T('ριπές έως ','gusts up to ')+U.wind(w.gustMax));
  if(w.code!=null&&w.code>=95) { if(stNear(d)||!(d._st3||d._st5)) r.push(T('καταιγίδα','thunderstorm')); else if(d._st3) r.push(T('πιθανή καταιγίδα','possible thunderstorm')); }
  return r.join(', ');
}
/* οι ώρες που μετράνε για την περιγραφή της μέρας: το καλύτερο παράθυρο, αλλιώς οι ώρες φωτός που απομένουν */
/* 1.14.37: επεξήγηση κάρτας στο (i) δίπλα στον τίτλο */
function capP(c,tx){ var t0=c.querySelector('h2,h3'); if(B.infoAdd&&t0){ B.infoAdd(t0,tx); return null; } return h('p',{class:'hcap',text:tx}); }
/* 1.14.39: όταν κυλάς, η μπάρα των ημερών μικραίνει (μέρα + βαθμός σε μία γραμμή) για να μένει χώρος στο περιεχόμενο */
var stripOn=false;
function stripWatch(){ if(stripOn) return; stripOn=true; var tick=false;
  window.addEventListener('scroll',function(){ if(tick) return; tick=true; requestAnimationFrame(function(){ tick=false; var b=document.querySelector('main .dstrip'); if(!b) return;
    var pv=b.previousElementSibling, top=pv?pv.getBoundingClientRect().bottom+window.scrollY:0; /* η φυσική θέση της μπάρας = κάτω άκρο του προηγούμενου στοιχείου */
    var y=window.scrollY, on=b.classList.contains('stuck'); if(!on&&y>top+90) b.classList.add('stuck'); else if(on&&y<top-10) b.classList.remove('stuck'); }); },{passive:true}); }
function focusHours(d){
  var hs=d.hours||[], td=today(), nh=nowHr();
  if(d.win) return hs.filter(function(q){ return q.hr>=d.win.s&&q.hr<=d.win.e; });
  var lt=hs.filter(function(q){ var t=q.hr*60+30; return t>=d.rise-60&&t<=d.set+60&&(d.date!==td||q.hr>=nh); });
  if(lt.length) return lt;
  return hs.filter(function(q){ var t=q.hr*60+30; return t>=d.rise-60&&t<=d.set+60; });
}
function avgOf(hs,k){ var a=hs.map(function(q){ return q[k]; }).filter(function(v){ return typeof v==='number'; }); return a.length?a.reduce(function(x,y){ return x+y; },0)/a.length:null; }
function seaTag(hr){
  if(FP()==='lake'){ var wl=hr&&hr.wind; return wl==null?null:wl<=10?['good',T('Ήπιος άνεμος','Light wind')]:wl<=16?['fair',T('Μέτριος άνεμος','Moderate wind')]:['poor',T('Δυνατός άνεμος','Strong wind')]; }
  var w=hr&&hr.wave; if(w==null) return null;
  return w<=0.3?['good',T('Ήρεμη θάλασσα','Calm sea')]:w<=0.6?['good',T('Ήπια θάλασσα','Slight sea')]:w<=1?['fair',T('Λίγο κύμα','Some waves')]:w<=1.5?['poor',T('Κυματισμός','Rough')]:['poor',T('Ταραγμένη θάλασσα','Very rough')];
}
var DIRS=EN?['N','NE','E','SE','S','SW','W','NW']:['Β','ΒΑ','Α','ΝΑ','Ν','ΝΔ','Δ','ΒΔ'];
/* 27/11/2026: 16 κατευθύνσεις, ίδιες με την «Έκθεση ακτής» (πριν: 8 εδώ, 16 εκεί, π.χ. «ΝΑ» και «ΝΝΑ» για τον ίδιο άνεμο) */
var DIRS16=EN?['N','NNE','NE','ENE','E','ESE','SE','SSE','S','SSW','SW','WSW','W','WNW','NW','NNW']:['Β','ΒΒΑ','ΒΑ','ΑΒΑ','Α','ΑΝΑ','ΝΑ','ΝΝΑ','Ν','ΝΝΔ','ΝΔ','ΔΝΔ','Δ','ΔΒΔ','ΒΔ','ΒΒΔ'];
function dirTxt(d){ return d==null?'':(B.comp8?B.comp8(d):DIRS16[Math.round(((d%360)+360)%360/22.5)%16]); } /* m-fc-fix3 C3: ένας κοινός helper (8 σημεία, AK.comp8) παντού — «ΒΒΔ» εδώ / «ΒΔ» στο γράφημα ήταν το ίδιο */
function wxIco(c){ if(c==null) return ''; return c>=95?'⛈️':c>=80?'🌦️':c>=71&&c<80?'❄️':c>=51?'🌧️':c>=45?'🌫️':c>=3?'☁️':c>=2?'⛅':c>=1?'🌤️':'☀️'; } /* 1.8.6 */
function sky(c){ if(c==null) return ''; return c>=95?T('Καταιγίδα','Thunderstorm'):c>=80?T('Μπόρες','Showers'):c>=61?T('Βροχή','Rain'):c>=51?T('Ψιχάλα','Drizzle'):c>=45?T('Ομίχλη','Fog'):c>=3?T('Συννεφιά','Overcast'):c>=1?T('Λίγα σύννεφα','Partly cloudy'):T('Καθαρός','Clear'); }
function trendTxt(t){ return {fast:T('πέφτει απότομα','falling fast'),slow:T('πέφτει αργά','falling'),rise:T('ανεβαίνει','rising'),stable:T('σταθερή','steady')}[t]||''; }
/* 1.9.10: πτυσσόμενη κάρτα (όπως τα groups στο μενού του χάρτη)· θυμάται ποιες άφησες ανοιχτές */
function fold(key,title,hint,kids){ var O=ls.get('alkyon-v4-fcopen',{})||{}; var d=h('details',{class:'card fold'}); d.dataset.k=key; if(O[key]) d.open=true;
  d.append(h('summary',null,h('span',{class:'fdt'},h('b',{text:title}),hint?h('small',{text:hint}):null),h('i',{class:'fdo','aria-hidden':'true'})));
  (kids||[]).forEach(function(k){ if(k) d.append(k); });
  d.addEventListener('toggle',function(){ var o=ls.get('alkyon-v4-fcopen',{})||{}; if(d.open) o[key]=1; else delete o[key]; ls.set('alkyon-v4-fcopen',o); }); return d; }
/* 1.14.42: μια έτοιμη κάρτα (με h2) γίνεται πτυσσόμενη: ο τίτλος στη γραμμή, η επεξήγησή της μέσα */
B.fcFoldCard=function(key,card,hint){ if(!card) return null; var t=card.querySelector('h2'), title=t?(t.firstChild&&t.firstChild.nodeType===3?t.firstChild.textContent:t.textContent):''; var info=card.querySelector('.infot'); if(t) t.remove();
  if(info){ info.hidden=false; info.classList.add('foldinfo'); } card.classList.remove('card'); card.classList.add('foldin'); return fold(key,title,hint||'',[card]); };
function moonIco(f){ return ['🌑','🌒','🌓','🌔','🌕','🌖','🌗','🌘'][window.AlkyonMoonIdx?AlkyonMoonIdx(f):Math.floor(f*8+0.5)%8]; }
/* screens-look (4/12/2026, δοκιμή): φεγγάρι ως εικόνα (ChatGPT, img/ui/moon.webp) με τη σκιά της φάσης από πάνω (SVG).
   f: 0 νέα · 0,5 πανσέληνος. Το σκοτεινό κομμάτι είναι ανάμεσα στο χείλος και στον «τερματιστή» (έλλειψη). */
function spanHm(m,d){ var a=((m-d)%1440+1440)%1440, b=(m+d)%1440; return B.hm(a)+'–'+B.hm(b); }
function moonImg(f){ var k=Math.cos(2*Math.PI*f), wax=f<0.5, pts=[], N=24, i, y, w;
  for(i=0;i<=N;i++){ y=50-50*Math.cos(Math.PI*i/N); w=Math.sqrt(Math.max(0,2500-(y-50)*(y-50))); pts.push([wax?50-w:50+w,y]); }
  for(i=N;i>=0;i--){ y=50-50*Math.cos(Math.PI*i/N); w=Math.sqrt(Math.max(0,2500-(y-50)*(y-50))); pts.push([wax?50+k*w:50-k*w,y]); }
  var d='M'+pts.map(function(p){ return p[0].toFixed(1)+','+p[1].toFixed(1); }).join('L')+'Z';
  /* moon-look (5/12/2026): φωτεινό φεγγάρι για μικρό μέγεθος (ChatGPT), πιο ανοιχτή σκιά και λεπτό περίγραμμα, ώστε να φαίνεται ολόκληρος ο δίσκος και στη νέα σελήνη */
  return '<span class="mph" aria-hidden="true"><img src="../img/ui/moon.webp" alt=""><svg viewBox="0 0 100 100"><path d="'+d+'"/><circle cx="50" cy="50" r="48.5"/></svg></span>'; }
/* εικόνα ουρανού ανά κωδικό WMO (ίδια ομαδοποίηση με το sky()): καθαρός (μέρα ήλιος, νύχτα φεγγάρι), λίγα σύννεφα, συννεφιά, ομίχλη, ψιχάλα/βροχή/μπόρες, καταιγίδα */
function skyImg(c,hr){ if(c==null) return ''; var night=hr!=null&&(hr<6||hr>=20);
  var n=c>=95?'storm':c>=51?'rain':c>=45?'fog':c>=3?'overcast':c>=1?(night?'overcast':'cloud'):(night?'moon':'sun');
  return '<img class="skyi" src="../img/ui/'+n+'.webp" alt="" aria-hidden="true">'; }
/* 1.9.10: «Χαλάει μετά τις 13:00 · κύμα…» όταν μετά το καλύτερο παράθυρο η θάλασσα βγαίνει πάνω από τα όριά σου μέσα στη μέρα */
function worsens(d){ if(!d||!d.safe||!d.win) return null; var hs=(d.hours||[]).filter(function(x){ return x.hr>d.win.e&&x.hr*60<=d.set+60; }), q=null; for(var i=0;i<hs.length;i++){ if(!hs[i].safe&&!hs[i]._dam&&(i===hs.length-1||!hs[i+1].safe)){ q=hs[i]; break; } } if(!q) return null; /* δύο συνεχόμενες ώρες εκτός ορίων, όχι μία μεμονωμένη */
  var w=overWhy(q); return T('Χαλάει μετά τις ','Worsens after ')+B.pad(q.hr)+':00'+(w?' · '+w:''); }
function moonName(f){ var i=window.AlkyonMoonIdx?AlkyonMoonIdx(f):Math.floor(f*8+0.5)%8; return (EN?['New moon','Waxing crescent','First quarter','Waxing gibbous','Full moon','Waning gibbous','Last quarter','Waning crescent']:['Νέα σελήνη','Αύξουσα ημισέληνος','Πρώτο τέταρτο','Αύξων αμφίκυρτος','Πανσέληνος','Φθίνων αμφίκυρτος','Τελευταίο τέταρτο','Φθίνουσα ημισέληνος'])[i]; }
function win(d){ return d.win?B.pad(d.win.s)+':00–'+B.pad((d.win.e+1)%24)+':00':''; }
/* 26/11/2026: το «τώρα» της πρόγνωσης προχωρά με το ρολόι. Η πρόγνωση κρατά την τοπική ώρα της λήψης (nowLocal)· χωρίς αυτό,
   πρόγνωση που έμενε ανοιχτή ή δεν ξαναφορτωνόταν έδειχνε π.χ. «Τώρα, 17:00» και «Καλύτερη ώρα 17–18» στις 21:00.
   Ίδια ζώνη ώρας με τη λήψη: προστίθεται μόνο ο χρόνος που πέρασε από τότε (st.t). */
function liveNow(){ var fc=st.fc; if(!fc||!fc.nowLocal||!st.t) return; if(fc._nl0==null) fc._nl0=fc.nowLocal;
  var b=Date.parse(fc._nl0.slice(0,16)+':00Z'); if(isNaN(b)) return; var od=fc.nowLocal.slice(0,10);
  fc.nowLocal=new Date(b+Math.max(0,Date.now()-st.t)).toISOString().slice(0,16);
  if(fc.nowLocal.slice(0,10)!==od&&st.day===od){ var n=st.nav; /* m-sel (Μ13.26): ώρα που διάλεξε ο χρήστης δεν χάνεται στα μεσάνυχτα */
    if(n&&n.d===od&&n.full) return; if(n&&n.roll&&n.qd>=fc.nowLocal.slice(0,10)){ st.day=n.qd; st.hour=null; st.nav={d:n.qd,h:n.h,at:n.h,full:true}; return; } st.day=null; st.hour=null; } }   /* μετά τα μεσάνυχτα, το «Σήμερα» πάει στη νέα μέρα */
function today(){ return st.fc&&st.fc.nowLocal?st.fc.nowLocal.slice(0,10):null; }
function nowHr(){ return st.fc&&st.fc.nowLocal?+st.fc.nowLocal.slice(11,13):new Date().getHours(); }
/* 1.1.2: ιστορικό βαθμού ανά τοποθεσία: σήμερα και οι προηγούμενες μέρες μένουν αποθηκευμένες (έως 90 μέρες), για να βλέπεις πώς ήταν */
var HK='alkyon-v4-dayhist';
function hkey(p){ return p?(p.gps||p.id==='gps'?'g'+(+p.lat).toFixed(1)+','+(+p.lon).toFixed(1):String(p.id)):''; }
function hist(p){ var a=ls.get(HK,{})||{}; return a[hkey(p)]||{}; }
function saveHist(p,fc){ try{ if(!p||p.lat==null||!fc||!fc.days||!fc.nowLocal) return; var td=fc.nowLocal.slice(0,10), all=ls.get(HK,{})||{}, k=hkey(p), m=all[k]||{};
    /* 1.2.5: κρατά όλα τα στοιχεία της μέρας (καιρός, κύμα, νερό, πίεση, σελήνη, ήλιος, ωριαίος βαθμός). Τα ρεύματα, η ορατότητα και το θερμοκλινές
       προστίθενται από τις κάρτες τους (B.dayNote) όταν φορτώνονται. Ό,τι υπάρχει ήδη για τη μέρα δεν σβήνεται. */
    var r1=function(x,k){ return x==null||!isFinite(x)?null:Math.round(x*(k||10))/(k||10); };
    allDays(fc).forEach(function(d){ if(d.date>td) return; var x=d.wx||{}, o=m[d.date]||{};
      /* best-window 2026.12-1: wn:2 = το παράθυρο περιέχει την καλύτερη ώρα (το «wv» είναι ήδη το μέγιστο κύμα, γι' αυτό wn) */
      var v={b:d.safe?d.best:null,w:d.safe&&d.win?[d.win.s,d.win.e]:null,wn:d.safe&&d.win?2:null,y:d.safe?'':(d.why||''),wi:r1(d.avgWind),wa:r1(d.avgWave,100),n:p.name||'',
        wm:r1(x.windMax),g:r1(x.gustMax),dir:x.windDir!=null?Math.round(x.windDir):null,wv:r1(x.waveMax,100),pd:r1(x.period),sst:r1(x.sst),tx:r1(x.tmax),tn:r1(x.tmin),rn:r1(x.rainMm),cd:x.code!=null?x.code:null,cl:x.cloudAvg!=null?Math.round(x.cloudAvg):null,
        p0:r1(x.pStart),p1:r1(x.pEnd),f:r1(d.f,100),il:x.illum!=null?Math.round(x.illum*100):null,sr:d.rise!=null?Math.round(d.rise):null,ss:d.set!=null?Math.round(d.set):null,
        h:(d.hours||[]).length===24?d.hours.map(function(q){ return q.safe===false?-1:Math.round(q.score||0); }):(o.h||null),
        /* m-fc-hours: ο Δείκτης χωριστά από το όριο (στο h η ώρα εκτός ορίων είναι −1 και ο Δείκτης της χανόταν)· μόνο οι τελευταίες 8 μέρες */
        h2:(d.hours||[]).length===24?d.hours.map(function(q){ return q.score==null?-1:Math.round(q.score); }):(o.h2||null),ov:(d.hours||[]).length===24?d.hours.map(function(q){ return q.safe===false?1:0; }).join(''):(o.ov||null)};
      Object.keys(v).forEach(function(kk){ if(v[kk]==null&&o[kk]!=null) v[kk]=o[kk]; });
      ['cu','cz','vis','vs','tc','t0'].forEach(function(kk){ if(o[kk]!=null) v[kk]=o[kk]; });
      m[d.date]=v; });
    var ds=Object.keys(m).sort(); ds.slice(0,Math.max(0,ds.length-90)).forEach(function(x){ delete m[x]; }); ds.forEach(function(x){ if(m[x]&&x<addDays(td,-8)){ delete m[x].h2; delete m[x].ov; } }); all[k]=m;
    var ks=Object.keys(all); if(ks.length>12) ks.sort(function(a,b){ var la=Object.keys(all[a]).sort().pop()||'', lb=Object.keys(all[b]).sort().pop()||''; return la<lb?-1:1; }).slice(0,ks.length-12).forEach(function(x){ delete all[x]; });
    ls.set(HK,all); }catch(e){} }
/* 1.2.5: στοιχεία από τις κάρτες (ρεύμα, ορατότητα, θερμοκλινές) στο ιστορικό της σημερινής μέρας */
B.dayNote=function(p,o){ try{ if(!p||p.lat==null||!o) return; var all=ls.get(HK,{})||{}, k=hkey(p), m=all[k]||{}, d=today()||new Date().toISOString().slice(0,10), r=m[d]||{n:p.name||''};
  Object.keys(o).forEach(function(kk){ if(o[kk]!=null) r[kk]=o[kk]; }); m[d]=r; all[k]=m; ls.set(HK,all); }catch(e){} };
/* περασμένη μέρα: όλα τα αποθηκευμένα στοιχεία σε πίνακα */
function histRows(r){ if(!r) return null; var U=window.AlkyonUnits, W=function(v){ return v==null?null:(U&&U.wind?U.wind(v):Math.round(v)+' kn'); }, V=function(v){ return v==null?null:(U&&U.wave?U.wave(v):B.num(v,1)+' m'); },
    Tm=function(v){ return v==null?null:(U&&U.temp?U.temp(v,1):B.num(v,1)+'°'); }, hm=function(m){ return m==null?null:B.pad(Math.floor(m/60)%24)+':'+B.pad(Math.round(m%60)); }, rows=[];
  var add=function(lab,val){ if(val!=null&&val!=='') rows.push(h('div',{class:'hrow'},h('span',{text:lab}),h('b',{text:val}))); };
  add(T('Άνεμος','Wind'),[r.wi!=null?T('μέσος ','avg ')+W(r.wi):null,r.wm!=null?T('έως ','up to ')+W(r.wm):null,r.g!=null?T('ριπές ','gusts ')+W(r.g):null,r.dir!=null?dirTxt(r.dir):null].filter(Boolean).join(' · '));
  add(T('Κύμα','Waves'),[r.wv!=null?T('έως ','up to ')+V(r.wv):(r.wa!=null?V(r.wa):null),r.pd!=null?B.num(r.pd,0)+' s':null].filter(Boolean).join(' · '));
  add(T('Ρεύμα','Current'),r.cu?B.num(r.cu[0],1)+' kn '+T('προς ','towards ')+dirTxt(r.cu[1])+(r.cz&&r.cz.length?' · '+r.cz.map(function(z){ return z[0]+' m: '+B.num(z[1],1)+' kn'; }).join(', '):''):null);
  add(T('Νερό','Water'),[r.sst!=null?T('επιφάνεια ','surface ')+Tm(r.sst):(r.t0!=null?T('επιφάνεια ','surface ')+Tm(r.t0):null),r.tc?T('θερμοκλινές ','thermocline ')+r.tc[0]+'–'+r.tc[1]+' m ('+Tm(r.tc[2])+' → '+Tm(r.tc[3])+')':null].filter(Boolean).join(' · '));
  add(T('Ορατότητα','Visibility'),r.vis!=null?'~'+r.vis+' m'+(r.vs==='sat'?T(' (δορυφόρος)',' (satellite)'):T(' (εκτίμηση)',' (estimate)')):null);
  add(T('Πίεση','Pressure'),r.p0!=null&&r.p1!=null?Math.round(r.p0)+' → '+Math.round(r.p1)+' hPa ('+(r.p1-r.p0>=0?'+':'')+B.num(r.p1-r.p0,1)+')':null);
  add(T('Καιρός','Weather'),[r.cd!=null?sky(r.cd):null,r.tx!=null?Tm(r.tn)+' – '+Tm(r.tx):null,r.rn>0?B.num(r.rn,1)+' mm':null,r.cl!=null?T('σύννεφα ','clouds ')+r.cl+'%':null].filter(Boolean).join(' · '));
  add(T('Ήλιος','Sun'),r.sr!=null?'↑ '+hm(r.sr)+' · ↓ '+hm(r.ss):null);
  add(T('Σελήνη','Moon'),r.f!=null?moonName(r.f)+(r.il!=null?' · '+r.il+'%':''):null);
  if(!rows.length) return null;
  var box=h('section',{class:'card hist'},h('h2',{text:T('Συνθήκες εκείνης της μέρας','Conditions that day')}));
  if(r.h&&r.h.length===24){ var bar=h('div',{class:'hbar','aria-label':T('Βαθμός ανά ώρα','Score by hour')}); r.h.forEach(function(v,i){ bar.append(h('i',{class:v<0?'x':lvl(v),style:{height:(v<0?8:Math.max(8,v))+'%'},title:B.pad(i)+':00 · '+(v<0?'—':v)})); }); box.append(bar,h('div',{class:'hbl'},h('small',{text:'00'}),h('small',{text:'06'}),h('small',{text:'12'}),h('small',{text:'18'}),h('small',{text:'23'}))); }
  rows.forEach(function(x){ box.append(x); }); return box; }
/* 1.2.1: όλες οι μέρες για αναζήτηση ανά ημερομηνία: οι 2 προηγούμενες (fc.past) και οι επόμενες */
function allDays(fc){ return fc?(fc.past||[]).concat(fc.days||[]):[]; }
function addDays(ds,n){ var d=new Date(ds+'T12:00:00'); d.setDate(d.getDate()+n); return d.getFullYear()+'-'+B.pad(d.getMonth()+1)+'-'+B.pad(d.getDate()); }
function pastOk(date){ return !!((st.fc&&allDays(st.fc).some(function(x){ return x.date===date; }))||hist(st.place||current())[date]); }
/* μέρα του παρελθόντος χωρίς ωριαία στοιχεία: σύνοψη από το ιστορικό και τα ψάρια της μέρας */
function pastView(page,date){ var r=hist(st.place||current())[date], U=window.AlkyonUnits, dt=new Date(date+'T12:00:00');
  var bs=(B.store&&B.store.raw?B.store.raw('bites'):[]).filter(function(b){ return b&&!b.deleted&&b.date===date&&!b.miss&&!(B.pest&&B.pest(b)); }), n=bs.reduce(function(s,b){ return s+Math.max(1,Math.floor(+b.cnt)||1); },0);
  var lv=r&&r.b!=null?lvl(r.b):'poor';
  if(fcA()&&pastHrs(date)){ page.append(h('p',{class:'pastnote',text:T('Περασμένη μέρα: τι έδειχνε η πρόγνωση.','A past day: what the forecast showed.')}),pastCard(date,null),h('p',{class:'foot',text:n?T('Εκείνη τη μέρα κατέγραψες ','That day you logged ')+n+(n===1?T(' ψάρι.',' catch.'):T(' ψάρια.',' catches.')):T('Δεν κατέγραψες ψάρια εκείνη τη μέρα.','You logged no catches that day.')})); var hr0=histRows(Object.assign({},r,{h:null})); if(hr0) page.append(hr0); return; }   /* m-fc-hours */
  page.append(h('section',{class:'hero past lv-'+lv},h('p',{class:'sub',text:dt.toLocaleDateString(EN?'en-GB':'el-GR',{weekday:'long',day:'numeric',month:'long'})+' · '+T('ιστορικό','history')}),
    r?h('div',{class:'pscore'},h('b',{text:r.b!=null?String(r.b):'—'}),h('span',null,h('strong',{text:r.b!=null?(r.w?T('Καλύτερη ώρα ','Best time ')+B.pad(r.w[0])+':00–'+B.pad((r.w[1]+1)%24)+':00':''):(r.y==='night'?T('Χωρίς φως','No light'):T('Πάνω από τα όρια','Over the limits'))}),h('small',{text:[r.wi!=null?(U&&U.wind?U.wind(r.wi):Math.round(r.wi)+' kn'):null,r.wa!=null?(U&&U.wave?U.wave(r.wa):B.num(r.wa,1)+' m'):null].filter(Boolean).join(' · ')}))):h('p',{text:T('Δεν υπάρχει αποθηκευμένος βαθμός για αυτή τη μέρα.','No saved score for this day.')}),
    h('p',{class:'foot',text:n?T('Εκείνη τη μέρα κατέγραψες ','That day you logged ')+n+(n===1?T(' ψάρι.',' catch.'):T(' ψάρια.',' catches.')):T('Δεν κατέγραψες ψάρια εκείνη τη μέρα.','You logged no catches that day.')})));
  var hr=histRows(r); if(hr) page.append(hr); }
function dayOf(date){ var a=(st.fc&&st.fc.days)||[]; return allDays(st.fc).filter(function(d){ return d.date===date; })[0]||a[0]; }
function hourOf(d,hr){ return (d.hours||[]).filter(function(x){ return x.hr===hr; })[0]||null; }
function val(p){ return p?[p[0],h('small',{text:p[1]})]:'–'; }
function ago(t){ var m=Math.round((Date.now()-t)/60000); return m<2?T('μόλις τώρα','just now'):m<60?T('πριν ','')+m+T(' λεπτά',' min ago'):T('πριν ','')+Math.round(m/60)+T(' ώρες',' h ago'); }

/* 28/11/2026: πρόγνωση στο παρασκήνιο για την Αρχική («η μέρα σου»), για το ίδιο σημείο που δείχνει η Πρόγνωση.
   Μόνο με σήμα, μόνο αν η αποθηκευμένη είναι παλιότερη από μία ώρα (όπως η σελίδα), χωρίς αίτημα θέσης (αν δεν υπάρχει θέση, τίποτα).
   Ίδια κλήση και ίδια αποθήκευση με τη σελίδα (alkyon-fc7, ιστορικό), άρα η Πρόγνωση ανοίγει μετά αμέσως. */
/* m-fcpin: o.retry = ο χρήστης πάτησε «Δοκίμασε ξανά» (προσπαθεί και όταν το κινητό λέει «χωρίς σήμα»). Κοινό αίτημα με τη σελίδα (fcAsk). */
B.fcBg=function(o){ try{
  if(navigator.onLine===false&&!(o&&o.retry)) return Promise.resolve(null);
  var p=current(); if(!p||p.lat==null) return Promise.resolve(null);
  var sp=spCfg(p), spk=spk0(), dmp=!!DM(p), cache=ls.get('alkyon-fc7',null);
  if(cache&&cache.id===p.id&&(cache.sp||'')===spk&&cache.fc&&limOk(cache)&&damOk(cache,p)&&Date.now()-cache.t<3600e3) return Promise.resolve(cache);
  return fcAsk(p,sp).then(function(c){ return c.w?c:null; },function(){ return null; }); }catch(e){ return Promise.resolve(null); } };

/* ---------- καμπύλη ημέρας (το κεντρικό στοιχείο) ---------- */
function curve(d,opt){
  opt=opt||{}; var W=opt.w||340, H=opt.h||120, hs=d.hours||[], pad=opt.mini?2:8;
  var svg=s('svg',{viewBox:'0 0 '+W+' '+H,class:opt.mini?'mini':'curve',preserveAspectRatio:'none','aria-hidden':'true'});
  if(!hs.length) return svg;
  var x=function(hr){ return pad+(W-2*pad)*(hr+0.5)/24; }, lo=opt.lo!=null?opt.lo:0, hi=opt.hi!=null?opt.hi:100, y=function(sc){ return H-pad-(H-2*pad-(opt.mini?2:14))*Math.max(0,Math.min(1,(sc-lo)/Math.max(1,hi-lo))); };
  var gid='g'+Math.random().toString(36).slice(2,7);
  var grad=s('linearGradient',{id:gid,x1:0,y1:0,x2:0,y2:1},s('stop',{offset:'0','stop-color':'var(--sea)','stop-opacity':opt.mini?.55:.45}),s('stop',{offset:'1','stop-color':'var(--sea)','stop-opacity':0}));
  svg.appendChild(s('defs',null,grad));
  if(!opt.mini){
    /* νύχτα: πιο σκούρο φόντο πριν τα χαράματα και μετά το σούρουπο */
    var r=(d.rise||360)/60, st2=(d.set||1080)/60;
    svg.append(s('rect',{x:0,y:0,width:x(r-0.5),height:H,class:'night'}),s('rect',{x:x(st2-0.5),y:0,width:W-x(st2-0.5),height:H,class:'night'}));
    if(d.win) svg.appendChild(s('rect',{x:x(d.win.s)-(W-2*pad)/48,y:0,width:(d.win.e-d.win.s+1)*(W-2*pad)/24,height:H,class:'band',rx:8}));
  }
  /* ομαλή καμπύλη (Catmull-Rom) */
  var pts=hs.map(function(q){ return [x(q.hr),y(q.score)]; }), dd='M'+pts[0][0]+','+pts[0][1];
  for(var i=0;i<pts.length-1;i++){ var p0=pts[i-1]||pts[i], p1=pts[i], p2=pts[i+1], p3=pts[i+2]||p2;
    dd+=' C'+(p1[0]+(p2[0]-p0[0])/6)+','+(p1[1]+(p2[1]-p0[1])/6)+' '+(p2[0]-(p3[0]-p1[0])/6)+','+(p2[1]-(p3[1]-p1[1])/6)+' '+p2[0]+','+p2[1]; }
  svg.append(s('path',{d:dd+' L'+pts[pts.length-1][0]+','+H+' L'+pts[0][0]+','+H+' Z',fill:'url(#'+gid+')'}),s('path',{d:dd,class:'line'}));
  if(!opt.mini){
    /* μη ασφαλείς ώρες: κόκκινη γραμμή στη βάση */
    hs.forEach(function(q){ if(!q.safe) svg.appendChild(s('rect',{x:x(q.hr)-(W-2*pad)/48,y:H-4,width:(W-2*pad)/24,height:4,class:'unsafe'})); });
    if(opt.now!=null) svg.appendChild(s('line',{x1:x(opt.now),x2:x(opt.now),y1:4,y2:H,class:'now'}));
    if(opt.sel!=null){ var q=hs.filter(function(z){ return z.hr===opt.sel; })[0]; if(q) svg.append(s('line',{x1:x(q.hr),x2:x(q.hr),y1:0,y2:H,class:'sel'}),s('circle',{cx:x(q.hr),cy:y(q.score),r:5.5,class:'dot'})); }
  }
  svg._x=function(px,w){ var hr=Math.round((px/w*W-pad)/((W-2*pad)/24)-0.5); return Math.max(0,Math.min(23,hr)); };
  return svg;
}

/* ---------- σελίδα ---------- */
function draw(){
  if(!root) return;
  liveNow(); st.drawnH=nowHr()+'|'+today();
  var p=st.place||current(), fc=st.fc, td=today();
  wvGate(fc);
  var page=h('div',{class:'page fcpage'+(Date.now()<quietTo?' quiet':'')});
  if(st.view==='day'||st.view==='week') st.view='today';
  var title=T('Πρόγνωση','Forecast');
  var top=h('div',{class:'top'});
  if(false){ var bk=h('button',{class:'iconbtn',type:'button','aria-label':T('Πίσω στις 7 ημέρες','Back to 7 days'),html:B.iconSvg('back'),onclick:function(){ st.view='week'; st.day=null; st.hour=null; draw(); }}); top.append(h('div',{style:{display:'flex',alignItems:'center',gap:'12px',minWidth:0}},bk,h('h1',{class:'lt',text:title}))); }
  else top.append(h('h1',{class:'lt',text:title}));
  var rf=h('button',{class:'iconbtn'+(st.loading&&fc?' spin':''),type:'button','aria-label':T('Ανανέωση πρόγνωσης','Refresh forecast'),html:B.iconSvg('refresh'),onclick:function(){ if(p.gps) B.locate(6000).then(function(){ load(true); }); else load(true); }});
  var bell=h('a',{class:'iconbtn bellb',href:'#inbox','aria-label':T('Ειδοποιήσεις','Notifications'),html:B.iconSvg('bell')}); if(B.inboxUnread) B.inboxUnread().then(function(n){ if(n>0) bell.append(h('i',{class:'bdg',text:n>9?'9+':String(n)})); });
  /* 1.14.41: η τοποθεσία στη θέση του τίτλου (ο τίτλος «Πρόγνωση» φαίνεται ήδη στην κάτω μπάρα): κερδίζει μία γραμμή ύψος */
  var pl=h('button',{class:'place',type:'button','aria-label':T('Αλλαγή τοποθεσίας','Change location')+(DM(p)?': '+placeLabel(p)+', '+T('φράγμα, από όχθη','reservoir, from the bank'):''),onclick:placeSheet},B.icon(p.gps?'gps':'pin'),h('b',{text:placeLabel(p)}),fcA()&&B.PROF&&B.PROF[FP()]?h('span',{class:'fcamode'},DM(p)?T('Φράγμα','Reservoir'):'· '+B.PROF[FP()],DM(p)?h('i',{class:'fcamx',text:T(' · όχθη',' · bank')}):null):null,h('i',{text:'▾'}));
  /* fc-style (Η + Πρόγνωση Δ): χωρίς «Δικά μου» (Dinos 11/12 09:36: τα σημεία στο «Πού να πάω», η προσωπική πρόγνωση στο Ημερολόγιο › Στατιστικά)·
     Ημέρες/Είδη = δύο μικρά κουμπιά στην πάνω μπάρα· το ↻ γίνεται «τράβηξε προς τα κάτω» (μένει κρυφό κουμπί για πληκτρολόγιο/αναγνώστη οθόνης) */
  if(st.view==='mine') st.view='today';
  var vseg=B.seg([['today',T('Ημέρες','Days')],['adv',T('Είδη','Species')]],st.view,function(v){ viewTo(v); },T('Όψη πρόγνωσης','Forecast view')); vseg.classList.add('fctopseg');
  top.classList.add('ftop'); top.append(pl,h('div',{style:{display:'flex',gap:'8px',flex:'none',alignItems:'center'}},vseg,bell)); page.append(top);
  var ptr=h('div',{class:'fcptr'+(st.loading&&fc?' on':''),role:'status','aria-live':'polite',text:st.loading&&fc?T('Ανανέωση…','Refreshing…'):''}); page.append(ptr); pullRefresh(page,ptr,function(){ if(p.gps) B.locate(6000).then(function(){ load(true); }); else load(true); });
  /* fix-1214 4β (Dinos 14/12 08:36, φίλος στο Χονγκ Κονγκ): ο τόπος της Πρόγνωσης είναι > 200 km από εκεί που είσαι → ερώτηση, όχι σιωπηλά πρόγνωση για άλλη χώρα */
  var far=B.farPlace?B.farPlace(p):null; if(far) page.append(h('div',{class:'card farnote',role:'note'},h('p',{text:T('Είσαι μακριά από «','You are far from “')+far.name+T('» (','” (')+far.km+' km). '+T('Η πρόγνωση, ο Δείκτης και τα σημεία είναι για εκεί.','The forecast, the Index and the spots are for there.')}),
    h('div',{class:'acts'},h('button',{class:'btn pri',type:'button',text:T('Πρόγνωση εδώ','Forecast here'),onclick:function(){ select('gps'); }}),h('button',{class:'btn',type:'button',text:T('Κράτα το','Keep it'),onclick:function(){ try{ ls.set('alkyon-far-ok',p.id); }catch(e){} draw(); }}))));
  /* 1.11.0: Μάιος στην Ελλάδα: ψαροντούφεκο και παραγάδι απαγορεύονται (ΠΔ 373/1985) */
  if(new Date().getMonth()===4&&p&&B.region&&B.region(p.lat,p.lon)==='gr') page.append(h('div',{class:'offline lawnote',role:'note',text:T('Μάιος: στην Ελλάδα απαγορεύονται το ψαροντούφεκο και το παραγάδι (ΠΔ 373/1985). Οδηγός › Νόμοι.','May: in Greece spearfishing and longlines are not allowed (PD 373/1985). Guide › Laws.')}));
  if(st.near&&fc) page.append(h('div',{class:'offline nearfc',role:'status',text:T('Χωρίς σήμα. Πρόγνωση για «','No signal. Forecast for “')+st.near.name+T('», ','”, ')+(st.near.km<1?Math.max(100,Math.round(st.near.km*10)*100)+' m':B.num(st.near.km,1)+' km')+T(' από τη θέση που διάλεξες. Αποθηκεύτηκε ',' from the place you chose. Saved ')+ago(st.near.t)+'.'}));
  else if(navigator.onLine===false) page.append(h('div',{class:'offline',text:fc?T('Χωρίς σύνδεση. Βλέπεις την τελευταία πρόγνωση που αποθηκεύτηκε.','Offline. Showing the last saved forecast.'):T('Χωρίς σύνδεση. Δεν υπάρχει αποθηκευμένη πρόγνωση για αυτή τη θέση.','Offline. No saved forecast for this place.')}));
  /* Μ13.28: «Η θέση μου» χωρίς φρέσκο GPS είναι η τελευταία γνωστή· και για Λίμνη δεν ξέρουμε ότι εκεί υπάρχει λίμνη */
  if(p&&p.gps&&p.lat!=null&&fc){ var lp0=B.lastPos()||{}, oldP=typeof lp0.t==='number'&&Date.now()-lp0.t>3600e3, lkU=FP()==='lake'&&!DM(p); if(oldP||lkU) page.append(h('div',{class:'offline lastpos',role:'note',text:(oldP?(lp0.t>0?T('Τελευταία γνωστή θέση, ','Last known position, ')+ago(lp0.t):T('Τελευταία γνωστή θέση, άγνωστο από πότε','Last known position, time unknown'))+'. ':'')+(lkU?T('Δεν έχουμε επιβεβαιώσει ότι εδώ είναι λίμνη: ο άνεμος και οι ώρες είναι για αυτή τη θέση.','We have not confirmed that this is a lake: wind and times are for this position.'):'')})); }

  if(!fc){
    if(st.err==='nopos') page.append(stCls('isloc',emptyBox(T('Χρειάζεται τοποθεσία','A location is needed'),T('Επίτρεψε την πρόσβαση στη θέση σου ή διάλεξε μια τοποθεσία.','Allow location access or choose a place.'),T('Διάλεξε τοποθεσία','Choose a place'),placeSheet,B.permSheet?[T('Άδεια θέσης ›','Location permission ›'),function(){ B.permSheet('loc',{alt:{label:T('Διάλεξε τοποθεσία','Choose a place'),fn:placeSheet}}); }]:null))); /* fix-1214 8 */
    else if(st.err==='net') page.append(stCls('iserr',emptyBox(T('Η πρόγνωση δεν φορτώθηκε','The forecast did not load'),T('Έλεγξε τη σύνδεση και δοκίμασε ξανά.','Check your connection and try again.'),T('Δοκίμασε ξανά','Try again'),function(){ load(true); })));
    else page.append(skeleton());
  } else if(st.view==='week') week(page,fc);
  else if(st.view==='adv'){ var advF=function(){ B.fcAdv(page,fc,{place:p,today:td,open:openDay,reload:function(){ load(false); }}); }; if(DM(p)&&B.withProf) B.withProf('lake',advF); else { advF(); page.append(seasonCard()); } }
  else if(st.view==='mine'){ if(B.oppsCard) page.append(B.oppsCard(5)); B.fcMine(page,fc,{place:p,today:td}); }
  else { if(!st.day||(st.day<td&&!pastOk(st.day))||(st.day>=td&&!(fc.days||[]).some(function(x){ return x.date===st.day; }))){ st.day=td; st.hour=null; st.pwT=null; }   /* 27/11/2026: όταν η μέρα αλλάζει μόνη της (π.χ. το πρωί), και η ώρα ξεκινά από την αρχή */ if(st.day>=td&&!(fc.days||[]).some(function(x){ return x.date===st.day; })){ var fd=(fc.days||[]).filter(function(x){ return x.date>=td; })[0]||(fc.days||[])[fc.days.length-1]; if(fd) st.day=fd.date; } page.append(dayStrip(fc)); if(st.day===td&&B.lureTodayCard){ var ltc=B.lureTodayCard(); if(ltc) page.append(ltc); } /* Φάση 2 τεχνητών: μικρή κάρτα στο Σήμερα */ var dw=h('div',{class:'dwrap'}); dayBody(dw,fc,st.day); page.append(dw); }

  if(st.note) page.append(h('p',{class:'foot stalenote',role:'status',text:st.note}));
  var wOld=fc&&p&&p.lat!=null&&FP()!=='lake'&&B.waveOld?B.waveOld(+p.lat,+p.lon):0; if(wOld) page.append(h('p',{class:'foot wvold',role:'status',text:T('Το κύμα κοντά στην ακτή βγαίνει από στοιχεία που αποθηκεύτηκαν ','Waves near the shore come from data saved ')+ago(wOld)+'.'})); /* Μ13.31 */
  if(fc){ rf.classList.add('fcrfb'); rf.append(h('span',{text:T('Ανανέωση','Refresh')})); page.append(rf); } /* fc-style (Η): το ↻ έφυγε από την πάνω μπάρα (τράβηγμα προς τα κάτω)· εδώ για όποιον δεν σέρνει (πληκτρολόγιο, αναγνώστης οθόνης) */
  if(fc) page.append(h('p',{class:'foot'+(B.dq&&B.dq.stale(st.t)?' dqold':'')},(B.dq&&B.dq.stale(st.t)?'⏱ '+T('Παλιά πρόγνωση: ','Old forecast: '):'')+T('Ενημέρωση ','Updated ')+ago(st.t)+'. '+(DM(p)?T('Καιρός από ','Weather from '):T('Καιρός και κύμα από ','Weather and waves from ')),h('a',{href:'https://open-meteo.com',target:'_blank',rel:'noopener',text:'Open-Meteo'}),T('. Ενδεικτική πρόγνωση, όχι επίσημη.','. Indicative, not an official forecast.')));
  root.replaceChildren(page);
  if(AN.on) anPaint(); else if(fc&&!AN.tried&&anRx()){ AN.tried=true; setTimeout(function(){ if(root&&!AN.on&&anRx()) anFromUrl(); },0); }
}
function stCls(c,el){ el.classList.add(c); return el; }   /* Γ+ βήμα 3: είδος κατάστασης (iserr σφάλμα, isloc χρειάζεται θέση) */
function emptyBox(t,p,btn,fn,b2){ return h('div',{class:'card empty'},h('h3',{text:t}),h('p',{text:p}),h('button',{class:'btn pri',type:'button',text:btn,onclick:fn}),b2?h('button',{class:'btn',type:'button',style:{marginLeft:'8px'},text:b2[0],onclick:b2[1]}):null); }
function skeleton(){ return h('div',{role:'status','aria-label':T('Φόρτωση πρόγνωσης','Loading forecast')},
  h('div',{class:'hero'},h('div',{class:'sk',style:{height:'22px',width:'60%',marginBottom:'12px'}}),h('div',{class:'sk',style:{height:'44px',width:'45%',marginBottom:'18px'}}),h('div',{class:'sk',style:{height:'120px'}})),
  h('div',{class:'card'},h('div',{class:'sk',style:{height:'150px'}}))); }

/* ---------- m-fc-hours (Μ3.39, Dinos 26/12 02:36): τα ‹ › της ώρας περνούν στη διπλανή μέρα ----------
   st.nav = {d,h,i,full,roll}: ώρα που διάλεξε ο χρήστης. full = λωρίδα 00–23 (και σήμερα)· roll = μέσα στις «Επόμενες 24 ώρες». Ισχύει μόνο για τη μέρα του· καμία νέα κλήση καιρού, καμία κύλιση σελίδας. */
function navFor(date){ var n=st.nav; return n&&n.d===date&&(n.full||n.home===date)?n:null; }
function navDays(){ var td=today(), a=[], k, d; if(!td) return a; var hs=hist(st.place||current()); for(k=7;k>=1;k--){ d=addDays(td,-k); if(pastHrs(d,hs)) a.push(d); } return a.concat((st.fc&&st.fc.days||[]).filter(function(x){ return x.date>=td; }).map(function(x){ return x.date; })); }
/* ώρες περασμένης μέρας: από την πρόγνωση (ως 2 μέρες πίσω, με καιρό) ή από το ιστορικό (24 τιμές, χωρίς καιρό) */
function pastHrs(date,hs){ var fd=st.fc?(st.fc.past||[]).filter(function(x){ return x.date===date; })[0]:null, r; r=(hs||hist(st.place||current()))[date]; if(fd&&(fd.hours||[]).length&&(fd.hours.length>=23||!r||!Array.isArray(r.h)||r.h.length!==24)) return {fd:fd,hours:fd.hours.map(function(q){ return {hr:q.hr,sc:q.score,ov:q.safe===false,q:q}; }),rise:fd.rise,set:fd.set};
  if(!r||!Array.isArray(r.h)||r.h.length!==24) return null; var h2=Array.isArray(r.h2)&&r.h2.length===24?r.h2:null; return {r:r,hours:r.h.map(function(v,i){ var ov=r.ov?r.ov.charAt(i)==='1':v<0, sc=h2?h2[i]:v; return {hr:i,sc:sc<0?null:sc,ov:ov,q:null}; }),rise:r.sr,set:r.ss}; }
/* υψηλότερος Δείκτης μέσα στο φως: πρώτα από ώρες εντός ορίων· αν καμία, το μέγιστο με ⛔ */
function pastBest(H){ if(!H) return null; var L=H.hours.filter(function(x){ return x.sc!=null&&(H.rise==null||H.set==null||(x.hr*60+30>=H.rise&&x.hr*60+30<=H.set)); }), A=L.filter(function(x){ return !x.ov; }), ov=!A.length, b=null; (ov?L:A).forEach(function(x){ if(!b||x.sc>b.sc) b=x; }); if(!b) return null;
  var a=b.hr, e=b.hr, has=function(h0){ return (ov?L:A).some(function(x){ return x.hr===h0&&x.sc>=b.sc-5; }); }; while(e-a<3&&(has(a-1)||has(e+1))){ if(has(a-1)) a--; else e++; } return {sc:b.sc,s:a,e:e,ov:ov}; }
function navSay(t){ var e=document.querySelector('.fcnavsay'); if(!e){ e=h('div',{class:'vh fcnavsay',role:'status','aria-live':'polite'}); document.body.append(e); } e.textContent=t; }
function navLab(date,hr){ var td=today(), dt=new Date(date+'T12:00:00'); return (date===td?T('Σήμερα','Today'):dt.toLocaleDateString(EN?'en-GB':'el-GR',{weekday:'short'}).replace('.',''))+' '+dt.getDate()+'/'+(dt.getMonth()+1)+' · '+B.pad(hr)+':00'; }
function navLn(el,date,hr,dup){ el.replaceChildren(h('span',{class:'fcahd',text:navLab(date,hr).split(' · ')[0]+' · '}),h('b',{text:B.pad(hr)+':00'+(dup?T(' (2η)',' (2nd)'):'')})); }
/* where: 'first' | 'last' | αριθμός ώρας· k: ποιο βέλος κρατά την εστίαση */
function goHour(date,where,k){ var bar=root&&root.querySelector('.dstrip'), ch=(st.day||today())!==date; st.day=date; st.hour=null; st.nav={d:date,h:where==='first'?0:where==='last'?23:where,at:where,full:true,ch:ch,k:k}; if(ch) st.navT=Date.now(); if(!bar){ draw(); return; }
  var arw=function(){ var e=k&&root.querySelector('.fca .fcaarr[data-hk="'+k+'"]'); return e?e.getBoundingClientRect().top:null; }, y0=arw(); swapDay(bar,date); var on=null; /* η κάρτα άλλης μέρας έχει άλλο ύψος: το βέλος μένει κάτω από το δάχτυλο (όσο το επιτρέπει η κορυφή της σελίδας) */
  [].forEach.call(bar.children,function(b){ if(b._d===date) on=b; }); if(on){ if(on.classList.contains('past')&&!bar.classList.contains('showpast')){ bar.classList.add('showpast'); var pb=bar.querySelector('.dpast'); if(pb) pb.textContent='›'; } try{ bar.scrollLeft=Math.max(0,on.offsetLeft-bar.clientWidth/2+on.clientWidth/2); }catch(e){} }
  var y1=arw(); if(y0!=null&&y1!=null&&Math.abs(y1-y0)>2) try{ window.scrollBy(0,y1-y0); }catch(e){} /* Μ13.37 (Dinos 30/12 18:20): αφού ανοίξουν οι περασμένες μέρες· πριν έμενε άλμα 3 px */
  if(ch){ try{ navigator.vibrate&&navigator.vibrate(18); }catch(e){} } navSay(navLab(date,st.nav.h)); }
/* βέλος στην άκρη της λωρίδας: επόμενη ή προηγούμενη μέρα που έχουμε· άγνωστη μέρα προσπερνιέται */
function navEdge(date,dir,k){ var L=navDays(), i=L.indexOf(date), n=i<0?null:L[i+dir]; if(n){ goHour(n,dir<0?'last':'first',k); return true; } return false; }
function navNow(){ liveNow(); var td=today(), bar=root&&root.querySelector('.dstrip'); st.nav=null; st.day=td; st.hour=null; if(bar) swapDay(bar,td); else draw(); navSay(T('Τώρα, ','Now, ')+navLab(td,nowHr())); var e=root&&root.querySelector('.fcastrip'); if(e) e.focus({preventScroll:true}); }
/* κεφαλίδα της λωρίδας και τα δύο βέλη· msg = γιατί σταμάτησε */
function navHead(title,now){ return h('div',{class:'fcattl'},h('span',{text:title}),now?h('button',{type:'button',class:'fcanow',text:T('Τώρα','Now'),onclick:navNow}):null); }
function navArr(dir,fn){ return h('button',{type:'button',class:'fcaarr','data-hk':dir<0?'p':'n','aria-label':dir<0?T('Προηγούμενη ώρα','Previous hour'):T('Επόμενη ώρα','Next hour'),text:dir<0?'‹':'›',onclick:fn}); }
function navEnd(dir){ return dir<0?T('Κρατάμε τον Δείκτη ως 7 μέρες πίσω.','We keep the Index for up to 7 days back.'):T('Εδώ τελειώνει η πρόγνωση.','The forecast ends here.'); }
function navFocus(box,k){ if(!k) return; var e=box.querySelector('.fcaarr[data-hk="'+k+'"]'); if(e) e.focus({preventScroll:true}); }
/* ζωγραφίζεται ξανά (νέα ώρα, κύμα, συγχρονισμός) ενώ η εστίαση είναι σε βέλος → μένει εκεί */
function navKeep(card){ if(st.navT&&Date.now()-st.navT<350) ['click','pointerdown'].forEach(function(ev){ card.addEventListener(ev,function(e){ if(e.isTrusted&&Date.now()-st.navT<350&&!e.target.closest('.fcaarr')){ e.stopPropagation(); e.preventDefault(); } },true); }); /* η κάρτα της άλλης μέρας έχει άλλο ύψος: ένα γρήγορο δεύτερο πάτημα στο ίδιο σημείο δεν πατά «→ Σήμερα» ή άλλη ώρα */
  var a=document.activeElement, k=a&&a.getAttribute&&a.getAttribute('data-hk'), n=st.nav, w=n&&n.k||k; if(n) n.k=null; if(w) setTimeout(function(){ if(card.isConnected&&!(document.activeElement&&document.activeElement!==document.body&&document.activeElement.isConnected&&!document.activeElement.getAttribute('data-hk'))) navFocus(card,w); },0); }
/* περασμένη μέρα: τι ΕΔΕΙΧΝΕ η πρόγνωση. Ποτέ «✓», «Μείνε μέσα» ή συμβουλή */
function pastCard(date,an){ var H=pastHrs(date), b=pastBest(H), n=navFor(date), td=today(), lake=FP()==='lake', hs=H?H.hours:[], cur=-1, card=h('section',{class:'card fca fcapd','aria-label':T('Περασμένη μέρα, τι έδειχνε η πρόγνωση','Past day, what the forecast showed')});
  var ring=h('div',{class:'fcaring'},gaugeOf(b?b.sc:0),h('div',{class:'fcanum'},h('b',{text:b?String(b.sc):'—'}),h('small',{text:b?lvWord3(lvl(b.sc)):''}))); if(!b) [].forEach.call(ring.querySelectorAll('.gv,.gm'),function(x){ x.remove(); });
  card.append(h('div',{class:'fcatop'},ring,h('div',{class:'fcatx'},h('small',{class:'fcalab',text:navLab(date,0).split(' · ')[0]}),h('b',{class:'fcapw',text:b?B.pad(b.s)+':00–'+B.pad((b.e+1)%24)+':00'+(b.ov?' ⛔':''):hs.some(function(x){ return x.ov; })?'⛔ '+T('Εκτός ορίων','Over limits'):T('Χωρίς στοιχεία','No data')}),h('small',{text:!b&&hs.some(function(x){ return x.ov; })?T('Ο Δείκτης εκείνης της μέρας δεν κρατήθηκε','The Index for that day was not kept'):b?T('Υψηλότερος Δείκτης της μέρας','Highest Index of the day')+(b.ov?T(' · όλη η μέρα εκτός ορίων',' · over limits all day'):''):''}))));
  var ln=h('div',{class:'fcah1'}), sb=h('div',{class:'fcahs'}), strip=h('div',{class:'fcastrip',role:'slider',tabindex:'0','aria-label':T('Ώρα της μέρας. Σύρε ή πάτα ‹ ›.','Hour of the day. Drag or tap ‹ ›.'),'aria-valuemin':'0','aria-valuemax':String(Math.max(0,hs.length-1))}), tiles=h('div',{class:'fcatiles',role:'group'}), ft=h('p',{class:'fcaft'});
  var sc=hs.filter(function(x){ return x.sc!=null; }).map(function(x){ return x.sc; }), lo=Math.min.apply(null,sc.concat(100))-8, hi=Math.max.apply(null,sc.concat(0));
  var bars=hs.map(function(x){ var e=h('i',{class:'fcab past s-'+(x.sc==null?'poor nov':lvl(x.sc))+(x.ov?' pov':''),style:{height:(x.sc==null?6:Math.round(8+24*Math.max(0,(x.sc-lo)/Math.max(1,hi-lo))))+'px'}}); strip.append(e); return e; }); strip.append(h('div',{class:'fcaax','aria-hidden':'true'},[0,6,12,18,23].map(function(x){ return h('span',{style:{left:((x+0.5)/24*100)+'%'},text:B.pad(x)}); })));
  function set(i,u){ i=Math.max(0,Math.min(hs.length-1,i)); if(i===cur||!hs.length) return; cur=i; var x=hs[i], q=x.q, dup=i>0&&hs[i-1].hr===x.hr; bars.forEach(function(e,j){ e.classList.toggle('sel',j===i); }); if(u) st.nav={d:date,h:x.hr,i:i,full:true};
    navLn(ln,date,x.hr,dup); sb.replaceChildren(h('span',{class:'fcapst',text:T('πέρασε','passed')}),h('span',{class:'fcapill lv-'+(x.sc==null?'poor':lvl(x.sc)),text:T('Δείκτης ','Index ')+(x.sc==null?'–':x.sc)}),x.ov?h('span',{class:'fcapill ov',text:'⛔ '+T('Εκτός','Over')}):'');
    strip.setAttribute('aria-valuenow',String(i)); strip.setAttribute('aria-valuetext',navLab(date,x.hr)+', '+T('πέρασε, Δείκτης ','passed, Index ')+(x.sc==null?'–':x.sc)+(x.ov?T(', εκτός ορίων',', over limits'):''));
    var tm=function(v){ return v==null?'–':U.temp?U.temp(v):Math.round(v)+' °C'; }, w=q&&!lake?(wvV(q,st.fc)!=null?wvV(q,st.fc):q.wave):null, tl=function(a,v){ return h('div',{class:'fcat'},h('small',{text:a}),h('b',{text:v})); };
    tiles.replaceChildren(tl(lake?T('Αέρας','Air'):T('Κύμα εδώ','Wave here'),lake?tm(q&&q.temp):w!=null?U.wave(w):'–'),tl(T('Άνεμος','Wind'),!q||q.wind==null?'–':calm(q.wind)?T('Νηνεμία','Calm'):(U.windP?U.windP(q.wind)[0]+' '+U.windP(q.wind)[1]:U.wind(q.wind))+' '+windWord(q.dir)),tl(lake?T('Πίεση','Pressure'):T('Αέρας','Air'),lake?(q&&q.pres!=null?(U.press?U.press(q.pres):Math.round(q.pres)+' hPa'):'–'):tm(q&&q.temp)));
    var why=x.ov?(q?overWhy(q):''):''; foot((x.ov?(why?why.charAt(0).toUpperCase()+why.slice(1)+'. ':T('Εκτός ορίων. Η αιτία δεν κρατήθηκε. ','Over limits. The reason was not kept. ')):'')+(x.sc==null?'':T('Υπολογισμένος Δείκτης, όχι μέτρηση.','Calculated Index, not a measurement.')+' ')+(q?'':T('Ο καιρός δεν κρατήθηκε.','The weather was not kept.'))); ends(); }
  function foot(t){ ft.textContent=t; }
  var L=navDays(), at=L.indexOf(date), pr=navArr(-1,function(){ if(cur>0) set(cur-1,true); else if(!navEdge(date,-1,'p')) foot(navEnd(-1)); navSay(ln.textContent); }), nx=navArr(1,function(){ if(cur<hs.length-1) set(cur+1,true); else navEdge(date,1,'n'); navSay(ln.textContent); });
  function ends(){ var a=cur===0&&at===0; pr.setAttribute('aria-disabled',String(a)); }
  navDrag(strip,function(){ return hs.length; },function(i){ set(i,true); },function(){ return cur; });
  card.append(navHead(T('Όλη η μέρα 00–23','Whole day 00–23'),true),h('div',{class:'fcahour'},pr,h('div',{class:'fcahl'+(n&&n.ch?' fcaflash':'')},ln,sb),nx),strip,tiles,ft,h('div',{class:'fcaact'+(an?'':' one')},h('button',{type:'button',class:'btn',text:'→ '+T('Σήμερα','Today'),onclick:navNow}),an||null));
  set(n?(n.i!=null&&hs[n.i]&&hs[n.i].hr===n.h?n.i:n.at==='last'?hs.length-1:Math.max(0,hs.findIndex(function(x){ return x.hr===n.h; }))):b?Math.max(0,hs.findIndex(function(x){ return x.hr===Math.min(b.e,b.s+Math.floor((b.e-b.s)/2)); })):12,false); if(n) n.ch=false; navKeep(card); return card; }
/* σύρσιμο: όλη η λωρίδα, κούμπωμα ανά ώρα, μένει ΜΕΣΑ στη λωρίδα· ξεκινά μετά από ~8 px οριζόντια ώστε η κάρτα να κυλά κάθετα */
function navDrag(strip,len,set,cur){ var x0=null, y0=0, drag=false, pid=null; strip.style.touchAction='pan-y';
  var at=function(e){ var r=strip.getBoundingClientRect(); if(!(r.width>0)) return cur(); return Math.floor(Math.max(0,Math.min(0.9999,(e.clientX-r.left)/r.width))*len()); };
  strip.addEventListener('pointerdown',function(e){ x0=e.clientX; y0=e.clientY; drag=false; pid=e.pointerId; });
  strip.addEventListener('pointermove',function(e){ if(x0==null) return; if(!drag){ if(Math.abs(e.clientX-x0)<8||Math.abs(e.clientX-x0)<Math.abs(e.clientY-y0)) return; drag=true; try{ strip.setPointerCapture(pid); }catch(x){} } set(at(e)); });
  strip.addEventListener('pointerup',function(e){ if(x0!=null&&!drag) set(at(e)); x0=null; drag=false; });
  ['pointercancel','lostpointercapture'].forEach(function(n){ strip.addEventListener(n,function(){ x0=null; drag=false; }); });
  strip.addEventListener('keydown',function(e){ if(e.key==='ArrowLeft'){ set(Math.max(0,cur()-1)); e.preventDefault(); } else if(e.key==='ArrowRight'){ set(Math.min(len()-1,cur()+1)); e.preventDefault(); } }); }
B.fcHours={pastHrs:pastHrs,pastBest:pastBest,navDays:navDays,go:goHour,state:function(){ return st.nav; }}; /* για τα tests */
/* m-sel (Μ13.26): μία επιλογή μέρας και ώρας για Ημέρες, Είδη και Χάρτη. st.shown = ό,τι γράφει η γραμμή ώρας της κάρτας. Μόνο το «Τώρα» ή άλλο σημείο τη μηδενίζει */
function selNow(){ var s=st.view==='adv'&&B.fcAdvSel?B.fcAdvSel(st.fc):st.shown; if(!s||!st.fc) return null; var td=today(), d=(st.fc.days||[]).filter(function(x){ return x.date===s.d; })[0]; if(!d||s.d<td) return null;
  return {d:s.d,h:s.h,now:s.d===td&&s.h===nowHr(),ms:Date.parse(s.d+'T'+B.pad(s.h)+':00:00Z')-(st.fc.tz||0)*60000}; }
function viewTo(v){ if(v===st.view){ return; } liveNow(); var s=selNow(); st.view=v; st.hour=null;
  if(v==='adv'){ if(B.fcAdvSet) B.fcAdvSet(st.fc,s); draw(); return; }
  if(s&&!s.now){ st.day=s.d; st.nav={d:s.d,h:s.h,at:s.h,full:true}; } else { st.day=null; st.nav=null; } draw(); }
B.fcSel=function(){ return selNow(); };
function openDay(date,hr){ st.nav=null; st.view='today'; st.day=date; st.hour=hr==null?null:hr; draw(); try{ window.scrollTo(0,0); }catch(e){} }
/* ---------- οι 7 μέρες σε μία λωρίδα πάνω: πάτημα = λεπτομέρειες της μέρας από κάτω ---------- */
/* v31z525: αλλαγή ημέρας χωρίς να ξαναχτίζεται όλη η σελίδα (χωρίς «blink») */
function swapDay(bar,date){ liveNow(); st.drawnH=nowHr()+'|'+today(); [].forEach.call(bar.children,function(b){ var on=b._d===date; b.classList.toggle('on',on); b.setAttribute('aria-selected',String(on)); });
  var old=root&&root.querySelector('.dwrap'); if(!old||!st.fc){ draw(); return; } var nw=h('div',{class:'dwrap'}); dayBody(nw,st.fc,date); old.replaceWith(nw); }
/* παρελθόν: αν η πρόγνωση έχει ακόμα τις ώρες της μέρας (2 μέρες πίσω) δείχνει όλη τη μέρα, αλλιώς τη σύνοψη από το ιστορικό */
function dayBody(el,fc,date){ var td=today(); if(date<td){ var fd=allDays(fc).filter(function(x){ return x.date===date; })[0]; if(fd){ el.append(h('p',{class:'pastnote',text:T('Περασμένη μέρα: τι έδειχνε η πρόγνωση.','A past day: what the forecast showed.')})); dayView(el,fc,fd); if(fcA()){ var pc0=el.querySelector('.card.fca'); if(pc0) pc0.replaceWith(pastCard(date,pc0.querySelector('.fcadet'))); } var hx=hist(st.place||current())[date]; if(hx&&(hx.cu||hx.vis!=null||hx.tc)){ var hr=histRows({cu:hx.cu,cz:hx.cz,vis:hx.vis,vs:hx.vs,tc:hx.tc,t0:hx.t0}); if(hr) el.append(hr); } } else pastView(el,date); return; } dayView(el,fc,dayOf(date)); }
/* 1.8.6: αντί για «Η θέση μου» / «Σημείο χάρτη»: η κοντινότερη γνωστή περιοχή της Κύπρου και πόσο μακριά είναι από σένα */
var CYP=[['Ακάμας',35.08,32.32],['Λατσί',35.039,32.395],['Πόλη Χρυσοχούς',35.035,32.425],['Πωμός',35.153,32.553],['Πύργος Τυλληρίας',35.18,32.68],['Λάρα',34.955,32.315],['Άγιος Γεώργιος Πέγειας',34.882,32.322],['Κόραλ Μπέι',34.853,32.366],['Πάφος',34.755,32.406],['Γεροσκήπου',34.737,32.452],['Πισσούρι',34.656,32.7],['Κούριο',34.664,32.887],['Ακρωτήρι',34.58,32.98],['Λεμεσός',34.675,33.045],['Ζύγι',34.727,33.338],['Μαζωτός',34.8,33.49],['Κίτι',34.81,33.61],['Λάρνακα',34.915,33.638],['Ξυλοφάγου',34.97,33.85],['Αγία Νάπα',34.983,34.0],['Κάβο Γκρέκο',34.963,34.077],['Πρωταράς',35.012,34.058],['Παραλίμνι',35.04,33.98]];
var CYPE={'Ακάμας':'Akamas','Λατσί':'Latchi','Πόλη Χρυσοχούς':'Polis','Πωμός':'Pomos','Πύργος Τυλληρίας':'Pyrgos Tyllirias','Λάρα':'Lara','Άγιος Γεώργιος Πέγειας':'Agios Georgios Pegeias','Κόραλ Μπέι':'Coral Bay','Πάφος':'Paphos','Γεροσκήπου':'Geroskipou','Πισσούρι':'Pissouri','Κούριο':'Kourion','Ακρωτήρι':'Akrotiri','Λεμεσός':'Limassol','Ζύγι':'Zygi','Μαζωτός':'Mazotos','Κίτι':'Kiti','Λάρνακα':'Larnaca','Ξυλοφάγου':'Xylofagou','Αγία Νάπα':'Ayia Napa','Κάβο Γκρέκο':'Cape Greco','Πρωταράς':'Protaras','Παραλίμνι':'Paralimni'};
/* 1.11.0: και Ελλάδα: παραθαλάσσια μέρη από το OpenStreetMap (../gr-places.js, φορτώνεται μόνο όταν χρειάζεται) */
function grList(){ var G=window.ALKYON_GR_PLACES; if(!G&&B.loadScripts&&!grList.t){ grList.t=1; B.loadScripts(['../gr-places.js']).then(function(){ try{ window.dispatchEvent(new Event('alkyon-places')); }catch(e){} }).catch(function(){ grList.t=0; }); } return G||[]; }
function nearKnown(lat,lon){ var reg=B.region?B.region(lat,lon):null, best=null, bd=1e9;
  if(reg==='gr'){ grList().forEach(function(c){ var dl=Math.abs(c[2]-lat), dn=Math.abs(c[3]-lon); if(dl>0.3||dn>0.4) return; var d=kmTo([lat,lon],[c[2],c[3]])-(c[4]-1)*0.6; if(d<bd){ bd=d; best=c; } });
    if(best){ bd=kmTo([lat,lon],[best[2],best[3]]); return {name:EN&&best[1]?best[1]:best[0],km:bd}; } return null; }
  CYP.forEach(function(c){ var d=kmTo([lat,lon],[c[1],c[2]]); if(d<bd){ bd=d; best=c; } }); return best?{name:EN?CYPE[best[0]]||best[0]:best[0],km:bd}:null; }
B.nearKnown=nearKnown;
function kmTo(a,b){ var R=6371, r=Math.PI/180, dl=(b[0]-a[0])*r, dn=(b[1]-a[1])*r, x=Math.sin(dl/2)*Math.sin(dl/2)+Math.cos(a[0]*r)*Math.cos(b[0]*r)*Math.sin(dn/2)*Math.sin(dn/2); return 2*R*Math.asin(Math.sqrt(x)); }
/* 1.8.33: όνομα για τοποθεσίες χωρίς όνομα («Σημείο χάρτη»): πρώτα δικό σου σημείο σε ≤1,5 km, αλλιώς η κοντινότερη περιοχή (≤15 km) */
function genName(n){ return /^(Η θέση μου|My location|Σημείο χάρτη|Map point|Σημείο πρόγνωσης|Forecast point|Σημείο|Point|Τοποθεσία|Place)?$/.test(String(n||'').trim()); }
/* fix-1214 4β: ο επιλεγμένος τόπος (όχι «Η θέση μου») απέχει > 200 km από τη θέση σου των τελευταίων 12 ωρών; → {name,km} ή null */
B.farPlace=function(p){ try{ p=p||current(); if(!p||p.gps||p.id==='gps'||p.lat==null) return null; if(ls.get('alkyon-far-ok','')===p.id) return null; var me=B.lastPos&&B.lastPos(); if(!me||me.lat==null||!(me.t&&Date.now()-me.t<12*3600000)) return null;
  var km=kmTo([me.lat,me.lon],[p.lat,p.lon]); return km>200?{name:B.placeName(p)||p.name||'',km:Math.round(km)}:null; }catch(e){ return null; } };
B.placeName=function(p){ if(!p) return ''; if(!genName(p.name)||p.lat==null) return p.name||'';
  var sp=null, sd=1.5; try{ B.store.raw('spots').forEach(function(x){ if(x.deleted||typeof x.lat!=='number'||!x.name) return; var d=kmTo([p.lat,p.lon],[x.lat,x.lon]); if(d<sd){ sd=d; sp=x; } }); }catch(e){} if(sp) return sp.name;
  var nk=nearKnown(p.lat,p.lon); if(nk&&nk.km<15){ return nk.km<1.5?nk.name:T('Κοντά: ','Near ')+nk.name; }
  return (+p.lat).toFixed(3)+', '+(+p.lon).toFixed(3); };
function placeLabel(p){ if(!p||p.lat==null) return p&&p.name||''; if(B.fcpIs(p)){ var nf=B.fcpLabel(p), me0=B.lastPos&&B.lastPos(); if(me0&&me0.lat!=null){ var d0=kmTo([me0.lat,me0.lon],[p.lat,p.lon]); nf+=' · '+(d0<1?T('εδώ','here'):(d0<10?B.num(d0,1):Math.round(d0))+' km '+T('από σένα','from you')); } return nf; } /* m-fcpoint */ var gen=p.gps||/^(Η θέση μου|My location|Σημείο χάρτη|Map point|Σημείο|Point)$/.test(p.name||''); if(!gen) return p.name; var sn=B.placeName(p); if(sn&&!/^(Κοντά|Near)|^\d/.test(sn)&&!p.gps) return sn;
  var nk=nearKnown(p.lat,p.lon), bd=nk?nk.km:1e9, nm=nk&&bd<15?nk.name:p.name; /* περιοχή, όχι ακριβής τοποθεσία (έως 15 km) */
  if(nk&&bd>=2&&bd<15) nm=T('Κοντά σε ','Near ')+nm+' ('+Math.round(bd)+' km)'; /* 1.9.31: να μη μοιάζει ότι το σημείο είναι πάνω στο χωριό */
  if(p.gps) return nm+(nm!==p.name?' · '+T('εδώ','here'):'');
  var me=B.lastPos&&B.lastPos(); if(me&&me.lat!=null){ var dm=kmTo([me.lat,me.lon],[p.lat,p.lon]); nm+=' · '+(dm<1?T('εδώ','here'):(dm<10?B.num(dm,1):Math.round(dm))+' km '+T('από σένα','from you')); }
  return nm; }
/* m-fc-storm3 (Μ3.35: Dinos 23/12/2026 14:11 «Ναι σε όλα», Ε3.1 · Μ3.03): πόσο μακριά είναι μια ώρα με κωδικό καταιγίδας, με το ίδιο μέτρο του Χάρτη
   (ώρες από τώρα, wxtop.js UNC). < 48 h (μέρες 1–2): όπως πριν, «⛔» στην ώρα και κόκκινο με CAPE. 48–96 h (μέρες 3–4): «!» στην ώρα, ποτέ «⛔» / κόκκινο.
   ≥ 96 h (μέρες 5–7): η ώρα δεν κρίνεται καθόλου για καταιγίδα (όπως ο Χάρτης)· η μέρα γράφει «⚡ Πιθανές καταιγίδες · ώρα αβέβαιη» και δεν παίρνει «✓».
   Μόνο εμφάνιση και πύλη της σελίδας· ο Δείκτης (q.score) και το forecast.js δεν αλλάζουν. */
var STQ={amb:48,day:96};
function stqAt(code,ms,now){ if(code==null||!(code>=95)) return 0; var dh=(ms-(now==null?Date.now():now))/3600000; return dh>=STQ.day?5:dh>=STQ.amb?3:0; }
function hrMs(d,q,fc){ return Date.parse(d.date+'T00:00:00Z')-((fc&&fc.tz)||0)*60000+q.hr*3600000; }
function stqT(){ return T('Πιθανή καταιγίδα · λιγότερο βέβαιη','Possible thunderstorm · less certain'); }
function st5T(){ return T('Πιθανές καταιγίδες · ώρα αβέβαιη','Possible thunderstorms · timing uncertain'); }
function stNear(d){ return (d.hours||[]).some(function(q){ return q.code!=null&&q.code>=95&&!q._stq; }); }
/* m-fc-dol (Μ3.34: Dinos 23/12/2026 11:15 «ναι σε όλα», brief «Κανόνες ΕΕ 2027» σημείο ΣΤ): ο Κυνηγός δεν προτείνεται ως στόχος πριν τις 15/8 (Κύπρος, Ελλάδα)·
   όπου φαίνεται γράφει «κλειστός για ερασιτέχνες ως 14/8». Ίδιος κανόνας ημερομηνίας και περιοχής με τη φόρμα «Νέο ψάρι» (v4/bite-form.js, r-eu-2027). */
var DOLL='coryphaena hippurus';
function isDol(k){ return !!k&&String(k.l||'').toLowerCase()===DOLL; }
var DOLY=2026; /* τελευταίο έτος με δημοσιευμένο κανονισμό Μεσογείου· ίδιο με το EUMED_Y του v4/bite-form.js (το ελέγχει το unit test) */
function dolReg(p){ try{ p=p||st.place||current(); if(!p||p.lat==null) return false; var r=B.region?B.region(+p.lat,+p.lon):null; /* ίδια περιοχή με τη φόρμα «Νέο ψάρι» (lawReg): μόνο το σημείο, όχι η χώρα του χρήστη */ return r==='cy'||r==='gr'; }catch(e){ return false; } }
function dolYr(date){ var y=+String(date||'').slice(0,4); return y>DOLY?T(' Για το '+y+' αναμένεται ο ίδιος κανόνας· εκκρεμεί η δημοσίευσή του.',' For '+y+' the same rule is expected; it is not published yet.'):''; }
function dolShut(date,p){ date=String(date||''); return date.length>=10&&date.slice(0,4)>='2026'&&date.slice(5,10)<'08-15'&&dolReg(p); }
function dolTx(){ return T('κλειστός για ερασιτέχνες ως 14/8','closed to recreational fishing until 14 Aug'); }
function dolNm(){ return T('Κυνηγός: ','Mahi-mahi: '); }
B.fcStq={H:STQ,at:stqAt}; B.fcDol={shut:dolShut,is:isDol,tx:dolTx,today:function(){ return today(); }};
/* σημάδια ανά ώρα και μέρα, πριν από την πύλη: q._stq 0 | 3 | 5 · q._rel = ώρα μέρας 5–7 που ήταν «εκτός» ΜΟΝΟ λόγω καταιγίδας (ξαναμπαίνει στο παράθυρο) ·
   d._st3 / d._st5 / d._rel · d._dol = στόχος Κυνηγός σε μέρα πριν τις 15/8 */
function fcMark(fc){ var now=Date.now(), L=LIM(), spn=fc._sp!==undefined?fc._sp:ls.get('alkyon-advsp',''), dolT=!!spn&&isDol((window.SPKB||[]).filter(function(k){ return k.n===spn; })[0]);
  fc.days.forEach(function(d){ var s3=false, s5=false, rel=false; d._dol=dolT&&dolShut(d.date);
    (d.hours||[]).forEach(function(q){ if(q._safe0===undefined) q._safe0=q.safe; if(q._cl0===undefined) q._cl0=q.closed===true; q.closed=d._dol?true:(q._cl0||undefined); var z=stqAt(q.code,hrMs(d,q,fc),now); q._stq=z; if(z===3) s3=true; if(z===5) s5=true;
      q._rel=z===5&&q._safe0===false&&q.wind!=null&&q.wind<=L.wind&&(q.wave==null||q.wave<=L.wave)&&(q.gust==null||q.gust<=L.gust); if(q._rel) rel=true; });
    d._st3=s3; d._st5=s5; d._rel=rel; }); }
/* το παράθυρο της μέρας από τις ώρες που είναι τώρα εντός, με τον ΙΔΙΟ κανόνα της μηχανής (AlkyonScore.window σε ώρες φωτός) */
function relWin(d){ var AS=window.AlkyonScore, w0=d._w0, td0=today(), nh0=nowHr(), hs=d.hours||[];
  var cand=AS?hs.filter(function(q){ return q.safe!==false&&!q.closed&&q.score!=null&&(d.rise==null||d.set==null||AS.daylight({rise:d.rise,set:d.set},q.hr))&&(d.date!==td0||q.hr>=nh0); }):[];
  var W1=cand.length?AS.window(hs,cand,'score'):null;
  if(W1&&W1.win&&W1.best===W1.best){ d.win=W1.win; d.best=W1.best; d.safe=true; d.why=''; return true; }
  /* καμία ώρα εντός (π.χ. άγνωστο τοπικό κύμα σε όλες): ΠΟΤΕ το παλιό παράθυρο της μηχανής πάνω σε ώρες εκτός */
  d.win=null; d.best=w0.best; d.safe=false; d.why=w0.why||'unsafe'; return false; }
/* λίμνη: καμία πύλη κύματος· μόνο η καταιγίδα των ημερών 5–7 */
function stLake(fc){ fc.days.forEach(function(d){ if(d._w0===undefined) d._w0={win:d.win,best:d.best,safe:d.safe,why:d.why}; (d.hours||[]).forEach(function(q){ q.safe=q._rel?true:q._safe0; }); if(d._dol){ d.win=null; d.best=d._w0.best; d.safe=false; d.why='closed'; } else if(d._rel) relWin(d); else { d.win=d._w0.win; d.best=d._w0.best; d.safe=d._w0.safe; d.why=d._w0.why; } }); }
B.fcMark=fcMark; B.fcStLake=stLake; B.fcStDayK=stDayK;
function stDayK(d){ return d._st5?'st5':d._st3?'stq':null; } /* όπως ο Χάρτης: μέρα με πιθανή καταιγίδα δεν παίρνει «✓», όπου κι αν πέφτει μέσα στη μέρα */
/* m-fc-wx: πιθανή καταιγίδα (code 95/96/99) με CAPE > 800 J/kg μέσα στο παράθυρο της μέρας → η μέρα δείχνει ⛔ όπως το «εκτός ορίων» (ο Δείκτης ίδιος) */
function mmF(v){ return v==null?'':String(Math.round(v*10)/10).replace('.',EN?'.':','); }
function stormRedDay(d){ var X=window.PFwx; if(!X||!d||!d.win) return false; return (d.hours||[]).some(function(q){ return q.hr>=d.win.s&&q.hr<=d.win.e+2&&X.isStorm(q)&&!q._stq&&typeof q.cape==='number'&&q.cape>X.C.capeRed; }); }
/* m-fc-wx: φύλλο «+N ακόμα» — όλες οι προειδοποιήσεις των επόμενων 24 ωρών με τη σειρά σημασίας, σε 3 ενότητες */
function wxSheet(items,prof){ var PN={boat:T('Σκάφος','Boat'),shore:T('Ακτή','Shore'),spear:T('Ψαροντούφεκο','Spearfishing'),lake:T('Λίμνη','Lake')}, body=h('div',{class:'wxsh'}), sh;
  body.append(h('p',{class:'sub',text:(PN[prof]||'')+T(' · με τη σειρά σημασίας',' · in order of importance')}));
  [['warn',T('ΠΡΟΕΙΔΟΠΟΙΗΣΕΙΣ','WARNINGS')],['cond',T('ΣΥΝΘΗΚΕΣ','CONDITIONS')],['info',T('ΠΛΗΡΟΦΟΡΙΕΣ','INFORMATION')]].forEach(function(g){ var its=items.filter(function(x){ return x.g===g[0]; }); if(!its.length) return;
    body.append(h('h4',{class:'wxg',text:g[1]})); its.forEach(function(x){ body.append(h('div',{class:'wxi lv-'+x.lv},h('span',{class:'wxic','aria-hidden':'true',text:x.ic}),h('div',null,h('b',{text:x.t}),x.d?h('p',{text:x.d}):null))); }); });
  body.append(h('button',{type:'button',class:'btn pri full',text:T('Εντάξει','OK'),onclick:function(){ sh.close(true); }}));
  sh=B.sheet({title:T('Προειδοποιήσεις · επόμενες 24 ώρες','Warnings · next 24 hours'),body:body,cls:'wxsheet'}); }
B.fcWxSheet=wxSheet;
function dayStrip(fc){
  var td=today(), sel=st.day||td, bar=h('div',{class:'dstrip',role:'tablist','aria-label':T('Ημέρες','Days')}), selEl=null; stripWatch();
  /* 1.1.2: πρώτα οι προηγούμενες μέρες (έως 7), από το ιστορικό ή από την πρόγνωση */
  var hs=hist(st.place||current()), past=[];
  for(var k=7;k>=1;k--){ var ds=addDays(td,-k), fd=allDays(fc).filter(function(x){ return x.date===ds; })[0], hr=hs[ds];
    var ph0=fcA()?pastHrs(ds,hs):null, pb0=pastBest(ph0); if(pb0) past.push({date:ds,b:pb0.sc,w:[pb0.s,pb0.e],ov:pb0.ov}); else if(ph0&&ph0.hours.some(function(x){ return x.ov; })) past.push({date:ds,b:null,w:null,ov:true}); else   /* m-fc-hours: λωρίδα και κάρτα από τα ίδια στοιχεία (το παλιό b μένει και όταν όλες οι ώρες βγήκαν εκτός ορίων) */
    if(fd) past.push({date:ds,b:fd.safe?fd.best:null,w:fd.safe&&fd.win?[fd.win.s,fd.win.e]:null,y:fd.why}); else if(hr) past.push({date:ds,b:hr.b,w:hr.w,y:hr.y}); }
  past.forEach(function(x){ var on=x.date===sel, dt=new Date(x.date+'T12:00:00'), lv=x.b!=null?lvl(x.b):'poor';
    var b=h('button',{type:'button',role:'tab','aria-selected':String(on),class:'dtile past lv-'+lv+(on?' on':''),onclick:function(){ if(st.day===x.date) return; st.nav=null; st.day=x.date; st.hour=null; swapDay(bar,x.date); }},
      h('span',{class:'dn',text:dt.toLocaleDateString(EN?'en-GB':'el-GR',{weekday:'short'}).replace('.','')}),h('span',{class:'dd',text:String(dt.getDate())}),
      x.b!=null?h('b',{class:'dsc'+(x.ov?' dim':''),title:x.ov?T('εκτός ορίων','over limits'):null,text:String(x.b)}):h('b',{class:'dsc no',text:'—'}),
      h('small',{class:'dw',text:x.ov?'⛔':x.w?B.pad(x.w[0])+'–'+B.pad((x.w[1]+1)%24):(x.y==='night'?T('νύχτα','night'):'')}));
    b._d=x.date; if(on) selEl=b; bar.append(b); });
  if(past.length){ var pb=h('button',{type:'button',class:'dpast','aria-label':T('Προηγούμενες μέρες','Previous days'),onclick:function(){ bar.classList.toggle('showpast'); pb.textContent=bar.classList.contains('showpast')?'›':'‹'; }},'‹'); if(past.some(function(x){ return x.date===sel; })) bar.classList.add('showpast'); bar.insertBefore(pb,bar.firstChild); } /* 1.8.6: οι περασμένες μέρες κρυμμένες πίσω από το «‹» */
  var todayEl=null;
  (fc.days||[]).filter(function(d){ return d.date>=td; }).forEach(function(d){ var on=d.date===sel, nb0=(!d.safe&&d.date===td&&d.why==='night')?nightBest(fc,d):null, lv=d.safe?lvl(d.best):nb0?lvl(nb0.best):d.why==='unsafe'&&dayMax(d)!=null?lvl(dayMax(d)):'poor', dt=new Date(d.date+'T12:00:00');
    var nm=d.date===td?T('Σήμερα','Today'):dt.toLocaleDateString(EN?'en-GB':'el-GR',{weekday:'short'}).replace('.','');
    var b=h('button',{type:'button',role:'tab','aria-selected':String(on),class:'dtile lv-'+lv+(on?' on':''),onclick:function(){ if(st.day===d.date) return; st.nav=null; st.day=d.date; st.hour=null; swapDay(bar,d.date); try{ window.scrollTo({top:0,behavior:'smooth'}); }catch(e){ window.scrollTo(0,0); } }},
      h('span',{class:'dn',text:nm}),h('span',{class:'dd',text:String(dt.getDate())}),h('span',{class:'dwx','aria-hidden':'true',text:wxIco(d.code)}),
      d.safe&&stormRedDay(d)?h('b',{class:'dsc no',title:T('πιθανή καταιγίδα στο παράθυρο','possible thunderstorm in the window'),text:'⛔'}):d.safe?h('b',{class:'dsc',text:String(d.best)}):(d.date===td&&d.why==='night'&&nightBest(fc,d))?h('b',{class:'dsc',title:T('απόψε','tonight'),text:String(nightBest(fc,d).best)}):d.why==='closed'?h('b',{class:'dsc no',title:d._dol?dolNm()+dolTx():T('απαγορεύεται για ερασιτέχνες','closed to recreational anglers'),text:'⛔'}):d.why==='unsafe'&&dayMax(d)!=null?h('b',{class:'dsc dim',title:shortWhy(d),text:String(dayMax(d))}):h('b',{class:'dsc no'+(d.why!=='night'&&whyVal(d)?' nov':''),title:d.why==='night'?T('χωρίς φως','no light'):shortWhy(d),text:d.why!=='night'&&whyVal(d)||'—'}),
      dayGate(fc,d),
      B.plans&&B.plans.get(d.date)?h('i',{class:'dpl',title:T('Πλάνο εξόδου','Trip plan'),text:'✓'}):null,
      h('small',{class:'dw',text:d.safe&&d.win?(fcA()?B.pad(d.win.s)+':00':B.pad(d.win.s)+'–'+B.pad((d.win.e+1)%24))+(d._st5?' ·⚡?':d._st3?' ·⚡':''):(d.why==='closed'?T('απαγορ.','closed'):d.why==='night'?(d.date===td&&nightBest(fc,d)?T('απόψε','tonight'):T('νύχτα','night')):shortWhy(d).split(' ')[0])}));
    b._d=d.date; if(on) selEl=b; if(d.date===td) todayEl=b; bar.append(b); });
  /* η λωρίδα ανοίγει στη σημερινή μέρα (οι περασμένες είναι αριστερά, με σύρσιμο) */
  var fx=selEl||todayEl; if(fx) setTimeout(function(){ try{ var r=fx.offsetLeft-bar.clientWidth/2+fx.clientWidth/2; if(r>0&&bar.scrollLeft===0) bar.scrollLeft=r; }catch(e){} },0);
  return bar;
}
/* ---------- v31z545: ημερολόγιο εποχής ανά είδος (γνώση για την Κύπρο + τα δικά σου ψάρια) ---------- */
var MN=EN?['J','F','M','A','M','J','J','A','S','O','N','D']:['Ι','Φ','Μ','Α','Μ','Ι','Ι','Α','Σ','Ο','Ν','Δ'], MNL=EN?['January','February','March','April','May','June','July','August','September','October','November','December']:['Ιανουάριος','Φεβρουάριος','Μάρτιος','Απρίλιος','Μάιος','Ιούνιος','Ιούλιος','Αύγουστος','Σεπτέμβριος','Οκτώβριος','Νοέμβριος','Δεκέμβριος'];
function seasonCard(){
  var K=(window.SPKB||[]).filter(function(k){ return Array.isArray(k.m)&&k.m.length===12&&!(B.PEST_L||[]).some(function(l){ return l===k.l; }); }), mo=new Date().getMonth(), nx=(mo+1)%12;
  var mine={}; try{ B.store.bites().forEach(function(b){ if(b.deleted||!b.date) return; var k=(b.latin||'').toLowerCase()||(b.species||'').toLowerCase(), m=+b.date.slice(5,7)-1; (mine[k]=mine[k]||new Array(12).fill(0))[m]+=(+b.cnt>1?+b.cnt:1); }); }catch(e){}
  function own(k){ return mine[(k.l||'').toLowerCase()]||mine[(k.n||'').toLowerCase()]||null; }
  var dolX=dolShut(today()), nm=function(k){ return (EN?(k.en||k.n):k.n)+(dolX&&isDol(k)?' ('+dolTx()+')':''); }; /* m-fc-dol */
  var peak=K.filter(function(k){ return k.m[mo]===3; }), up=K.filter(function(k){ return k.m[nx]>k.m[mo]; }), down=K.filter(function(k){ return k.m[nx]<k.m[mo]&&k.m[mo]===2; }); /* όσα είναι στην κορύφωση δεν μπαίνουν και στο «φεύγουν» */
  var c=h('section',{class:'card season'},h('h2',{text:T('Εποχή ειδών','Species seasons')}),h('p',{class:'sub',text:MNL[mo]+T(' · ενδεικτικά για την Ανατολική Μεσόγειο (Κύπρο, Ελλάδα), μαζί με τα δικά σου ψάρια',' · indicative for the Eastern Mediterranean (Cyprus, Greece), with your own catches')}));
  var line=function(lab,arr,cls){ if(!arr.length) return; c.append(h('p',{class:'ssl '+cls},h('b',{text:lab}),h('span',{text:arr.map(nm).join(', ')}))); };
  line('● '+T('Στην καλύτερη εποχή τους: ','In peak season: '),peak,'pk'); line('↑ '+T('Έρχονται τον ','Coming in ')+(EN?MNL[nx]:MNL[nx].replace(/ος$/,'ο').replace(/ης$/,'η'))+': ',up,'up'); line('↓ '+T('Φεύγουν: ','Leaving: '),down,'dn');
  var grid=h('div',{class:'ssg'}); grid.append(h('span'),h('div',{class:'ssm'},MN.map(function(x,i){ return h('i',{class:i===mo?'cur':'',text:x}); })));
  K.slice().sort(function(a,b){ return b.m[mo]-a.m[mo]||(b.c||0)-(a.c||0); }).forEach(function(k){ var o=own(k);
    grid.append(h('span',{class:'ssn',title:dolX&&isDol(k)?dolTx():null,text:(EN?(k.en||k.n):k.n)+(dolX&&isDol(k)?' ⛔':'')}),h('div',{class:'ssm'},k.m.map(function(v,i){ return h('i',{class:'l'+v+(i===mo?' cur':''),title:MNL[i]},o&&o[i]?h('b',{text:String(o[i])}):null); }))); });
  c.append(grid,h('p',{class:'foot',text:T('Πιο έντονο χρώμα = καλύτερη εποχή. Οι αριθμοί είναι τα δικά σου ψάρια εκείνο τον μήνα (όλα τα χρόνια).','Stronger colour = better season. Numbers are your own catches in that month (all years).')}));
  return c; }
/* ---------- v31z544: πλάνο εξόδου («Θα βγω») ---------- */
var PK='alkyon-v4-plans';
function plansAll(){ var a=ls.get(PK,[]); return Array.isArray(a)?a:[]; }
/* m-plan-today (Dinos 29/12 19:51): το today() είναι null ώσπου να φορτώσει η Πρόγνωση → η λίστα έβγαινε άδεια (καμία λήψη πριν την έξοδο, άδεια πλάνα προς τον server) και το set() πετούσε τα άλλα πλάνα.
   Τώρα η μέρα του κινητού· με φορτωμένη πρόγνωση η νωρίτερη από τις δύο, ώστε τόπος με άλλη ώρα να μη σβήνει το σημερινό. Το set() κρατά και το χθεσινό (back=1): σε τόπο με ώρα πίσω είναι ακόμη σήμερα· η λίστα δεν το δείχνει. */
function planToday(back){ var n=new Date(), d=new Date(n.getFullYear(),n.getMonth(),n.getDate()-(back||0)), p=d.getFullYear()+'-'+B.pad(d.getMonth()+1)+'-'+B.pad(d.getDate()), t=today(); return t&&t<p?t:p; }
B.plans={list:function(){ var td=planToday(); return plansAll().filter(function(x){ return x&&x.date>=td; }).slice(0,6); },
  get:function(date){ return plansAll().filter(function(x){ return x.date===date; })[0]||null; },
  pub:function(){ return B.plans.list().map(function(x){ return {date:x.date,id:x.id,name:x.name,lat:x.lat,lon:x.lon,t:x.t}; }); },
  set:function(date,p){ var td=planToday(1), a=plansAll().filter(function(x){ return x.date!==date&&x.date>=td; }); if(p) a.push(Object.assign({},p,{date:date,id:p.id||'',name:p.name||'',lat:+(+p.lat).toFixed(4),lon:+(+p.lon).toFixed(4),t:Date.now()})); /* m-plan-a: κρατά και τα πεδία του σχεδίου (ώρα, εξοπλισμός, λίστα)· στον server πάνε μόνο τα βασικά (B.plans.pub) */ a.sort(function(x,y){ return x.date<y.date?-1:1; }); ls.set(PK,a); try{ if(B.pushSync) B.pushSync(); }catch(e){} }};
var pmMemo={t:0,m:null};
function persDay(d,isToday){ try{ if(!window.PP||!B.adv||!B.adv.model) return null; if(!pmMemo.m||Date.now()-pmMemo.t>120000){ pmMemo={t:Date.now(),m:B.adv.model()}; } var m=pmMemo.m;
  if(!m||!m.ready||!m.valid||!(m.valid.gain>0.05)) return null; var nk=isToday?(st.fc&&st.fc.nowLocal?st.fc.nowLocal.slice(0,13)+':00':null):null, r=PP.day(m,d,nk); return r&&r.safe&&r.best!=null?r:null; }catch(e){ return null; } }
B.on&&B.on('store',function(k){ if(/^alkyon-(bites|trips)$/.test(k)) pmMemo.m=null; });
/* 1.9.35: δικά μας εικονίδια αντί για emoji (ίδια εμφάνιση σε κάθε κινητό) */
var IK={fish:'<path d="M3 12c2.6-3.6 6.4-5.5 10-5 2.2.3 4 1.6 5.2 3.4L21.5 8v8l-3.3-2.4C17 15.4 15.2 16.7 13 17c-3.6.5-7.4-1.4-10-5z"/><circle cx="7.6" cy="11.2" r="1" fill="currentColor" stroke="none"/>',
  wave:'<path d="M2.5 9c2.4 0 2.4-2 4.8-2s2.4 2 4.7 2 2.4-2 4.8-2 2.4 2 4.7 2"/><path d="M2.5 15c2.4 0 2.4-2 4.8-2s2.4 2 4.7 2 2.4-2 4.8-2 2.4 2 4.7 2"/>',
  rise:'<path d="M3 18h18M6.3 14.5a5.8 5.8 0 0 1 11.4 0"/><path d="M12 3v5M9.5 5.5 12 3l2.5 2.5"/>',
  set:'<path d="M3 18h18M6.3 14.5a5.8 5.8 0 0 1 11.4 0"/><path d="M12 8V3M9.5 5.5 12 8l2.5-2.5"/>',
  pin:'<path d="M12 21s-6.5-5.8-6.5-11A6.5 6.5 0 0 1 18.5 10c0 5.2-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.4"/>',
  map:'<path d="M9 4L3.5 6v14L9 18l6 2 5.5-2V4L15 6 9 4z"/><path d="M9 4v14M15 6v14"/>'};
function ik(n,cls){ return h('i',{class:'ik'+(cls?' '+cls:''),'aria-hidden':'true',html:'<svg viewBox="0 0 24 24">'+IK[n]+'</svg>'}); }
/* 1.9.44: πότε είναι η επόμενη νέα σελήνη (και πανσέληνος) */
function nmTxt(ms){ var d=new Date(ms), td=today(), ds=d.getFullYear()+'-'+B.pad(d.getMonth()+1)+'-'+B.pad(d.getDate()), days=Math.round((new Date(ds+'T12:00:00')-new Date(td+'T12:00:00'))/864e5);
  return days<=1?B.dayName(ds,td).toLowerCase()+' '+B.pad(d.getHours())+':'+B.pad(d.getMinutes()):d.toLocaleDateString(EN?'en-GB':'el-GR',{weekday:'short',day:'numeric',month:'short'})+' ('+T('σε ','in ')+days+T(' μέρες',' days')+')'; }
/* 1.9.47: καλαμάρι: το καλύτερο βράδυ της πρόγνωσης (κοντά στη νέα σελήνη όταν πέφτει μέσα), ίδιος κανόνας με την ειδοποίηση */
function sqBest(fc){ try{ var sc=spCfg(), mi=sc&&PF.moonInfo?PF.moonInfo(sc):null; if(!mi||mi.k!=='new'||!PF.squidEves||!fc||!fc.days) return null;
  /* m-fc-fix3 A4: μόνο για καλαμάρι (πριν έβγαινε για κάθε είδος με moonInfo «new», π.χ. Ροφός, με το σκορ εκείνου) */ if(!/loligo|sepioteuthis|καλαμ[άα]ρ|squid/i.test((sc.n||'')+' '+(sc.l||'')+' '+(sc.e||''))) return null;
  var nm=PF.nextMoon(Date.now()-3.5*864e5), now=fc.nowLocal?fc.nowLocal.slice(0,13)+':00':null, td=fc.nowLocal?fc.nowLocal.slice(0,10):'';
  var p0=st.place||current(), so={now:now,lat:p0&&p0.lat,lon:p0&&p0.lon,tz:fc.tz};
  var a=PF.squidEves(fc.days,nm&&nm.nw,so), near=a.length>0; if(!near) a=PF.squidEves(fc.days,null,so);
  var sl=function(g){ return B.dayName(g.date,td)+' '+B.pad(g.hr)+':00'; };
  if(!a.length) return h('p',{class:'sqb'},h('b',{text:T('Καλαμάρι: ','Squid: ')}),T('κανένα βράδυ με λίγο άνεμο και ήρεμη θάλασσα στην πρόγνωση.','no evening with light wind and a calm sea in the forecast.'));
  var b=a[0];
  return h('p',{class:'sqb'},h('b',{text:T('Καλύτερο βράδυ για καλαμάρι: ','Best evening for squid: ')}),
    sl(b)+'–'+B.pad((b.hr+1)%24)+':00 · '+T('βαθμός ','score ')+b.score+(near?T(' · κοντά στη νέα σελήνη',' · near the new moon'):'')+(b.dark&&PF.darkTxt?' · '+PF.darkTxt(b.dark,EN):'')+(a.length>1?' · '+T('επίσης ','also ')+a.slice(1,3).map(sl).join(', '):''));
  }catch(e){ return null; } }
/* m-fc-fix #3: επόμενη πανσέληνος ΚΑΙ επόμενη νέα σελήνη, με λέξη (πριν μόνο «○ Πέμ 7 Ιαν» που έμοιαζε με πανσέληνο, κολλημένο στο επόμενο) */
function nmSpan(){ if(!PF.nextMoon) return null; var r=PF.nextMoon(Date.now()); if(!r||(!r.nw&&!r.full)) return null; /* m-fc-fix3 B4: η ίδια εικόνα σελήνης με τη λίστα ημερών (το 🌕 έβγαινε μαύρο κύκλος στο σκούρο θέμα) */
  var one=function(ms,f,lab){ return ms?h('span',{class:'nmx',title:lab+' '+nmTxt(ms)},h('span',{class:'nmxi',html:moonImg(f)}),h('span',{text:'\u00a0'+lab+' '+nmTxt(ms).replace(/\s*\(.*\)$/,'')})):null; };
  var a=[one(r.full,0.5,T('πανσέληνος','full moon')),one(r.nw,0,T('νέα σελήνη','new moon'))].filter(Boolean); if(r.full&&r.nw&&r.nw<r.full) a.reverse(); return h('span',{class:'nmxs'},a); }
function planBtn(d){
  var pl=B.plans.get(d.date), p=st.place||current();
  var b=h('button',{type:'button',class:'planbtn'+(pl?' on':''),onclick:function(){
    if(B.plans.get(d.date)){ B.plans.set(d.date,null); B.toast(T('Το πλάνο ακυρώθηκε.','Plan cancelled.')); draw(); return; }
    if(p.lat==null){ B.toast(T('Διάλεξε πρώτα τοποθεσία.','Pick a place first.')); return; }
    B.plans.set(d.date,{id:p.id,name:p.gps?T('Η θέση μου','My location'):p.name,lat:p.lat,lon:p.lon});
    var n=ls.get('alkyon-notify',{})||{};
    if(!n.on) B.toast(T('Αποθηκεύτηκε. Για υπενθυμίσεις άνοιξε τις ειδοποιήσεις.','Saved. Turn on alerts to get reminders.'),6000,{label:T('Άνοιγμα','Open'),fn:function(){ location.hash='#alerts'; }});
    else B.toast(T('Θα σου θυμίσει το προηγούμενο βράδυ και ~1 ώρα πριν από την καλύτερη ώρα. Αν χαλάσει ο καιρός, θα σε ειδοποιήσει.','You will get a reminder the evening before and ~1 hour before the best time. If the weather turns, you will be told.'),6000);
    draw(); }},
    /* 1.9.17: δικό μας εικονίδιο με την πραγματική ημερομηνία (το emoji 📅 έδειχνε «JUL 17» στα Samsung) */
    pl?h('span',{class:'pli',text:'✓'}):h('span',{class:'pli cal','aria-hidden':'true'},h('i',{text:new Date(d.date+'T12:00:00').toLocaleDateString(EN?'en-GB':'el-GR',{month:'short'}).replace('.','')}),h('b',{text:String(+d.date.slice(8,10))})),h('span',null,h('b',{text:pl?T('Θα βγεις αυτή τη μέρα','You are going out this day'):T('Θα βγω αυτή τη μέρα','I’ll go out this day')}),h('small',{text:pl?(pl.name?pl.name+' · ':'')+T('πάτα για ακύρωση','tap to cancel'):T('Υπενθύμιση το βράδυ πριν και πριν την καλύτερη ώρα','Reminder the evening before and before the best time')})));
  return b; }
/* «Πού να πάω»: οι καλύτερες ευκαιρίες στα σημεία σου τις επόμενες μέρες */
function whereGo(){ if(!B.oppsCard){ location.hash='#map'; return; }
  var pl=st.place||current();
  var body=h('div',null,
    /* 1.2.2: αναζήτηση στη θάλασσα γύρω σου, από όλα τα δεδομένα */
    B.bestSpots?h('button',{class:'btn pri',type:'button',text:'🎯 '+T('Βρες τα καλύτερα σημεία γύρω μου','Find the best spots around me'),onclick:function(){ sh.close(); B.bestSpots.go(pl&&pl.lat!=null?+pl.lat:null,pl&&pl.lon!=null?+pl.lon:null); }}):null,
    B.bestSpots?h('p',{class:'sub',text:T('Καιρός και κύμα, τροφή (χλωροφύλλη), θερμοκρασία και μέτωπα, ρεύμα, βυθός και τα ψάρια σου, μέσα στα όρια ασφαλείας σου.','Weather and waves, food (chlorophyll), temperature and fronts, current, seabed and your catches, within your safety limits.')}):null,
    window.AlkyonExposure&&FP()!=='lake'?h('button',{class:'btn',type:'button',onclick:function(){ sh.close(); calmNow(pl); }},ik('wave'),T('Πού είναι ήρεμα τώρα','Where is it calm now')):null,
    h('p',{class:'sub',text:T('Τα σημεία σου με τον καλύτερο βαθμό, μόνο ώρες μέσα στα όρια ασφαλείας. Πάτα ένα για να το δεις στον χάρτη.','Your spots with the best score, only hours within your safety limits. Tap one to see it on the map.')}),B.oppsCard(6));
  var sh=B.sheet({title:T('Πού να πάω','Where to go'),body:body});
  body.addEventListener('click',function(e){ if(e.target.closest&&e.target.closest('.opr')&&sh&&sh.close) sh.close(); }); }
/* 1.9.34: «Πού είναι ήρεμα τώρα»: για τα γνωστά μέρη της Κύπρου και τα σημεία σου, εκτίμηση κύματος εδώ τώρα
   (άνεμος + έκθεση ακτής + swell, ίδιος υπολογισμός με την «Έκθεση ακτής»), ταξινομημένα από το πιο ήρεμο. */
var calmMem=null;
/* m-coastwave-2: πλακίδια ακτής για τα μέρη της λίστας (όσα λείπουν δεν μπλοκάρουν: η εκτίμηση μένει όπως πριν) */
function calmTiles(P){ var SC=window.AlkyonSeaCore, ks={}; if(!SC||!SC.loadTile) return Promise.resolve(null);
  P.forEach(function(p){ var k=SC.tkey(Math.floor(p.lat),Math.floor(p.lon)); if(SC.hasTile(k)) ks[k]=1; });
  return Promise.all(Object.keys(ks).map(function(k){ return SC.loadTile(k); })).catch(function(){ return null; }); }
function calmNow(pl){
  var g0=pl&&pl.lat!=null?pl:(B.lastPos&&B.lastPos()); if(g0&&B.region&&B.region(g0.lat,g0.lon)==='gr'&&!window.ALKYON_GR_PLACES&&B.loadScripts&&!calmNow.w){ calmNow.w=1; B.loadScripts(['../gr-places.js']).catch(function(){}).then(function(){ calmNow.w=0; calmNow(pl); }); return; }
  var X=window.AlkyonExposure, list=h('div',{class:'calml'},h('div',{class:'sk',style:{height:'180px'}})), sh=B.sheet({title:T('Πού είναι ήρεμα τώρα','Where is it calm now'),body:h('div',null,
    h('p',{class:'sub',text:T('Εκτίμηση κύματος αυτή την ώρα από τον άνεμο, την ακτή και το swell. Πρώτα τα πιο ήρεμα. Πάτα ένα για πρόγνωση εκεί.','Wave estimate for this hour from wind, coast and swell. Calmest first. Tap one for the forecast there.')}),list,
    h('p',{class:'foot',text:T('Ενδεικτικό, όχι μέτρηση. Δεν βλέπει βουνά και κύμα που στρίβει γύρω από κάβους. Η απόφαση είναι πάντα δική σου.','Indicative, not a measurement. It does not see mountains or waves bending around capes. The decision is always yours.')}))});
  /* 1.11.0: στην Ελλάδα τα κοντινότερα γνωστά μέρη (έως ~60 km, χωριά/λιμάνια/πόλεις), στην Κύπρο η λίστα της Κύπρου· και τα σημεία σου κοντά */
  var c0=pl&&pl.lat!=null?pl:(B.lastPos&&B.lastPos())||null, reg=c0&&B.region?B.region(c0.lat,c0.lon):'cy', P;
  if(reg==='gr'){ P=grList().filter(function(c){ return c[4]>=2&&Math.abs(c[2]-c0.lat)<0.6&&Math.abs(c[3]-c0.lon)<0.75; }).map(function(c){ return {name:EN&&c[1]?c[1]:c[0],lat:c[2],lon:c[3],d:kmTo([c0.lat,c0.lon],[c[2],c[3]])}; }).filter(function(x){ return x.d<=60; })
      .sort(function(a,b){ return a.d-b.d; }); var seen=[]; P=P.filter(function(x){ if(seen.some(function(q){ return kmTo([q.lat,q.lon],[x.lat,x.lon])<3; })) return false; seen.push(x); return true; }).slice(0,30); }
  else P=CYP.map(function(c){ return {name:EN?CYPE[c[0]]||c[0]:c[0],lat:c[1],lon:c[2]}; });
  try{ B.store.raw('spots').forEach(function(x){ if(x&&!x.deleted&&typeof x.lat==='number'&&x.name&&(reg==='gr'?c0&&kmTo([c0.lat,c0.lon],[x.lat,x.lon])<=60:(x.lat>34.4&&x.lat<35.8&&x.lon>32.1&&x.lon<34.7))) P.push({name:x.name,lat:x.lat,lon:x.lon,mine:true}); }); }catch(e){}
  P=P.slice(0,45);
  var hr=new Date().toISOString().slice(0,13), q=function(k){ return 'latitude='+P.map(function(p){ return (+p.lat).toFixed(3); }).join(',')+'&longitude='+P.map(function(p){ return (+p.lon).toFixed(3); }).join(','); };
  var get=function(u){ return fetch(u).then(function(r){ if(!r.ok) throw new Error('HTTP '+r.status); return r.json(); }).then(function(j){ return Array.isArray(j)?j:[j]; }); };
  var pr=calmMem&&calmMem.hr===hr&&calmMem.n===P.length?calmMem.pr:(calmMem={hr:hr,n:P.length,pr:Promise.all([
    get('https://api.open-meteo.com/v1/forecast?'+q()+'&hourly=wind_speed_10m,wind_direction_10m,wind_gusts_10m&wind_speed_unit=kn&forecast_days=1&timezone=GMT'),
    get('https://marine-api.open-meteo.com/v1/marine?'+q()+'&hourly=wave_height,swell_wave_height,swell_wave_direction,swell_wave_period,wave_period,wave_direction,wind_wave_height,wind_wave_direction,wind_wave_period&forecast_days=1&timezone=GMT'),
    calmTiles(P)])}).pr;
  pr.then(function(r){ var W=r[0], M=r[1], names=X.names(), rows=[], SC=window.AlkyonSeaCore;
    P.forEach(function(p,i){ var w=W[i]&&W[i].hourly, m=M[i]&&M[i].hourly; if(!w||!w.time) return; var ix=w.time.indexOf(hr+':00'); if(ix<0) return;
      var mi=m&&m.time?m.time.indexOf(hr+':00'):-1, mm=mi>=0?{wh:m.wave_height[mi],sh:m.swell_wave_height[mi],sd:m.swell_wave_direction[mi]}:null;
      var ex=X.computeCached(p.lat,p.lon); if(!ex) return; var E=X.estimate(ex,w.wind_speed_10m[ix],w.wind_direction_10m[ix],mm);
      /* m-coastwave-2: το «ήρεμα» δεν πέφτει κάτω από το κύμα του μοντέλου στο σημείο (ίδια συνάρτηση με Πρόγνωση / Χάρτη)· χωρίς πλακίδιο ή πεδία: όπως πριν */
      var cl=SC&&SC.nearCell&&mm?SC.nearCell(p.lat,p.lon,2):null, g=function(k){ return m[k]?m[k][mi]:null; }, nr=cl?SC.modelNear(cl,{open:mm.wh,per:g('wave_period'),wvDir:g('wave_direction'),wwH:g('wind_wave_height'),wwDir:g('wind_wave_direction'),wwPer:g('wind_wave_period'),swH:mm.sh,swDir:mm.sd,swPer:g('swell_wave_period')}):null;
      if(nr!=null&&nr>E.tot) E=Object.assign({},E,{tot:nr,byModel:true});
      rows.push({p:p,E:E,wind:w.wind_speed_10m[ix],dir:w.wind_direction_10m[ix],gust:w.wind_gusts_10m[ix],km:pl&&pl.lat!=null?kmTo([pl.lat,pl.lon],[p.lat,p.lon]):null}); });
    if(!rows.length){ list.replaceChildren(h('p',{class:'sub',text:T('Δεν βρέθηκαν δεδομένα αυτή τη στιγμή. Δοκίμασε ξανά σε λίγο.','No data right now. Try again shortly.')})); return; }
    rows.sort(function(a,b){ return a.E.tot-b.E.tot; });
    var fm=function(v){ var x=Math.max(0.1,Math.round(v*10)/10); return EN?x.toFixed(1):x.toFixed(1).replace('.',','); };
    list.replaceChildren.apply(list,rows.map(function(r){ var t=r.E.tot, lv=t<0.3?['g',T('Ήρεμα','Calm')]:t<0.6?['y',T('Λίγο κύμα','Small waves')]:t<1.1?['o',T('Κύμα','Waves')]:['r',T('Ψηλό κύμα','High waves')];
      var why=r.E.wl===0?T('ο άνεμος έρχεται από τη στεριά','wind off the land'):r.E.wl===1?T('λίγη ανοιχτή θάλασσα προς τον άνεμο','little sea upwind'):T('ανοιχτό στον άνεμο','open to the wind');
      if(r.E.hsw>r.E.hw*1.2&&r.E.si>=0) why=T('κυρίως swell από ','mostly swell from ')+names[r.E.si];
      if(r.E.byModel) why=T('από το κύμα ανοιχτά','from the offshore waves');
      return h('button',{type:'button',class:'calmr',onclick:function(){ sh.close(); addPlace(r.p.name,r.p.lat,r.p.lon); }},
        h('span',{class:'exwc '+lv[0],text:t*1.25<0.2?'<'+fm(0.2)+' m':fm(t*0.75)+'–'+fm(t*1.25)+' m'}),
        h('span',{class:'cm'},h('b',{text:(r.p.mine?'⭐ ':'')+r.p.name}),h('small',{text:lv[1]+' · '+why+' · '+U.wind(r.wind)+' '+dirTxt(r.dir)+(r.km!=null?' · '+Math.round(r.km)+' km':'')}))); })); })
  .catch(function(){ calmMem=null; list.replaceChildren(h('p',{class:'sub',text:T('Δεν φορτώθηκαν τα δεδομένα. Έλεγξε τη σύνδεση.','Could not load the data. Check your connection.')})); });
}
/* 1.9.32: η θάλασσα στις ώρες του τσιμπήματος (ή του καλύτερου παραθύρου): [κλάση, τίτλος, λεπτομέρεια] */
/* forecast-simple (5/12/2026): προαιρετικά οι ώρες που δείχνει η κάρτα (ίδιο παράθυρο με τον αριθμό δίπλα), όχι πάντα το biteWin */
function seaState(d,hs0){
  var w=d.biteWin||d.win, hs=hs0&&hs0.length?hs0:(w?(d.hours||[]).filter(function(q){ return q.hr>=w.s&&q.hr<=w.e; }):focusHours(d)); if(!hs.length) hs=d.hours||[];
  var mx=function(k){ var a=hs.map(function(q){ return q[k]; }).filter(function(v){ return typeof v==='number'; }); return a.length?Math.max.apply(null,a):null; };
  var wv=mxW(hs), wd=mx('wind'), gs=mx('gust'), L=LIM(), lake=FP()==='lake', uns=hs.some(function(q){ return q.safe===false; });
  var det=[wd!=null?U.wind(wd)+(gs!=null&&gs-wd>=6?T(', ριπές ',', gusts ')+U.wind(gs):''):null,(!lake&&wv!=null)?U.wave(wv):null].filter(Boolean).join(' · ');
  if(uns) return ['bad',T('Επικίνδυνο','Over limits') /* 29/11 (Dinos): «Εκτός ορίων» κοβόταν σε «Εκτός ορ…» στα 360 px */,det+(!lake&&wv!=null&&wv>Math.min(1,L.wave||1)&&!(wd!=null&&wd>L.wind)?T(' · ψάξε απάνεμο κόλπο',' · find a sheltered bay'):'')];
  if(!lake&&wv!=null&&wv>Math.min(1,L.wave||1)) return ['mid',T('Ψηλό κύμα','High waves'),det+T(' · ψάξε απάνεμο',' · find shelter')];
  if((wd!=null&&wd>12)||(!lake&&wv!=null&&wv>1.25)) return ['mid',T('Μέτρια','Moderate'),det]; /* m-fc-fix #4: μέτρια θάλασσα από 1,25 m (WMO), όχι 0,6 */
  return ['good',T('Καλή','Good'),det];
}
/* 1.10.1: βαθμός για απόψε: η καλύτερη ασφαλής ώρα από τώρα ως την ανατολή (και το παράθυρό της), για όσους ψαρεύουν νύχτα */
/* 1.10.6: οι ώρες της νύχτας (από τώρα ως την ανατολή· αν υπάρχει καλύτερη ώρα απόψε, μόνο εκείνες), για το «Γιατί αυτός ο βαθμός» τη νύχτα */
function nightHours(fc,d){ var nh=nowHr(), nx=(fc.days||[]).filter(function(x){ return x.date>d.date; })[0], rh=nx&&nx.rise!=null?Math.floor(nx.rise/60):6;
  var hs=(d.hours||[]).filter(function(q){ return q.hr>=nh; }).concat(nx?(nx.hours||[]).filter(function(q){ return q.hr<rh; }):[]), nb=nightBest(fc,d);
  if(nb){ var a=-1,b=-1; hs.forEach(function(q,i){ if(a<0&&q.hr===nb.s) a=i; if(a>=0&&b<0&&q.hr===nb.e) b=i; }); if(a>=0&&b>=a) return hs.slice(a,b+1); }
  return hs; }
function nightBest(fc,d){
  var nh=nowHr(), nx=(fc.days||[]).filter(function(x){ return x.date>d.date; })[0], rh=nx&&nx.rise!=null?Math.floor(nx.rise/60):6;
  var hs=(d.hours||[]).filter(function(q){ return q.hr>=nh; }).concat(nx?(nx.hours||[]).filter(function(q){ return q.hr<rh; }):[]).filter(function(q){ return q.safe!==false&&q.score!=null; });
  if(!hs.length) return null;
  var best=Math.round(Math.max.apply(null,hs.map(function(q){ return q.score; }))), i0=-1, i1=-1, run=-1;
  hs.forEach(function(q,i){ if(Math.round(q.score)>=best-6){ if(run<0) run=i; if(i0<0||i-run>i1-i0){ i0=run; i1=i; } } else run=-1; });
  return {best:best,s:hs[i0].hr,e:hs[i1].hr};
}
/* 1.9.99: απόψε (σήμερα μετά τη δύση): η θάλασσα από τώρα ως την ανατολή, γιατί κάποιος μπορεί να ψαρεύει και τη νύχτα */
function tonight(fc,d,nh){
  var nx=(fc.days||[]).filter(function(x){ return x.date>d.date; })[0], rh=nx&&nx.rise!=null?Math.floor(nx.rise/60):6;
  var hs=(d.hours||[]).filter(function(q){ return q.hr>=nh; }).concat(nx?(nx.hours||[]).filter(function(q){ return q.hr<rh; }):[]);
  if(!hs.length) return null;
  var mx=function(k){ var a=hs.map(function(q){ return q[k]; }).filter(function(v){ return typeof v==='number'; }); return a.length?Math.max.apply(null,a):null; };
  var wd=mx('wind'), wv=mxW(hs), gs=mx('gust'), L=LIM(), lake=FP()==='lake', bad=hs.filter(function(q){ return q.safe===false; })[0];
  var det=[wd!=null?T('άνεμος έως ','wind up to ')+U.wind(wd)+(gs!=null&&gs-wd>=6?T(', ριπές ',', gusts ')+U.wind(gs):''):null,(!lake&&wv!=null)?T('κύμα έως ','waves up to ')+U.wave(wv):null].filter(Boolean).join(' · ');
  var until=T('ως τις ','until ')+B.pad(rh)+':00';
  if(bad) return ['poor',T('Απόψε: εκτός ορίων','Tonight: over limits'),T('από τις ','from ')+B.pad(bad.hr)+':00 · '+(overWhy(bad)||det)];
  if(!lake&&wv!=null&&wv>1.25) return ['fair',T('Απόψε: ','Tonight: ')+seaWord(wv),det+' · '+until]; /* m-fc-fix #4: λέξη WMO */
  if(wd!=null&&wd>12) return ['fair',T('Απόψε: δυνατός άνεμος','Tonight: strong wind'),det+' · '+until];
  return ['good',T('Απόψε: ','Tonight: ')+(lake?T('καλές συνθήκες','good conditions'):seaWord(wv==null?0.3:wv)),det+' · '+until];
}
/* ---------- forecast-simple (Dinos 5/12/2026, εκδοχή A των mockups ChatGPT) ----------
   Πάνω: πότε (κύκλος δείκτη + παράθυρο), πόσο καλά (Δείκτης · Καλή/Μέτρια/Κακή), θάλασσα με την ώρα που ισχύει (πάντα ορατή), κουμπιά, γραμμή «Τώρα».
   Από κάτω «Περισσότερα»: ό,τι έδειχνε πριν η σελίδα, με την ίδια σειρά. Δεν αλλάζει κανένας υπολογισμός. Ρύθμιση: Προφίλ › Ρυθμίσεις › Πρόγνωση. */
function fcFull(){ return ls.get('alkyon-v4-fcfull',false)===true; }
function lvWord(l){ return l==='good'?T('Καλή','Good'):l==='fair'?T('Μέτρια','Fair'):T('Κακή','Poor'); }
function winHours(day,w){ return w&&day?(day.hours||[]).filter(function(q){ return q.hr>=w.s&&q.hr<=w.e; }):null; }
function seaRow(o){
  var d=o.d, td=o.td, lake=FP()==='lake', hs=null, wtxt='', sday=d;
  if(o.pday&&o.pday.win){ sday=o.pday; hs=winHours(o.pday,o.pday.win); wtxt=(o.pday.date!==d.date||!o.isToday?B.dayName(o.pday.date,td)+' ':'')+win(o.pday); }
  else if(o.nbt){ hs=nightHours(o.fc,d); wtxt=T('απόψε ','tonight ')+B.pad(o.nbt.s)+':00–'+B.pad((o.nbt.e+1)%24)+':00'; }
  var sx=hs&&hs.length?seaState(sday,hs):null, warn='';
  if(o.tn&&o.tn[0]==='poor') warn=T('Απόψε εκτός ορίων ','Tonight over your limits ')+o.tn[2];
  else { var wz=worsens(d); if(wz) warn=wz;
    else if(!d.safe&&d.why!=='night'){ var uw=unsafeWhy(d); warn=(o.isToday?T('Σήμερα εκτός ορίων','Today over your limits'):T('Εκτός ορίων','Over your limits'))+(uw?': '+uw:''); } }
  if(!warn&&!sx) return null;
  var lab=lake?T('Συνθήκες','Conditions'):T('Θάλασσα','Sea'), cls=warn?'bad':sx[0];
  var main=warn?warn.charAt(0).toUpperCase()+warn.slice(1):lab+': '+sx[1]+(sx[2]?' · '+sx[2]:'');
  var sub=warn?(sx?T('Στο παράθυρο ','In the window ')+wtxt+': '+sx[1].toLowerCase()+(sx[2]?' · '+sx[2]:''):''):(wtxt?T('στο παράθυρο ','in the window ')+wtxt:'');
  return h('div',{class:'searow sea-'+cls,role:warn?'alert':null},h('i',{class:'sri','aria-hidden':'true',html:warn?'<svg viewBox="0 0 24 24"><path d="M12 3l10 18H2zM12 10v5M12 18h.01"/></svg>':'<svg viewBox="0 0 24 24"><path d="M2 15c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 5 2M2 19c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 5 2"/></svg>'}),
    h('span',null,h('b',{text:main}),sub?h('small',{text:sub}):null)); }
function simpleConf(o){ try{ if(!window.PF||!PF.scoreHour||!PF.sunMoon) return null;
  var day=o.pday||(o.nbt?o.d:null), w=o.pday?o.pday.win:(o.nbt?{s:o.nbt.s,e:o.nbt.e}:null); if(!day||!w||!day.hours) return null;
  var pk=null; day.hours.forEach(function(q){ var inW=o.pday?(q.hr>=w.s&&q.hr<=w.e):q.hr>=w.s;   /* απόψε: μόνο οι ώρες της ίδιας μέρας (μετά τα μεσάνυχτα είναι η επόμενη) */ if(inW&&q.score!=null&&(!pk||q.score>pk.score)) pk=q; });
  /* fixes-1206b (1.14.171, Dinos 21:36: στο iPhone έλειπε η «Βεβαιότητα»): αν δεν βρεθεί ώρα μέσα στο παράθυρο, η καλύτερη ώρα της μέρας */
  if(!pk) day.hours.forEach(function(q){ if(q.score!=null&&(!pk||q.score>pk.score)) pk=q; }); if(!pk) return null;
  var pl=st.place||current(); if(!pl||pl.lat==null) return null; var fc=o.fc||{}, ds=(fc.days||[]).map(function(x){ return x.date; }), off=Math.max(0,ds.indexOf(day.date)-Math.max(0,ds.indexOf(o.td)));
  var sm=PF.sunMoon(day.date,+pl.lat,+pl.lon,fc.tz!=null?fc.tz:-new Date().getTimezoneOffset()), e=PF.scoreHour(sm,pk,{dayOffset:off,unc:day.unc,prof:FP(),sp:spPF()}), lv=e&&e.confidence&&e.confidence.level;
  var LV={high:T('Υψηλή','High'),medium:T('Μέτρια','Medium'),low:T('Χαμηλή','Low')}; if(!LV[lv]) return null;
  var why=[]; if(day.unc&&day.unc.bad) why.push(T('τα μοντέλα διαφωνούν για τον άνεμο','the models disagree about the wind')); if(off>=1) why.push(off===1?T('αύριο','tomorrow'):T('σε '+off+' μέρες','in '+off+' days'));
  return {lv:lv,txt:LV[lv],why:T('Βεβαιότητα της πρόγνωσης','Forecast confidence')+(why.length?': '+why.join(', '):'')}; }catch(e){ try{ window.AlkyonErr&&AlkyonErr.report('fcconf',{src:'forecast-view.js',stack:String(e&&e.stack||e).slice(0,600)}); }catch(x){} return null; } }   /* fixes-1206b: το σφάλμα γράφεται στο errlog (πριν χανόταν σιωπηλά) */
function simpleWhy(o){ try{ if(!window.PF||!PF.explainHour||!PF.sunMoon) return null; var day=o.pday||(o.d.safe?o.d:null), w=day&&day.win; if(!day||!w||!day.hours) return null;
  var pk=null; day.hours.forEach(function(q){ if(q.hr>=w.s&&q.hr<=w.e&&q.score!=null&&(!pk||q.score>pk.score)) pk=q; }); if(!pk) return null;
  if(day.date===o.td&&pk.hr<nowHr()) return null;   /* όχι για ώρα που πέρασε (ίδιος κανόνας με την Αρχική) */
  var pl=st.place||current(); if(!pl||pl.lat==null) return null; var fc=o.fc||{};
  var sm=PF.sunMoon(day.date,+pl.lat,+pl.lon,fc.tz!=null?fc.tz:-new Date().getTimezoneOffset()), ex=PF.explainHour(sm,pkPF(pk),spPF());
  var LB={pt:T('πίεση','pressure'),wind:T('άνεμος','wind'),wave:T('κύμα','waves'),sky:T('ουρανός','sky'),water:T('νερό','water'),time:T('ώρα & σελήνη','time & moon'),learn:T('ευρήματα','findings')};
  var pp=(ex&&ex.parts||[]).filter(function(x){ return LB[x.k]&&Math.abs(x.d)>=2; }).slice(0,3); if(!pp.length) return null;
  return h('p',{class:'fcwhy'},h('i',{text:T('Γιατί: ','Why: ')}),pp.map(function(x,i){ return h('span',{class:x.d>0?'up':'dn',text:(i?' · ':'')+(x.d>0?'▲ ':'▼ ')+LB[x.k]}); })); }catch(e){ return null; } }
function simplify(page,hero,k0,o){
  var keep=['htop','next','hunc'], nwa=null, mh=h('section',{class:'hero hero2 hmore'});
  [].slice.call(hero.children).forEach(function(el){ if(el.classList.contains('nwa')){ nwa=el; return; } if(keep.some(function(c){ return el.classList.contains(c); })) return; mh.append(el); });
  /* «Πόσο καλά»: μία λέξη κάτω από το παράθυρο (ίδια όρια με τα χρώματα: 70 / 50) */
  var tx=hero.querySelector('.htx'); if(tx&&o.psc!=null) tx.append(h('span',{class:'hlvw lv-'+o.plv,title:T('Δείκτης: τσίμπημα και θάλασσα μαζί','Index: bite and sea together')},T('Δείκτης · ','Index · '),h('b',{text:lvWord(o.plv)})));
  /* fc-conf (1.14.148, §8, Dinos 6/12 07:19): δίπλα στον Δείκτη και η βεβαιότητα (Χαμηλή / Μέτρια / Υψηλή), από τον ΙΔΙΟ πυρήνα (score-core confidence,
     όπως στην Αρχική): πληρότητα δεδομένων, πόσες μέρες μπροστά, διαφωνία μοντέλων. Στην ώρα με τον μεγαλύτερο Δείκτη του παραθύρου που φαίνεται. */
  if(tx&&o.psc!=null){ var cf=simpleConf(o), lw=tx.querySelector('.hlvw'); if(cf&&lw){ var rw=h('div',{class:'hlvrow'}); lw.replaceWith(rw); rw.append(lw,h('span',{class:'hconf cf-'+cf.lv,title:cf.why},T('Βεβαιότητα · ','Confidence · '),h('b',{text:cf.txt}))); } }
  /* phase-i-fc 1.14.199 (Φάση I, §35 «Τι σημαίνει»): το «Γιατί» φαίνεται χωρίς πάτημα, όπως στην Αρχική (ίδιος κανόνας: PF.explainHour στην ώρα με τον
     μεγαλύτερο Δείκτη του παραθύρου, οι 3 μεγαλύτεροι παράγοντες ≥ 2, μόνο ▲/▼). Η πλήρης ανάλυση «Γιατί … στις …;» μένει στα «Περισσότερα». */
  var wl=simpleWhy(o);
  /* §35 «Τι να κάνω»: σε άλλη μέρα (όχι σήμερα) δεν υπήρχε καμία ενέργεια πάνω· το υπάρχον «Θα βγω αυτή τη μέρα» έρχεται εδώ (στα «Περισσότερα» μόνο για σήμερα) */
  var pb=!o.isToday&&o.d.date>=o.td?mh.querySelector('.planbtn'):null;
  /* §35 «Επόμενη κίνηση»: «Επόμενη καλή μέρα» και για άλλη μέρα που δεν αξίζει (πριν μόνο για σήμερα) */
  var nx2=null; if(!o.isToday&&!hero.querySelector('.next')&&(!o.d.safe||o.d.best<50)){ var nd=(o.fc.days||[]).filter(function(x){ return x.date>o.d.date&&x.safe&&x.best>=60; })[0];
    if(nd) nx2=h('button',{class:'next',type:'button',onclick:function(){ st.view='today'; st.day=nd.date; st.hour=null; draw(); }},h('span',{text:T('Επόμενη καλή μέρα','Next good day')}),h('b',{text:B.dayName(nd.date,o.td)+', '+win(nd)}),h('i',{class:'sc',text:String(nd.best)})); }
  /* οι ετικέτες Δείκτης/Βεβαιότητα σε μία σειρά σε όλο το πλάτος, κάτω από τον κύκλο (στη στενή στήλη έπιαναν δύο σειρές πάνω από την ώρα) */
  var lvr=tx&&tx.querySelector('.hlvrow,.hlvw');
  [lvr,wl,seaRow(o),hero.querySelector('.next')||nx2,hero.querySelector('.hunc'),pb,nwa,o.nowLn].forEach(function(e){ if(e) hero.append(e); });
  if(o.tn&&o.tn[0]==='poor'){ var hsc=mh.querySelector('.hsec'); if(hsc) hsc.remove(); } /* το «Απόψε εκτός ορίων» το λέει ήδη η γραμμή θάλασσας */
  var hs=mh.querySelector('.hsplit'); if(hs) hs.after(h('p',{class:'hbexp',text:T('Τσίμπημα: μόνο τα ψάρια (φως, σελήνη, πίεση, νερό), χωρίς άνεμο και κύμα. Ο Δείκτης τα μετρά όλα μαζί.','Bite: fish factors only (light, moon, pressure, water), without wind and waves. The Index counts everything together.')}));
  var rest=[].slice.call(page.children,k0+1), O=ls.get('alkyon-v4-fcopen',{})||{};
  var det=h('details',{class:'fcmore'}); if(O.more) det.open=true;
  det.append(h('summary',null,h('span',{class:'fdt'},h('b',{text:T('Περισσότερα','More details')}),h('small',{text:T('τσίμπημα, ανά ώρα, ήλιος και σελήνη, συνθήκες','bite, by hour, sun and moon, conditions')})),h('i',{class:'fdo','aria-hidden':'true'})));
  if(mh.children.length) det.append(mh); rest.forEach(function(el){ det.append(el); });
  det.addEventListener('toggle',function(){ var q=ls.get('alkyon-v4-fcopen',{})||{}; if(det.open) q.more=1; else delete q.more; ls.set('alkyon-v4-fcopen',q); });
  hero.after(det); }
/* ---------- forecast-a (Πρόγνωση Α, spec 11/12 §2 · master plan ★★ 17/12): κάρτα απάντησης + λωρίδα ωρών ----------
   Με διακόπτη (Προφίλ › Ρυθμίσεις › Πρόγνωση): alkyon-fc-a. Η παλιά προβολή μένει όπως ήταν και, με τον διακόπτη ανοιχτό, ολόκληρη κάτω από
   «Λεπτομέρειες» (τίποτα δεν χάνεται ως το κομμάτι Β). Κανένας νέος υπολογισμός: οι αριθμοί είναι οι ίδιοι q.score / d.best / d.win.
   Μία μέρα ανά κάρτα (§9.2): η κάρτα, η λωρίδα και η γραμμή ώρας δείχνουν πάντα την ίδια μέρα. */
function fcA(){ return ls.get('alkyon-fc-a',true)!==false; } /* forecast-b (Dinos 14/12 13:40 «Σε όλους μετά το κομμάτι Β»): προεπιλογή η νέα κάρτα· η παλιά προβολή μένει επιλογή */
function lvWord3(l){ return l==='good'?T('Καλή','Good'):l==='fair'?T('Μέτρια','Fair'):T('Χαμηλή','Low'); }
/* m-fc-fix2 #4: όχι παραδοσιακά ονόματα ανέμων — γράμματα πυξίδας από το κοινό B.comp8 */
/* m-fc-fix #13: 0 Bft (ή < 1 kn) = «Νηνεμία», χωρίς κατεύθυνση */
function calm(kn){ return kn!=null&&(U.windP?U.windP(kn)[0]==='0':kn<1); }
function windWord(dir){ return dir==null?'':B.comp8(dir); }
function hh(x){ return B.pad(x)+':00'; }
function UP(t){ return String(t).toUpperCase().normalize('NFD').replace(/[\u0301\u0308]/g,'').normalize('NFC'); } /* ελληνικά κεφαλαία χωρίς τόνους */
function winTxt(w){ return w?B.pad(w.s)+'–'+B.pad((w.e+1)%24):''; }
/* η καλύτερη σειρά ωρών (ίδιος κανόνας με το nightBest: ώρες με βαθμό ≥ καλύτερος − 6) μέσα σε μια λίστα ωρών */
function bestRun(hs){ hs=hs.filter(function(q){ return q.safe!==false&&q.score!=null; }); if(!hs.length) return null;
  var best=Math.round(Math.max.apply(null,hs.map(function(q){ return q.score; }))), i0=-1, i1=-1, run=-1;
  hs.forEach(function(q,i){ if(Math.round(q.score)>=best-6&&(run<0||q.hr===hs[i-1].hr+1)){ if(run<0) run=i; if(i0<0||i-run>i1-i0){ i0=run; i1=i; } } else run=Math.round(q.score)>=best-6?i:-1; });
  return {best:best,s:hs[i0].hr,e:hs[i1].hr}; }
/* ποια μέρα / ποιο παράθυρο δείχνει η κάρτα */
function aState(fc,d,td,nh){ if(d&&d.why==='closed') return {k:'closed',D:d,W:null,sc:null}; /* score-gate (Λ): περίοδος απαγόρευσης */
  var isToday=d.date===td, nextSafe=function(after){ return (fc.days||[]).filter(function(x){ return x.date>after&&x.safe&&x.win; })[0]||null; };
  if(!isToday){ if(d.safe&&d.win) return {k:'day',D:d,W:d.win,sc:d.best}; return {k:'stop',D:d,W:null,sc:null,nx:nextSafe(d.date)}; }
  var wpast=d.win&&d.win.e<nh;
  if(d.safe&&d.win&&!wpast) return {k:'today',D:d,W:d.win,sc:d.best};
  /* πέρασε το παράθυρο (ή νύχτα): ό,τι μένει σήμερα μέσα στα όρια με Δείκτη ≥ 50 */
  var rest=(d.hours||[]).filter(function(q){ return q.hr>=nh; }), rb=bestRun(rest);
  if(rb&&rb.best>=50) return {k:d.why==='night'||(d.set!=null&&rb.s*60>=d.set)?'tonight':'rest',D:d,W:{s:rb.s,e:rb.e},sc:rb.best};
  var over=rest.some(function(q){ return q.safe===false; }), nx=nextSafe(td);
  if(d._damH&&nx) return {k:'moved',D:nx,W:nx.win,sc:nx.best,from:d}; /* m-dam-fc: έκλεισε το φράγμα για σήμερα → αύριο, όχι «μείνε μέσα» */
  if(over&&(d.why==='night'||(d.set!=null&&nh*60>=d.set-60))) return {k:'tonightBad',D:d,W:null,sc:null,nx:nx};
  if(nx) return {k:'moved',D:nx,W:nx.win,sc:nx.best,from:d};   /* ολόκληρη η κάρτα και η λωρίδα στην επόμενη μέρα */
  return {k:'stop',D:d,W:null,sc:null,nx:null}; }
B.fcaState=aState; /* για τα tests */
/* fc-week (18/12 ★★, SandBar/μέτρηση πατημάτων 13/12): είδη-στόχοι ως chips πάνω από την κάρτα (1 πάτημα αντί για 4 + κύλιση).
   Ίδιο κλειδί με το «Πότε και πού» (alkyon-advsp = όνομα του SPKB)· ο υπολογισμός δεν αλλάζει. */
/* m-fc-spchip #1 (Dinos 22/12 05:15 / 11:07): τα κεφαλόποδα (καλαμάρι, σουπιά, χταπόδι) προηγούνται, το πολύ 2, όταν είναι στην εποχή τους (μήνας ≥ 2)
   ΚΑΙ (ψάρεμα από Στεριά Ή η ώρα είναι από 1 ώρα πριν τη δύση ως 1 ώρα μετά την ανατολή). Αλλιώς η σειρά μένει όπως ήταν. */
var CEPH=['loligo vulgaris','sepia officinalis','octopus vulgaris'];
var cephSun=null;
function cephNow(){ var pf=FP(); if(pf==='lake') return false; if(pf==='shore') return true;
  var fc=st.fc, d=fc&&fc.days&&fc.days[0]; if(d&&d.rise!=null&&d.set!=null&&fc.tz!=null) cephSun={r:d.rise,s:d.set,tz:fc.tz}; /* όσο φορτώνει η Πρόγνωση (st.fc κενό) μένει η τελευταία γνωστή ανατολή/δύση: η σειρά δεν αναπηδά */
  if(!cephSun) return false;
  var t=new Date(Date.now()+cephSun.tz*60000), m=t.getUTCHours()*60+t.getUTCMinutes(); return m>=cephSun.s-60||m<=cephSun.r+60; }
function spChipList(){ var KB=window.SPKB||[], cur=ls.get('alkyon-advsp',''), out=[], seen={}, byL={}, byN={}; KB.forEach(function(k){ byL[(k.l||'').toLowerCase()]=k; byN[(k.n||'').toLowerCase()]=k; if(k.en) byN[k.en.toLowerCase()]=k; });
  var DL=B.fcDol, dolX=!!(DL&&DL.shut(DL.today())); /* m-fc-dol: κλειστός σήμερα → δεν προτείνεται· μένει μόνο αν είναι ήδη το επιλεγμένο είδος */
  function add(k){ if(!k||seen[k.n]||out.length>=5) return; if(dolX&&DL.is(k)&&k.n!==cur) return; seen[k.n]=1; out.push(k); }
  if(cur) add(KB.filter(function(k){ return k.n===cur; })[0]);
  /* m-fc-spchip #3: ίδια αντιστοίχιση είδους με το «Τι να ψαρέψω» (B.advSpId: ακριβές λατινικό / ακριβές όνομα) */
  var cnt={}; try{ B.store.raw('bites').forEach(function(b){ if(b.deleted||b.miss||!b.species) return; var k=B.advSpId?B.advSpId(b.species,b.latin).e:(byL[String(b.latin||'').toLowerCase()]||byN[String(b.species).toLowerCase()]); if(k) cnt[k.n]=(cnt[k.n]||0)+1; }); }catch(e){}
  /* m-fc-fish #7: η εποχή πρώτα — τα δικά σου ψάρια ανεβάζουν ένα είδος της εποχής, αλλά είδος εκτός εποχής (μήνας < 2) δεν κρύβει τα είδη της εποχής */
  var mo=new Date().getMonth(), lake=FP()==='lake', inS=function(k){ return lake||!k||!k.m||k.m[mo]>=2; }, own=Object.keys(cnt).sort(function(a,b){ return cnt[b]-cnt[a]; }).map(function(n){ return byN[n.toLowerCase()]; });
  if(!lake&&cephNow()){ var cp=KB.filter(function(k){ return CEPH.indexOf((k.l||'').toLowerCase())>=0&&k.m&&k.m[mo]>=2; }).sort(function(a,b){ return b.m[mo]-a.m[mo]; }).slice(0,2); cp.forEach(add); }
  own.filter(inS).forEach(add);
  if(!lake) KB.filter(function(k){ return k.m&&k.m[mo]>=3; }).forEach(add);
  own.filter(function(k){ return !inS(k); }).forEach(add);
  return out; }
B.fcSpChipList=spChipList; /* για τα tests */
/* m-fc-spchip #1: φύλλο «Άλλο είδος» με ΟΛΑ τα είδη που έχουν Δείκτη (SPKB), «Στην εποχή τους τώρα» / «Υπόλοιπα», με αναζήτηση */
function spSheet(){ var KB=window.SPKB||[], cur=ls.get('alkyon-advsp',''), mo=new Date().getMonth(), sh=null, dolX=dolShut(today()), inSn=function(k){ return !!(k.m&&k.m[mo]>=2)&&!(dolX&&isDol(k)); }; /* m-fc-dol: κλειστός → ποτέ «Στην εποχή τους τώρα» */
  var nrm=function(x){ return String(x||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ς/g,'σ'); };
  var q=h('input',{type:'search',class:'fcspq',placeholder:T('Αναζήτηση είδους','Search species'),'aria-label':T('Αναζήτηση είδους','Search species'),autocomplete:'off',enterkeyhint:'search'}), list=h('div',{class:'fcspl'});
  var pick=function(v){ return function(){ if(sh&&sh.close) sh.close(); if(v!==cur){ ls.set('alkyon-advsp',v); load(false); } }; };
  var row=function(k){ var on=k?k.n===cur:!cur; return h('button',{type:'button',class:'fcspr'+(on?' on':''),'aria-pressed':String(on),onclick:pick(k?k.n:'')},
    h('span',null,h('b',{text:k?(EN&&k.en?k.en:k.n):T('Όλα τα ψάρια','All fish')}),k?h('small',{text:k.l+(dolX&&isDol(k)?' · ⛔ '+dolTx():'')}):h('small',{text:T('γενικός Δείκτης','general Index')})),h('i',{'aria-hidden':'true',text:on?'✓':''})); };
  var grp=function(t,a){ if(!a.length) return; list.append(h('h3',{class:'h3 fcsph',text:t+' ('+a.length+')'})); a.forEach(function(k){ list.append(row(k)); }); };
  var fill=function(){ var t=nrm(q.value.trim()), fit=KB.filter(function(k){ return !t||nrm([k.n,k.en,k.l].concat(k.a||[]).join(' ')).indexOf(t)>=0; }); list.textContent='';
    if(!t) list.append(row(null));
    grp(T('Στην εποχή τους τώρα','In season now'),fit.filter(inSn).sort(function(a,b){ return b.m[mo]-a.m[mo]; }));
    grp(T('Υπόλοιπα','Others'),fit.filter(function(k){ return !inSn(k); }));
    if(!fit.length) list.append(h('p',{class:'sub',text:T('Δεν βρέθηκε. Δείκτης ανά είδος υπάρχει για αυτά τα ','Not found. A per-species Index exists for these ')+KB.length+T(' είδη.',' species.')})); };
  q.addEventListener('input',fill); fill();
  sh=B.sheet({title:T('Δείκτης για ποιο είδος;','Index for which species?'),body:h('div',{class:'fcsps'},q,list),cls:'fcspsheet'}); return sh; }
function spChips(){ if(DM(st.place||current())) return null; var cur=ls.get('alkyon-advsp',''), l=spChipList(), lake=FP()==='lake'; if(!l.length&&lake) return null;
  var row=h('div',{class:'fcasprow',role:'group','aria-label':T('Βαθμός για είδος','Score for a species')});
  var mk=function(v,t){ var on=v===cur; return h('button',{type:'button',class:'fcaspc'+(on?' on':''),'aria-pressed':String(on),text:t,onclick:function(){ if(v===cur) return; ls.set('alkyon-advsp',v); load(false); }}); };
  var dolX=dolShut(st.day&&st.day>=today()?st.day:today()); /* το ⛔ του chip ακολουθεί τη μέρα που κοιτάς */ row.append(mk('',T('Όλα τα ψάρια','All fish'))); l.forEach(function(k){ var b=mk(k.n,(EN&&k.en?k.en:k.n)+(dolX&&isDol(k)?' ⛔':'')); if(dolX&&isDol(k)){ b.title=dolTx(); b.setAttribute('aria-label',(EN&&k.en?k.en:k.n)+', '+dolTx()); } row.append(b); });
  /* «🔍 Άλλο είδος»: πάντα ορατό στο δεξί άκρο (sticky), τα υπόλοιπα κυλούν από κάτω του· το επιλεγμένο είδος κυλά ώστε να φαίνεται */
  if(!lake) row.append(h('button',{type:'button',class:'fcaspc fcaspx','aria-haspopup':'dialog','aria-label':T('Άλλο είδος','Other species'),onclick:function(){ spSheet(); }},h('span',{'aria-hidden':'true',text:'🔍 '}),h('span',{class:'fcx-l',text:T('Άλλο είδος','Other species')}),h('span',{class:'fcx-s',text:T('Άλλο','More')}))); /* agents 22/12: σε στενή οθόνη (≤ 374 px) σύντομη ετικέτα (CSS) */
  setTimeout(function(){ try{ var on=row.querySelector('.fcaspc.on'), x=row.querySelector('.fcaspx'); if(on&&cur){ var mx=row.clientWidth-(x?x.offsetWidth+8:0); if(on.offsetLeft+on.offsetWidth-row.scrollLeft>mx) row.scrollLeft=Math.max(0,on.offsetLeft-8); } }catch(e){} },0);
  return row; }
/* m-fc-spchip #2: πρόγνωση με τον Δείκτη ΑΛΛΟΥ είδους από αυτό της Πρόγνωσης, για το «Πότε και πού» (ίδιος υπολογισμός, ίδιες παράμετροι με το load· name '' = όλα τα ψάρια).
   Μόνο στη μνήμη, 1 ώρα· 2 κλήσεις καιρού ανά είδος και τόπο. Επιστρέφει {fc} ή {loading:true} (και καλεί cb όταν τελειώσει) ή {err:true}. */
var wwC={}, wwBusy={}, wwErr={}; /* ανά κλειδί (agents 22/12): εναλλαγή είδους Α → Β → Α δεν ξαναφορτώνει και μια αργή απάντηση δεν σβήνει την άλλη */
B.fcForSp=function(name,cb){ var p=st.place||current(); name=name||''; if(!p||p.lat==null) return {err:true};
  /* κλειδί μνήμης: τόπος, είδος, τρόπος ψαρέματος, ΟΡΙΑ (και νύχτας) και η φόρτωση της Πρόγνωσης (st.t): αλλαγή σε οποιοδήποτε → νέος υπολογισμός, ποτέ παλιό αποτέλεσμα */
  var L=LIM(), k=[p.id,(+p.lat).toFixed(4)+','+(+p.lon).toFixed(4),name,FP(),L.wind,L.gust,L.wave,B.nightStrict&&B.nightStrict()?1:0,st.t||0].join('|');
  /* ίδια πύλη θάλασσας με την Πρόγνωση (τοπικό κύμα, όρια νύχτας): ώρα που η Πρόγνωση δείχνει εκτός ορίων δεν προτείνεται ούτε εδώ */
  var c=wwC[k]; if(c&&Date.now()-c.t<3600e3){ try{ wvGate(c.fc); }catch(e){} return {fc:c.fc}; }
  if(wwErr[k]&&Date.now()-wwErr[k]<60000) return {err:true};
  if(!wwBusy[k]){ wwBusy[k]=1; var e=name?(window.SPKB||[]).filter(function(x){ return x.n===name; })[0]:null, sp=e?{n:e.n,l:e.l,sst:e.sst}:null;
    PF.getForecast(p.lat,p.lon,wfFetch(waveFactor(p.lat,p.lon)),{days:7,sp:sp,chl:chlNow(p),thd:thdNow(p)}).then(function(fc){ var ks=Object.keys(wwC); if(ks.length>=6) ks.sort(function(a,b){ return wwC[a].t-wwC[b].t; }).slice(0,ks.length-5).forEach(function(x){ delete wwC[x]; }); fc._sp=name; wwC[k]={t:Date.now(),fc:fc}; delete wwErr[k]; },function(){ if(Object.keys(wwErr).length>12) wwErr={}; wwErr[k]=Date.now(); })
      .then(function(){ delete wwBusy[k]; if(cb&&st.view==='adv') try{ cb(); }catch(e){} }); } /* cb μόνο όσο είσαι ακόμη στα «Είδη» */
  return {loading:true}; };
B.fcForSpRetry=function(){ wwErr={}; };
/* fc-week: «Καλύτερη μέρα της εβδομάδας» πάνω από τη λωρίδα ημερών (η ψηλότερη μέρα μέσα στα όρια, με το παράθυρό της) */
function bestWeek(fc,td,sel){ var ds=(fc.days||[]).filter(function(x){ return x.date>=td&&x.safe&&x.win&&x.best!=null; }); if(ds.length<2) return null;
  var so=ds.slice().sort(function(a,c){ return c.best-a.best||(a.date<c.date?-1:1); }), b=so[0], lv=lvl(b.best);
  if(so[1]&&b.best-so[1].best<5) return null; /* m-fc-fish #5: «Καλύτερη μέρα» μόνο όταν ξεχωρίζει (≥ 5 μονάδες από τη 2η)· αλλιώς δεν υπάρχει μία καλύτερη */
  return h('button',{type:'button',class:'fcabest'+(b.date===sel?' on':''),onclick:function(){ openDay(b.date); }},h('span',{text:T('Καλύτερη μέρα της εβδομάδας','Best day this week')}),
    h('b',{text:B.dayName(b.date,td)+' · '+winTxt(b.win)}),h('i',{class:'sc lv-'+lv,text:String(b.best)})); }
/* wave-one (Στάδιο Β): «στο σημείο / ανοιχτά» από το B.waveAt όταν διαφέρουν > 0,2 m (αλλιώς η τιμή της Πρόγνωσης, όπως πριν) */
var wvKey=null;
/* m-wave-1a #4/#5 (reviews ChatGPT 40f776d, 0e63501): κλειδί = ΑΚΡΙΒΕΣ σημείο (όχι 2 δεκαδικά). Το αν χρειάζεται νέα φόρτωση το λέει το B.waveCov
   (λήξη, αποτυχία ανέμου/θάλασσας/πλακιδίου με αυξανόμενη αναμονή μέσα στο waveat.js). Ζωγραφίζει ΠΑΝΤΑ μετά το τέλος, και σε αποτυχία ή κενή απάντηση,
   ώστε η ένδειξη να περάσει από «φορτώνει» σε ⚪/τιμή. Χωρίς βρόχο: το πολύ μία φόρτωση ανά 60″ για το ίδιο σημείο, και καμία όσο τρέχει άλλη. */
var wvAt=0, wvBusy=false;
function wvLoad(){ var p=st.place; if(!B.waveDay||!p||p.lat==null) return; var k=String(+p.lat)+','+String(+p.lon), cv=B.waveCov?B.waveCov(+p.lat,+p.lon):{need:!B.waveNow||!B.waveNow(+p.lat,+p.lon,Date.now())};
  if(wvKey===k&&(wvBusy||!cv.need||Date.now()-wvAt<60000)) return; wvKey=k; wvAt=Date.now(); wvBusy=true;
  var done=function(){ wvBusy=false; if(st.place===p) draw(); };
  (B.waveKeep&&!p.gps&&navigator.onLine!==false?B.waveKeep(+p.lat,+p.lon):B.waveDay(+p.lat,+p.lon)).then(done,done); } /* m-fc-fix #1: ξανά ζωγραφική μόλις έρθει το κύμα στο σημείο (πριν μόνο όταν διέφερε από το ανοιχτό) → η κάρτα έμενε με το κύμα της πρόγνωσης ενώ οι Ώρες με το σημείο */
/* m-fcd-days (C1): άνεμος ως προς την ακτή ανά ώρα, από το fetch προς τον άνεμο (δεδομένα ακτής Κύπρου/Ελλάδας, B.waveNow).
   on = προς την ακτή: fetch ≥ 10 km και ≥ 4 Bft (11 kn), ή fetch ≥ 5 km και ≥ 5 Bft (17 kn) · off = από τη στεριά: fetch < 2 km και ≥ 4 Bft · nd = χωρίς δεδομένα (ποτέ σιωπηλά «όχι») */
function coastF(q,fc){ var w=wvQ(q,fc); if(!q||!w||w.src!=='coast'||!isFinite(w.fetchKm)) return {nd:true,on:false,off:false}; var kn=q.wind||0, f=w.fetchKm; return {nd:false,fetch:f,on:(f>=10&&kn>=11)||(f>=5&&kn>=17),off:f<2&&kn>=11}; }
B.fcCoastF=coastF;
/* m-wave-1a #4: η τοπική αξιολόγηση ΕΚΚΡΕΜΕΙ: ο τόπος είναι σε περιοχή με πλακίδια ακτής, η ώρα στις επόμενες 72 h, και δεν έχει έρθει ακόμα (ή έληξε).
   Τότε καμία οριστική πράσινη ένδειξη· μόλις έρθει, ξαναζωγραφίζεται. Οι μέρες πέρα από τις 72 h κρίνονται όπως πριν (μόνο μοντέλο). */
function locPend(q,fc){ var p=st.place; if(!p||p.lat==null||!B.waveCov||!q||!q.t||FP()==='lake') return false;
  /* m-wave-1a #5: 'none' = επιβεβαιωμένα χωρίς κάλυψη (κρίνει το μοντέλο)· loading/error/stale = άγνωστο, ποτέ πράσινο */
  if(B.waveCov(+p.lat,+p.lon).st==='none') return false; var ms=Date.parse(q.t.slice(0,13)+':00:00Z')-((fc&&fc.tz)||0)*60000;
  if(ms>(B.waveLim?B.waveLim(+p.lat,+p.lon):Date.now()+72*3600000)||ms<Date.now()-3600000) return false; return !wvQ(q,fc); }
function wvQ(q,fc){ var p=st.place; if(!B.waveNow||!p||p.lat==null||!q||!q.t) return null; var ms=Date.parse(q.t.slice(0,13)+':00:00Z')-((fc&&fc.tz)||0)*60000; return B.waveNow(+p.lat,+p.lon,ms,true); }
/* m-fc-fix #1 (16/12/2026): ΕΝΑ κύμα σε όλη την Πρόγνωση (κάρτα, Γιατί, Ώρες, ανά ώρα, λωρίδα, Είδη): «στο σημείο» από το waveat.js (ίδιο με τον Χάρτη)
   × τη διόρθωση κύματος του χρήστη· αλλιώς το κύμα της πρόγνωσης (ήδη με τη διόρθωση). «ανοιχτά» γράφεται μόνο όταν είναι πραγματικά η ανοιχτή τιμή.
   Τα όρια/η πύλη θάλασσας (q.safe, gateOf) δεν αλλάζουν εδώ. */
function wvF(){ var p=st.place; try{ return p&&p.lat!=null?waveFactor(+p.lat,+p.lon):1; }catch(e){ return 1; } }
function waveOf(q,fc){ if(!q) return null; var w=wvQ(q,fc||st.fc); if(w&&w.spot!=null&&w.open!=null){ var f=wvF(), sv=Math.round(w.spot*f*100)/100, ov=Math.round(w.open*f*100)/100; return {v:sv,open:ov,diff:Math.abs(sv-ov)>0.2}; }
  return q.wave!=null?{v:q.wave,open:null,diff:false}:null; }
function wvV(q,fc){ var w=waveOf(q,fc); return w?w.v:null; }
function wvTxt(q,fc,mode){ var w=waveOf(q,fc); if(!w) return ''; return w.diff?B.waveTxt({spot:w.v,open:w.open,diff:true},mode):U.wave(w.v); }
function mxW(hs,fc){ var m=null; (hs||[]).forEach(function(q){ var v=wvV(q,fc); if(v!=null&&(m==null||v>m)) m=v; }); return m; }
B.fcTz=function(){ return st.fc&&typeof st.fc.tz==='number'?st.fc.tz:null; }; /* m-fc-fix #12: ζώνη ώρας της θέσης (λεπτά) για τις ώρες ρεύματος */
B.fcWaveOf=function(q){ return waveOf(q,st.fc); }; B.fcWaveTxt=function(q,mode){ return wvTxt(q,st.fc,mode); };
function wvMax(hs,fc){ var s=null, o=null, any=false; hs.forEach(function(q){ var w=waveOf(q,fc); if(!w||w.open==null) return; if(s==null||w.v>s) s=w.v; if(o==null||w.open>o) o=w.open; if(w.diff) any=true; }); return any&&s!=null&&o!=null&&Math.abs(s-o)>0.2?{spot:s,open:o,diff:true}:null; }
/* m-fc-fix #4: λέξεις θάλασσας κατά WMO/Douglas (ύψος κύματος): ≤ 0,1 ήρεμη · ≤ 0,5 ήπια · ≤ 1,25 λίγος κυματισμός · ≤ 2,5 μέτρια · πάνω ταραγμένη */
function seaWord(m){ return m==null?'':m<=0.1?T('ήρεμη θάλασσα','calm sea'):m<=0.5?T('ήπια θάλασσα','smooth sea'):m<=1.25?T('θάλασσα με λίγο κυματισμό','slight sea'):m<=2.5?T('μέτρια θάλασσα','moderate sea'):T('ταραγμένη θάλασσα','rough sea'); }
B.fcSeaWord=seaWord;
/* score-gate (Λ + Β.4): πύλη θάλασσας ανά ώρα: 'ok' ✓ · 'shel' ⚠ μόνο σε προφυλαγμένα (ανοιχτά > όριο ≥ συντηρητική τιμή σημείου) · 'no' ⛔ */
/* fc-style (Κ/Λ): σύμβολο θάλασσας κάτω από τον αριθμό της μέρας (✓ / ⚠ μόνο προφυλαγμένα / ⛔), πάντα με title σε λέξεις */
function dayMax(d){ var m=null; (d.hours||[]).forEach(function(q){ if(q.score!=null&&!q.closed&&(d.rise==null||d.set==null||(q.hr*60>=d.rise-60&&q.hr*60<=d.set+60))) m=m==null?q.score:Math.max(m,q.score); }); return m; }
/* m-wave-1a #4 (review ChatGPT): το «νύχτα» δεν είναι απόδειξη ότι οι ώρες που μένουν είναι εντός ορίων· σήμερα κρίνονται οι ώρες από τώρα, με τα ενεργά όρια */
/* m-wave-ux (review ChatGPT abf0420): ΕΝΑΣ κανόνας για ώρες εκτός ορίων, κοινός για το πλακίδιο ημέρας και την κύρια κάρτα:
   όλες ⚠ → 'shel' · όλες ? → 'unk' · οτιδήποτε μικτό (⚠+⛔, ⚠+?, ⚠+καταιγίδα) → 'no'. Πριν το πλακίδιο έδειχνε ⚠ αν υπήρχε ΕΣΤΩ ΜΙΑ ώρα ⚠. */
function aggGate(hs,fc){ var ks=(hs||[]).filter(function(q){ return q.safe===false; }).map(function(q){ return gateOf(q,fc); }); if(!ks.length) return 'ok';
  return ks.every(function(k){ return k==='shel'; })?'shel':ks.every(function(k){ return k==='unk'; })?'unk':ks.every(function(k){ return k==='stq'; })?'stq':'no'; }
/* m-miss-verdict: λείπει κύμα ή ριπές στις ώρες που κρίνουμε → «?», ποτέ «✓». Οι ώρες, το παράθυρο και ο Δείκτης δεν αλλάζουν. */
function missOf(hs,fc,n){ var m=B.limMiss?B.limMiss(hs,FP()==='lake',function(q){ return wvV(q,fc); }):null; if(n&&hs.length<n&&B.limMiss){ m=m||{wave:false,gust:false}; m.hrs=true; } return m; } /* n = πόσες ώρες έχει το παράθυρο: ώρα που λείπει ολόκληρη */
B.fcMiss=missOf;
/* m-near-lim: πάνω από το 80 % κάποιου ορίου σε ώρα που είναι μέσα → «!», ίδια συνάρτηση για πλακίδιο, κάρτα, Ανάλυση και γραμμές ώρας */
function nearOf(hs,fc,only){ return B.limNear?B.limNear((hs||[]).filter(function(q){ return q&&q.safe!==false; }),function(q){ return q._lim||LIM(); },FP()==='lake',function(q){ return B.nearWv(wvV(q,fc),offV(q,fc),FP()==='boat'); },only):null; }
B.fcNear=nearOf;
function dayGateK(fc,d){ if(d.why==='closed') return null; var td0=today(), nh0=nowHr(), hs0=(d.hours||[]).filter(function(q){ return d.date!==td0||q.hr>=nh0; });
  var SK=B.fcStDayK, okK=function(){ var wh=d.safe&&d.win?hs0.filter(function(q){ return q.hr>=d.win.s&&q.hr<=d.win.e; }):hs0; return (SK&&SK(d))||((B.fcMiss&&B.fcMiss(wh.length?wh:hs0,fc))?'miss':(B.fcNear&&B.fcNear(wh.length?wh:hs0,fc))?'near':'ok'); }; /* m-fc-storm3: μέρα με πιθανή καταιγίδα των ημερών 3–7 δεν παίρνει «✓» */
  if(d.safe&&d.why!=='night') return okK(); var hs=hs0.filter(function(q){ return q.safe===false; }); if(!hs.length&&(d.safe||d.why==='night')) return okK(); if(!hs.length) return 'no'; return aggGate(hs,fc); }
function dayGate(fc,d){ var k=dayGateK(fc,d); if(!k) return null; var tx={ok:['✓',T('Μέσα στα όριά σου','Within your limits')],shel:['⚠',T('Μόνο σε προφυλαγμένα νερά','Sheltered water only')],unk:['?',T('Δεν υπάρχουν αρκετά στοιχεία για το κύμα','Not enough data for local waves')],miss:['?',T('Δεν ξέρουμε αν είναι μέσα στα όριά σου: λείπουν στοιχεία','We can’t tell if it is within your limits: data missing')],near:['!',T('Κοντά στο όριό σου','Close to your limit')],no:['⛔',T('Εκτός των ορίων σου','Over your limits')],stq:['!',stqT()],st5:['!',st5T()]}[k];
  return h('span',{class:'dgate g-'+({stq:'shel',st5:'shel',near:'shel nearg',miss:'unk'}[k]||k),title:tx[1],'aria-label':tx[1],text:tx[0]}); }
/* fc-style (Η): τράβηγμα προς τα κάτω στην κορυφή της σελίδας = ανανέωση (spec §2.1) */
function pullRefresh(page,ind,go){ var y0=null, d=0;
  page.addEventListener('touchstart',function(e){ y0=(window.scrollY||document.documentElement.scrollTop)<=0&&e.touches&&e.touches[0]?e.touches[0].clientY:null; d=0; },{passive:true});
  page.addEventListener('touchmove',function(e){ if(y0==null||!e.touches[0]) return; d=e.touches[0].clientY-y0; if(d>20){ ind.classList.add('on'); ind.textContent=d>70?T('Άφησε για ανανέωση','Release to refresh'):T('Τράβηξε για ανανέωση','Pull to refresh'); } },{passive:true});
  page.addEventListener('touchend',function(){ if(y0!=null&&d>70){ ind.textContent=T('Ανανέωση…','Refreshing…'); go(); } else { ind.classList.remove('on'); ind.textContent=''; } y0=null; d=0; },{passive:true}); }
/* m-fc-fix2 #2: τα όρια κύματος ελέγχονται με το ΙΔΙΟ κύμα που φαίνεται (στο σημείο × διόρθωσή σου, waveOf).
   Μόνο αυστηρότερα: αν το κύμα που φαίνεται είναι πάνω από το όριο, η ώρα γίνεται «εκτός ορίων»· ποτέ το αντίθετο. Ο Δείκτης (q.score) δεν αλλάζει. */
/* m-wave-1a (κοινό σχέδιο Claude + ChatGPT, Dinos 19/12 22:34· 2ο commit μετά το review του ChatGPT στο 9d9f18f): η τιμή ελέγχου ορίων ανά ώρα,
   πάντα ΜΟΝΟ αυστηρότερη. Κοινός κανόνας ωμών/διορθωμένων τιμών (ίδιος με το shelOk): για κάθε τιμή v, και v και v×f.
   - ακτή/ψαροντούφεκο: max(spot, spot×f, cons, cons×f)·
   - σκάφος: max(open, open×f, spot, spot×f, cons, cons×f) (η βάρκα περνά από τα ανοιχτά, αλλά και το τοπικό μπορεί να είναι μεγαλύτερο)·
   - χωρίς τοπική εκτίμηση: το κύμα της πρόγνωσης και, με f<1, και το ωμό (κύμα ÷ f).
   Η διόρθωση του χρήστη (waveFactor) δεν χαλαρώνει ποτέ τον έλεγχο. */
function vv(a,v,f){ if(typeof v==='number'&&isFinite(v)){ a.push(v); if(f>0&&isFinite(f)) a.push(v*f); } }
function safeV(q,fc){ var v=wvV(q,fc), w=wvQ(q,fc), f=wvF(), a=[];
  if(v!=null) a.push(v);
  if(w){ vv(a,w.spot,f); vv(a,w.cons,f); if(FP()==='boat') vv(a,w.open,f); }
  else { var q0=q.waveOff!=null?q.waveOff:q.wave; if(q0!=null){ a.push(q0); if(f>0&&f<1) a.push(q0/f); } }
  return a.length?Math.max.apply(null,a):null; }
/* m-dam-fc: ώρες που το φράγμα είναι κλειστό δεν προτείνονται ποτέ (ολόκληρη η ώρα μέσα στο ωράριο: 1 ώρα πριν την ανατολή ως 1 ώρα μετά τη δύση, ώρα Κύπρου)·
   κλειστή μέρα (Άχνα ως 30/6, κλειστό φράγμα) → «Κλειστό», καμία ώρα. Ο Δείκτης των ωρών δεν αλλάζει. */
function damGate(fc,dm){ if(!dm) return; fc.days.forEach(function(d){ var on=B.damDay(dm,d.date), w=B.damHours(dm[2],dm[3],Date.parse(d.date+'T10:00:00Z')), mi=function(t){ var x=B.damHM(t).split(':'); return +x[0]*60+ +x[1]; }; d._damOn=on;
    if(on==='shut'){ (d.hours||[]).forEach(function(q){ q.closed=true; q._dam=true; q._damP=false; q.safe=false; }); d.win=null; d.safe=false; d.why='closed'; return; }
    if(!w){ d._damOn='ask'; (d.hours||[]).forEach(function(q){ q._dam='—'; q._damP=false; q.safe=false; }); d.win=null; d.safe=false; return; } /* χωρίς ωράριο: καμία ώρα δεν προτείνεται */ var a=mi(w.a), b=mi(w.b), tx=B.damHM(w.a)+'–'+B.damHM(w.b); d._damH=tx; d._damB=b; d._damE=B.damHM(w.b);
    (d.hours||[]).forEach(function(q){ /* _sf = ο καιρός μόνος του· _damP = η ώρα είναι εν μέρει μέσα στο ωράριο (17:00 με κλείσιμο 17:46): δεν προτείνεται, αλλά ο καιρός της μετρά στις προειδοποιήσεις (ChatGPT P0) */ q._sf=q._rel?true:q._safe0!==undefined?q._safe0:q.safe; /* από τον αρχικό καιρό, ώστε δεύτερο πέρασμα να μη βλέπει τη δική μας αλλαγή */ q._dam=q.hr*60>=a&&q.hr*60+60<=b?null:tx; q._damP=!!q._dam&&q.hr*60<b&&q.hr*60+60>a; if(q._dam) q.safe=false; }); if(!d._dol) relWin(d); }); }
B.fcDamGate=damGate; /* για τα tests */
/* Αρχική με Προφίλ Λίμνη: η αποθηκευμένη πρόγνωση είναι πριν από την πύλη ωραρίου· εδώ περνά από την ίδια σειρά με τη σελίδα */
B.fcDamReady=function(fc,dm){ try{ fcMark(fc); stLake(fc); damGate(fc,dm); return true; }catch(e){ return false; } };
function wvGate(fc){ if(!fc||!fc.days) return; if(B.fcMark) B.fcMark(fc); /* m-fc-storm3 / m-fc-dol: σημάδια καταιγίδας ανά απόσταση και «Κυνηγός κλειστός», πριν από την πύλη */
  if(FP()==='lake'){ if(B.fcStLake) B.fcStLake(fc); if(root) damGate(fc,DM(st.place||current())); return; }
  var L=LIM(); try{ wvLoad(); }catch(e){} /* m-wave-1a #5: η φόρτωση ξεκινά από την πύλη (κάθε όψη: κλασική κάρτα, Είδη), όχι μόνο από την κύρια κάρτα — αλλιώς η «εκκρεμής» αξιολόγηση δεν τελείωνε ποτέ */
  var NS=B.nightStrict&&B.nightStrict()&&B.nightLims?B.nightLims(L):null; /* m-fc-fish: προαιρετικά αυστηρότερα όρια τη νύχτα (κλειστό από προεπιλογή) */
  fc.days.forEach(function(d){ (d.hours||[]).forEach(function(q){ if(q._safe0===undefined) q._safe0=q.safe; var base=q._rel?true:q._safe0, v=safeV(q,fc), ngt=NS&&d.rise!=null&&d.set!=null&&(q.hr*60+30<d.rise||q.hr*60+30>d.set), LW=ngt?NS.wave:L.wave;
    q._lim=ngt?{wind:NS.wind,gust:NS.gust,wave:NS.wave,night:true}:{wind:L.wind,gust:L.gust,wave:L.wave}; /* m-wave-1a: τα ΕΝΕΡΓΑ όρια της ώρας, για την πύλη */
    var wq=wvQ(q,fc), unk=!!(wq&&wq.nolocal===true)||locPend(q,fc); /* m-wave-1a #3: υπάρχει ακτή αλλά λείπουν τοπικά δεδομένα → ποτέ «εντός ορίων» (κατάσταση ⚪) */
    var over=unk||(v!=null&&v>LW+1e-9)||(ngt&&((q.wind!=null&&q.wind>NS.wind)||(q.gust!=null&&q.gust>NS.gust)||(v==null&&q.wave!=null&&q.wave>NS.wave)));
    q.safe=base===false?false:(over?false:base); q._wvOver=over&&base!==false?(v!=null?v:-1):null; q._ngt=!!(ngt&&over&&base!==false); });
    /* το παράθυρο της μέρας δεν μένει πάνω σε ώρα που βγήκε εκτός ορίων: ξαναβρίσκεται από τις ώρες εντός (ίδιος κανόνας bestRun)· οι βαθμοί των ωρών ίδιοι */
    if(d._w0===undefined) d._w0={win:d.win,best:d.best,safe:d.safe,why:d.why};
    if(d._dol){ d.win=null; d.best=d._w0.best; d.safe=false; d.why='closed'; return; } /* m-fc-dol: στόχος Κυνηγός πριν τις 15/8 → όπως κάθε «κλειστό» είδος, καμία καλύτερη ώρα */
    if(d._rel){ relWin(d); return; } /* m-fc-storm3: μέρα 5–7 με ώρες που ξαναμπήκαν → το παράθυρο με τον κανόνα της μηχανής */
    var w0=d._w0, hs=d.hours||[], hit=w0.win&&hs.some(function(q){ return q.hr>=w0.win.s&&q.hr<=w0.win.e&&q._wvOver!=null; });
    if(!hit){ d.win=w0.win; d.best=w0.best; d.safe=w0.safe; d.why=w0.why; return; }
    var td0=today(), nh0=nowHr(), rb=bestRun(d.date===td0?hs.filter(function(q){ return q.hr>=nh0; }):hs); d.win=rb?{s:rb.s,e:rb.e}:null; /* σήμερα: μόνο οι ώρες από τώρα */ d.best=rb?rb.best:w0.best; d.safe=w0.safe&&!!rb; d.why=w0.why; }); }
B.fcWvGate=wvGate; B.fcGateOf=function(q,fc){ return gateOf(q,fc); }; B.fcGateWhy=function(q,fc){ return gateWhy(q,fc); }; B.fcSt=function(){ return st; }; /* για τα tests / screenshots */
/* m-wave-1a: γιατί μια ώρα είναι εκτός ορίων, με τα ενεργά όρια της ώρας (και της νύχτας): 'storm' · 'wind' · 'gust' · 'wave_spot' (και στο σημείο) ·
   'wave_open' (μόνο ανοιχτά) · 'other' (άγνωστη αιτία). Πριν η πύλη ξαναδιάβαζε τα ημερήσια όρια και έβγαζε ⚠ και όταν έφταιγε ο νυχτερινός άνεμος. */
function gateWhy(q,fc){ var lim=q._lim||LIM(), r=[], w=wvQ(q,fc), f=wvF(), m=function(v){ return typeof v==='number'&&isFinite(v)?Math.max(v,v*f):-1; };
  if(q.code!=null&&q.code>=95&&q._stq!==5) r.push('storm'); if(q.wind==null) r.push('wind_unknown'); else if(q.wind>lim.wind) r.push('wind'); if(q.gust!=null&&q.gust>lim.gust) r.push('gust');
  var off=Math.max(w?m(w.open):-1,q.wave!=null?q.wave:-1,f>0&&f<1&&q.wave!=null?q.wave/f:-1);
  if(w&&w.src==='coast'&&Math.max(m(w.cons),m(w.spot))>lim.wave+1e-9) r.push('wave_spot'); else if(off>lim.wave+1e-9) r.push('wave_open');
  if((w&&w.nolocal===true)||locPend(q,fc)) r.push('data_local'); /* m-wave-1a #3/#4 */
  if(!r.length) r.push('other'); return r; }
/* είδος τόπου για σκάφος (m-wave-1a #2): ⚠ ΜΟΝΟ για καρφίτσα πρόγνωσης (kind 'fcpoint') που είναι σε θαλάσσιο κελί ακτής (src 'coast').
   GPS, λιμάνι, πόλη, αποθηκευμένος τόπος χωρίς ρητό τύπο: όχι. (Ρητός τύπος «σημείο στη θάλασσα» για αποθηκευμένους τόπους: επόμενο βήμα.) */
function seaPlace(p,w){ if(!p||p.gps||p.id==='gps'||p.kind!=='fcpoint') return false; return !!(w&&w.src==='coast'); } /* m-wave-1a #3: ρητό kind 'fcpoint' (όχι αναγνώριση από όνομα) */
/* ⚠ μόνο με ΘΕΤΙΚΑ επιβεβαιωμένη ποιότητα: εκτίμηση ακτής · breaking===false · depthQ==='emodnet' (γνωστό βάθος ≥ 5 m) · πλήρης διάρκεια ανέμου ·
   όχι ελλιπή δεδομένα · max(cons, cons×f, spot, spot×f) ≤ όριο < ανοιχτά · σκάφος: επιλεγμένο σημείο στη θάλασσα. Ποτέ πράσινο λόγω τόπου. */
function shelOk(q,fc){ var lim=q._lim||LIM(), w=wvQ(q,fc), f=wvF();
  if(!w||w.src!=='coast'||w.nolocal===true||w.breaking!==false||w.depthQ!=='emodnet'||w.durQ!=='complete') return false;
  if(![w.cons,w.spot,w.open].every(function(x){ return typeof x==='number'&&isFinite(x); })) return false;
  if(Math.max(w.cons,w.cons*f,w.spot,w.spot*f)>lim.wave+1e-9||!(w.open>lim.wave)) return false;
  return FP()!=='boat'||seaPlace(st.place,w); }
/* 'unk' ⚪ (m-wave-1a #3): η ΜΟΝΗ αιτία είναι ότι λείπουν τοπικά δεδομένα σε σημείο με ακτή· οποιαδήποτε υπέρβαση ορίου → 'no' */
function gateOf(q,fc){ if(!q) return 'ok'; if(q.safe!==false) return 'ok'; var r=gateWhy(q,fc);
  if(r.length===1&&r[0]==='data_local') return 'unk'; if(r.indexOf('data_local')>=0) return 'no';
  if(q._stq===3&&r.length===1&&r[0]==='storm') return 'stq'; /* m-fc-storm3: μέρες 3–4, μόνη αιτία η καταιγίδα → «!» */
  return r.length===1&&r[0]==='wave_open'&&shelOk(q,fc)?'shel':'no'; }
/* m-wave-1a #4 (κείμενο/στυλ ChatGPT): εικονίδιο «?» σε κύκλο (SVG, όχι emoji) · κάρτα: «Δεν υπάρχουν αρκετά στοιχεία για το κύμα εδώ» + «Κύμα ανοιχτά X m» · pill: «Άγνωστο τοπικό κύμα» */
function qIco(){ var NS='http://www.w3.org/2000/svg', sv=document.createElementNS(NS,'svg'); sv.setAttribute('viewBox','0 0 24 24'); sv.setAttribute('class','qico'); sv.setAttribute('aria-hidden','true');
  [['circle',{cx:12,cy:12,r:10}],['path',{d:'M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3'}],['path',{d:'M12 17h.01'}]].forEach(function(e){ var x=document.createElementNS(NS,e[0]); Object.keys(e[1]).forEach(function(k){ x.setAttribute(k,e[1][k]); }); sv.append(x); }); return sv; }
var UNK1=function(){ return T('Δεν υπάρχουν αρκετά στοιχεία για το κύμα εδώ','Not enough data for local waves'); }, UNKS=function(){ return T('Άγνωστο τοπικό κύμα','Local waves unknown'); };
/* m-wave-1a #5 (review ChatGPT 0e63501): ΜΙΑ τιμή «ανοιχτά» παντού (κάρτα, ώρες, Γιατί, Ανάλυση): w.open → q.waveOff → q.wave.
   Πριν έπεφτε στο q.wave, που μπορεί να είναι η παλιά τοπική διόρθωση (0,3 m αντί για 0,8 m). Η ετικέτα «ανοιχτά» εξαρτάται από την ΠΡΟΕΛΕΥΣΗ
   (εκτίμηση ακτής που λείπει ή εκκρεμεί), όχι από το χρώμα της πύλης: ισχύει και όταν η ώρα είναι ⛔ για άλλο λόγο (π.χ. άνεμο). */
function offV(q,fc){ var w=q?wvQ(q,fc):null; return w&&w.open!=null?w.open:q&&q.waveOff!=null?q.waveOff:q&&q.wave!=null?q.wave:null; }
function noLoc(q,fc){ if(!q||FP()==='lake') return false; var w=wvQ(q,fc); return !!(w&&w.nolocal===true)||locPend(q,fc); }
function unkOpen(q,fc){ var o=offV(q,fc); return o!=null?T('Κύμα ανοιχτά ','Offshore waves ')+U.wave(o):''; }
function unkEl(q,fc,cls){ var o=unkOpen(q,fc); return h('p',{class:cls||'fbsea g-unk',role:'status'},qIco(),h('span',null,h('b',{text:UNK1()}),o?h('small',{text:o}):null)); }
B.fcaGate=function(q,fc){ return gateOf(q,fc); }; /* για τα tests */
/* m-sp-sea (Dinos 29/12 19:27, ασφάλεια): η θάλασσα στα «Είδη», πάνω από τις πιθανότητες ψαριού. Ίδια πύλη και ίδια λόγια με το «Γιατί». hr = η ώρα που δείχνει η οθόνη· αν λείπει από την πρόγνωση, δεν κρίνεται με άλλη.
   → null όταν η ώρα είναι μέσα στα όρια με όλα τα στοιχεία (η οθόνη μένει όπως ήταν), αλλιώς {k:'no'|'shel'|'stq'|'unk', el}. Μόνο εμφάνιση. */
B.fcSpSea=function(q,fc,hr){ var miss=!q||q.hr!==hr, k=miss?'unk':gateOf(q,fc), m=miss?{hrs:true}:k==='ok'?missOf([q],fc):null; if(k==='ok'&&!m) return null;
  var c=k==='stq'?'shel':m?'unk':k, big=m?'? '+B.limMissTxt(m,true):k==='unk'?'? '+UNK1():k==='shel'?shelTxt(q,fc):k==='stq'?'! ⚡ '+stqT():'⛔ '+T('Εκτός των ορίων σου','Over your limits'), why=k==='no'&&!miss?overWhy(q):k==='unk'&&!miss?unkOpen(q,fc):'';
  return {k:m?'unk':k,el:h('div',{class:'spsea g-'+c,role:'status'},h('b',{text:B.pad(hr)+':00 · '+big}),why?h('span',{text:why}):null,h('small',{text:T('Οι πιθανότητες πιο κάτω λένε μόνο για το ψάρι, όχι αν είναι να βγεις.','The chances below are about the fish only, not whether to go out.')}))}; };
/* m-sp-span (review Dot 29/12): το «πιθανότερα HH–HH» κρίνεται σε ΟΛΕΣ τις ώρες του, όχι στην ώρα που δείχνει η οθόνη. → 'no' έστω μία εκτός ορίων · 'unk' έστω μία άγνωστη ή χωρίς κύμα/ριπές · null όλες μέσα με στοιχεία. Μόνο εμφάνιση. */
B.fcSpRange=function(hs,fc,s,e){ var r=null; for(var i=s;i<=e;i++){ var q=(hs||[]).filter(function(x){ return x.hr===i; })[0], k=q?gateOf(q,fc):'unk'; if(k!=='ok'&&k!=='unk') return 'no'; if(k==='unk'||missOf([q],fc)) r='unk'; } return r; };
function okTx(q,fc){ var m=missOf([q],fc); var n=m?null:nearOf([q],fc); return m?'? '+B.limMissTxt(m):n?'! '+B.limNearTxt(n):'✓ '+T('Μέσα στα όριά σου','Within your limits'); } /* m-miss-verdict */
function shelTxt(q,fc){ var w=wvQ(q,fc); return '⚠ '+T('Μόνο σε προφυλαγμένα νερά','Sheltered water only')+(w?T(' (ανοιχτά ',' (offshore ')+B.num(w.open,1)+' m)':''); }
function cardA(page,hero,k0,o){
  var fc=o.fc, td=o.td, nh=nowHr(), S=aState(fc,o.d,td,nh), D=S.D, W=S.W, isT=D.date===td, lake=FP()==='lake', shore=FP()==='shore', L=LIM();
  var plv=S.sc!=null?lvl(S.sc):'poor', stay=S.sc==null, CL=S.k==='closed', spN=CL?(B.dataName?B.dataName(ls.get('alkyon-advsp','')):ls.get('alkyon-advsp','')):'';
  var card=h('section',{class:'card fca lv-'+plv,'aria-label':T('Η απάντηση για ','The answer for ')+B.dayName(D.date,td)});
  /* --- κύκλος + καλύτερη ώρα --- */
  var ring=h('div',{class:'fcaring lv-'+plv},gaugeOf(stay?0:S.sc),h('div',{class:'fcanum'},h('b',{text:stay?'—':String(S.sc)}),h('small',{text:CL?(D._damOn==='shut'?T('κλειστό','closed'):T('απαγορεύεται','closed')):stay?T('μείνε μέσα','stay in'):T('Δείκτης','Index')})));
  if(stay) [].forEach.call(ring.querySelectorAll('.gv,.gm'),function(x){ x.remove(); });
  var dn=B.dayName(D.date,td), lab=S.k==='today'?T('ΚΑΛΥΤΕΡΗ ΩΡΑ','BEST TIME'):S.k==='rest'?T('ΥΠΟΛΟΙΠΟ ΣΗΜΕΡΑ','REST OF TODAY'):(S.k==='tonight'||S.k==='tonightBad')?T('ΑΠΟΨΕ','TONIGHT'):S.k==='day'?T('ΚΑΛΥΤΕΡΗ ΩΡΑ','BEST TIME'):UP(dn);
  if(S.k==='moved') lab=UP(dn)+' · '+T('ΚΑΛΥΤΕΡΗ ΩΡΑ','BEST TIME');
  /* m-fc-fish #3: χωρίς σήμα (όλες οι ώρες της μέρας = 50 + 0) → «Χωρίς σαφές σήμα — μέσες συνθήκες», χωρίς «καλύτερη ώρα» και υπενθύμιση· η βεβαιότητα αφορά μόνο τον καιρό. Δεν αλλάζει ο υπολογισμός. */
  var sigH=(D.hours||[]).filter(function(q){ return (!isT||q.hr>=nh)&&q.safe!==false&&q.score!=null; }), noSig=!stay&&!CL&&sigH.length>0&&sigH.every(function(q){ return Math.round(q.score)===50; });
  if(noSig) lab=T('ΧΩΡΙΣ ΣΑΦΕΣ ΣΗΜΑ','NO CLEAR SIGNAL');
  var winH=function(d,w){ return w?(d.hours||[]).filter(function(q){ return q.hr>=w.s&&q.hr<=w.e; }):[]; }, missC=!CL&&!stay&&W?missOf(winH(D,W),fc,W.e-W.s+1):null, nxMiss=stay&&S.nx?missOf(winH(S.nx,S.nx.win),fc):null; /* m-miss-verdict: η ώρα αφορά μόνο το ψάρι· και η «επόμενη» δεν λέγεται «μέσα στα όρια» χωρίς στοιχεία */
  if(missC&&!noSig) lab=lab.replace('ΚΑΛΥΤΕΡΗ ΩΡΑ','ΩΡΑ ΓΙΑ ΨΑΡΙ').replace('BEST TIME','TIME FOR FISH');
  var unkD=stay&&!lake&&(D.hours||[]).filter(function(q){ return (!isT||q.hr>=nh)&&gateOf(q,fc)==='unk'; }).length; /* Μ13.31: ώρες που απλώς λείπει το κύμα ακτής δεν λέγονται «εκτός ορίων»· η γνωστή υπέρβαση των άλλων μένει πρώτη */
  var when=stay?(S.nx?(nxMiss?T('Επόμενη ώρα, όρια άγνωστα: ','Next time, limits unknown: '):T('Επόμενη ώρα μέσα στα όριά σου: ','Next time within your limits: '))+B.dayName(S.nx.date,td):(unkD?T('Εκτός ορίων ή άγνωστα όλη τη μέρα','Over your limits or unknown all day'):T('Εκτός ορίων όλη τη μέρα','Over your limits all day'))):(isT?(S.k==='tonight'?T('απόψε','tonight'):T('σήμερα','today')):dn)+(W?' · '+(W.e-W.s+1)+T(' ώρ.',' h'):'');
  var sp=spCfg(), chips=h('div',{class:'fcachips'});
  if(sp) chips.append(h('button',{type:'button',class:'fcasp','aria-label':T('Χωρίς είδος-στόχο','No target species'),onclick:function(){ ls.set('alkyon-advsp',''); load(false); }},T('για ','for ')+sp.n+' ✕'));
  var pd=null; try{ pd=!stay?persDay(D,isT):null; }catch(e){} if(pd) chips.append(h('span',{class:'fcafy'},T('Για σένα ','For you '),h('b',{text:String(pd.best)})));
  var cf=null; try{ cf=W?simpleConf({fc:fc,td:td,d:D,pday:Object.assign({},D,{win:W})}):null; }catch(e){}
  if(cf&&cf.lv==='high'&&(D._st3||D._st5)) cf={lv:'medium',txt:T('Μέτρια','Medium'),why:cf.why+' · '+T('πιθανή καταιγίδα, λιγότερο βέβαιη','possible thunderstorm, less certain')}; /* m-fc-storm3: όχι «υψηλή» πάνω από «λιγότερο βέβαιη» */
  if(cf&&missC&&cf.lv==='high') cf={lv:'medium',txt:T('Μέτρια','Medium'),why:cf.why+' · '+B.limMissWhat(missC)}; /* m-miss-verdict */
  var conf=cf?h('div',{class:'fcaconf cf-'+cf.lv,title:cf.why},h('i',{class:'bars','aria-hidden':'true'},h('b'),h('b'),h('b')),(noSig?T('Βεβαιότητα καιρού: ','Weather confidence: '):T('Βεβαιότητα: ','Confidence: '))+cf.txt.toLowerCase()):null;
  card.append(h('div',{class:'fcatop'},ring,h('div',{class:'fcatx'},h('span',{class:'fcak',text:stay?(S.k==='tonightBad'?T('ΑΠΟΨΕ','TONIGHT'):UP(dn)):(D._st5&&!CL?T('ΕΝΔΕΙΚΤΙΚΗ ΩΡΑ','INDICATIVE TIME'):lab)}),
    h('b',{class:'fcaw'+(noSig||CL||stay?' txt':''),text:CL?(D._damOn==='shut'?T('Κλειστό φράγμα','Reservoir closed'):D._dol?T('Κλειστό είδος','Species closed'):T('Απαγορεύεται','Not allowed')):stay?T('Μείνε μέσα','Stay in'):noSig?T('Μέσες συνθήκες','Average conditions'):winTxt(W)}),h('span',{class:'fcawhen',text:CL?(D._damOn==='shut'?T('Δεν επιτρέπεται ψάρεμα εκείνη τη μέρα','No fishing allowed that day'):D._dol?dolNm()+dolTx() /* m-fc-dol: όχι το B.dataName (στα αγγλικά γράφει «Little tunny», Μ13.11) */:(spN?spN+T(': ',': '):'')+T('μόνο για επαγγελματίες εδώ','professionals only here')):noSig?(isT?T('Χωρίς σαφές σήμα σήμερα','No clear signal today'):T('Χωρίς σαφές σήμα','No clear signal')):when}),
    stay||noSig?null:h('span',{class:'fcalv lv-'+plv,text:lvWord3(plv)}),chips.children.length?chips:null,conf)));
  /* --- γραμμή θάλασσας (πάντα, με τις ώρες της) --- */
  var mx=function(hs,k){ var a=hs.map(function(q){ return q[k]; }).filter(function(v){ return typeof v==='number'; }); return a.length?Math.max.apply(null,a):null; };
  var whs=W?(D.hours||[]).filter(function(q){ return q.hr>=W.s&&q.hr<=W.e; }):(D.hours||[]).filter(function(q){ return !isT||q.hr>=nh; });
  var agg=lake?'ok':aggGate(whs,fc), boat0=FP()==='boat', shelOnly=agg==='shel', shQ=shelOnly?whs.filter(function(q){ return q.safe===false; })[0]:null;
  /* m-wave-1a #4 (review ChatGPT): όταν η ΜΟΝΗ αιτία είναι ανεπαρκή τοπικά δεδομένα → ίδια ουδέτερη ένδειξη με ώρες/πλακίδια/Ανάλυση, όχι «Μείνε μέσα». Απαγόρευση, καταιγίδα και πραγματικές υπερβάσεις κρατούν προτεραιότητα. */
  var stqOnly=!CL&&agg==='stq', unkOnly=!CL&&agg==='unk', unkQ=unkOnly?whs.filter(function(q){ return q.safe===false; })[0]:null;
  /* m-wave-ux (Dinos 20/12 05:00 «οκ»): όταν ΟΛΕΣ οι ώρες εκτός ορίων είναι «⚠ μόνο σε προφυλαγμένα» (σκάφος σε καρφίτσα, ανοιχτά πάνω από το όριο,
     τοπικά εντός), η κάρτα το λέει: πορτοκαλί, όχι κόκκινο «Μείνε μέσα». Πριν εμφανιζόταν σχεδόν ποτέ (μόνο με παράθυρο, του οποίου οι ώρες είναι ήδη εντός). */
  if(shelOnly&&stay&&!CL){ var s1=card.querySelector('.fcaw'), s2=card.querySelector('.fcawhen'), s3=card.querySelector('.fcanum small'); if(s1) s1.textContent=T('Μόνο προφυλαγμένα νερά','Sheltered water only'); if(s2) s2.textContent=T('Τα ανοιχτά υπερβαίνουν τα όριά σου','Open sea is over your limits'); if(s3) s3.textContent=T('προσοχή','caution'); }
  if(unkOnly&&stay){ var e1=card.querySelector('.fcaw'), e2=card.querySelector('.fcawhen'), e3=card.querySelector('.fcanum small'); if(e1) e1.textContent=UNKS(); if(e2) e2.textContent=T('Δεν μπορούμε ακόμη να επιβεβαιώσουμε ότι το κύμα είναι εντός των ορίων σου','We cannot yet confirm the waves are within your limits'); if(e3) e3.textContent=T('άγνωστο','unknown'); }
  if(stqOnly&&stay){ var q1=card.querySelector('.fcaw'), q2=card.querySelector('.fcawhen'), q3=card.querySelector('.fcanum small'); if(q1) q1.textContent=T('Πιθανή καταιγίδα','Possible thunderstorm'); if(q2) q2.textContent=T('Λιγότερο βέβαιη · δεν δίνουμε καλύτερη ώρα','Less certain · no best time is given'); if(q3) q3.textContent=T('προσοχή','caution'); }
  var missW=!CL&&W&&!stay&&agg==='ok'?missOf(whs,fc,W.e-W.s+1):null; /* m-miss-verdict */
  var bad=(shelOnly||unkOnly||stqOnly)?null:whs.filter(function(q){ return q.safe===false; })[0], wd=mx(whs,'wind'), gs=mx(whs,'gust'), wv=mxW(whs,fc);
  if(!lake) wvLoad(); var w2=lake?null:wvMax(whs,fc);
  var vals=[wd!=null?U.wind(wd)+(gs!=null&&gs-wd>=4?T(', ριπές ',', gusts ')+(U.windP?U.windP(gs)[0]:U.wind(gs)):''):null,(!lake&&wv!=null)?(whs.length>1?T('κύμα έως ','waves up to '):T('κύμα ','waves '))+(w2?B.waveTxt(w2,'short'):U.wave(wv)):null].filter(Boolean).join(' · '); /* m-fc-fix2 (ChatGPT): το παράθυρο δείχνει το μέγιστο κύμα του — «έως», για να μη μοιάζει αντίφαση με το «Γιατί» της μίας ώρας */
  var who=lake?T('Συνθήκες','Conditions'):shore?T('Η ακτή σου','Your shore'):T('Θάλασσα','Sea');
  /* m-fc-fish #4: ασφάλεια στη γραμμή θάλασσας: σκοτάδι, βροχή, νύχτα, χειροτέρευση μετά το παράθυρο → «!» αντί για σκέτο ✓ */
  var isNightH=function(q){ return D.rise!=null&&D.set!=null&&(q.hr*60+30<D.rise||q.hr*60+30>D.set); };
  var nightW=!lake&&!bad&&!stay&&whs.some(isNightH), darkAt=!bad&&!stay&&W&&D.set!=null&&W.s*60<D.set&&(W.e+1)*60>D.set?D.set:null;
  var rainQ=!bad&&!stay?whs.filter(function(q){ return q.code!=null&&((q.code>=51&&q.code<=67)||(q.code>=80&&q.code<=82)); })[0]:null;
  var wzE=W&&!bad&&!stay?worsens(Object.assign({},D,{win:W,safe:true})):null;
  /* m-fcd-days (C1, κριτικές καπετάνιου/σχεδιαστή/ChatGPT): ΜΙΑ θέση προειδοποίησης, με προτεραιότητα
     επιστροφή (2 ώρες μετά το παράθυρο) εκτός ορίων > προς την ακτή αργότερα / από τη στεριά / μεγάλα κύματα στην ακτή / ριπές > νύχτα */
  var di0=(fc.days||[]).indexOf(D), nxD=di0>=0?(fc.days||[])[di0+1]:null, seq=(D.hours||[]).map(function(q){ q._dd=D; return q; }).concat(nxD?(nxD.hours||[]).map(function(q){ q._dd=nxD; return q; }):[]);
  var relT=function(q){ var dh=(q._dd===D?0:24)+q.hr-(isT?nh:0); return isT&&dh>0&&dh<24?(dh===1?T('σε 1 ώρα','in 1 hour'):T('σε ','in ')+dh+T(' ώρες',' hours')):(q._dd===D?'':B.dayName(q._dd.date,td)+' ')+hh(q.hr); };
  var wIdx=W?seq.indexOf((D.hours||[]).filter(function(q){ return q.hr===W.e; })[0]):-1;
  /* m-fc-wx (Dinos 17/12, mockup «ναι» 10:07): καιρός για το «πάω ή όχι» — καταιγίδα, ομίχλη, μπουρίνι, βροχή (mm), «αισθάνεσαι». Μόνο εμφάνιση· Δείκτης/όρια ίδια. */
  var WX=window.PFwx, h24=isT&&S.k!=='moved'?seq.filter(function(q){ return q._dd===D?q.hr>=nh:q.hr<nh; }).slice(0,24):(D.hours||[]).map(function(q){ q._dd=q._dd||D; return q; });
  var inWin=function(q){ var k=(q._dd===D?0:24)+q.hr; if(!W) return k<24&&(!isT||q.hr>=nh); /* m-wave-ux #3 (review ChatGPT 0c3db30): χωρίς παράθυρο, η καταιγίδα κρίνεται ΠΑΝΤΑ στις ώρες που μένουν της μέρας (όχι μόνο σε ⚠/? μέρα) */ return k>=W.s&&k<=W.e+2; }, /* οι ώρες καταιγίδας είναι ήδη «εκτός ορίων» (code ≥ 95), άρα ποτέ μέσα στο παράθυρο: κρίνεται το παράθυρο + 2 ώρες επιστροφής (όπως το packBy) */ wxProf=lake?'lake':shore?'shore':FP()==='spear'?'spear':'boat';
  var st5D=h24.some(function(q){ return q._stq===5; }), WXS=WX?WX.storm(h24.filter(function(q){ return q._stq!==5; }),inWin):null, stRed=!!(WXS&&WXS.inWin&&WXS.red)&&h24.some(function(q){ return WX.isStorm(q)&&!q._stq&&inWin(q)&&typeof q.cape==='number'&&q.cape>WX.C.capeRed; }), WXF=WX&&!lake?WX.fog(h24,wxProf):null, WXQ=WX&&W?WX.squall(whs):null, WXT=WX&&W?WX.feel(whs):null;
  var WXR=WX?{inW:W?WX.rain(whs):null,pre:W&&isT?WX.rain(h24.filter(function(q){ return q._dd===D&&q.hr>=nh&&q.hr<W.s; })):null}:null; if(WXR&&!WXR.inW&&!WXR.pre) WXR=null;
  /* m-fc-wx2 (ChatGPT P0, Dinos 15:38 «Ναι»): ξεχωριστά διαστήματα βροχής στο παράθυρο ποτέ ενωμένα («20:00–21:00, 23:00–00:00», ως 3, μετά «…») */
  var rRng=function(f){ var rs=WX&&W?WX.runs(whs,WX.isRain):[]; return rs.slice(0,3).map(function(r){ return f(r.hs[0],r.hs[r.hs.length-1]); }).join(', ')+(rs.length>3?', …':''); };
  var rngT=function(a,b){ return (a._dd&&a._dd!==D?B.dayName(a._dd.date,td)+' ':'')+hh(a.hr)+'–'+(b._dd&&b._dd!==(a._dd||D)?B.dayName(b._dd.date,td)+' ':'')+hh((b.hr+1)%24); };
  var PB=!bad&&!stay&&wIdx>=0?packBy(D,W,fc):null, retQ=PB?PB.q:null, retRed=!!(PB&&PB.red);
  var retSt=!!(retQ&&gateOf(retQ,fc)==='stq'); if(retSt) retRed=false; /* m-fc-storm3: η επιστροφή πέφτει σε «!» πιθανή καταιγίδα των ημερών 3–4 → κεχριμπαρί, ποτέ κόκκινο */
  var boat=!lake&&!shore&&FP()!=='spear';
  var cfW=whs.map(function(q){ return coastF(q,fc); }), onW=cfW.some(function(c){ return c.on; }), offW=boat&&cfW.some(function(c){ return c.off; });
  var onL=null; if(boat&&!onW&&!bad&&!stay&&wIdx>=0){ var lim=isT?24-(seq[wIdx]._dd===D?seq[wIdx].hr-nh:0):24; seq.slice(wIdx+1,wIdx+1+Math.max(0,lim)).some(function(q){ if(coastF(q,fc).on){ onL=q; return true; } return false; }); }
  var bigW=shore&&whs.filter(function(q){ var v=wvV(q,fc); return v!=null&&v>=0.5&&q.period!=null&&q.period>=7; })[0], gustW=whs.filter(function(q){ return q.gust!=null&&q.wind!=null&&q.gust-q.wind>=10; })[0];
  var ndW=!lake&&cfW.length&&cfW.every(function(c){ return c.nd; }); /* ChatGPT C1: πάντα ρητά όταν δεν ξέρουμε (όχι μόνο με δυνατό άνεμο) — αλλιώς τα κανονικά βέλη μοιάζουν με «όχι προς την ακτή» */
  var warn1=retQ?(retRed?(PB.dam?T('Ο καιρός χαλάει πριν κλείσει το φράγμα: από ','The weather turns before the reservoir closes: from '):T('Η θάλασσα χαλάει νωρίς: από ','The sea turns early: from '))+hh(retQ.hr)+T(' εκτός ορίων σου',' over your limits')+(PB.why?' ('+PB.why+')':'')+'. '+packTxt(PB):packTxt(PB)+' · '+T('από ','from ')+hh(retQ.hr)+(retSt?' '+PB.why:T(' εκτός ορίων σου',' over your limits')+(PB.why?' ('+PB.why+')':''))):
    onL?(relT(onL)+': '+B.comp8(onL.dir)+' '+(U.windP?U.windP(onL.wind)[0]+' '+U.windP(onL.wind)[1]:U.wind(onL.wind))+T(', προς την ακτή',', towards the shore')):
    offW?T('Άνεμος από τη στεριά: στα ανοιχτά πιο άγρια, σε σπρώχνει έξω','Wind from the land: rougher further out, it pushes you out'):
    bigW?T('Μεγάλα κύματα στα βράχια (','Big waves on the rocks (')+wvTxt(bigW,fc,'short')+' · '+Math.round(bigW.period)+'\u00a0s)':
    null;
  /* m-fc-wx: λίστα προειδοποιήσεων με σειρά (καπετάνιος): ⚡ καταιγίδα > εκτός ορίων > μπουρίνι > ομίχλη > ακτή/σκοτάδι > βροχή > κρύο/ζέστη.
     Στο κουτί μία θέση (η πρώτη)· οι υπόλοιπες με «+N ακόμα» σε φύλλο (Προειδοποιήσεις / Συνθήκες / Πληροφορίες). */
  var sqTx=WXQ?(WXQ.kind==='gust'?T('Ριπές έως ','Gusts up to ')+(U.windP?U.windP(WXQ.q.gust)[0]+' '+U.windP(WXQ.q.gust)[1]:U.wind(WXQ.q.gust))+T(', πολύ πάνω από τον μέσο άνεμο',', well above the mean wind'):T('Η πίεση πέφτει ','Pressure drops ')+B.num(WXQ.drop,1)+T(' hPa σε 3 ώρες: πιθανό μπουρίνι',' hPa in 3 hours: possible squall')):(gustW?T('Ριπές έως ','Gusts up to ')+(U.windP?U.windP(gustW.gust)[0]+' '+U.windP(gustW.gust)[1]:U.wind(gustW.gust))+T(', πολύ πάνω από τον μέσο άνεμο',', well above the mean wind'):null);
  var wxIt=[];
  /* m-fog-runs (Μ13.32): κάθε διάστημα χωριστά (πριν: από την πρώτη ως την τελευταία ώρα, «00:00–00:00»)· και αν πέφτει μέσα στην καλύτερη ώρα, το λέει */
  var fogW=WXF&&W?whs.filter(WX.isFog):[], fogR=function(rs){ return rs.slice(0,3).map(function(r){ return rngT(r.hs[0],r.hs[r.hs.length-1]); }).join(', ')+(rs.length>3?', …':''); };
  /* m-storm-multi #2 (review ChatGPT 10aa700): πού πέφτει το διάστημα που δείχνεται — 'in' μέσα στο παράθυρο ψαρέματος, 'ret' μόνο στις 2 ώρες επιστροφής */
  function stWhere(){ if(!W||!WXS||!WXS.first) return null; var kq=function(q){ return (q._dd&&q._dd!==D?24:0)+q.hr; }, a=kq(WXS.first), b=kq(WXS.last); return a<=W.e&&b>=W.s?'in':a<=W.e+2&&b>W.e?'ret':'out'; }
  /* τα άλλα διαστήματα καταιγίδας της μέρας, ορατά ΠΑΝΤΑ στο κουτί (όχι μόνο στο φύλλο λεπτομερειών) */
  function stMore(){ return WXS&&WXS.more&&WXS.more.length?h('span',{class:'fcastm',text:T('Επίσης καταιγίδα ','Also thunderstorm ')+WXS.more.map(function(x){ return rngT(x.first,x.last); }).join(', ')}):null; }
  if(WXS) wxIt.push({p:1,g:'warn',lv:stRed?'red':'amb',ic:'⚡',t:(stWhere()==='ret'?T('Πιθανή καταιγίδα κατά την επιστροφή · ','Possible thunderstorm on your way back · '):T('Πιθανή καταιγίδα · ','Possible thunderstorm · '))+rngT(WXS.first,WXS.last)+(WXS.first._stq===3?T(' · λιγότερο βέβαιη',' · less certain')+(retSt&&PB?' · '+packTxt(PB):''):''),d:[T('Κεραυνοί','Lightning'),WXS.mm?T('μπόρες ως ','showers up to ')+mmF(WXS.mm)+T(' mm/ώρα',' mm/h'):null,WXS.gust?T('ριπές ','gusts ')+(U.windP?U.windP(WXS.gust)[0]+' '+U.windP(WXS.gust)[1]:U.wind(WXS.gust)):null].filter(Boolean).join(' · ')+'. '+(WXS.more&&WXS.more.length?T('Επίσης ','Also ')+WXS.more.map(function(x){ return rngT(x.first,x.last); }).join(', ')+'. ':'')+(WXS.inWin?(W?(stWhere()==='ret'?T('Πιθανή καταιγίδα κατά την επιστροφή. ','Possible thunderstorm on your way back. '):T('Μέσα στο παράθυρό σου. ','Inside your window. ')):T('Στις επόμενες ώρες της ημέρας. ','In the coming hours of the day. ')):W?T('Εκτός του παραθύρου σου. ','Outside your window. '):'')+T('Πρόβλεψη μοντέλου ~10 km: οι τοπικές καταιγίδες μπορεί να μη φαίνονται.','Model forecast ~10 km: local storms may not show.')});
  if(st5D) wxIt.push({p:1,g:'warn',lv:'amb',ic:'⚡',t:st5T()+T(' · το παράθυρο δεν την υπολογίζει',' · the window does not account for it'),d:T('Από 96 ώρες και μετά η πρόγνωση δείχνει κίνδυνο για τη μέρα, όχι ώρα. Ο Δείκτης και η καλύτερη ώρα ΔΕΝ τον μετράνε. Ξαναδές 1–2 μέρες πριν.','From 96 hours on the forecast shows a risk for the day, not an hour. The Index and the best time do NOT count it. Check again 1–2 days before.')}); /* m-fc-storm3 */
  if(warn1&&retQ) wxIt.push({p:2,g:'warn',lv:retRed?'red':'amb',ic:'!',t:warn1});
  if(sqTx&&!bad&&!stay) wxIt.push({p:3,g:'warn',lv:'amb',ic:'≋',t:sqTx});
  if(WXF) wxIt.push({p:4,g:WXF.lv==='info'?'info':'warn',lv:WXF.lv,ic:'▒',t:(fogW.length?T('Πιθανή ομίχλη στην καλύτερη ώρα · ','Possible fog at the best time · '):T('Πιθανή ομίχλη · ','Possible fog · '))+fogR(WX.runs(h24,WX.isFog))+(WXF.txt?' · '+WXF.txt+T(' (εκτίμηση)',' (estimate)'):''),d:(WXF.txt?T('Ορατότητα ','Visibility ')+WXF.txt+T(' (εκτίμηση). ',' (estimate). '):'')+(wxProf==='boat'?T('Στο σκάφος: φώτα ναυσιπλοΐας, και ραντάρ/AIS αν έχεις.','On the boat: navigation lights, and radar/AIS if you have them.'):wxProf==='spear'?T('Δύσκολα σε βλέπουν στη σημαδούρα.','Boats may not see your float.'):'')});
  if(warn1&&!retQ) wxIt.push({p:5,g:'warn',lv:'amb',ic:'!',t:warn1});
  if(WXR&&WXR.inW&&!bad&&!stay) wxIt.push({p:6,g:WXR.inW.lvl>=3?'warn':'cond',lv:WXR.inW.lvl>=3?'amb':'info',ic:'💧',t:(WXR.inW.shw?T('Μπόρες ','Showers '):T('Βροχή ','Rain '))+rRng(rngT)+' · '+[T('ελαφριά','light'),T('ελαφριά','light'),T('μέτρια','moderate'),T('δυνατή','heavy')][WXR.inW.lvl]+' ('+mmF(WXR.inW.tot)+' mm)',d:T('Ως ','Up to ')+mmF(WXR.inW.max)+T(' mm/ώρα.',' mm/h.')});
  else if(WXR&&WXR.pre) wxIt.push({p:6,g:'cond',lv:'info',ic:'💧',t:T('Βροχή ως ','Rain until ')+hh((WXR.pre.last.hr+1)%24)+' · '+mmF(WXR.pre.tot)+' mm',d:T('Περνά πριν φύγεις.','Clears before you go.')});
  var nightWx=W&&whs.some(isNightH);
  if(WXT){ var tCold=wxProf==='boat'&&nightWx&&WXT.cold<WX.C.coldNight, tHot=!nightWx&&WXT.hot>=WX.C.hot;
    wxIt.push({p:7,g:tCold||tHot?'warn':'cond',lv:tCold||tHot?'amb':'info',ic:'🌡',t:(WXT.lo.temp!=null?T('Αέρας ','Air ')+(U.temp?U.temp(WXT.lo.temp):Math.round(WXT.lo.temp)+'°')+' · ':'')+T('αισθάνεσαι ','feels like ')+(U.temp?U.temp(WXT.cold):WXT.cold+'°')+T(' στη ',' at ')+hh(WXT.lo.hr),d:wxProf==='boat'&&WXT.move!=null?T('Στο σκάφος σε κίνηση ~','On a moving boat ~')+(U.temp?U.temp(WXT.move):WXT.move+'°')+T(' (εκτίμηση).',' (estimate).'):null}); }
  if(darkAt!=null) wxIt.push({p:8,g:'info',lv:'info',ic:'☾',t:T('Νυχτώνει ','Dark from ')+B.hm(Math.round(darkAt))});
  wxIt.sort(function(a,b){ return a.p-b.p; }); var wxTop=wxIt.filter(function(x){ return x.g==='warn'; })[0]||null;
  var warn1o=warn1; if(wxTop&&wxTop.t!==warn1) warn1=wxTop.t; var wxMore=wxTop&&wxIt.some(function(x){ return x!==wxTop&&(x.g==='warn'||x.ic==='💧'); })?wxIt.length-1:0; /* «+N» μόνο όταν υπάρχει κι άλλη προειδοποίηση ή βροχή (όχι για σκέτες πληροφορίες, ώστε η κάρτα να χωρά) */
  var rainTx=null; if(WXR&&!bad&&!stay){ rainTx=WXR.inW?'💧 '+rRng(function(a,b){ return hh(a.hr)+'–'+hh((b.hr+1)%24); })+' · '+mmF(WXR.inW.tot)+' mm'+(WXR.inW.shw?T(' · μπόρες',' · showers'):''):WXR.pre?'💧 '+T('βροχή ως ','rain until ')+hh((WXR.pre.last.hr+1)%24)+T(' · περνά πριν φύγεις',' · clears before you go'):null; } /* m-fc-wx: mm και ώρες· «περνά πριν φύγεις» = πληροφορία, όχι προειδοποίηση */
  var feelTx=WXT&&!bad&&!stay&&(WXT.cold<=10||WXT.hot>=WX.C.hot)?T('αισθάνεσαι ','feels like ')+(U.temp?U.temp(WXT.cold):WXT.cold+'°')+T(' στη ',' at ')+hh(WXT.lo.hr):null; /* m-fc-wx: στην πιο κρύα ώρα του παραθύρου */
  var xtra=[feelTx,darkAt!=null?T('σκοτάδι από ','dark from ')+B.hm(Math.round(darkAt)):null,rainTx||(rainQ&&!WXR?T('βροχή από ','rain from ')+hh(rainQ.hr):null),nightW?T('νύχτα: δύσκολα σε βλέπουν ή σε βρίσκουν','night: harder to be seen or found'):null].filter(Boolean);
  if(fogW.length&&!bad&&!stay&&!(wxTop&&wxTop.ic==='▒')) xtra.unshift(T('ομίχλη ','fog ')+fogR(WX.runs(whs,WX.isFog))+(WXF.txt?' ('+WXF.txt+')':'')); /* άλλη προειδοποίηση είναι πρώτη: η ομίχλη της καλύτερης ώρας μένει ορατή */
  var nearW=!missW&&!bad&&!stay&&W?nearOf(whs,fc):null; /* m-near-lim */
  var seaWarn=!!wzE||!!warn1||stRed; /* m-fc-fix3 D6: η νύχτα μόνη της δεν κάνει το κουτί κίτρινο· μένει ως ουδέτερη σημείωση (xtra) και η κεφαλίδα γράφει «Εντός ορίων» */ if(warn1) xtra=xtra.filter(function(t){ return !/^(νύχτα|night)/.test(t); }); if(ndW) xtra.push(T('χωρίς στοιχεία ακτής','no shore data')); if(D._damE&&!stay) xtra.push(D._damOn==='ask'?T('έλεγξε αν είναι ανοιχτό','check that it is open'):T('το φράγμα κλείνει ','reservoir closes ')+D._damE);
  function nearLo(){ var t=B.limNearTxt(nearW); return t.charAt(0).toLowerCase()+t.slice(1); }
  var seaTxt=bad||stay?who+(W?' '+winTxt(W):'')+T(': εκτός ορίων σου',': over your limits')+((bad&&overWhy(bad))||unsafeWhy(D)?' · '+((bad&&overWhy(bad))||unsafeWhy(D)):'')+(unkD?T(' · σε ',' · in ')+unkD+T(unkD===1?' ώρα λείπει το κύμα κοντά στην ακτή':' ώρες λείπει το κύμα κοντά στην ακτή',unkD===1?' hour the waves near the shore are missing':' hours the waves near the shore are missing'):''):who+' '+winTxt(W)+(missW?': '+B.limMissTxt(missW,true).replace(/^Δ/,'δ').replace(/^W/,'w'):nearW?': '+nearLo():T(': μέσα στα όριά σου',': within your limits'))+(st5D?T(' (ενδεικτικό)',' (indicative)'):'')+(vals?' · '+vals:'')+(xtra.length&&!(bad||stay)?' · '+xtra.join(' · '):'');
  /* m-wind-note: στην ίδια πρόταση με το «μέσα στα όριά σου»· όχι σε λίμνη, ούτε όταν φαίνεται ήδη προειδοποίηση ότι ο άνεμος ή οι ριπές ανεβαίνουν· με «προς την ακτή» / «από τη στεριά» μένει, γιατί λένε μόνο κατεύθυνση (καπετάνιος P0) */
  var wnRx=/άνεμ|ριπ|wind|gust/i, wnPre=isT&&W&&!bad&&!warn1o?(D.hours||[]).filter(function(q){ return q.hr>=nh&&q.hr<W.s&&q.safe===false; })[0]:null, wnNo=lake||missW||bad||stay||retRed||(wxTop&&wxTop.ic==='≋')||(warn1o&&warn1===warn1o&&retQ&&wnRx.test(PB.why||''))||(!warn1o&&wzE&&wnRx.test(wzE))||(wnPre&&wnRx.test(overWhy(wnPre)||''))||(D.unc&&D.unc.bad);
  var wnIn=nearW?': '+nearLo():T(': μέσα στα όριά σου',': within your limits'), wnAt=wnNo?-1:seaTxt.indexOf(wnIn), wnEl=wnAt>=0&&B.windNote?B.windNote(seaTxt.slice(0,wnAt+wnIn.length),seaTxt.slice(wnAt+wnIn.length),nearW?B.limNearAct(nearW):null):null;
  if(CL) card.append(h('div',{class:'fcasea bad',role:'alert'},h('i',{'aria-hidden':'true',text:'⛔'}),h('span',{text:D._damOn==='shut'?T('Το φράγμα είναι κλειστό για ψάρεμα. Δεν δίνουμε ώρα. Όροι: Τμήμα Αλιείας.','This reservoir is closed to fishing. No time is given. Terms: Department of Fisheries.'):(D._dol?dolNm()+dolTx()+T(' (κανόνας ΕΕ, Μεσόγειος)· δεν δίνουμε καλύτερη ώρα. Διάλεξε «Όλα τα ψάρια» ή άλλο είδος.',' (EU rule, Mediterranean); no best time is given. Pick «All fish» or another species.')+dolYr(D.date):T('Απαγορεύεται','Not allowed')+T(' για ερασιτέχνες εδώ (νόμος)· δεν δίνουμε καλύτερη ώρα. Διάλεξε «Όλα τα ψάρια» ή άλλο είδος.',' for recreational anglers here (law); no best time is given. Pick «All fish» or another species.'))})));
  else if(shelOnly){ /* m-wave-ux (review ChatGPT): ΕΝΑ σύνολο τιμών για τη μέρα (μέγιστα, «έως», μονάδες χρήστη)· η τιμή της ώρας μένει στις ώρες */
    var shH=whs.filter(function(q){ return q.safe===false; }), mxOf=function(f){ var m=null; shH.forEach(function(q){ var w=wvQ(q,fc), v=w?f(w):null; if(v!=null&&isFinite(v)) m=m==null?v:Math.max(m,v); }); return m; };
    var spM=null; shH.forEach(function(q){ var v=wvV(q,fc); if(v!=null&&isFinite(v)) spM=spM==null?v:Math.max(spM,v); }); /* m-wave-ux #3: ίδια τιμή με το «Κύμα εδώ» (wvV, με τη διόρθωσή σου)· η συντηρητική κρίνει μόνο το όριο */
    var opM=mxOf(function(w){ return w.open; }), limD=null, limN=null; shH.forEach(function(q){ var l=q._lim; if(!l||l.wave==null) return; if(l.night) limN=limN==null?l.wave:Math.min(limN,l.wave); else limD=limD==null?l.wave:Math.min(limD,l.wave); });
    var vl=[spM!=null?T('Στο σημείο έως ','At the spot up to ')+U.wave(spM):null,opM!=null?T('ανοιχτά έως ','offshore up to ')+U.wave(opM):null,limD!=null&&limN!=null&&limD!==limN?T('όριο ημέρας ','day limit ')+U.wave(limD)+T(' · νύχτας ',' · night ')+U.wave(limN):T('όριό σου ','your limit ')+U.wave(limD!=null?limD:limN!=null?limN:L.wave)].filter(Boolean).join(' · ');
    card.append(h('div',{class:'fcasea shel',role:'status'},h('i',{'aria-hidden':'true',text:'⚠'}),h('span',null,h('b',{class:'fcaw1',text:who+(W&&!stay?' '+winTxt(W):'')+': '+T('μόνο σε προφυλαγμένα νερά','sheltered water only')}),h('span',{text:vl}),
      boat0?h('small',{class:'fcanoidx',text:T('Η διαδρομή μέχρι το σημείο δεν έχει αξιολογηθεί.','The route to the spot has not been assessed.')}):null))); }
  else if(unkOnly){ var ue=unkEl(unkQ,fc,'fcasea unk'); card.append(ue); }
  else if(stqOnly&&stay) card.append(h('div',{class:'fcasea warn',role:'status'},h('i',{'aria-hidden':'true',text:'⚡'}),h('span',null,h('b',{class:'fcaw1',text:stqT()}),h('span',{text:' '+T('Το μοντέλο δείχνει καταιγίδα σε όλες τις ώρες φωτός. Ξαναδές την πρόγνωση πιο κοντά στη μέρα.','The model shows thunderstorms through all daylight hours. Check the forecast again closer to the day.')})))); /* m-fc-storm3: μέρες 3–4, μόνη αιτία η πιθανή καταιγίδα → κεχριμπαρί, όχι κόκκινο «Μείνε μέσα» */
  else if(!(stRed&&!(bad||stay))) card.append(h('div',{class:'fcasea '+(bad||stay||retRed?'bad':seaWarn||nearW?'warn':missW?'na':'ok')+(missW?' miss':'')+(nearW&&!(bad||stay||retRed)?' near':''),role:bad||stay||retRed?'alert':null},h('i',{'aria-hidden':'true',text:bad||stay||retRed?'⛔':seaWarn?(wxTop&&wxTop.ic==='⚡'?'⚡':'!'):nearW?'!':missW?'?':'✓'}),h('span',null,wnEl||h('span',{text:seaTxt}),warn1&&!(bad||stay)?(wxMore>0?h('span',{class:'fcawm'},h('b',{class:'fcaw1',text:warn1}),wxMoreB()):h('b',{class:'fcaw1',text:warn1})):null,warn1&&!(bad||stay)&&wxTop&&wxTop.ic==='⚡'?stMore():null)));
  /* m-wave-ux #3: η καταιγίδα (μετά την απαγόρευση) έχει ΑΝΕΞΑΡΤΗΤΗ προτεραιότητα: μπαίνει πρώτη κάτω από τον κύκλο και όταν η μέρα είναι ⛔/⚠/?· όταν η μέρα είναι εντός, αντικαθιστά το κουτί θάλασσας (όπως πριν) */
  if(!CL&&!stRed&&!(bad||stay)&&wxTop&&wxTop.ic==='⚡'&&(st5D||(WXS&&WXS.first&&WXS.first._stq===3))){ var bx3=card.querySelector('.fcasea.warn > span'), w3=bx3&&(bx3.querySelector('.fcawm')||bx3.querySelector('.fcaw1')); if(w3&&bx3.firstChild!==w3){ bx3.insertBefore(w3,bx3.firstChild); w3.style.display='block'; } } /* m-fc-storm3: η προειδοποίηση πρώτη, τα όρια μετά */
  if(stRed&&!CL) card.insertBefore( /* m-wave-1a #5: η καταιγίδα δεν κρύβεται πίσω από το «άγνωστο τοπικό κύμα» */h('div',{class:'fcasea bad fcastorm',role:'alert'},h('i',{'aria-hidden':'true',text:'⚡'}),h('span',null,h('b',{class:'fcaw1',text:wxTop.t}),PB?h('b',{class:'fcaret',text:packTxt(PB)}):null /* ChatGPT P0: η ενέργεια αμέσως κάτω από τον τίτλο, ποτέ χωρίς το «Ξεκίνα επιστροφή ως» */,h('span',{text:wxTop.d.split('. ')[0]}),stMore(),wxMore>0?h('span',{class:'fcawm'},h('small',{class:'fcanoidx',text:T('Ο Δείκτης ψαρέματος δεν κρίνει την ασφάλεια.','The fishing Index does not judge safety.')}),wxMoreB()):h('small',{class:'fcanoidx',text:T('Ο Δείκτης ψαρέματος δεν κρίνει την ασφάλεια.','The fishing Index does not judge safety.')}))),card.querySelector('.fcatop')?card.querySelector('.fcatop').nextSibling:null); /* κάτω από τον κύκλο (πάνω δεξιά είναι το κουμπί τόπου) */ /* m-fc-wx: πιθανή καταιγίδα με CAPE > 800 μέσα στο παράθυρο → κόκκινο, πρώτο */
  function wxMoreB(){ return h('button',{type:'button',class:'fcamore',text:'+'+wxMore+T(' ακόμα ›',' more ›'),'aria-label':T('Όλες οι προειδοποιήσεις και συνθήκες (','All warnings and conditions (')+wxIt.length+')',onclick:function(){ wxSheet(wxIt,wxProf); }}); }
  /* --- κεχριμπαρί: εκτός ορίων ΠΡΙΝ το παράθυρο (από τώρα) και χειροτέρευση ΜΕΤΑ (§9.4) --- */
  if(W&&!bad){ var amb=[];
    if(isT){ var pre=(D.hours||[]).filter(function(q){ return q.hr>=nh&&q.hr<W.s&&q.safe===false&&!q._dam; });
      if(pre.length&&!warn1o){ var ow=overWhy(pre[0]); /* m-fcd-days: μία προειδοποίηση — αν υπάρχει ήδη στο κουτί θάλασσας, όχι κι αυτή */ amb.push(winTxt({s:pre[0].hr,e:pre[pre.length-1].hr})+T(' εκτός ορίων σου',' over your limits')+(ow?': '+ow:'')+T(' · βγες μετά τις ',' · go after ')+hh(pre[pre.length-1].hr+1)); } }
    var wz=warn1o?null:wzE; if(wz) amb.push(wz+T(' · γύρνα ως τις ',' · be back by ')+hh(+((wz.match(/(\d\d):00/)||[0,W.e+1])[1])));
    amb.forEach(function(t){ card.append(h('p',{class:'fcaamb',text:t})); }); }
  if(D.unc&&D.unc.bad) card.append(h('p',{class:'fcaamb',text:'⚠ '+T('Τα μοντέλα διαφωνούν για τον άνεμο (','The models disagree about the wind (')+D.unc.lo+'–'+D.unc.hi+' kn)'}));
  /* η σημείωση «τα μέτωπα συχνά έρχονται νωρίτερα» είναι στην Ανάλυση › Καιρός (κάρτα εξόδου)· η κάρτα των Ημερών πρέπει να χωρά σε μία οθόνη (fc-style) */
  if(S.k==='moved') card.append(h('p',{class:'fcanote',text:S.from&&S.from._damH?T('Σήμερα δεν μένει καλή ώρα μέσα στο ωράριο του φράγματος (','No good hour left today within the reservoir hours (')+S.from._damH+').':T('Σήμερα δεν μένει ώρα μέσα στα όριά σου με καλό Δείκτη.','No hours left today within your limits with a good Index.')}));
  /* --- επόμενη ώρα μέσα στα όρια (μόνο όταν «μείνε μέσα») --- */
  if(stay&&S.nx){ var nxl=lvl(S.nx.best); card.append(h('button',{type:'button',class:'fcanext',onclick:function(){ openDay(S.nx.date); }},h('span',{text:nxMiss?T('Επόμενη ώρα για ψάρι, όρια άγνωστα','Next time for fish, limits unknown'):T('Επόμενη ώρα μέσα στα όριά σου','Next time within your limits')}),h('b',{text:B.dayName(S.nx.date,td)+' · '+winTxt(S.nx.win)}),h('i',{class:'sc lv-'+nxl,text:String(S.nx.best)}),h('small',{text:lvWord3(nxl)}))); }
  /* --- γραμμή ώρας + λωρίδα 24 ωρών --- */
  /* m-fcd-days: σήμερα η λωρίδα = οι επόμενες 24 ώρες ΑΠΟ ΤΩΡΑ (σήμερα + αύριο)· άλλη μέρα = 00–23 */
  /* m-fc-hours: η απάντηση πάνω μένει της κάρτας (D)· η λωρίδα και η ώρα είναι της μέρας του βέλους (D1). Βάση η D.date, όχι το st.day (στο «moved» διαφέρουν) */
  var NV=navFor(o.d.date), D1=NV&&NV.full?o.d:D, isT1=D1.date===td, W1=D1===D?W:null, roll=isT1&&S.k!=='moved'&&!(NV&&NV.full), hs=roll?seq.filter(function(q){ return q._dd===D1?q.hr>=nh:q.hr<nh; }).slice(0,24):(D1.hours||[]).map(function(q){ q._dd=D1; return q; }), sel0=roll?nh:(W1?W1.s:12), si=0; hs.some(function(q,j){ if(q._dd===D1&&q.hr===sel0){ si=j; return true; } return false; });
  if(NV){ if(NV.full) si=NV.i!=null&&hs[NV.i]&&hs[NV.i].hr===NV.h?NV.i:NV.at==='last'?hs.length-1:Math.max(0,hs.findIndex(function(q){ return q.hr===NV.h; })); else if(NV.mv){ if(!roll&&hs[NV.i]&&hs[NV.i].hr===NV.h) si=NV.i; } else if(NV.roll) hs.some(function(q,j){ if(q._dd.date===NV.qd&&q.hr===NV.h){ si=j; return true; } return false; }); }   /* η ώρα που διάλεξες μένει σε κάθε ξαναζωγράφισμα */
  var p=st.place||current(), per=[]; try{ per=PF.sunMoon(D1.date,p.lat,p.lon,fc.tz||0).periods||[]; }catch(e){}
  var lns=h('div',{class:'fcahs'}), ln1=h('div',{class:'fcah1'}), ln2=h('div',{class:'fcah2'}), ln3=h('div',{class:'fcah3'}), strip=h('div',{class:'fcastrip',role:'slider',tabindex:'0','aria-label':T('Ώρα της μέρας. Σύρε ή πάτα ‹ ›.','Hour of the day. Drag or tap ‹ ›.'),'aria-valuemin':'0','aria-valuemax':String(hs.length-1)});
  var sc=hs.map(function(q){ return q.score||0; }), lo=Math.min.apply(null,sc)-8, hi=Math.max.apply(null,sc), cur=-1;
  var pc=function(min){ return Math.max(0,Math.min(100,min/1440*100)); }, ms0=Date.parse(D1.date+'T00:00:00Z')-(fc.tz||0)*60000;
  var ntOf=function(q){ var dd=q._dd||D1; return dd.rise!=null&&dd.set!=null&&(q.hr*60+30<dd.rise||q.hr*60+30>dd.set); };
  if(!roll&&D1.rise!=null&&D1.set!=null) strip.append(h('span',{class:'fcanight','aria-hidden':'true',style:{left:'0',width:pc(D1.rise)+'%'}}),h('span',{class:'fcanight','aria-hidden':'true',style:{left:pc(D1.set)+'%',right:'0'}}));
  if(roll){ var run0=-1; hs.forEach(function(q,j){ var n=ntOf(q); if(n&&run0<0) run0=j; if((!n||j===hs.length-1)&&run0>=0){ var e=n?j+1:j; strip.append(h('span',{class:'fcanight','aria-hidden':'true',style:{left:(run0/hs.length*100)+'%',width:((e-run0)/hs.length*100)+'%'}})); run0=-1; } }); }
  var bars=hs.map(function(q){ var inW=W1&&q._dd===D1&&q.hr>=W1.s&&q.hr<=W1.e, ov=q.safe===false, t0=(q._dd&&q._dd!==D1?Date.parse(q._dd.date+'T00:00:00Z')-(fc.tz||0)*60000:ms0)+q.hr*3600000, moon=per.filter(function(x){ return x.s<t0+3600000&&x.e>t0; })[0];
    /* fc-style (Κ/Λ): η μπάρα = Δείκτης (ύψος/χρώμα, ποτέ ξαναχρωματισμένη)· η θάλασσα = λεπτή λωρίδα από κάτω (g-no γεμάτη ⛔, g-shel ριγέ ⚠) */
    var b=h('i',{class:'fcab s-'+lvl(q.score)+(ov?' ov '+({shel:'g-shel',unk:'g-unk',stq:'g-shel'}[gateOf(q,fc)]||'g-no'):'')+(inW?' best':'')+(isT1&&q._dd===D1&&q.hr<nh?' past':''),style:{height:Math.round(8+24*Math.max(0,(q.score-lo)/Math.max(1,hi-lo)))+'px'}},moon?h('u',{class:moon.kind==='major'?'mj':'mn'}):null); strip.append(b); return b; });
  if(!roll) strip.append(h('div',{class:'fcaax','aria-hidden':'true'},[0,6,12,18,23].map(function(x){ return h('span',{style:{left:((x+0.5)/24*100)+'%'},text:B.pad(x)}); })));
  else { var axs=[h('span',{class:'now',style:{left:'0%'},text:T('Τώρα','Now')})]; hs.forEach(function(q,j){ if(j>=3&&j<=hs.length-2&&q.hr%6===0) axs.push(h('span',{style:{left:((j+0.5)/hs.length*100)+'%'},text:q.hr===0?new Date(q._dd.date+'T12:00:00').toLocaleDateString(EN?'en-GB':'el-GR',{weekday:'short'}).replace('.',''):B.pad(q.hr)})); }); strip.append(h('div',{class:'fcaax','aria-hidden':'true'},axs)); }
  /* m-fcd-days: σειρά ανέμου κάθε 2 ώρες (βέλος = προς τα πού φυσά, ίδιο με τον Χάρτη· νηνεμία = κύκλος· κίτρινο φόντο = προς την ακτή)
     και ζώνη βροχής ανά ώρα — στην ίδια διάταξη στηλών με τις μπάρες */
  var wrow=h('div',{class:'fcawrow','aria-hidden':'true'}), brow=h('div',{class:'fcabrow','aria-hidden':'true'});
  for(var wj=0;wj<hs.length;wj+=2){ var qa=hs[wj], qb=hs[wj+1]||qa, on=!lake&&(coastF(qa,fc).on||coastF(qb,fc).on), cm=calm(qa.wind);
    wrow.append(h('span',{class:'w'+(on?' on':''),style:{flex:String(qb===qa?1:2)}},qa.wind==null?'':cm?h('i',{class:'cm',text:'○'}):h('i',{text:'↑',style:{transform:'rotate('+(((qa.dir||0)+180)%360)+'deg)'}}),qa.wind!=null&&!cm?h('small',{text:U.windP?U.windP(qa.wind)[0]:String(Math.round(qa.wind))}):null)); }
  var hasR=false, hasS=false, hasF=false;
  hs.forEach(function(q,j){ var rn=q.code!=null&&((q.code>=51&&q.code<=67)||(q.code>=80&&q.code<=82)), rl=WX&&typeof q.mm==='number'?(WX.isRain(q)?WX.lvl(q.mm):0):(rn?1:0), ts=(WX?WX.isStorm(q):(q.code!=null&&q.code>=95))&&q._stq!==5, fg=WX&&!lake&&WX.isFog(q);
    if(rl) hasR=true; if(ts) hasS=true; if(fg) hasF=true; /* m-fc-wx: 3 εντάσεις βροχής (ύψος), ⚡ καταιγίδα, διαγράμμιση ομίχλης — σύμβολο/μοτίβο, όχι μόνο χρώμα */
    var tsPrev=j>0&&WX&&WX.isStorm(hs[j-1])&&hs[j-1]._stq!==5; brow.append(h('span',{class:(rl?'rn r'+rl:'')+(ts?' ts':'')+(ts&&stRed&&inWin(q)?' tsr':'')+(fg?' fg':'')},ts&&(!tsPrev||j%4===0)?h('b',{text:'⚡'}):null)); }); /* ⚡ στην αρχή κάθε διαστήματος και ανά 4 ώρες (χωράει στα 360) */
  if(hasR||hasS||hasF) brow.classList.add('has');
  var arr=function(dp){ return dp==null?'':Math.abs(dp)<0.6?'→':dp>0?'↑':'↓'; };
  var tl1=h('div',{class:'fcat'}), tl2=h('div',{class:'fcat'}), tl3=h('div',{class:'fcat'}), tiles=h('div',{class:'fcatiles',role:'group'},tl1,tl2,tl3);
  var fcFt=h('p',{class:'fcaft',role:'status',hidden:true}), NDs=navDays();
  function ends(){ if(!prev||!next) return; var q=hs[cur], k=NDs.indexOf(q._dd.date); prev.setAttribute('aria-disabled',String(cur===0&&k===0&&q.hr===0)); next.setAttribute('aria-disabled',String(cur===hs.length-1&&k===NDs.length-1&&q.hr===23)); }
  function set(i,tick){ i=Math.max(0,Math.min(hs.length-1,i)); if(i===cur) return; cur=i; var q=hs[i]; st.shown={d:q._dd.date,h:q.hr}; if(tick) st.nav=roll?{d:td,home:td,roll:true,qd:q._dd.date,h:q.hr}:{d:o.d.date,h:q.hr,i:i,full:D1===o.d&&(!isT1||!!(NV&&NV.full)),home:o.d.date,mv:D1!==o.d}; bars.forEach(function(b,j){ b.classList.toggle('sel',j===i); }); strip.setAttribute('aria-valuenow',String(i)); strip.setAttribute('aria-valuetext',navLab(q._dd.date,q.hr)); ends();
    if(tick){ try{ navigator.vibrate&&navigator.vibrate(6); }catch(e){} }
    var tag=isT1&&q._dd===D1&&q.hr===nh?T('τώρα','now'):(W1&&q._dd===D1&&q.hr===W1.s?T('καλύτερη','best'):(isT1&&q._dd===D1&&q.hr<nh?T('πέρασε','passed'):''));
    var psd=isT1&&q._dd===D1&&q.hr<nh, dup=i>0&&hs[i-1].hr===q.hr&&hs[i-1]._dd===q._dd; navLn(ln1,q._dd.date,q.hr,dup);
    lns.replaceChildren(tag?h('span',{class:'fcah1t'+(psd?' fcapst':''),text:tag}):'',psd&&q.score!=null?h('span',{class:'fcapill lv-'+lvl(q.score),text:T('Δείκτης ','Index ')+q.score}):'',psd&&q.safe!==false&&!q.closed?'':q.closed?h('span',{class:'fcapill ov',text:'⛔ '+T('απαγορεύεται','not allowed')}):q._dam?h('span',{class:'fcapill ov','aria-label':overWhy(q),text:'⛔ '+T('Κλειστό','Closed')}):q.safe===false?(gateOf(q,fc)==='stq'?h('span',{class:'fcapill shel',title:stqT(),'aria-label':stqT()},h('span',{'aria-hidden':'true',text:'! ⚡ '+T('Πιθανή','Possible')})):gateOf(q,fc)==='shel'?h('span',{class:'fcapill shel',title:shelTxt(q,fc).slice(2),'aria-label':shelTxt(q,fc).slice(2)},h('span',{'aria-hidden':'true',text:'⚠ '+T('Προφυλαγμένα','Sheltered')})): /* m-wave-ux: σύντομο (δεν χωρούσε στα 360/390 px), πλήρες στο aria-label/title */gateOf(q,fc)==='unk'?h('span',{class:'fcapill unk',title:UNK1(),'aria-label':UNKS()},qIco(),h('span',{'aria-hidden':'true',text:T('Άγνωστο','Unknown')})):h('span',{class:'fcapill ov',title:T('Εκτός των ορίων σου','Over your limits'),'aria-label':T('Εκτός των ορίων σου','Over your limits')},h('span',{'aria-hidden':'true',text:'⛔ '+T('Εκτός','Over')}))):h('span',{class:'fcapill lv-'+lvl(q.score),text:(sp?T('Δείκτης ','Index ')+sp.n+' ':T('Δείκτης ','Index '))+q.score}));
    var gst=q.gust!=null&&q.wind!=null&&q.gust-q.wind>=4?T(' · ριπές ',' · gusts ')+U.windP(q.gust)[0]:'';
    var nx3=hs[i+3]||null, dp=nx3&&q.pres!=null&&nx3.pres!=null?nx3.pres-q.pres:null;
    /* fc-style (Η): 2 γραμμές: άνεμος · ριπές  /  κύμα · νερό */
    ln2.textContent=q.wind!=null?(calm(q.wind)?T('Νηνεμία','Calm'):U.wind(q.wind)+' '+windWord(q.dir))+gst:''; ln2.title=q.pres!=null?(U.press?U.press(q.pres):Math.round(q.pres)+' hPa')+' '+arr(dp):''; /* fc-style (Η): η πίεση στις Λεπτομέρειες (Γιατί › πίεση, Γραφήματα): δεν μετρά στον Δείκτη */
    var wtq=lake?'':wvTxt(q,fc,'short');
    ln3.textContent=wtq?T('κύμα ','waves ')+wtq+(q.period!=null?' · '+Math.round(q.period)+'\u00a0s':''):'';
    var wtx=(!lake&&q.sst!=null)?T('νερό ','water ')+(U.temp?U.temp(q.sst):Math.round(q.sst)+' °C'):(q.temp!=null?T('αέρας ','air ')+(U.temp?U.temp(q.temp):Math.round(q.temp)+' °C'):null); if(wtx) ln2.textContent=(ln2.textContent?ln2.textContent+' · ':'')+wtx;
    /* m-fcd-days: 3 πλακίδια της επιλεγμένης ώρας (κύμα στο σημείο · άνεμος · θερμ. θάλασσας) */
    var wo=lake?null:waveOf(q,fc), cfq=lake?null:coastF(q,fc);
    var nl1=!lake&&noLoc(q,fc); /* m-wave-1a #4: χωρίς τοπική εκτίμηση η τιμή είναι του ανοιχτού, όχι «εδώ» */
    tl1.replaceChildren(h('small',{text:lake?T('Αέρας','Air'):nl1?T('Κύμα ανοιχτά','Offshore waves'):T('Κύμα εδώ','Wave here')}),h('b',{text:lake?(q.temp!=null?(U.temp?U.temp(q.temp):Math.round(q.temp)+' °C'):'—'):nl1?(offV(q,fc)!=null?U.wave(offV(q,fc)):'—'):(wo?(wvV(q,fc)!=null?U.wave(wvV(q,fc)):wvTxt(q,fc,'short')):(q.wave!=null?U.wave(q.wave):'—')) /* m-fc-fix3 C2: μονάδα του χρήστη (όχι σταθερό «m»)· ίδια τιμή με το «Κύμα εδώ» της Θάλασσας (wvV) */}),h('span',{text:lake?'':(wo&&wo.open!=null?B.num(wo.open,1)+' m '+T('ανοιχτά','offshore'):(q.period!=null?Math.round(q.period)+'\u00a0s':''))}));
    tl2.replaceChildren(h('small',{text:T('Άνεμος','Wind')}),h('b',{text:q.wind==null?'—':calm(q.wind)?T('Νηνεμία','Calm'):(U.windP?U.windP(q.wind)[0]+' '+U.windP(q.wind)[1]:U.wind(q.wind))+' '+windWord(q.dir)}),h('span',{text:(q.gust!=null?T('Ριπές ','Gusts ')+(U.windP?U.windP(q.gust)[0]+' '+U.windP(q.gust)[1]:U.wind(q.gust)):'')+(cfq&&cfq.on?T(' · προς την ακτή',' · onshore'):cfq&&cfq.off?T(' · από τη στεριά',' · offshore wind'):'')}));
    if(!lake&&q.temp!=null){ tl3.replaceChildren(h('small',{text:T('Αέρας','Air')}),h('b',{text:U.temp?U.temp(q.temp):Math.round(q.temp)+' °C'}),h('span',{text:[q.atp!=null?T('αισθ. ','feels ')+(U.temp?U.temp(q.atp):Math.round(q.atp)+'°'):null,q.sst!=null?T('Νερό ','Water ')+(U.temp?U.temp(q.sst):Math.round(q.sst)+' °C'):null,q.pres!=null?(U.press?U.press(q.pres):Math.round(q.pres)+' hPa')+' '+arr(dp):null].filter(Boolean).join(' · ')})); } else /* m-fc-wx: όχι 4ο πλακίδιο· ο αέρας και το «αισθάνεσαι» στο 3ο, το νερό από κάτω */
    tl3.replaceChildren(h('small',{text:lake?T('Πίεση','Pressure'):T('Νερό','Water')}),h('b',{text:lake?(q.pres!=null?(U.press?U.press(q.pres):Math.round(q.pres)+' hPa'):'—'):(q.sst!=null?(U.temp?U.temp(q.sst):Math.round(q.sst)+' °C'):'—')}),h('span',{text:!lake&&q.pres!=null?(U.press?U.press(q.pres):Math.round(q.pres)+' hPa')+' '+arr(dp):''}));
    [tl1,tl2,tl3].forEach(function(x){ var sp=x.querySelector('span'); if(sp&&sp.textContent) x.title=sp.textContent; });
    var ovw=q.safe===false&&!q.closed?overWhy(q):''; fcFt.textContent=(ovw?ovw.charAt(0).toUpperCase()+ovw.slice(1)+'. ':'')+(psd?T('Υπολογισμένος Δείκτης, όχι μέτρηση.','Calculated Index, not a measurement.'):''); fcFt.hidden=!fcFt.textContent;
    tiles.setAttribute('aria-label',[tl1,tl2,tl3].map(function(x){ return x.textContent; }).join('. ')); } /* fc-style (Η): το νερό δίπλα στον άνεμο, ώστε κάθε γραμμή να χωρά σε μία */
  /* σύρσιμο: όλη η λωρίδα, κούμπωμα ανά ώρα, ξεκινά μετά από ~8 px οριζόντια ώστε η κάρτα να κυλά κάθετα */
  navDrag(strip,function(){ return hs.length; },function(i){ set(i,true); },function(){ return cur; });
  /* ένας κανόνας: κάθε βέλος που περνά τα μεσάνυχτα αλλάζει μέρα, και μέσα από το 24ωρο. ‹ από το «τώρα» → μία ώρα πίσω, λωρίδα 00–23 */
  var prev=navArr(-1,function(){ var q=hs[cur], b=hs[cur-1]; if(b&&b._dd===q._dd){ set(cur-1,true); navSay(ln1.textContent); return; } if(roll&&!b&&q.hr>0){ goHour(D1.date,q.hr-1,'p'); return; } if(b){ goHour(b._dd.date,'last','p'); return; } if(!navEdge(D1.date,-1,'p')) end(-1); });
  var next=navArr(1,function(){ var q=hs[cur], b=hs[cur+1]; if(b&&b._dd===q._dd){ set(cur+1,true); navSay(ln1.textContent); return; } if(b){ goHour(b._dd.date,'first','n'); return; } if(roll&&q.hr<23&&q._dd!==D1){ goHour(q._dd.date,q.hr+1,'n'); return; } if(!navEdge(q._dd.date,1,'n')) end(1); });
  function end(d){ fcFt.textContent=navEnd(d); fcFt.hidden=false; }
  var hasMoon=per.length>0, hasOv=hs.some(function(q){ return q.safe===false; });
  ln2.hidden=true; ln3.hidden=true; /* m-fcd-days: οι τιμές της ώρας στα 3 πλακίδια */
  card.append(navHead(roll?T('Επόμενες 24 ώρες','Next 24 hours'):isT1?T('Σήμερα 00–23','Today 00–23'):T('Όλη η μέρα 00–23','Whole day 00–23'),!roll||!!NV),h('div',{class:'fcahour'},prev,h('div',{class:'fcahl'+(NV&&NV.ch?' fcaflash':'')},ln1,lns,ln2,ln3),next),strip,wrow,brow,
    hasR||hasS||hasF?h('div',{class:'fcawleg','aria-hidden':'true'},hasR?h('span',{class:'k rn',text:T('βροχή','rain')}):null,hasS?h('span',{class:'k ts',text:'⚡ '+(hs.some(function(q){ return q._stq===3; })&&!hs.some(function(q){ return q.code!=null&&q.code>=95&&!q._stq; })?T('πιθανή καταιγίδα','possible thunderstorm'):T('καταιγίδα','storm'))}):null,hasF?h('span',{class:'k fg',text:T('ομίχλη','fog')}):null):null,
    tiles,fcFt,
    h('div',{class:'fcaleg'},W?h('span',{class:'k best',text:T('καλύτερες','best')}):null,hasOv?h('span',{class:'k ov',text:T('εκτός ορίων','over limits')}):null,h('span',{class:'k night',text:T('νύχτα','night')}),hasMoon?h('span',{class:'k moon',text:T('σελήνη','moon')}):null));
  set(si,false); if(NV) NV.ch=false; navKeep(card);
  /* m-fcd-days: TalkBack — η λωρίδα ως ένα στοιχείο με περίληψη */
  try{ var rq=hs.filter(function(q){ return q.code!=null&&((q.code>=51&&q.code<=67)||(q.code>=80&&q.code<=82)); })[0], dk=hs.filter(ntOf)[0];
    strip.setAttribute('aria-description',[roll?T('Επόμενες 24 ώρες','Next 24 hours'):B.dayName(D.date,td),W&&!stay?T('παράθυρο ','window ')+winTxt(W)+', '+T('Δείκτης ','Index ')+S.sc:null,warn1,rq?T('βροχή ','rain ')+relT(rq):null,dk?T('σκοτάδι ','dark ')+relT(dk):null,WXS?T('πιθανή καταιγίδα ','possible thunderstorm ')+rngT(WXS.first,WXS.last):null,WXF?T('πιθανή ομίχλη ','possible fog ')+fogR(WX.runs(h24,WX.isFog)):null].filter(Boolean).join('. ')); }catch(e){}
  /* --- γιατί (βοηθούν ▲) + Λεπτομέρειες --- */
  var why=null; try{ if(W&&PF.explainHour){ var pk=null; whs.forEach(function(q){ if(q.score!=null&&(!pk||q.score>pk.score)) pk=q; }); if(pk){ var smx=PF.sunMoon(D.date,+p.lat,+p.lon,fc.tz!=null?fc.tz:-new Date().getTimezoneOffset()), ex=PF.explainHour(smx,pkPF(pk),sp||spPF());
      var LB={pt:T('πίεση','pressure'),sky:T('ουρανός','sky'),water:T('νερό','water'),time:T('ώρα & σελήνη','time & moon'),learn:T('ευρήματα','findings'),wind:T('ήπιος άνεμος','light wind'),wave:T('ήρεμη θάλασσα','calm sea')};
      var up=(ex&&ex.parts||[]).filter(function(x){ return LB[x.k]&&x.d>=2; }).sort(function(a,b){ return b.d-a.d; }).slice(0,3); if(up.length) why=T('Βοηθούν: ','Helps: ')+up.map(function(x){ return '▲ '+LB[x.k]; }).join(' · ');
      /* score-gate: με τον νέο Δείκτη, οι ομάδες που βοηθούν (μόνο ψάρια) */
      if(pk.scoreOld!=null&&PF.explainHour2){ var e2=PF.explainHour2(smx,pkPF(pk),{sp:sp||spPF()}); if(e2){ var gu=e2.groups.filter(function(x){ return x.d>=2; }).sort(function(a,b){ return b.d-a.d; }).slice(0,3); why=gu.length?T('Βοηθούν: ','Helps: ')+gu.map(function(x){ var k=x.k.slice(6); return '▲ '+T(RG[k][0],RG[k][1]).toLowerCase(); }).join(' · '):null; } } } } }catch(e){}
  var det=page.querySelector('details.fcmore');
  AN.last={D:D,W:W,fc:fc,sc:S.sc,holder:det}; var openD=function(tab){ if(det) detSheet(page,det,{D:D,W:W,fc:fc,sc:S.sc},tab); }; /* forecast-b: ένα φύλλο με καρτέλες */
  /* m-fcd-days: χωρίς ξεχωριστή γραμμή «Βοηθούν» (η εξήγηση στην «Ανάλυση › Γιατί»)· το «Πού να πάω» ως εικονίδιο 44 px στη γωνία της κάρτας — έτσι χωρά σε μία οθόνη */
  card.append(h('button',{type:'button',class:'fcawhere','aria-label':T('Πού να πάω','Where to go'),title:T('Πού να πάω','Where to go'),onclick:whereGo},ik('pin')));
  if(why) card.setAttribute('aria-description',why);
  /* --- ενέργειες --- */
  var acts=h('div',{class:'fcaact'}), planE=null;
  /* m-fcd-days (απόφαση Dinos 15/12 22:44: σχέδιο Β + τα 2 κουμπιά του Α): «Υπενθύμιση» (outline) + «Ανάλυση ›»· το «Πού να πάω» στη γραμμή «Βοηθούν» */
  if(stay&&S.nx){ var nd=S.nx; acts.append(h('button',{type:'button',class:'btn',onclick:function(){ openDay(nd.date); }},'→ '+B.dayName(nd.date,td))); }
  /* m-fc-fix #10: το κουμπί γράφει την ώρα που ΑΡΧΙΖΕΙ το παράθυρο (η ειδοποίηση έρχεται 1 ώρα πριν)· όχι όταν το παράθυρο έχει ήδη αρχίσει */
  var wStarted=isT&&W&&W.s*60<=nowHr()*60+(st.fc&&st.fc.nowLocal?+st.fc.nowLocal.slice(14,16):0);
  if(!stay&&!noSig&&W&&D.date>=td&&B.plans&&!wStarted){ var pl=B.plans.get(D.date), rmTxt=(isT?'':new Date(D.date+'T12:00:00').toLocaleDateString(EN?'en-GB':'el-GR',{weekday:'short'}).replace('.','')+' ')+B.pad(W.s)+':00';
    acts.append(h('button',{type:'button',class:'btn fcarem'+(pl?' on':''),title:T('Η ειδοποίηση έρχεται 1 ώρα πριν','The notification comes 1 hour before'),onclick:function(){ var pb=planBtn(D); pb.click(); }},pl?'✓ '+T('Υπενθύμιση ','Reminder ')+rmTxt:'🔔 '+T('Υπενθύμιση ','Reminder ')+rmTxt)); }
  if(det) acts.append(h('button',{type:'button',class:'btn pri fcadet',text:T('Ανάλυση ›','Analysis ›'),onclick:function(e){ openD(e.currentTarget.dataset.tab||null); e.currentTarget.dataset.tab=''; }}));
  /* m-plan-cta (Μ13.27): το Σχέδιο εξόδου είχε μείνει στο κρυμμένο κομμάτι της παλιάς προβολής. Κρατά σημείο, μέρα και ώρα· τίποτα δεν ξεκινά ούτε ειδοποιεί επαφή πριν από την Έναρξη */
  if(D.date>=td&&B.planSheet&&B.plans&&!CL){ var hasP=B.plans.get(D.date), pe=h('button',{type:'button',class:'btn fcaplan',text:hasP&&hasP.dep?T('Σχέδιο εξόδου ›','Trip plan ›'):T('Ετοίμασε έξοδο ›','Plan a trip ›'),onclick:function(){ var p0=st.place||current(), nv=st.nav&&st.shown&&st.shown.d===D.date?st.shown.h:null; B.planSheet(D.date,{place:p0&&p0.lat!=null?{id:p0.id,name:p0.gps?T('Η θέση μου','My location'):p0.name,lat:p0.lat,lon:p0.lon}:null,hr:nv!=null?nv:W?W.s:isT?Math.min(23,nowHr()+1):null,onSave:draw}); }}); if(acts.children.length===1) acts.append(pe); else planE=pe; } /* με Υπενθύμιση + Ανάλυση μπαίνει από κάτω: τα δύο μένουν πάνω από την κάτω μπάρα (απόφαση 15/12) */
  if(acts.children.length===1) acts.classList.add('one');
  card.append(acts); if(planE) card.append(planE);
  /* η παλιά προβολή ολόκληρη κάτω από τις «Λεπτομέρειες» (ως το κομμάτι Β) */
  if(det){ var sm=det.querySelector('summary .fdt b'), ss=det.querySelector('summary .fdt small'); if(sm) sm.textContent=T('Λεπτομέρειες','Details'); if(ss) ss.textContent=T('γιατί, ανά ώρα, γραφήματα, ήλιος και σελήνη, ακτή','why, by hour, charts, sun and moon, coast');
    var sum=det.querySelector('summary'); if(sum) sum.after(hero); else det.prepend(hero); hero.classList.add('fcaold'); det.hidden=true; det.classList.add('fcbhold'); } /* forecast-b: η παλιά προβολή κρυφή· τα κομμάτια της μπαίνουν στις καρτέλες του φύλλου */
  page.insertBefore(card,det||null);
  try{ var spr=spChips(); if(spr) page.insertBefore(spr,card); var bw=bestWeek(fc,td,D.date), dsb=page.querySelector('.dstrip'); if(bw){ if(dsb) dsb.before(bw); else page.insertBefore(bw,spr||card); } }catch(e){} /* fc-week */
  /* η λωρίδα ημερών δείχνει τη μέρα της κάρτας (μία μέρα ανά κάρτα) */
  if(S.k==='moved'){ var bar=page.querySelector('.dstrip'); if(bar) [].forEach.call(bar.children,function(b){ if(b._d) b.classList.toggle('fcasame',b._d===D.date); }); }
  return card; }
function gaugeOf(v){ var cx=60,cy=58,r=46,a0=150,a1=390,val=Math.max(0,Math.min(100,v||0)),P=function(a,rr){ return [cx+rr*Math.cos(a*Math.PI/180),cy+rr*Math.sin(a*Math.PI/180)]; },
    arc=function(f,t){ var p0=P(f,r),p1=P(t,r); return 'M'+p0[0].toFixed(1)+' '+p0[1].toFixed(1)+' A'+r+' '+r+' 0 '+(t-f>180?1:0)+' 1 '+p1[0].toFixed(1)+' '+p1[1].toFixed(1); }, av=a0+(a1-a0)*val/100, o='<svg class="gauge" viewBox="0 0 120 112" aria-hidden="true"><path class="gt" d="'+arc(a0,a1)+'"/>';
  if(val>0) o+='<path class="gv" d="'+arc(a0,Math.max(a0+1,av))+'"/>'; for(var i=0;i<=10;i++){ var a=a0+(a1-a0)*i/10,q0=P(a,r+8),q1=P(a,r+(i%5?11:13)); o+='<line class="gk'+(i*10<=val?' on':'')+(i%5?'':' mj')+'" x1="'+q0[0].toFixed(1)+'" y1="'+q0[1].toFixed(1)+'" x2="'+q1[0].toFixed(1)+'" y2="'+q1[1].toFixed(1)+'"/>'; }
  var m=P(av,r); o+='<circle class="gm" cx="'+m[0].toFixed(1)+'" cy="'+m[1].toFixed(1)+'" r="5.5"/>'; var w=document.createElement('span'); w.innerHTML=o+'</svg>'; return w.firstChild; }
/* ---------- forecast-b (Πρόγνωση Β, spec 11/12 §3): «Λεπτομέρειες» = ένα φύλλο με καρτέλες Γιατί · Γραφήματα · Ώρες · Ήλιος & σελήνη · Ακτή ----------
   Τα υπάρχοντα κομμάτια της παλιάς προβολής μετακινούνται στην καρτέλα τους όσο είναι ανοιχτό το φύλλο και επιστρέφουν όταν κλείνει (ίδια λειτουργία,
   ίδιοι ακροατές). Καινούρια: ανάλυση Τσίμπημα/Δείκτης, 3 γραμμές πίεσης με την περίοδό τους, πίνακας ωρών (2 όψεις), πρώτο/τελευταίο φως. */
/* m-fcd-details (C2a, 1.14.303, Dinos 16/12 21:10 «Ναι»): 5 καρτέλες εικονίδιο + λέξη — Σύνοψη · Καιρός (Γράφημα | Ώρες) · Θάλασσα · Σελήνη · Σημείο (ακτή + βυθός).
   Τα παλιά κλειδιά (διευθύνσεις, alkyon-fcb-tab, AK.fcDetails('why'…)) αντιστοιχίζονται στα νέα. */
var DTABS=[['sum',T('Σύνοψη','Summary')],['wx',T('Καιρός','Weather')],['sea',T('Θάλασσα','Sea')],['moon',T('Σελήνη','Moon'),T('Ήλιος και σελήνη','Sun and moon')],['spot',T('Σημείο','Spot')]];
var OLDK={why:'sum',charts:'wx',hours:'wx',sun:'moon',coast:'spot'};
function anKey(k){ return OLDK[k]||k; }
B.fcAnKey=anKey; /* για τα tests */
var TABI={sum:'<path d="M12 3v18"/><path d="M12 7h7M12 11h4M5 15h7M8 19h4"/>',wx:'<path d="M7 18h9.5a4 4 0 0 0 .4-8A5.5 5.5 0 0 0 6.3 10.5 3.8 3.8 0 0 0 7 18z"/>',
  sea:'<path d="M2 12c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 5 2M2 17c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 5 2"/>',moon:'<path d="M19.5 14.5A8 8 0 1 1 9.5 4.5a6.3 6.3 0 0 0 10 10z"/>',
  spot:'<path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>'};
var DSEL={sum:['.hbout','details.hwhy2','.hwhy2.hzl','.hlearn','.hplan','.hworse','p.hwhy','.perschip','.mooncard','.yrs', /* m-fc-fix #11: χωρίς '.simcard' — ήταν ήδη μέσα στο fold «best» → δύο φορές η ίδια κάρτα */'details.fold[data-k=best]'],
  wx:['details.fold[data-k=pw]'],hrs:['.hcard','.nowcard'],sea:['.clar','details.fold[data-k=under]'],moon:['.hsun1','.sqb'],spot:['details.fold[data-k=expo]','.expo-none','.fcsect']};
function dayLong(ds,td){ var dt=new Date(ds+'T12:00:00'), s=dt.toLocaleDateString(EN?'en-GB':'el-GR',{weekday:'long',day:'numeric',month:'long'}); return ds===td?T('Σήμερα, ','Today, ')+s:s.charAt(0).toUpperCase()+s.slice(1); }

var RW={twilight:['λυκαυγές / σούρουπο','dawn / dusk'],midday:['μεσημέρι','midday'],speciesTod:['ώρα του είδους','the species’ time of day'],speciesDusk:['δύση (καλαμάρι)','sunset (squid)'],dentexNight:['νύχτα (η συναγρίδα τρώει τη μέρα)','night (dentex feeds by day)'],
  moonLights:['σελήνη, με φώτα','moon, with lights'],moonDark:['σκοτεινή νύχτα μετά τα μεσάνυχτα','dark night after midnight'],moonMahi:['πανσέληνος (κυνηγός)','full moon (mahi-mahi)'],moonGrouper:['σελήνη που μεγαλώνει (ροφός)','waxing moon (grouper)'],
  sstIn:['νερό μέσα στο εύρος του είδους','water within the species’ range'],sstOut:['νερό έξω από το εύρος του είδους','water outside the species’ range'],season:['εποχή του είδους','the species’ season'],sstDrop:['το νερό κρύωσε απότομα','sudden drop in water temperature'],
  turbid:['θολό νερό (βροχή / καταιγίδα)','murky water (rain / storm)'],amberjackWinter:['χειμώνας (μαγιάτικο)','winter (amberjack)'],pressureFast:['η πίεση πέφτει γρήγορα','pressure falling fast'],squidPres:['χαμηλή πίεση (καλαμάρι)','low pressure (squid)'],
  cloud:['συννεφιά τη μέρα','cloud by day'],rain:['πιθανή βροχή','likely rain'],squidWind:['άνεμος (καλαμάρι)','wind (squid)'],seabassFoam:['λίγος αφρός (λαβράκι)','some surf (seabass)'],airTemp:['θερμοκρασία αέρα','air temperature'],lightRain:['ελαφριά βροχή','light rain']};
var RG={light:['Φως & ώρα','Light & time'],moon:['Σελήνη','Moon'],water:['Νερό','Water'],weather:['Καιρός','Weather']};
/* fc-style (Θ): μία ανθρώπινη πρόταση ανά αιτία (σταθερή για την ώρα, όχι «αλλάζει γνώμη»), με τις τιμές της ώρας */
function why2Sent(r,pk,spN){ var t=function(a,b){ return T(a,b); }, sp=spN?' ('+spN+')':'', w=pk.sst!=null?(U.temp?U.temp(pk.sst):Math.round(pk.sst)+' °C'):null, up=r.d>0;
  switch(r.k){
    case 'twilight': return pk.hr<12?t('Λυκαυγές: από τις πιο δραστήριες ώρες','Dawn: one of the busiest times'):t('Σούρουπο: από τις πιο δραστήριες ώρες','Dusk: one of the busiest times');
    case 'midday': return t('Δυνατός ήλιος: τα ψάρια πάνε πιο βαθιά','Strong sun: fish sit deeper');
    case 'speciesTod': return up?t('Ώρα που τρώει το είδος','Feeding time for the species')+sp:t('Όχι η ώρα που τρώει το είδος','Not the species’ feeding time')+sp;
    case 'season': return up?t('Καλή εποχή για το είδος','Good season for the species')+sp:t('Όχι η εποχή του είδους','Off season for the species')+sp;
    case 'sstIn': return (w?t('Νερό ','Water ')+w+', ':'')+t('μέσα στο εύρος του είδους','within the species’ range')+sp;
    case 'sstOut': return (w?t('Νερό ','Water ')+w+', ':'')+t('έξω από το εύρος του είδους','outside the species’ range')+sp;
    case 'speciesDusk': return t('Δύση: η ώρα του καλαμαριού','Sunset: squid time');
    case 'dentexNight': return t('Νύχτα: η συναγρίδα τρώει τη μέρα','Night: dentex feeds by day');
    case 'moonLights': return t('Φεγγάρι ψηλά: τα φώτα τραβούν λιγότερο','Moon up: lights draw less');
    case 'moonDark': return t('Σκοτεινή νύχτα: τα φώτα τραβούν περισσότερο','Dark night: lights draw more');
    case 'turbid': return t('Θολό νερό μετά από βροχή ή καταιγίδα','Murky water after rain or storm');
    case 'sstDrop': return t('Το νερό κρύωσε απότομα τις τελευταίες 2 μέρες','The water cooled sharply in the last 2 days');
    case 'cloud': return t('Συννεφιά: λιγότερο δυνατό φως','Cloud: softer light');
    case 'pressureFast': return t('Η πίεση πέφτει γρήγορα','Pressure falling fast');
    default: var x=RW[r.k]; return x?T(x[0],x[1]):r.k; } }
function wavePer(s){ return s==null?'':s<6?T('κοντή, κοφτό κύμα','short, choppy'):s<10?T('μέτρια','moderate'):T('μακριά, φουσκοθαλασσιά','long, swell'); } /* m-fc-fix2 #3: λέξη για την ΠΕΡΙΟΔΟ, όχι για την κατάσταση θάλασσας */
function apportion(vals,total){ var sm=vals.reduce(function(a,v){ return a+v; },0); if(!sm||!total) return vals.map(function(){ return 0; }); var k=total/sm, ex=vals.map(function(v){ return v*k; }), fl=ex.map(function(v){ return Math.trunc(v); }), rest=total-fl.reduce(function(a,v){ return a+v; },0), ord=ex.map(function(v,i){ return [Math.abs(v-fl[i]),i]; }).sort(function(a,b){ return b[0]-a[0]; });
  for(var j=0;j<Math.abs(rest)&&j<ord.length;j++) fl[ord[j][1]]+=rest>0?1:-1; return fl; }
B.fcApportion=apportion; /* για τα tests */
function why2(pk,e2,W,fc,D){
  var srcB=function(k){ return h('em',{class:'fbsrc',text:k==='mine'?T('Τα ψάρια σου','Your catches'):T('Μελέτη','Study')}); };
  var bar=function(lab,d,sub,src){ var w=Math.min(12,Math.abs(d))/12*50; /* m-fcd-details #4: μπάρες ± γύρω από το 0 (κέντρο) */ return h('div',{class:'fbr fbr2 fbc '+(d>=0?'up':'dn')},h('span',{class:'fbl'},h('b',{text:lab}),sub?h('small',{text:sub}):null,src?srcB(src):null),h('span',{class:'fbt'},h('i',{style:d>=0?{width:w+'%',left:'50%'}:{width:w+'%',left:(50-w)+'%'}})),h('b',{class:'fbpts',text:(d>0?'+':d<0?'−':'')+Math.abs(Math.round(d))})); };
  var spN=(spCfg()||{}).n||'', raw=Math.round(e2.raw), card=Math.round(pk.score), lk=card-e2.score;
  /* m-fc-fix #2: οι πόντοι κάθε ομάδας στην κλίμακα του Δείκτη, στρογγυλεμένοι ώστε 50 + γραμμές = Δείκτης ακριβώς (πριν: «πόντοι σε κλίμακα», δεν αθροίζονταν) */
  var base=e2.base!=null?e2.base:50, sv=apportion(e2.groups.map(function(x){ return x.d; }),Math.round(e2.score)-base); e2.groups.forEach(function(x,i){ x.dd=sv[i]; });
  var gs=e2.groups.filter(function(x){ return x.dd!==0; }).sort(function(a,b){ return Math.abs(b.dd)-Math.abs(a.dd); });
  var rows=gs.map(function(gk){ var k=gk.k.slice(6), rs=e2.reasons.filter(function(r){ return r.g===k&&Math.round(r.d)!==0; }).sort(function(a,b){ return Math.abs(b.d)-Math.abs(a.d); }).map(function(r){ return why2Sent(r,pk,spN); }); return bar(T(RG[k][0],RG[k][1]),gk.dd,rs.join(' · '),'study'); });
  var LW={good:T('Καλή','Good'),fair:T('Μέτρια','Fair'),poor:T('Χαμηλή','Low')}, wv=waveOf(pk,fc)?wvTxt(pk,fc)+(pk.period!=null?' · '+T('περίοδος ','period ')+Math.round(pk.period)+'\u00a0s ('+wavePer(pk.period)+')':''):''; /* m-fc-fix2 #3: «Κύμα 1,2 m · περίοδος 6 s (μέτρια)» */ /* m-fc-fix #1: «ανοιχτά» μόνο σε πραγματικά ανοιχτή τιμή */
  var box=h('div',{class:'fbwhy'},h('p',{class:'fbtop'},h('b',{class:'sc lv-'+lvl(card),text:String(card)}),h('span',{text:LW[lvl(card)]+(spN?' · '+spN:'')})),
    h('p',{class:'fbh',text:B.pad(pk.hr)+':00'+(W&&pk.hr>=W.s&&pk.hr<=W.e?T(' (καλύτερη ώρα)',' (best hour)'):'')+T(' · 50 = μέσες συνθήκες',' · 50 = average conditions')}),
    h('h3',{text:T('Ψάρια','Fish')}),rows.length?rows:h('p',{class:'sub',text:T('Τίποτα δεν ξεχωρίζει αυτή την ώρα.','Nothing stands out at this hour.')}),
    lk?bar(T('Τα ψάρια σου','Your catches'),lk,T('από όσα έπιασες σε παρόμοιες ώρες','from your catches at similar hours'),'mine'):null,
    h('p',{class:'fbtot',text:T('Δείκτης = ','Index = ')+base+gs.map(function(x){ return (x.dd>0?' + ':' − ')+Math.abs(x.dd); }).join('')+(lk?(lk>0?' + ':' − ')+Math.abs(lk):'')+' = '+card}),
    h('h3',{text:FP()==='lake'?T('Άνεμος και ωράριο (χωριστά)','Wind and opening hours (separately)'):T('Θάλασσα (χωριστά)','Sea (separately)')}),
    (function(){ var gk=pk.safe===false?gateOf(pk,fc):'ok'; if(gk==='unk') return unkEl(pk,fc); return h('p',{class:'fbsea g-'+(gk==='stq'?'shel':gk==='ok'&&missOf([pk],fc)?'unk':gk==='ok'&&nearOf([pk],fc)?'shel':gk)+(gk==='no'?' bad':''),text:gk==='ok'?okTx(pk,fc):gk==='shel'?shelTxt(pk,fc):gk==='stq'?'! ⚡ '+stqT():'⛔ '+T('Εκτός των ορίων σου','Over your limits')+(overWhy(pk)?' · '+overWhy(pk):'')}); })(),
    wv?h('p',{class:'fbwave',text:T('Κύμα ','Wave ')+wv}):null,
    h('details',{class:'fbpres'},h('summary',{text:T('Γιατί αγνοούμε την πίεση ›','Why we ignore pressure ›')}),h('p',{class:'sub',text:FP()==='lake'?T('Δεν έχουμε μελέτες που να δείχνουν σταθερή επίδραση της πίεσης στα ψάρια των φραγμάτων. Μετρά μόνο η πολύ γρήγορη πτώση (−2). Τη βλέπεις στα Γραφήματα.','We have no studies showing a steady effect of pressure on reservoir fish. Only a very fast fall counts (−2). You can see it in Charts.'):T('Οι μελέτες σε ψάρια θάλασσας δεν βρίσκουν σταθερή επίδραση της ανόδου ή της πτώσης της πίεσης στο πόσα πιάνονται. Γι’ αυτό μετρά μόνο η πολύ γρήγορη πτώση (−2) και, για το καλαμάρι, η χαμηλή πίεση (+2). Τη βλέπεις στα Γραφήματα.','Studies on sea fish find no steady effect of rising or falling pressure on catches. So only a very fast fall counts (−2) and, for squid, low pressure (+2). You can see it in Charts.')})),
    h('p',{class:'foot',text:FP()==='lake'?T('Ο Δείκτης μετρά μόνο τα ψάρια (φως, σελήνη, καιρός). Ο άνεμος κρίνεται χωριστά με τα όριά σου. Περίοδοι solunar: παράδοση, δεν μετράμε.','The Index counts the fish only (light, moon, weather). Wind is judged separately against your limits. Solunar periods: tradition, not counted.'):T('Ο Δείκτης μετρά μόνο τα ψάρια (φως, σελήνη, νερό, καιρός). Η θάλασσα δεν αλλάζει τον αριθμό: κρίνεται χωριστά με τα όριά σου. Περίοδοι solunar: παράδοση, δεν μετράμε.','The Index counts the fish only (light, moon, water, weather). The sea does not change the number: it is judged separately against your limits. Solunar periods: tradition, not counted.')}));
  try{ var cf=simpleConf({fc:fc,td:today(),d:D,pday:Object.assign({},D,{win:W||{s:pk.hr,e:pk.hr}})}); if(cf) box.append(h('div',{class:'fbconf cf-'+cf.lv},h('b',{text:T('Βεβαιότητα πρόγνωσης: ','Forecast confidence: ')+cf.txt.toLowerCase()}))); }catch(e){}
  return box; }
/* Γιατί: Ψάρια → Τσίμπημα, Θάλασσα → Δείκτης (ακριβώς: Δείκτης − Τσίμπημα = θάλασσα) */
function whyBreak(D,W,fc,sp,sc){ try{ var p=st.place||current(), hs=(D.hours||[]).filter(function(q){ return W?(q.hr>=W.s&&q.hr<=W.e):true; }), pk=null; hs.forEach(function(q){ if(q.score!=null&&(!pk||q.score>pk.score)) pk=q; });
  /* fix-fcb (CI 14/12 18:41): ο Δείκτης της κάρτας είναι η καλύτερη ώρα της μέρας (AlkyonScore.window), που μπορεί να είναι έξω από το παράθυρο· το «Γιατί» εξηγεί αυτή την ώρα */
  if(sc!=null&&(!pk||Math.round(pk.score)!==sc)){ var nh0=D.date===today()?nowHr():-1, alt=(D.hours||[]).filter(function(q){ return q.hr>=nh0&&q.safe!==false&&q.score!=null&&Math.round(q.score)===sc; })[0]; if(alt) pk=alt; } if(!pk||!PF.explainHour) return null;
  /* score-gate (Λ, 2026.12-2): ο νέος Δείκτης = μόνο ψάρια· ακριβείς αιτίες ανά ομάδα (χωρίς «υπόλοιπο»)· η θάλασσα σε δική της ενότητα */
  if(pk.scoreOld!=null&&PF.explainHour2){ var sm2=PF.sunMoon(D.date,+p.lat,+p.lon,fc.tz!=null?fc.tz:-new Date().getTimezoneOffset()), e2=PF.explainHour2(sm2,pkPF(pk),{sp:sp||spPF()}); if(e2) return why2(pk,e2,W,fc,D); }
  var sm=PF.sunMoon(D.date,+p.lat,+p.lon,fc.tz!=null?fc.tz:-new Date().getTimezoneOffset()), ex=PF.explainHour(sm,pkPF(pk),sp||spPF()), LB={pt:T('πίεση','pressure'),sky:T('ουρανός / βροχή','sky / rain'),water:T('νερό / θερμοκρασία','water / temperature'),time:T('ώρα & σελήνη','time & moon'),learn:T('από όσα μετρήθηκαν','from what was measured')};
  var fish=(ex.parts||[]).filter(function(x){ return LB[x.k]; }), fsum=fish.reduce(function(a,x){ return a+x.d; },0), bite=pk.bite!=null?Math.round(pk.bite):Math.round(ex.score), rest=bite-50-fsum, sea=Math.round(pk.score)-bite;
  if(Math.abs(rest)>=1) fish.push({k:'rest',d:rest}); LB.rest=T('υπόλοιπα','other');
  var bar=function(lab,d){ var w=Math.min(50,Math.abs(d))*2; return h('div',{class:'fbr '+(d>=0?'up':'dn')},h('span',{class:'fbl',text:lab}),h('span',{class:'fbt'},h('i',{style:{width:w+'%'}})),h('b',{text:(d>0?'+':'')+d})); };
  var box=h('div',{class:'fbwhy'},h('p',{class:'fbh',text:B.pad(pk.hr)+':00'+(W&&pk.hr>=W.s?T(' (καλύτερη ώρα)',' (best hour)'):'')+T(' · ξεκινά από 50',' · starts at 50')}),
    h('h3',{text:T('Ψάρια','Fish')}),fish.map(function(x){ return bar(LB[x.k],x.d); }),h('p',{class:'fbtot',text:T('Τσίμπημα = 50 ','Bite = 50 ')+(fsum+rest>=0?'+ ':'− ')+Math.abs(fsum+rest)+T(' ψάρια = ',' fish = ')+bite}),
    h('h3',{text:T('Θάλασσα','Sea')}),bar(T('άνεμος, κύμα, όρια','wind, waves, limits'),sea),h('p',{class:'fbtot',text:T('Δείκτης = Τσίμπημα ','Index = Bite ')+(sea>=0?'+ ':'− ')+Math.abs(sea)+T(' θάλασσα = ',' sea = ')+Math.round(pk.score)}),
    h('p',{class:'foot',text:T('Ο Δείκτης είναι ο αριθμός της πρόγνωσης. Το Τσίμπημα μετρά μόνο τα ψάρια (φως, σελήνη, πίεση, νερό)· ο Δείκτης βάζει μέσα και τη θάλασσα σε σχέση με τα όριά σου.','The Index is the number on the forecast. Bite counts the fish only (light, moon, pressure, water); the Index adds the sea against your limits.')}));
  try{ var cf=simpleConf({fc:fc,td:today(),d:D,pday:Object.assign({},D,{win:W||{s:pk.hr,e:pk.hr}})}); if(cf) box.append(h('div',{class:'fbconf cf-'+cf.lv},h('b',{text:T('Βεβαιότητα πρόγνωσης: ','Forecast confidence: ')+cf.txt.toLowerCase()}),h('span',{text:/:/.test(cf.why)?cf.why.replace(/^[^:]*:\s*/,T('Γιατί: ','Why: ')):(cf.lv==='high'?T('Τα δεδομένα είναι πλήρη και τα μοντέλα συμφωνούν.','The data are complete and the models agree.'):'')}))); }catch(e){}
  return box; }catch(e){ return null; } }
/* Γραφήματα: 3 γραμμές πίεσης, η καθεμία με την περίοδό της (§9.8) */
/* m-fc-fix2 #1: ΜΙΑ λέξη τάσης πίεσης για όλη την Πρόγνωση (γραμμές «Πίεση», κεφαλίδα γραφήματος, κάρτα «Κάτω από την επιφάνεια»).
   Ως 6 ώρες: όρια της ένδειξης τάσης (ptrendOf: −3/−1/+1 hPa ανά 3 ώρες). Για μεγαλύτερο διάστημα: ±2,5 hPa ανά 24 ώρες = σταθερή, ≤ −6 = πέφτει γρήγορα (ανάλογα με τη διάρκεια). */
function pKey(dp,hrs){ hrs=hrs||3; if(hrs<=6){ var d=dp*3/hrs; return d<=-3?'fast':d<=-1?'fall':d>=1?'rise':'steady'; } var k=hrs/24; return dp<=-6*k?'fast':dp<=-2.5*k?'fall':dp>=2.5*k?'rise':'steady'; }
function pWord(dp,hrs){ return {fast:T('πέφτει γρήγορα','falling fast'),fall:T('πέφτει','falling'),rise:T('ανεβαίνει','rising'),steady:T('σταθερή','steady')}[pKey(dp,hrs)]; }
B.fcPKey=pKey; B.fcPWord=pWord;
function pressLines(fc,D,W){ var all=[]; allDays(fc).forEach( /* m-fc-fix #7: και οι χθεσινές ώρες (fc.past), ώστε το «Τελευταίες 3 ώρες» να υπάρχει και μετά τα μεσάνυχτα */function(x){ (x.hours||[]).forEach(function(q){ if(q.pres!=null) all.push(q); }); }); if(all.length<4) return null;
  var nowT=(fc.nowLocal||'').slice(0,13), i0=-1; all.forEach(function(q,i){ if(i0<0&&q.t&&q.t.slice(0,13)>=nowT) i0=i; }); if(i0<0) i0=0;
  var P=function(v){ return U.press?U.press(v):Math.round(v)+' hPa'; }, wd=function(d,hrs){ return pWord(d,hrs||3); }, sg=function(d){ return Math.abs(d)<0.05?'':(d>0?'+':'−')+B.num(Math.abs(d),1)+'\u00a0hPa'; }, rows=[]; /* m-fc-fix #7: ίδια όρια με την ένδειξη τάσης (ptrendOf: −3/−1/+1 hPa ανά 3 ώρες)· τιμή μόνο όταν αλλάζει, ποτέ «−0» */
  if(i0>=3){ var d3=all[i0].pres-all[i0-3].pres, w3=wd(d3); rows.push([T('Τελευταίες 3 ώρες','Last 3 hours'),w3+(Math.abs(d3)>=1&&sg(d3)?' '+sg(d3):'')]); }
  if(all[i0+24]) rows.push([T('Επόμενες 24 ώρες','Next 24 hours'),wd(all[i0+24].pres-all[i0].pres,24)+' · '+P(all[i0].pres)+' → '+P(all[i0+24].pres)]);
  if(W){ var bq=(D.hours||[]).filter(function(q){ return q.hr===W.s; })[0], bp=bq?all.indexOf(bq):-1; if(bq&&bq.pres!=null&&bp>=3) rows.push([T('Στην καλύτερη ώρα ','At the best time ')+B.pad(W.s)+':00',wd(bq.pres-all[bp-3].pres)+' · '+P(bq.pres)]); }
  return rows.length?h('div',{class:'fbpress'},rows.map(function(r){ return h('div',null,h('span',{text:r[0]}),h('b',{text:r[1]})); })):null; }
/* Ώρες: πίνακας 00–23, δύο όψεις */
function hoursTable(D,W,isT){ var nh=nowHr(), L=LIM(), lake=FP()==='lake', view='ww', wrap=h('div',{class:'fbhours'}), tb=h('div',{class:'fbtab'});
  function paint(){ tb.replaceChildren(); var hd=view==='ww'?[T('Ώρα','Hour'),T('Δείκτης','Index'),T('Άνεμος','Wind')+' ('+(U.windP?U.windP(10)[1]:'Bft')+')',lake?'':T('Κύμα','Waves')+' ('+(U.waveP?U.waveP(1)[1]:'m')+')']:[T('Ώρα','Hour'),T('Ουρανός','Sky'),T('Βροχή','Rain'),lake?T('Αέρας','Air'):T('Νερό','Water'),'hPa'];
    tb.append(h('div',{class:'fbrow fbhd'+(view==='ww'?' c4':'')},hd.map(function(x){ return h('span',{text:x}); })));
    (D.hours||[]).forEach(function(q){ if(isT&&q.hr<nh-1) return; var ov=q.safe===false, inW=W&&q.hr>=W.s&&q.hr<=W.e;
      var c=view==='ww'?[B.pad(q.hr),ov?h('i',{class:'sc lv-poor',text:'—'}):h('i',{class:'sc lv-'+lvl(q.score),text:String(q.score)}),q.wind!=null?h('span',null,q.dir!=null&&U.windP(q.wind)[0]!=='0'?h('i',{class:'nwar','aria-hidden':'true',html:'<svg viewBox="0 0 24 24" style="transform:rotate('+Math.round((q.dir+180)%360)+'deg)"><path d="M12 20V4M6 10l6-6 6 6"/></svg>'}):null,U.windP(q.wind)[0]+(q.gust!=null&&q.gust-q.wind>=4?' ('+T('ριπές ','gusts ')+U.windP(q.gust)[0]+')':'')):'',lake?'':(function(){ var v=wvV(q,st.fc); return v!=null?U.waveP(v)[0]+(q.period!=null?' · '+Math.round(q.period)+'\u00a0s':''):''; })()] /* m-fc-fix #9: χωρίς τη στήλη «Τσίμπ.» (ίδια με τον Δείκτη)· «0 (ριπές 2)», όχι «0·2» */
        :[B.pad(q.hr),h('span',{class:'skyw',html:skyImg(q.code!=null&&q.code>=51&&q.code<95&&q.rain!=null&&q.rain<40?3:q.code,q.hr)}) /* m-fc-fix #9: σύννεφο αντί για βροχή όταν η πιθανότητα είναι κάτω από 40% (σταθερό όριο) */,q.rain!=null?Math.round(q.rain)+'%':'',(lake||q.sst==null)?(q.temp!=null?Math.round(q.temp)+'°':''):Math.round(q.sst)+'°',q.pres!=null?String(Math.round(q.pres)):''];
      tb.append(h('div',{class:'fbrow'+(view==='ww'?' c4':'')+(ov?' ov':'')+(inW?' best':'')+(isT&&q.hr<nh?' past':'')},c.map(function(x){ return typeof x==='string'?h('span',{text:x}):h('span',null,x); }))); }); }
  var seg=B.seg([['ww',T('Άνεμος & κύμα','Wind & waves')],['sw',T('Ουρανός & νερό','Sky & water')]],view,function(v){ view=v; paint(); },T('Όψη','View'));
  paint(); wrap.append(seg,tb,h('p',{class:'foot'},h('i',{class:'fbsw ov','aria-hidden':'true'}),T('άνεμος πάνω από ','wind above ')+U.wind(L.wind)+(lake?'':T(' ή κύμα πάνω από ',' or waves above ')+U.wave(L.wave))+T(' (τα όριά σου, αλλάζουν στο Προφίλ) · ',' (your limits, change in Profile) · '),h('i',{class:'fbsw best','aria-hidden':'true'}),T('καλύτερες ώρες','best hours'))); return wrap; } /* m-fc-fix #9: το υπόμνημα με το ίδιο χρώμα που φαίνεται, όχι «Πορτοκαλί» */
/* m-fc-fix3 B5: ανατολή/δύση σελήνης που πέφτει μετά τα μεσάνυχτα → από την επόμενη μέρα, «00:31 (αύριο)» (πριν «–») */
function moonRS(ds,sm,lat,lon,tz){ var nx=null, gt=function(){ if(nx===null){ try{ nx=PF.sunMoon(anAdd(ds,1),lat,lon,tz)||false; }catch(e){ nx=false; } } return nx; }, tmr=T(' (αύριο)',' (tomorrow)');
  var r=sm.mrise!=null?B.hm(sm.mrise):(gt()&&gt().mrise!=null?B.hm(gt().mrise)+tmr:'–'), st0=sm.mset!=null?B.hm(sm.mset):(gt()&&gt().mset!=null?B.hm(gt().mset)+tmr:'–'); return {r:r,s:st0}; }
/* Ήλιος & σελήνη: ανατολή/δύση, πρώτο/τελευταίο φως (πολιτικό λυκόφως ≈ ±28′ στο γεωγραφικό πλάτος της Μεσογείου), φάση, άνοδος/δύση σελήνης */
function sunMoonBox(D,fc){ var p=st.place||current(), sm=null; try{ sm=PF.sunMoon(D.date,+p.lat,+p.lon,fc.tz!=null?fc.tz:-new Date().getTimezoneOffset()); }catch(e){} if(!sm) return null;
  var tw=Math.round(4*6/Math.max(0.5,Math.cos((+p.lat)*Math.PI/180))), ill=Math.round(((1-Math.cos(2*Math.PI*sm.f))/2)*100), r=function(a,b){ return h('div',null,h('span',{text:a}),h('b',{text:b})); };
  return h('div',{class:'fbsun'},r(T('Ανατολή – δύση','Sunrise – sunset'),B.hm(sm.rise)+' – '+B.hm(sm.set)),r(T('Πρώτο φως – τελευταίο φως','First light – last light'),B.hm(sm.rise-tw)+' – '+B.hm(sm.set+tw)),
    h('div',null,h('span',{text:T('Σελήνη','Moon')}),h('b',{html:moonImg(sm.f)+' '+moonName(sm.f)+' · '+ill+'%'})),(function(){ var mrs=moonRS(D.date,sm,+p.lat,+p.lon,fc.tz!=null?fc.tz:-new Date().getTimezoneOffset()); return r(T('Ανατολή – δύση σελήνης','Moonrise – moonset'),mrs.r+' – '+mrs.s); })()||sm.mrise!=null||sm.mset!=null?r(T('Ανατολή – δύση σελήνης','Moonrise – moonset'),(sm.mrise!=null?B.hm(sm.mrise):'–')+' – '+(sm.mset!=null?B.hm(sm.mset):'–')):null,
    (sm.maj||[]).length?r(T('Κύριες περίοδοι σελήνης','Major moon periods'),sm.maj.filter(function(m){ return m>=0&&m<1440; }).map(function(m){ return spanHm(m,45); }).join(' · ')):null,(sm.min||[]).length?r(T('Δευτερεύουσες περίοδοι','Minor periods'),sm.min.filter(function(m){ return m>=0&&m<1440; }).map(function(m){ return spanHm(m,30); }).join(' · ')):null, /* m-fc-fix #3: solunar ως διαστήματα (κύρια ±1 ώρα από τη μεσουράνηση, δευτερεύουσα ±30′ από ανατολή/δύση) · m-fc-fix3 B2: κύρια ±45′, όπως η μηχανή (score-config solunar.major 45) */
    h('p',{class:'foot',text:T('Περίοδοι σελήνης (solunar): παράδοση, δεν μετρούν στον Δείκτη. Στη λωρίδα ωρών φαίνονται με μωβ.','Moon periods (solunar): tradition, not counted in the Index. The hour strip marks them in purple.')})); }
/* m-fcd-analysis (1.14.302, Dinos 16/12 19:40 «ναι» 19:44, brief claude/alkyon-fc-analysis-days-brief-2026-12-16.md):
   η «Ανάλυση» γίνεται σελίδα πλήρους οθόνης (‹ πίσω, δική της διεύθυνση #forecast/analysis?d=…&t=…) με γραμμή μέρας ‹ μέρα ›,
   μενού 7 ημερών, chip για καλύτερο παράθυρο μετά τα μεσάνυχτα και σελήνη 14 ημερών με σκοτεινό παράθυρο.
   Η σελίδα της Πρόγνωσης μένει από κάτω (κρυφή) και ξαναζωγραφίζεται για τη μέρα που κοιτάς: έτσι οι καρτέλες παίρνουν στοιχεία
   της σωστής μέρας (πριν: σταθερή μέρα D, άλλη μέρα = κλείσε → πλακίδιο → ξανά). Ο Δείκτης και οι υπολογισμοί δεν αλλάζουν. */
var AN={on:false,el:null,date:null,tab:null,ctx:null,last:null,moved:[],panes:{},y:0,tried:false,menu:false};
function anRx(){ return /^#forecast\/analysis/.test(location.hash||''); }
function anUrl(){ return '#forecast/analysis?d='+AN.date+'&t='+(AN.tab||'sum')+(AN.tab==='wx'&&AN.wxv==='hours'?'&v=hours':''); }
function anRestore(){ AN.moved.forEach(function(m){ try{ m.mk.replaceWith(m.el); }catch(e){} }); AN.moved=[]; AN.panes={}; }
function anDays(){ var fc=st.fc, td=today(); return ((fc&&fc.days)||[]).filter(function(d){ return d.date>=td; }).slice(0,7); }
function anSc(d){ var fc=st.fc, td=today(); if(!d) return null; try{ var S=aState(fc,d,td,nowHr()); return S.D===d&&S.sc!=null?Math.round(S.sc):null; }catch(e){ return null; } }
function anPill(d,short){ var sc=anSc(d); if(sc!=null) return h('span',{class:'fcanpill lv-'+lvl(sc),text:String(sc)});
  var cl=d&&d.why==='closed', ov=d&&!d.safe; return h('span',{class:'fcanpill anx',text:short&&(cl||ov)?'⛔':cl?'⛔ '+T('απαγορεύεται','closed'):ov?'⛔ '+T('εκτός ορίων','over limits'):'—'}); }
function anScTxt(d){ var sc=anSc(d); return sc!=null?T('Δείκτης ','Index ')+sc:d&&d.why==='closed'?T('απαγορεύεται','closed'):d&&!d.safe?T('εκτός ορίων','over your limits'):T('χωρίς Δείκτη','no Index'); }
function anShort(ds,td,mon){ var s=new Date(ds+'T12:00:00').toLocaleDateString(EN?'en-GB':'el-GR',mon?{weekday:'short',day:'numeric',month:'short'}:{weekday:'short',day:'numeric'}).replace(/,/g,''); return (ds===td?T('Σήμερα, ','Today, '):'')+s; }
function anAdd(ds,n){ var t=new Date(ds+'T12:00:00Z'); t.setUTCDate(t.getUTCDate()+n); return t.toISOString().slice(0,10); }
function anLow(d,i){ if(i<3) return false; var cf=null; try{ cf=simpleConf({fc:st.fc,td:today(),d:d,pday:Object.assign({},d,{win:d.win||{s:6,e:18}})}); }catch(e){} return !cf||cf.lv==='low'; }
/* μετά τα μεσάνυχτα: καλύτερο κομμάτι της επόμενης μέρας πριν την ανατολή (Δείκτης ≥ 55 (όχι «μέσες συνθήκες») και πάνω από τον Δείκτη αυτής της μέρας) */
function anNight(D){ var ds=anDays(), i=ds.indexOf(D), nx=i>=0?ds[i+1]:null; if(!nx||!nx.hours) return null;
  var pre=nx.hours.filter(function(q){ return q.hr*60+60<=(nx.rise!=null?nx.rise:360); }), rb=bestRun(pre), cur=anSc(D); var Lv=typeof LVS==='function'?LVS():{fair:50}; if(!rb||rb.best<Math.max(55,Lv.fair+5)||(cur!=null&&rb.best<=cur)) return null; /* ChatGPT 16/12: όχι chip για «μέσες συνθήκες» (50) */ return {d:nx,s:rb.s,e:rb.e,sc:rb.best}; }
function anOpen(ctx,tab,noPush){ if(!ctx||!ctx.D) return;
  /* m-fcd-details #1: όταν η κάρτα «μετακινήθηκε» σε άλλη μέρα (σήμερα χωρίς παράθυρο → αύριο), η κρυφή Πρόγνωση είχε ζωγραφιστεί για ΣΗΜΕΡΑ
     και οι καρτέλες έπαιρναν στοιχεία της σήμερα. Τώρα ξαναζωγραφίζεται για τη μέρα της Ανάλυσης· στο «πίσω» επιστρέφει η μέρα που κοίταζες. */
  AN.fix=null; var home=st.day||today();
  if(ctx.D.date!==home&&!AN.on){ AN.fix={home:st.day,d:ctx.D.date}; st.view='today'; st.day=ctx.D.date; st.hour=null; anRestore(); draw(); if(AN.last&&AN.last.D&&AN.last.D.date===ctx.D.date) ctx=AN.last; }
  AN.on=true; AN.date=ctx.D.date; AN.ctx=ctx; var t0=tab||AN.tab||ls.get('alkyon-fcb-tab','sum')||'sum'; if(t0==='hours') AN.wxv='hours'; else if(t0==='charts') AN.wxv='chart'; AN.tab=anKey(t0); AN.menu=false;
  if(!DTABS.some(function(t){ return t[0]===AN.tab; })||(AN.tab==='spot'&&FP()==='lake')) AN.tab='sum';
  AN.y=window.scrollY||0; if(B.closeSheet) B.closeSheet();
  if(!noPush){ try{ history.pushState({fcan:1},'',location.pathname+location.search+anUrl()); }catch(e){} } else { try{ history.replaceState(history.state,'',location.pathname+location.search+anUrl()); }catch(e){} }
  anPaint(); try{ window.scrollTo(0,0); }catch(e){} }
function anClose(fromPop){ if(!AN.on) return; AN.on=false; AN.menu=false; anRestore(); if(AN.el){ AN.el.remove(); AN.el=null; }
  if(AN.fix&&AN.date===AN.fix.d){ st.day=AN.fix.home; st.hour=null; } AN.fix=null;
  if(!fromPop){ if(history.state&&history.state.fcan){ try{ history.back(); }catch(e){} } else { try{ history.replaceState(null,'',location.pathname+location.search+'#forecast'); }catch(e){} } }
  if(root){ draw(); var y=AN.y; setTimeout(function(){ try{ window.scrollTo(0,y); }catch(e){} },0); } }
B.fcAnClose=function(){ anClose(false); };
/* για τα tests (m-fcd-details #1): άνοιγμα της Ανάλυσης για άλλη μέρα από αυτή που δείχνει η Πρόγνωση — ό,τι γίνεται όταν η κάρτα «μετακινείται» */
B.fcAnTestOpen=function(ds,tab){ var d=(st.fc&&st.fc.days||[]).filter(function(x){ return x.date===ds; })[0]; if(!d||AN.on) return false; anOpen({D:d,W:d.safe?d.win:null,fc:st.fc,sc:d.best!=null?Math.round(d.best):null,holder:AN.last&&AN.last.holder},tab); return true; };
B.fcAn=function(){ return AN.on?{date:AN.date,tab:AN.tab}:null; }; /* για τα tests */
/* αλλαγή μέρας: η Πρόγνωση από κάτω ξαναζωγραφίζεται για τη νέα μέρα (η κάρτα ακολουθεί), ίδια καρτέλα, κύλιση στην αρχή, ανακοίνωση */
function anGo(ds,hr){ if(!AN.on||!ds) return; var same=ds===AN.date; AN.menu=false; anRestore(); AN.date=ds; st.view='today'; st.day=ds; st.hour=hr==null?null:hr;
  try{ history.replaceState(history.state,'',location.pathname+location.search+anUrl()); }catch(e){}
  draw(); try{ window.scrollTo(0,0); }catch(e){}
  if(!same){ var d=anDays().filter(function(x){ return x.date===ds; })[0], lv=AN.el&&AN.el.querySelector('.fcanlive'); if(lv) setTimeout(function(){ lv.textContent=dayLong(ds,today())+', '+anScTxt(d); },60); var db=AN.el&&AN.el.querySelector('.fcanday'); if(db) try{ db.focus({preventScroll:true}); }catch(e){} } }
/* η σελίδα ζωγραφίζεται στο τέλος κάθε draw() όσο είναι ανοιχτή (η Πρόγνωση από κάτω κρυφή, για να «δανείζονται» οι καρτέλες στοιχεία της ίδιας μέρας) */
function anPaint(){ if(!AN.on||!root) return; var fc=st.fc, td=today(); if(!fc){ return; }
  var pg=root.querySelector('.fcpage'); if(pg) pg.hidden=true;
  var days=anDays(), D=days.filter(function(x){ return x.date===AN.date; })[0]||(AN.ctx&&AN.ctx.D);
  if(!D){ anClose(false); return; }
  var L=AN.last&&AN.last.D===D?AN.last:null, ctx=L||{D:D,W:D.safe?D.win:null,fc:fc,sc:anSc(D),holder:AN.last&&AN.last.holder};
  if(AN.ctx&&AN.ctx.holder!==ctx.holder) anRestore(); AN.ctx=ctx; ctx.fc=fc;
  var W=ctx.W, isT=D.date===td, sp=spCfg(), holder=ctx.holder;
  var el=h('div',{class:'page fcan fbsheet'});
  var back=h('button',{type:'button',class:'iconbtn fcanbk','aria-label':T('Πίσω στην Πρόγνωση','Back to Forecast'),html:B.iconSvg('back'),onclick:function(){ anClose(false); }});
  el.append(h('div',{class:'top fcantop'},h('div',{style:{display:'flex',alignItems:'center',gap:'12px'}},back,h('h1',{class:'lt',text:T('Ανάλυση','Analysis')}))));
  var foot=[].filter.call(root.querySelectorAll('p.foot'),function(x){ return /Open-Meteo/.test(x.textContent); }).pop();
  /* γραμμή μέρας: ‹ μέρα ▾ › (κουμπιά, όχι δεύτερο tablist) */
  var i=days.indexOf(D), pv=i>0?days[i-1]:null, nx=i>=0&&i<days.length-1?days[i+1]:null, scD=anSc(D);
  var arr=function(d,txt,lab){ return h('button',{type:'button',class:'fcanarr','aria-label':lab+(d?': '+dayLong(d.date,td):''),disabled:!d,text:txt,onclick:function(){ if(d) anGo(d.date); }}); };
  var dbtn=h('button',{type:'button',class:'fcanday lv-'+(scD!=null?lvl(scD):'none'),'aria-haspopup':'true','aria-expanded':String(!!AN.menu),'aria-label':dayLong(D.date,td)+', '+anScTxt(D)+'. '+T('Άλλαξε μέρα','Change day'),onclick:function(){ AN.menu=!AN.menu; anPaint(); }},
    h('span',{class:'fcandt',text:anShort(D.date,td,true)}),anPill(D,true),h('i',{'aria-hidden':'true',text:'▾'}));
  var bar=h('div',{class:'fcandb'},arr(pv,'‹',T('Προηγούμενη μέρα','Previous day')),dbtn,arr(nx,'›',T('Επόμενη μέρα','Next day')));
  el.append(bar);
  if(AN.menu){ var mn=h('div',{class:'fcanmenu',role:'group','aria-label':T('Μέρες πρόγνωσης','Forecast days')});
    days.forEach(function(d,j){ var lo=anLow(d,j); mn.append(h('button',{type:'button',class:'fcanmi'+(d===D?' on':''),'aria-current':d===D?'true':null,onclick:function(){ anGo(d.date); }},
      h('span',{class:'fcanmd'},h('b',{text:anShort(d.date,td)}),lo?h('small',{text:T('χαμηλή βεβαιότητα','low confidence')}):null),anPill(d))); });
    el.append(mn); setTimeout(function(){ var on=mn.querySelector('.on')||mn.firstChild; try{ on.focus({preventScroll:true}); }catch(e){} },0); }
  var ng=anNight(D); if(ng) el.append(h('button',{type:'button',class:'fcanchip',onclick:function(){ anGo(ng.d.date); }},
    h('span',{text:'★ '+T('Καλύτερο: ','Best: ')+B.dayName(ng.d.date,td).toLowerCase()+' '+hh(ng.s)+'–'+hh((ng.e+1)%24)+' · '+ng.sc}),h('i',{'aria-hidden':'true',text:'›'})));
  var sub=h('p',{class:'fbsub',text:foot?foot.textContent:T('Ενδεικτική πρόγνωση, όχι επίσημη.','Indicative forecast, not official.')});
  /* m-fcd-details #2: σταθερή κεφαλίδα «Απόψε 21:00–01:00 · 50 · ✓ Εντός των ορίων σου» + το ίδιο κουτί θάλασσας με την κάρτα (ίδια συνάρτηση, κλώνος) */
  el.append(anHead(D,W,ctx,isT));
  var tb=h('div',{class:'fbtabs',role:'tablist','aria-label':T('Ανάλυση','Analysis')}), body=h('div',{class:'fbbody'});
  var new2=(D.hours||[]).some(function(q){ return q.scoreOld!=null; });
  function grab(k){ var out=[]; if(!holder) return out; (DSEL[k]||[]).forEach(function(s){ if(new2&&k==='sum'&&/hwhy2/.test(s)) return; /* m-fc-fix3 A2: η καρτέλα λέγεται «sum» από την 1.14.303 — με το παλιό 'why' ξαναέβγαινε η εξήγηση του παλιού μοντέλου (50+24−3−2=69 αντί για 51) */ [].forEach.call(holder.querySelectorAll(s),function(x){ if(AN.moved.some(function(m){ return m.el===x; })) return; var mk=document.createComment('fb'); x.before(mk); AN.moved.push({el:x,mk:mk}); if(x.tagName==='DETAILS') x.open=true; out.push(x); }); }); return out; }
  function build(k){ var p=h('div',{class:'fbpane',role:'tabpanel',id:'fcanp-'+k,'aria-labelledby':'fcant-'+k});
    if(k==='sum'){ var wb=whyBreak(D,W,fc,sp,ctx.sc); if(wb) p.append(wb); }
    if(k==='wx'){ /* m-fcd-details #5: κάρτα εξόδου + όψη «Γράφημα | Ώρες» (οι Ώρες ήταν δική τους καρτέλα) */
      var exc=exitCard(D,W,fc,isT); if(exc) p.append(exc);
      var vc=h('div',{class:'fcanwxc'}), vh=h('div',{class:'fcanwxh'}), pl=pressLines(fc,D,W); if(pl) vc.append(pl); grab('wx').forEach(function(x){ vc.append(x); });
      var lg=root.querySelector('.fcpage .fca .fcaleg'); if(lg){ lg=lg.cloneNode(true); lg.classList.add('fbleg'); vh.append(lg); } vh.append(hoursTable(D,W,isT)); grab('hrs').forEach(function(x){ vh.append(x); });
      var sv=function(v){ AN.wxv=v; vc.hidden=v!=='chart'; vh.hidden=v!=='hours'; try{ history.replaceState(history.state,'',location.pathname+location.search+anUrl()); }catch(e){} };
      p.append(B.seg([['chart',T('Γράφημα','Chart')],['hours',T('Ώρες','Hours')]],AN.wxv==='hours'?'hours':'chart',sv,T('Όψη','View')),vc,vh); vc.hidden=AN.wxv==='hours'; vh.hidden=AN.wxv!=='hours'; }
    if(k==='sea'){ var sb2=seaPane(D,W,fc,ctx.sc); if(sb2) p.append(sb2); }
    if(k==='moon'){ var sb=sunMoonBox(D,fc); if(sb) p.append(sb); var mx=anMoon(D,fc); if(mx) p.append(mx); }
    if(k==='spot'){ var bl=bedLine(); if(bl) p.append(bl); }
    if(k!=='wx') grab(k).forEach(function(x){ p.append(x); });
    if(![].some.call(p.children,function(x){ return !x.hidden; })) p.append(h('p',{class:'sub',text:k==='spot'?T('Η έκθεση ακτής βγαίνει μόνο κοντά στην ακτή.','Coast exposure shows only near the coast.'):T('Τίποτα για αυτή τη μέρα.','Nothing for this day.')}));
    return p; }
  function go(k,foc){ AN.tab=k; [].forEach.call(tb.children,function(b){ var on=b.dataset.k===k; b.setAttribute('aria-selected',String(on)); b.tabIndex=on?0:-1; b.classList.toggle('on',on); if(on&&foc) try{ b.focus(); }catch(e){} }); if(!AN.panes[k]) AN.panes[k]=build(k); body.replaceChildren(AN.panes[k]); ls.set('alkyon-fcb-tab',k);
    try{ history.replaceState(history.state,'',location.pathname+location.search+anUrl()); }catch(e){} }
  /* m-fcd-details #3: εικονίδιο + λέξη, ≥ 48 px, βέλη πληκτρολογίου (ARIA tabs) */
  DTABS.forEach(function(t){ if(t[0]==='spot'&&FP()==='lake') return; var lab=t[0]==='sea'&&FP()==='lake'?T('Νερό','Water'):t[1];
    tb.append(h('button',{type:'button',role:'tab',class:'fbtb fbti',id:'fcant-'+t[0],'aria-controls':'fcanp-'+t[0],'aria-label':t[2]||null,data:{k:t[0]},onclick:function(){ go(t[0]); }},h('i',{'aria-hidden':'true',html:'<svg viewBox="0 0 24 24">'+TABI[t[0]]+'</svg>'}),h('span',{text:lab}))); });
  tb.addEventListener('keydown',function(e){ var ks=[].map.call(tb.children,function(b){ return b.dataset.k; }), i=ks.indexOf(AN.tab), n=e.key==='ArrowRight'?i+1:e.key==='ArrowLeft'?i-1:e.key==='Home'?0:e.key==='End'?ks.length-1:null; if(n==null) return; e.preventDefault(); go(ks[(n+ks.length)%ks.length],true); });
  el.append(h('div',{class:'fbwrap'},sub,tb,body),h('p',{class:'vh fcanlive',role:'status','aria-live':'polite'}));
  if(AN.el) AN.el.remove(); AN.el=el; root.append(el); go(AN.tab||'sum'); }
/* m-fcd-details (C2a): κεφαλίδα, κάρτα εξόδου, Θάλασσα, Βυθός */
function anHead(D,W,ctx,isT){ var td=today(), same=AN.last&&AN.last.D===D, box=null, cs=same?root.querySelector('.fcpage .fca .fcasea'):null;
  if(cs){ box=cs.cloneNode(true); box.removeAttribute('role'); box.classList.add('fcanbox'); }
  var CL=D.why==='closed', st0=box?(box.classList.contains('bad')?'bad':box.classList.contains('warn')||box.classList.contains('shel')?'warn':box.classList.contains('na')||box.classList.contains('unk')?'na':'ok'):(W&&D.safe&&!CL?'ok':'bad');
  var ms0=!box&&st0==='ok'?missOf((D.hours||[]).filter(function(q){ return q.hr>=W.s&&q.hr<=W.e; }),st.fc):null; if(ms0) st0='na'; /* m-miss-verdict */ var nr0=!box&&st0==='ok'?nearOf((D.hours||[]).filter(function(q){ return q.hr>=W.s&&q.hr<=W.e; }),st.fc):null; if(nr0) st0='warn'; /* m-near-lim */
  if(!box){ var tx=ms0?B.limMissTxt(ms0,true):nr0?B.limNearTxt(nr0):CL&&D._dol?dolNm()+dolTx()+T(' (κανόνας ΕΕ, Μεσόγειος).',' (EU rule, Mediterranean).')+dolYr(D.date):CL&&DM(st.place||current())?T('Το φράγμα είναι κλειστό για ψάρεμα. Όροι: Τμήμα Αλιείας.','The reservoir is closed to fishing. Terms: Department of Fisheries.'):CL?T('Απαγορεύεται για ερασιτέχνες εδώ (νόμος).','Not allowed for recreational anglers here (law).'):W&&D.safe?T('Μέσα στα όριά σου','Within your limits'):isT?T('Σήμερα δεν μένει ώρα μέσα στα όριά σου με καλό Δείκτη.','No hours left today within your limits with a good Index.'):(unsafeWhy(D)?T('Εκτός των ορίων σου · ','Over your limits · ')+unsafeWhy(D):T('Εκτός των ορίων σου','Over your limits'));
    box=h('div',{class:'fcasea fcanbox '+(st0==='ok'?'ok':nr0?'warn near':st0==='na'?'na':'bad')},h('i',{'aria-hidden':'true',text:st0==='ok'?'✓':nr0?'!':st0==='na'?'?':'⛔'}),((st0==='ok'||nr0)&&FP()!=='lake'&&!(D.unc&&D.unc.bad)&&B.windNote?B.windNote(tx,'',nr0?B.limNearAct(nr0):null):null)||h('span',{text:tx})); } /* m-wind-note */
  /* «μέσα στα όρια, αλλά γύρνα ως…»: το κουτί είναι κόκκινο για την επιστροφή, όχι για το παράθυρο → στη γραμμή «Εντός ορίων · γύρνα ως HH:00» */
  var wOk=W&&(D.hours||[]).filter(function(q){ return q.hr>=W.s&&q.hr<=W.e; }).every(function(q){ return q.safe!==false; }), xp=wOk?exitPlan(D,W,st.fc,isT,nowHr()):null;
  var pkH=wOk?packBy(D,W,st.fc):null; if(pkH) st0=pkH.red?'bad':'ret'; /* ίδιος κανόνας με την κάρτα (κεχριμπαρί / κόκκινο ανάλογα με το περιθώριο) */
  var lab=W?(isT?(D.set!=null&&W.s*60>=D.set?T('Απόψε ','Tonight '):T('Σήμερα ','Today ')):B.dayName(D.date,td)+' ')+hh(W.s)+'–'+hh((W.e+1)%24):(CL?T('Απαγορεύεται','Not allowed'):T('Χωρίς παράθυρο εντός ορίων','No window within your limits'));
  var msB=!!(box&&box.classList.contains('miss')&&st0==='warn');
  var word=pkH?(pkH.dam?T('φύγε πριν τις ','leave before '):T('ξεκίνα επιστροφή ως ','head back by '))+B.hm(pkH.pMin):st0==='ok'?T('Εντός ορίων','Within limits'):msB?T('Όρια: άγνωστο · πρόσεξε','Limits: unknown · take care'):st0==='warn'?(box&&box.classList.contains('near')?T('Κοντά στο όριο','Close to limit'):T('Εντός ορίων · πρόσεξε','Within limits · take care')):st0==='na'?T('Όρια: άγνωστο','Limits: unknown'):T('Εκτός ορίων','Over your limits');
  var line=h('div',{class:'fcanhl st-'+st0,role:'group','aria-label':lab+(W&&ctx.sc!=null?', '+T('Δείκτης ','Index ')+ctx.sc:'')+', '+word},
    h('b',{class:'fcanhw',text:lab}),W&&ctx.sc!=null?h('span',{class:'fcanpill lv-'+lvl(ctx.sc),text:String(ctx.sc)}):null,h('span',{class:'fcanhs'},h('i',{'aria-hidden':'true',text:st0==='ok'?'✓':st0==='warn'||st0==='ret'?'!':st0==='na'?'?':'⛔'}),h('span',{text:word})));
  return h('div',{class:'fcanhd'},line,box); }
/* m-fcd-species (C2-fix, 1.14.304, Dinos 17/12 04:19 «Ναι» μετά από σχεδιαστή + καπετάνιο):
   T = η πρώτη ώρα εκτός ορίων μετά το παράθυρο (ως 3 ώρες μετά το τέλος του)· «Ξεκίνα επιστροφή ως» = T − 1 ώρα (τη νύχτα T − 1,5 ώρα, για μάζεμα και επιστροφή).
   Κεχριμπαρί «!» όταν το «Μάζεψε ως» είναι μετά το τέλος του παραθύρου· κόκκινο ⛔ όταν πέφτει μέσα στο παράθυρο (μικρό περιθώριο: ≤ 1 ώρα, τη νύχτα ≤ 1,5). */
function packBy(D,W,fc,horizon){ if(!W||!D) return null; var ds=fc.days||[], di=ds.indexOf(D), nx=di>=0?ds[di+1]:null, seq=[];
  (D.hours||[]).forEach(function(q){ seq.push([D,q]); }); if(nx) (nx.hours||[]).forEach(function(q){ seq.push([nx,q]); });
  var wi=-1; seq.forEach(function(x,i){ if(x[0]===D&&x[1].hr===W.e) wi=i; }); if(wi<0) return null;
  var hz=horizon==null?3:horizon, t=null; for(var i=wi+1;i<seq.length&&i<=wi+1+hz;i++){ var qi=seq[i][1]; if(qi._dam&&!qi._damP) return null; /* m-dam-fc: έκλεισε το φράγμα */ if(qi._damP?qi._sf===false:qi.safe===false){ t={i:i,d:seq[i][0],q:qi}; break; } } if(!t) return null;
  if(D._damE) return {d:t.d,hr:t.q.hr,q:t.q,why:overWhy(t.q,true),night:false,buf:0,margin:(t.i-(wi+1))*60,red:t.i===wi+1,pMin:t.q.hr*60,dam:true};
  var nightAt=function(dd,hr){ return dd.rise!=null&&dd.set!=null&&(hr*60+30<dd.rise||hr*60+30>dd.set); }, pv=seq[t.i-1];
  var night=nightAt(t.d,t.q.hr)||(pv&&nightAt(pv[0],pv[1].hr)), buf=night?90:60, margin=(t.i-(wi+1))*60; /* λεπτά από το τέλος του παραθύρου ως το T */
  var pMin=(t.q.hr*60-buf+1440)%1440;
  return {d:t.d,hr:t.q.hr,q:t.q,why:overWhy(t.q),night:night,buf:buf,margin:margin,red:margin<=buf,pMin:pMin}; }
B.fcPackBy=packBy; /* για τα tests */
function packTxt(pk){ if(pk.dam) return T('Φύγε πριν τις ','Leave before ')+B.hm(pk.pMin); return T('Ξεκίνα επιστροφή ως ','Head back by ')+B.hm(pk.pMin); } /* ChatGPT P0 17/12: σαφές = σταματάς και ξεκινάς για επιστροφή (όχι «είσαι στο λιμάνι») */
/* «Φύγε · Γύρνα · Το αργότερο (πρόταση)»: το αργότερο = η πρώτη ώρα μετά το παράθυρο (ως 24 ώρες) που η θάλασσα βγαίνει εκτός ορίων σου */
function exitPlan(D,W,fc,isT,nh){ if(!W||!D) return null; var ds=fc.days||[], di=ds.indexOf(D), nx=di>=0?ds[di+1]:null, seq=[];
  (D.hours||[]).forEach(function(q){ seq.push([D,q]); }); if(nx) (nx.hours||[]).forEach(function(q){ seq.push([nx,q]); });
  var wi=-1; seq.forEach(function(x,i){ if(x[0]===D&&x[1].hr===W.e) wi=i; }); if(wi<0) return null;
  var lat=null; for(var i=wi+1;i<seq.length&&i<=wi+24;i++){ if(seq[i][1].safe===false){ lat=seq[i]; break; } }
  var bk=wi+1<seq.length?seq[wi+1]:null, aft=seq.slice(wi+1,lat?seq.indexOf(lat):wi+25).map(function(x){ return x[1]; });
  var nrH=lat?seq.filter(function(x){ return x[0]===D&&x[1].hr>=(isT?Math.max(W.s,nh):W.s)&&x[1].hr<=W.e; }).map(function(x){ return x[1]; }).concat(aft):aft; /* «Ως τότε» = και οι ώρες του παραθύρου */
  var mis=nrH.length&&B.fcMiss?B.fcMiss(nrH,fc):null; /* m-miss-verdict: ώρες χωρίς κύμα ή ριπές, πρώτα από το «κοντά» */
  var nr=!mis&&nrH.length&&B.fcNear?B.fcNear(nrH,fc):null, sqOf=function(q){ return seq.filter(function(x){ return x[1]===q; })[0]; }, g1=nr&&nr.k==='wave'?'wave':'wind', g2=g1==='wave'?'wind':'wave', st1=function(g,q){ return sqOf(nrH.filter(function(z){ return B.fcNear([z],fc,g); })[0]||q); }, nx1=nr?sqOf(nr.q):null, nf=nr?st1(g1,nr.q):null, n2=nr?B.fcNear(nrH,fc,g2):null, nf2=n2?st1(g2,n2.q):null; /* η πρώτη ώρα είναι του ΙΔΙΟΥ κινδύνου (άνεμος ή κύμα)· ο άλλος γράφεται χωριστά (ChatGPT P1 27/12) */ /* m-exit-near: μέσα στα όρια αλλά πάνω από το 80 % κάποιου */
  return {go:isT&&W.s<=nh?null:W.s,back:bk?{d:bk[0],hr:bk[1].hr}:{d:D,hr:(W.e+1)%24},late:lat?{d:lat[0],hr:lat[1].hr,why:overWhy(lat[1])}:null,span:Math.min(24,seq.length-1-wi),miss:mis,near:nx1?{n:nr,d:nx1[0],hr:nx1[1].hr,d0:nf[0],hr0:nf[1].hr,o:n2?{n:n2,d:nf2[0],hr:nf2[1].hr}:null}:null}; }
B.fcExitPlan=exitPlan; /* για τα tests */
/* m-fc-wx2 #6 (17/12/2026): μία γραμμή καιρού στην κάρτα εξόδου, μόνο όταν υπάρχει κάτι — «💧 20–22 · 3 mm · ⚡ πιθανή 18:00 · αισθ. 9°».
   Ίδιοι κανόνες με τις Ημέρες: βροχή στο παράθυρο (PFwx.rain), καταιγίδα στις επόμενες 24 ώρες (κόκκινη με CAPE > 800 στο παράθυρο + 2 ώρες),
   «αισθ.» μόνο όταν το δείχνει και η κάρτα των Ημερών (πιο κρύα ώρα ≤ 10° ή ζέστη ≥ 35°). */
function exitWx(D,W,fc,isT){ var X=window.PFwx; if(!X||!W||!D) return null; var ds=fc.days||[], di=ds.indexOf(D), nx=di>=0?ds[di+1]:null, nh=isT?nowHr():-1, seq=[];
  (D.hours||[]).forEach(function(q){ seq.push({q:q,k:q.hr}); }); if(nx) (nx.hours||[]).forEach(function(q){ seq.push({q:q,k:24+q.hr}); });
  var whs=seq.filter(function(z){ return z.k>=W.s&&z.k<=W.e; }).map(function(z){ return z.q; }), h24=seq.filter(function(z){ return z.k>=(isT?nh:0); }).slice(0,24);
  var inW=function(q){ var z=h24.filter(function(y){ return y.q===q; })[0]; return !!z&&z.k>=W.s&&z.k<=W.e+2; };
  var rn=X.rain(whs), stm=X.storm(h24.map(function(z){ return z.q; }).filter(function(q){ return q._stq!==5; }),inW), fl=X.feel(whs), bits=[];
  if(rn) bits.push(h('span',{class:'xr',text:'💧 '+rainRuns(whs)+' · '+mmF(rn.tot)+' mm'}));
  if(stm) bits.push(h('span',{class:'xs'+(stm.inWin&&stm.red&&!stm.first._stq?' red':''),text:'⚡ '+T('πιθανή ','possible ')+hh(stm.first.hr)}));
  if(fl&&(fl.cold<=10||fl.hot>=X.C.hot)) bits.push(h('span',{class:'xf',text:T('αισθ. ','feels ')+(fl.cold<=10?fl.cold:fl.hot)+'°'}));
  if(!bits.length) return null; var line=h('p',{class:'fcanxw'}); bits.forEach(function(b,i){ if(i) line.append(h('span',{class:'xd','aria-hidden':'true',text:'·'})); line.append(b); }); return line; }
B.fcExitWx=exitWx; /* για τα tests */
/* m-dam-fc: από όχθη δεν υπάρχει «ξεκίνα επιστροφή»· το τέλος το δίνει το ωράριο, εκτός αν ο άνεμος βγει νωρίτερα από τα όρια */
function exitDam(D,W,fc,isT,x,dn,cell){
  var op=(D.hours||[]).filter(function(q){ return q.hr>W.e&&(!q._dam||q._damP); }), bad=op.filter(function(q){ return q._sf===false; })[0];
  /* κάθε ώρα από το τέλος του παραθύρου ως το κλείσιμο (ή ως την πρώτη εκτός ορίων) πρέπει να υπάρχει και να έχει στοιχεία (ChatGPT P0: έλειπε ολόκληρη η 17:00) */
  var hE=bad?bad.hr:Math.ceil(D._damB/60), pre=[], gap=false; for(var k=W.e+1;k<hE;k++){ var qk=op.filter(function(q){ return q.hr===k; })[0]; if(qk) pre.push(qk); else gap=true; }
  var ms=(pre.length||gap)&&B.fcMiss?B.fcMiss(pre,fc,gap?pre.length+1:0):null, nq=!bad&&!ms&&pre.length&&B.fcNear?B.fcNear(pre.map(function(q){ return Object.assign({},q,{safe:q._sf}); }),fc):null, msT=ms?T('Για τις ώρες πριν: ','For the hours before: '):'';
  return h('section',{class:'fcanexit','aria-label':T('Ώρες','Times')},h('div',{class:'fcanxr'},cell(T('Από','From'),x.go==null?T('τώρα','now'):hh(x.go)),cell(T('Ως','Until'),dn(x.back.d,x.back.hr)),cell(T('Κλείνει','Closes'),D._damE,T('το φράγμα','the reservoir'))),exitWx(D,W,fc,isT),
    h('p',{class:'fcanxf',text:(D._damOn==='ask'?T('Δεν ξέρουμε αν το φράγμα είναι ανοιχτό. Έλεγξέ το στο Τμήμα Αλιείας. Ώρες που ισχύουν στα φράγματα: ','We do not know if this reservoir is open. Check with the Department of Fisheries. Reservoir hours: '):T('Το φράγμα είναι ανοιχτό ','The reservoir is open '))+D._damH+'. '+(bad?T('Από ','From ')+hh(bad.hr)+T(' εκτός ορίων σου',' over your limits')+(overWhy(bad,true)?' ('+overWhy(bad,true)+')':'')+'.'+(ms?' '+msT+B.limMissWhat(ms)+T(', δεν ξέρουμε αν είναι μέσα στα όριά σου.',', we can’t tell if they are within your limits.'):''):ms?T('Για τις ώρες μετά: ','For the hours after: ')+B.limMissWhat(ms)+T(', δεν ξέρουμε αν είναι μέσα στα όριά σου.',', we can’t tell if they are within your limits.'):nq?T('Αν μείνεις: ','If you stay: ')+(function(t){ return t.charAt(0).toLowerCase()+t.slice(1); })(B.limNearTxt(nq))+T(' γύρω στις ',' around ')+hh(nq.q.hr)+'.':op.length?T('Ως το κλείσιμο ο καιρός είναι μέσα στα όριά σου.','Until closing the weather is within your limits.'):'')}),
    h('p',{class:'foot',text:T('Πρόταση από την πρόγνωση και τα όριά σου, όχι εγγύηση. Πάντα κοίτα τον καιρό πριν πας.','A suggestion from the forecast and your limits, not a guarantee. Always check the weather before you go.')})); }
function exitCard(D,W,fc,isT){ var td=today(), x=exitPlan(D,W,fc,isT,nowHr()); if(!x) return null;
  var dn=function(d,hr){ return (d===D?'':B.dayName(d.date,td)+' ')+hh(hr); }, cell=function(k,v,s){ return h('div',{class:'fcanxc'},h('small',{text:k}),h('b',{text:v}),s?h('span',{text:s}):null); };
  if(D._damE) return exitDam(D,W,fc,isT,x,dn,cell); /* m-dam-fc */
  /* m-exit-near: «κοντά στο όριό σου», με την πρώτη ώρα και την ώρα που πλησιάζει πιο πολύ. Με «εκτός ορίων» αργότερα πάει σε δεύτερη γραμμή, για να μη σκεπάσει την επιστροφή. */
  var nw=x.near&&x.near.n.k==='wave', n2=x.near&&x.near.o, n0=x.near?B.limNearTxt(x.near.n):'', nrTx=x.near?n0.charAt(0).toLowerCase()+n0.slice(1)+T(' από τις ',' from ')+dn(x.near.d0,x.near.hr0)+(x.near.d===x.near.d0&&x.near.hr===x.near.hr0?'':T(', πιο πολύ γύρω στις ',', closest around ')+dn(x.near.d,x.near.hr))+'. '+(n2?T('Επίσης ','Also ')+B.limNearTxt(n2.n).replace(/^[^(]*\(|\)$/g,'')+T(', από τις ',', from ')+dn(n2.d,n2.hr)+'. ':'')+(x.late?'':T('Μην αργήσεις: ','Don’t stay late: '))+(x.late?T('Ίσως ','It may '):T('ίσως ','it may '))+(n2?T('χειροτερέψει.','get worse.'):nw?T('βγει ψηλότερο.','turn out higher.'):T('φυσήξει δυνατότερα.','blow stronger.')):'';
  var pk=packBy(D,W,fc,24), lateTx=pk?B.hm(pk.pMin):T('—','—'), same=!!(pk&&pk.red); /* m-fcd-species: «Ξεκίνα επιστροφή ως» = T − 1 ώρα (νύχτα 1,5)· όταν πέφτει μέσα στο παράθυρο, ένα κελί */
  return h('section',{class:'fcanexit','aria-label':T('Έξοδος','Trip')},h('div',{class:'fcanxr'+(same||!pk?' two':'')},cell(T('Φύγε','Leave'),x.go==null?T('τώρα','now'):hh(x.go)),same?cell(T('Ξεκίνα επιστροφή ως','Head back by'),lateTx,T('νωρίτερα από το παράθυρο','earlier than the window')):cell(T('Γύρνα','Back'),dn(x.back.d,x.back.hr)),same||!pk?null:cell(T('Ξεκίνα επιστροφή ως','Head back by'),lateTx,T('πρόταση','suggestion'))),exitWx(D,W,fc,isT), /* m-fc-fix3 C6: χωρίς όριο στις 24 ώρες → όχι «—»· το λέει η γραμμή από κάτω */
    h('p',{class:'fcanxf',text:x.late?T('Από ','From ')+dn(x.late.d,x.late.hr)+T(' εκτός ορίων σου',' over your limits')+(x.late.why?' ('+x.late.why+')':'')+'. '+T('Ξεκίνα επιστροφή 1 ώρα πριν (τη νύχτα 1½): τα μέτωπα συχνά έρχονται νωρίτερα. ','Head back 1 hour before (1½ at night): fronts often arrive early. ')+(x.miss?T('Για τις ώρες ως τότε: ','For the hours until then: ')+B.limMissWhat(x.miss)+T(', δεν ξέρουμε αν είναι μέσα στα όριά σου.',', we can’t tell if they are within your limits.'):x.near?'':T('Ως τότε η θάλασσα είναι μέσα στα όριά σου.','Until then the sea is within your limits.')):x.miss?T('Για τις ώρες μετά το παράθυρο: ','For the hours after the window: ')+B.limMissWhat(x.miss)+T(', δεν ξέρουμε αν είναι μέσα στα όριά σου. Δες το επίσημο δελτίο.',', we can’t tell if they are within your limits. Check the official forecast.'):x.near?T('! Αν μείνεις μετά τις ','! If you stay past ')+dn(x.back.d,x.back.hr)+': '+nrTx:T('Τις επόμενες ','For the next ')+x.span+T(' ώρες μετά το παράθυρο: εντός ορίων σου.',' hours after the window: within your limits.')}),
    x.late&&x.near?h('p',{class:'fcanxf nr',text:T('! Πριν από αυτό: ','! Before that: ')+nrTx}):null,
    h('p',{class:'foot',text:T('Πρόταση από την πρόγνωση και τα όριά σου, όχι εγγύηση. Πάντα κοίτα τη θάλασσα πριν βγεις.','A suggestion from the forecast and your limits, not a guarantee. Always check the sea before you go.')})); }
/* η ώρα που εξηγεί η Σύνοψη (ίδιος κανόνας με το whyBreak): η καλύτερη ώρα του παραθύρου, ή η ώρα του Δείκτη της κάρτας */
function anPk(D,W,sc){ var hs=(D.hours||[]).filter(function(q){ return W?(q.hr>=W.s&&q.hr<=W.e):true; }), pk=null; hs.forEach(function(q){ if(q.score!=null&&(!pk||q.score>pk.score)) pk=q; });
  if(sc!=null&&(!pk||Math.round(pk.score)!==sc)){ var nh0=D.date===today()?nowHr():-1, alt=(D.hours||[]).filter(function(q){ return q.hr>=nh0&&q.safe!==false&&q.score!=null&&Math.round(q.score)===sc; })[0]; if(alt) pk=alt; }
  if(!pk){ var h0=D.date===today()?nowHr():12; pk=(D.hours||[]).filter(function(q){ return q.hr===h0; })[0]||(D.hours||[])[0]||null; } return pk; }
B.fcAnPk=anPk;
/* m-fcd-details #6: Θάλασσα σε μία καρτέλα· παλίρροια < 30 cm «αμελητέα», ρεύμα < 0,05 kn «Χωρίς αισθητό ρεύμα» */
function tideTxt(cm){ return cm==null?null:cm<30?T('αμελητέα (','negligible (')+(cm<2?'< 1':'±'+Math.round(cm/2))+' cm)':T('εύρος ','range ')+Math.round(cm)+' cm'; }
function curTxt(kn,dir){ if(kn==null) return null; return kn<0.05?T('Χωρίς αισθητό ρεύμα','No noticeable current'):B.num(kn,kn<1?2:1)+' kn'+(dir!=null?T(' προς ',' towards ')+B.comp8(dir):''); }
B.fcTideTxt=tideTxt; B.fcCurTxt=curTxt;
function seaPane(D,W,fc,sc){ var pk=anPk(D,W,null); if(!pk) return null; /* ChatGPT P0 16/12: η ώρα του παραθύρου της κεφαλίδας (όχι η ώρα του Δείκτη της κάρτας, όταν είναι έξω από το παράθυρο) */ var lake=FP()==='lake', p=st.place||current();
  var r=function(a,b,cls){ return h('div',{class:cls||null},h('span',{text:a}),h('b',{text:b})); }, rows=h('div',{class:'fbsun fcansea'}), gk=pk.safe===false?gateOf(pk,fc):'ok';
  var head=h('p',{class:'fcansh',text:(W&&pk.hr>=W.s&&pk.hr<=W.e?T('Στο παράθυρο, ','In the window, ')+B.pad(pk.hr)+':00'+T(' (καλύτερη ώρα)',' (best hour)'):(D.date===today()?T('Τώρα, ','Now, '):'')+B.pad(pk.hr)+':00')});
  var gate=gk==='unk'?unkEl(pk,fc):h('p',{class:'fbsea g-'+(gk==='stq'?'shel':gk==='ok'&&missOf([pk],fc)?'unk':gk==='ok'&&nearOf([pk],fc)?'shel':gk),text:gk==='ok'?okTx(pk,fc):gk==='shel'?shelTxt(pk,fc):gk==='stq'?'! ⚡ '+stqT():'⛔ '+T('Εκτός των ορίων σου','Over your limits')+(overWhy(pk)?' · '+overWhy(pk):'')});
  if(!lake){ var wv=waveOf(pk,fc); if(wv) rows.append(r(noLoc(pk,fc)?T('Κύμα ανοιχτά','Offshore waves'):T('Κύμα εδώ','Waves here'),(noLoc(pk,fc)?(offV(pk,fc)!=null?U.wave(offV(pk,fc)):'—'):wvTxt(pk,fc))+(pk.period!=null?' · '+Math.round(pk.period)+' s ('+wavePer(pk.period)+')':''),'fcanwv')); }
  if(pk.wind!=null) rows.append(r(T('Άνεμος','Wind'),(pk.dir!=null&&U.windP(pk.wind)[0]!=='0'?B.comp8(pk.dir)+' ':'')+U.wind(pk.wind)+(pk.gust!=null&&pk.gust-pk.wind>=4?T(' · ριπές ',' · gusts ')+(U.windP?U.windP(pk.gust)[0]:U.wind(pk.gust)):''),'fcanwd'));
  if(!lake&&pk.sst!=null) rows.append(r(T('Θερμ. θάλασσας','Sea temp.'),U.temp?U.temp(pk.sst):Math.round(pk.sst)+' °C','fcanst')); else if(lake&&pk.temp!=null) rows.append(r(T('Αέρας','Air'),Math.round(pk.temp)+'°'));
  var tr=null, cr=null; if(!lake){ tr=r(T('Παλίρροια','Tide'),'…','fcantd'); cr=r(T('Ρεύμα','Current'),'…','fcancr'); rows.append(tr,cr);
    var rk=D.date<=addDays(today(),1)?'d3':'d7', tz=fc.tz||0;
    pwSeries(p,rk).then(function(v){ var pts=(v&&v.pts)||[], loc=function(ms){ return new Date(ms+tz*60000).toISOString(); }, dd=pts.filter(function(q){ return loc(q.t).slice(0,10)===D.date; });
      var ls0=dd.filter(function(q){ return q.l!=null; }), amp=ls0.length>=6?(Math.max.apply(null,ls0.map(function(q){ return q.l; }))-Math.min.apply(null,ls0.map(function(q){ return q.l; })))*100:null;
      var hi=ls0.length>=6?ls0.reduce(function(a,q){ return q.l>a.l?q:a; }):null, lo=ls0.length>=6?ls0.reduce(function(a,q){ return q.l<a.l?q:a; }):null;
      tr.lastChild.textContent=amp==null?T('χωρίς στοιχεία για αυτή τη μέρα','no data for this day'):tideTxt(amp)+(amp>=30?' · '+T('ψηλά ','high ')+loc(hi.t).slice(11,16)+' · '+T('χαμηλά ','low ')+loc(lo.t).slice(11,16):'');
      var cq=dd.filter(function(q){ return +loc(q.t).slice(11,13)===pk.hr; })[0]; var cvs=dd.filter(function(q){ return q.cv!=null; }).map(function(q){ return q.cv; }), cmx=cvs.length?Math.max.apply(null,cvs):null, cmn=cvs.length?Math.min.apply(null,cvs):null;
      /* m-fc-fix3 C5: η ώρα που δείχνει + το εύρος της μέρας */
      cr.lastChild.textContent=cq&&cq.cv!=null?T('στις ','at ')+B.pad(pk.hr)+':00: '+curTxt(cq.cv,cq.cd):T('χωρίς στοιχεία','no data');
      if(cq&&cq.cv!=null&&cmx!=null&&cmx>=0.05&&cvs.length>=6) cr.lastChild.append(h('small',{class:'fcancr',text:T('μέρα ','day ')+B.num(cmn,cmn<1?2:1)+'–'+B.num(cmx,cmx<1?2:1)+' kn'})); /* ChatGPT P1: το εύρος σε μικρή δεύτερη γραμμή */ })
      .catch(function(){ tr.lastChild.textContent=T('δεν φορτώθηκε','did not load'); cr.lastChild.textContent=T('δεν φορτώθηκε','did not load'); }); }
  var notToday=D.date!==today()&&!lake?h('p',{class:'foot',text:T('Ορατότητα, θερμοκρασία σε βάθος και ρεύμα από δορυφόρο: μόνο για σήμερα.','Visibility, temperature at depth and satellite current: today only.')}):null;
  return h('div',{class:'fbwhy fcanseaw'},head,gate,rows,notToday); }
/* Σημείο: βάθος εδώ (ίδια πηγή με το φύλλο σημείου του Χάρτη) */
function bedLine(){ var p=st.place||current(); if(!p||p.lat==null||!B.depthAt||FP()==='lake') return null; var el=h('p',{class:'fbsea g-ok fcanbed',hidden:true});
  try{ B.depthAt(+p.lat,+p.lon).then(function(d){ if(d==null||!(d>0)) return; var sb=null; try{ sb=B.seabedAt?B.seabedAt(+p.lat,+p.lon):null; }catch(e){}
    var src=B.lastDepthSrc; /* m-fc-fix3 E1: η πηγή όπως ήρθε (ΤΚΧ/δορυφόρος/Copernicus/EMODnet, βυθόμετρο), όχι πάντα «EMODnet» */
    el.textContent=T('Βάθος στο σημείο της πρόγνωσης: ~','Depth at the forecast point: ~')+B.num(d,d<10?1:0)+' m'+(sb&&sb.name?' · '+sb.name:'')+' ('+(B.depthSrcTxt?B.depthSrcTxt(src):'EMODnet')+')'; el.hidden=false; }).catch(function(){}); }catch(e){} return el; }
/* Ήλιος & σελήνη (m-fcd-analysis #4): σκοτεινό παράθυρο της νύχτας, επόμενες φάσεις, 14 μέρες σελήνης (πατήσιμες μόνο οι μέρες της πρόγνωσης) */
function anHm(m){ m=((Math.round(m)%1440)+1440)%1440; return B.pad(Math.floor(m/60))+':'+B.pad(m%60); }
function anDur(n){ var hh0=Math.floor(n/60), mm=Math.round(n%60); return hh0+T(' ώ',' h')+(mm?' '+mm+'′':''); }
function anMoon(D,fc){ var p=st.place||current(), td=today(); if(!p||p.lat==null||!PF.sunMoon) return null; var tz=fc.tz!=null?fc.tz:-new Date().getTimezoneOffset(), lat=+p.lat, lon=+p.lon, out=h('div',{class:'fcanmoon'});
  var dw=null; try{ dw=PF.darkWin?PF.darkWin(D.date,D.set,D.rise,lat,lon,tz):null; }catch(e){}
  if(dw){ var fromM=D.set!=null&&dw.s>D.set+40; out.append(h('div',{class:'fcandark'},h('b',{text:T('Σκοτάδι ','Dark ')+anHm(dw.s)+' – '+anHm(dw.e)+' ('+anDur(dw.e-dw.s)+')'}),
    h('small',{text:(fromM?T('από τη δύση της σελήνης','from moonset'):T('από το σούρουπο','from dusk'))+(dw.why==='moon'?T(' ως την ανατολή της σελήνης',' until moonrise'):T(' ως το πρώτο φως',' until first light'))+(FP()==='lake'?'':T(' · για καλαμάρι με φώτα',' · for squid with lights'))})));
  } else if(D.set!=null) out.append(h('div',{class:'fcandark none'},h('b',{text:T('Χωρίς σκοτάδι αυτή τη νύχτα','No dark spell this night')}),h('small',{text:T('η σελήνη φωτίζει όλη τη νύχτα','the moon lights the whole night')})));
  try{ var nm=PF.nextMoon&&PF.nextMoon(Date.now()); if(nm&&(nm.nw||nm.full)){ var fd=function(ms){ return new Date(ms).toLocaleDateString(EN?'en-GB':'el-GR',{weekday:'short',day:'numeric',month:'short'}).replace(/,/g,''); };
    var ph=[]; if(nm.full) ph.push([nm.full,T('Πανσέληνος ','Full moon ')]); if(nm.nw) ph.push([nm.nw,T('Νέα σελήνη ','New moon ')]); ph.sort(function(a,b){ return a[0]-b[0]; });
    out.append(h('p',{class:'fcanphs'},T('Επόμενες φάσεις: ','Next phases: '),ph.map(function(x,j){ return h('span',null,j?' · ':'',h('b',{text:x[1]+fd(x[0])})); }))); } }catch(e){}
  var fdays={}; anDays().forEach(function(d){ fdays[d.date]=1; });
  var ls0=h('div',{class:'fcanml',role:'list','aria-label':T('Σελήνη τις επόμενες 14 μέρες','Moon over the next 14 days')});
  ls0.append(h('div',{class:'fcanmr hd','aria-hidden':'true'},h('span',{text:T('Μέρα','Day')}),h('span'),h('span',{text:'%'}),h('span',{text:T('Σελήνη ↑ – ↓ / σκοτάδι','Moon ↑ – ↓ / dark')}),h('span')));
  for(var k=0;k<14;k++){ var ds=anAdd(td,k), sm=null; try{ sm=PF.sunMoon(ds,lat,lon,tz); }catch(e){} if(!sm) continue;
    var ill=Math.round(((1-Math.cos(2*Math.PI*sm.f))/2)*100), d2=null; try{ d2=PF.darkWin?PF.darkWin(ds,sm.set,sm.rise,lat,lon,tz):null; }catch(e){}
    var mrs=moonRS(ds,sm,lat,lon,tz), mt='↑ '+(sm.mrise!=null?anHm(sm.mrise):mrs.r)+'  ↓ '+(sm.mset!=null?anHm(sm.mset):mrs.s), dt=d2?anHm(d2.s)+'–'+anHm(d2.e):'—', can=!!fdays[ds], sel=ds===D.date;
    var cells=[h('span',{class:'d',text:anShort(ds,td).replace(/^(Σήμερα|Today), /,'')}),h('span',{class:'m',html:moonImg(sm.f)}),h('span',{text:ill+'%'}),h('span',{class:'mt'},h('span',{text:mt}),h('b',{text:d2?T('σκοτάδι ','dark ')+dt:T('χωρίς σκοτάδι','no dark')})),h('span',{class:'ch','aria-hidden':'true',text:can?'›':''})];
    var lab=dayLong(ds,td)+': '+moonName(sm.f)+' '+ill+'%, '+T('σελήνη ','moon ')+mt+', '+T('σκοτάδι ','dark ')+dt;
    ls0.append(can?h('button',{type:'button',role:'listitem',class:'fcanmr'+(sel?' sel':''),'aria-current':sel?'date':null,'aria-label':lab,onclick:(function(x){ return function(){ anGo(x); }; })(ds)},cells)
      :h('div',{role:'listitem',class:'fcanmr na','aria-label':lab},cells)); }
  out.append(h('h3',{class:'fcanh3',text:T('Επόμενες μέρες','Coming days')}),ls0,h('p',{class:'foot',text:T('Μόνο οι μέρες με πρόγνωση ανοίγουν (›). Σκοτάδι: από το σούρουπο όσο η σελήνη είναι κάτω από τον ορίζοντα ή πολύ λεπτή.','Only days with a forecast open (›). Dark: from dusk while the moon is below the horizon or very thin.')}));
  return out; }
function detSheet(page,holder,ctx,tab){ anOpen(Object.assign({},ctx,{holder:holder}),tab); }
B.fcDetails=function(tab){ var b=document.querySelector('.fca .fcadet'); if(b){ b.dataset.tab=tab||''; b.click(); } };
function anNav(){ var m=anRx(); if(AN.on&&!m) anClose(true); else if(!AN.on&&m&&root&&st.fc) anFromUrl(); }
window.addEventListener('popstate',anNav); window.addEventListener('hashchange',anNav);
function anFromUrl(){ var q=(location.hash.split('?')[1]||''), g=function(k){ var x=q.match(new RegExp('(?:^|&)'+k+'=([^&]+)')); return x?decodeURIComponent(x[1]):null; }, d=g('d'), t=g('t'); if(g('v')==='hours') AN.wxv='hours';
  if(d&&anDays().some(function(x){ return x.date===d; })){ st.view='today'; st.day=d; st.hour=null; }
  st.view='today'; draw(); if(AN.last) anOpen(AN.last,t,true); }
/* ---------- μία μέρα ---------- */
function dayView(page,fc,d){
  if(!d) return;
  var td=today(), isToday=d.date===td, nh=nowHr();
  var selH=st.hour!=null?st.hour:(isToday?nh:(d.win?d.win.s:12)), hr=hourOf(d,selH)||hourOf(d,12)||d.hours[0];
  /* Γ+ 26/11/2026: όργανο βαθμού (τόξο 240°, κλίμακα ανά 10, δείκτης στην τιμή). Μόνο εμφάνιση· η τιμή είναι η ίδια psc. */
  function gaugeSvg(v){ var cx=60,cy=58,r=46,a0=150,a1=390,val=Math.max(0,Math.min(100,v||0)),P=function(a,rr){ return [cx+rr*Math.cos(a*Math.PI/180),cy+rr*Math.sin(a*Math.PI/180)]; },
      arc=function(f,t){ var p0=P(f,r),p1=P(t,r); return 'M'+p0[0].toFixed(1)+' '+p0[1].toFixed(1)+' A'+r+' '+r+' 0 '+(t-f>180?1:0)+' 1 '+p1[0].toFixed(1)+' '+p1[1].toFixed(1); },
      av=a0+(a1-a0)*val/100, o='<svg class="gauge" viewBox="0 0 120 112" aria-hidden="true"><path class="gt" d="'+arc(a0,a1)+'"/>';
    if(v!=null&&val>0) o+='<path class="gv" d="'+arc(a0,Math.max(a0+1,av))+'"/>';
    for(var i=0;i<=10;i++){ var a=a0+(a1-a0)*i/10,q0=P(a,r+8),q1=P(a,r+(i%5?11:13)); o+='<line class="gk'+(i*10<=val&&v!=null?' on':'')+(i%5?'':' mj')+'" x1="'+q0[0].toFixed(1)+'" y1="'+q0[1].toFixed(1)+'" x2="'+q1[0].toFixed(1)+'" y2="'+q1[1].toFixed(1)+'"/>'; }
    if(v!=null){ var m=P(av,r); o+='<circle class="gm" cx="'+m[0].toFixed(1)+'" cy="'+m[1].toFixed(1)+'" r="5.5"/>'; }
    return o+'</svg>'; }
  function reasonIcon(t){ var I={wind:'<path d="M3 9h11a3 3 0 1 0-3-3M3 14h15a3 3 0 1 1-3 3M3 19h7"/>',wave:'<path d="M2 15c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 5 2M2 19c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 5 2"/>',pres:'<circle cx="12" cy="13" r="8"/><path d="M12 13l4-4"/>',sun:'<path d="M3 18h18M6.5 18a5.5 5.5 0 0 1 11 0M12 7v3M4.5 11l1.6 1.2M19.5 11l-1.6 1.2"/>',moon:'<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',rain:'<path d="M7 17a4.5 4.5 0 1 1 1.2-8.8A5.5 5.5 0 0 1 18.5 10 3.5 3.5 0 0 1 17 17zM9 20l-1 2M13 20l-1 2M17 20l-1 2"/>',temp:'<path d="M10 14V5a2 2 0 0 1 4 0v9a4 4 0 1 1-4 0z"/>',dot:'<circle cx="12" cy="12" r="3"/>'};
    var k=/άνεμ|ριπ|wind|gust/i.test(t)?'wind':/κύμα|κυματ|θάλασσ|wave|swell|sea/i.test(t)?'wave':/πίεσ|pressure/i.test(t)?'pres':/σούρουπ|αυγή|ανατολ|δύση|σκοτ|φως|dawn|dusk|sunrise|sunset|light/i.test(t)?'sun':/σελήν|φεγγ|moon/i.test(t)?'moon':/βροχ|σύννεφ|ουραν|rain|cloud|sky/i.test(t)?'rain':/νερ|θερμοκρ|water|temp/i.test(t)?'temp':'dot';
    return '<svg viewBox="0 0 24 24">'+I[k]+'</svg>'; }
  /* κεντρικό: απόφαση, καλύτερη ώρα, καμπύλη της μέρας */
  var tn=(isToday&&!d.safe&&d.why==='night')?tonight(fc,d,nh):null; /* 1.9.99: τη νύχτα όχι «Δεν μένει φως»: πώς είναι η θάλασσα απόψε */
  var hero=h('section',{class:'hero lv-'+(tn?tn[0]:d.safe?lvl(d.best):'poor'),'aria-label':T('Σύνοψη ημέρας','Day summary')});
  var fh=tn?nightHours(fc,d):focusHours(d), tg=seaTag({wave:avgOf(fh,'wave'),wind:avgOf(fh,'wind')});
  /* 1.14.40: νέα κορυφή: κύκλος βαθμού και ΕΝΑ παράθυρο, το επόμενο που προλαβαίνεις (όχι «απόψε 04–06» και «αύριο 05–07» μαζί) */
  var wpast=isToday&&d.win&&d.win.e<nh, nxt=(isToday&&(tn||wpast))?((fc.days||[]).filter(function(x){ return x.date>td&&x.safe&&x.win; })[0]||null):null;
  var nbt=tn?nightBest(fc,d):null, pday=nxt||(d.safe&&d.win&&!wpast?d:null), psc=pday?pday.best:(nbt?nbt.best:(d.safe?d.best:null));
  var pwin=pday?win(pday):(nbt?B.pad(nbt.s)+':00–'+B.pad((nbt.e+1)%24)+':00':(d.safe&&d.win?win(d):''));
  var part=function(sh){ return sh<5?T('τα ξημερώματα','before dawn'):sh<12?T('το πρωί','morning'):sh<17?T('το απόγευμα','afternoon'):T('το βράδυ','evening'); };
  var ptitle=pday?(B.dayName(pday.date,td)+' '+part(pday.win.s)):(nbt?T('Απόψε','Tonight'):''), plv=psc!=null?lvl(psc):'poor';
  hero.classList.add('hero2'); if(nxt) hero.className='hero hero2 isnext lv-'+plv; /* το χρώμα ακολουθεί το παράθυρο που δείχνει */
  hero.append(h('div',{class:'htop'},h('div',{class:'hring lv-'+plv,title:T('Δείκτης ψαρέματος: τσίμπημα και θάλασσα μαζί','Fishing index: bite and sea together'),html:gaugeSvg(psc)+'<div><b>'+(psc!=null?psc:'—')+'</b><small>/100</small>'+(pday&&pday.date!==d.date&&pday.win?'<i class="hday">'+B.dayName(pday.date,td)+'</i>':'')+'</div>'}),
    h('div',{class:'htx'},(pwin&&!nxt)?h('span',{class:'hk',text:T('Καλύτερη ώρα','Best time')}):null,h('div',{class:'hv'},h('h2',{text:nxt?T('Επόμενη καλή ώρα','Next good time'):(tn?tn[1]:verdict(d))})),ptitle?h('div',{class:'hpt',text:ptitle}):null,pwin?h('b',{class:'hpw',text:pwin}):null)));
  var sec=nxt&&tn?(tn[1]+(tn[2]?' · '+tn[2]:'')):(nxt&&wpast?T('Σήμερα ήταν ','Today was ')+win(d)+' ('+T('δείκτης ','index ')+d.best+')':(tn&&tn[2]?tn[2]:''));
  if(sec) hero.append(h('p',{class:'hwhy hsec',text:sec.charAt(0).toUpperCase()+sec.slice(1).toLowerCase().replace(/bft/g,'Bft')}));
  /* 1.9.32: χωριστά «Τσίμπημα» (μόνο τα ψάρια: φως, σελήνη, πίεση, νερό) και «Θάλασσα» (άνεμος/κύμα σε σχέση με τα όριά σου) */
  /* design-pass (2/12/2026, εκκρεμότητα 28/11): όταν η κορυφή δείχνει την «Επόμενη καλή ώρα» (π.χ. το βράδυ για αύριο), τα κουτιά Τσίμπημα/Θάλασσα
     δείχνουν εκείνη τη μέρα· πριν δεν έβγαιναν καθόλου. */
  var bd=(nxt&&nxt.bite!=null&&nxt.bite>0)?nxt:d;
  /* design-pass-2 (Dinos 2/12/2026): το κουτί «Τσίμπημα» δείχνει την ΙΔΙΑ ώρα με την κορυφή (πριν: «62 · 06–09» πάνω και «80 · 04–05» από κάτω).
     Ο βαθμός δεν αλλάζει (ίδια q.bite ανά ώρα)· αλλάζει μόνο ποια ώρα δείχνει το κουτί. Αν καλύτερο τσίμπημα πέφτει σε ώρες εκτός ορίων, μία γραμμή το λέει. */
  var bVal=bd.bite, bWin=bd.biteWin, bOut='';
  if(pday===bd&&bd.win&&bd.hours&&bd.hours.length){ var inW=bd.hours.filter(function(q){ return q.hr>=bd.win.s&&q.hr<=bd.win.e&&q.bite!=null; });
    if(inW.length){ var mb=Math.max.apply(null,inW.map(function(q){ return q.bite; }));
      if(bd.biteWin&&bd.bite>mb&&(bd.biteWin.e<bd.win.s||bd.biteWin.s>bd.win.e)){ var oh=bd.hours.filter(function(q){ return q.hr>=bd.biteWin.s&&q.hr<=bd.biteWin.e; });
        if(oh.length&&oh.some(function(q){ return q.safe===false; })) bOut=T('Καλύτερο τσίμπημα ','Best bite ')+B.pad(bd.biteWin.s)+':00 ('+bd.bite+(FP()==='lake'?T('), αλλά εκτός ωραρίου ή ορίων','), but outside opening hours or over your limits'):T('), αλλά εκτός ορίων θάλασσας','), but over your sea limits')); }
      bVal=mb; bWin=bd.win; } }
  if(bd.bite!=null&&bd.bite>0){ var bw=bWin, sx=seaState(bd,winHours(bd,bw)); /* forecast-simple: πριν έδειχνε τις ώρες του biteWin, ενώ ο αριθμός Τσίμπημα το παράθυρο της κορυφής */
    /* 29/11 (Dinos): μεγάλη λέξη θάλασσας («Επικίνδυνο», «Ψηλό κύμα») δεν χωρά δίπλα στην ετικέτα σε στενό κινητό: και τα δύο κουτιά βάζουν την τιμή από κάτω (ίδια διάταξη).
       design-pass: και το «Μέτρια» κοβόταν σε «Μέτ…» στα 390 px → κάτω από την ετικέτα ό,τι είναι πάνω από 4 γράμματα (μόνο το «Καλή» / «Good» μένει δίπλα) */
    hero.append(h('div',{class:'hsplit'+(sx[1].length>4?' stk':'')},
      h('div',{class:'hsb lv-'+lvl(bVal)},h('small',null,ik('fish'),T('Τσίμπημα','Bite')),h('b',{text:String(bVal)}),h('span',{text:bw?B.pad(bw.s)+':00–'+B.pad((bw.e+1)%24)+':00':''})),
      h('div',{class:'hsb sea-'+sx[0]},h('small',null,ik('wave'),T('Θάλασσα','Sea')),h('b',{text:sx[1]}),h('span',{text:sx[2]}))));
    if(bOut) hero.append(h('p',{class:'hbout',text:bOut})); }
  /* 1.14.28: «Γιατί 72;» (ανάλυση του βαθμού στην καλύτερη ώρα) και βεβαιότητα (διαφωνία μοντέλων για τον άνεμο) */
  try{ var bw=d.biteWin||d.win, fh=bw?(d.hours||[]).filter(function(q){ return q.hr>=bw.s&&q.hr<=bw.e; }):focusHours(d), pk=fh.slice().sort(function(a,b){ return (b.bite||0)-(a.bite||0); })[0], pl0=st.place||current();
    if(pk&&PF.explainHour&&pl0&&pl0.lat!=null&&!(isToday&&pk.hr<nh)){ /* όχι για ώρα που πέρασε */ var smx=PF.sunMoon(d.date,+pl0.lat,+pl0.lon,st.fc&&st.fc.tz!=null?st.fc.tz:-new Date().getTimezoneOffset()), ex=PF.explainHour(smx,pkPF(pk),spPF());
      var LB={pt:T('πίεση','pressure'),wind:T('άνεμος','wind'),wave:T('κύμα','waves'),sky:T('ουρανός/βροχή','sky/rain'),water:T('νερό/θερμοκρασία','water/temp'),time:T('ώρα & σελήνη','time & moon'),learn:T('από όσα μετρήθηκαν','from what was measured')};
      if(ex.parts.length){ var wd=h('details',{class:'hwhy2'},h('summary',{text:T('Γιατί ','Why ')+pk.bite+T(' στις ',' at ')+B.pad(pk.hr)+':00'+T(';','?')}),h('div',{class:'hwhyc'},ex.parts.map(function(x){ return h('span',{class:'chip sm '+(x.d>0?'pos':'neg'),text:(x.d>0?'+':'')+x.d+' '+LB[x.k]}); })),h('small',{class:'sub',text:T('Βάση 50· κάθε κομμάτι δείχνει πόσο ανεβάζει ή κατεβάζει τον βαθμό εκείνη την ώρα.','Base 50; each part shows how much it raises or lowers the score at that hour.')}));
        hero.append(wd); } } }catch(e){}
  /* 1.14.29: τα καλύτερα σημεία σου με τον άνεμο αυτής της μέρας (ώρες φωτός / παράθυρο) */
  try{ if(B.mySpots){ var bw2=d.biteWin||d.win, hs2=bw2?(d.hours||[]).filter(function(q){ return q.hr>=bw2.s&&q.hr<=bw2.e; }):focusHours(d), ms2=B.mySpots.box(hs2);
      /* 1.14.30: «Το σχέδιο»: ώρες + σημείο σου για αυτόν τον άνεμο + τι να δοκιμάσεις */
      var mw=B.mySpots.meanWind(hs2), sp1=mw?B.mySpots.find(mw.dir,mw.kn)[0]:null, tr1=B.contrib&&B.contrib.tryNow?B.contrib.tryNow():'', wn1=d.biteWin||d.win;
      if(wn1&&(sp1||tr1)) hero.append(h('p',{class:'hplan',text:'🎯 '+T('Σχέδιο: ','Plan: ')+B.pad(wn1.s)+':00–'+B.pad((wn1.e+1)%24)+':00'+(sp1?' · '+(sp1.name||T('το σημείο σου','your spot')):'')+(tr1?' · '+T('Δοκίμασε: ','Try: ')+tr1:'')}));
      if(ms2) hero.append(ms2); } }catch(e){}
  try{ if(d.unc&&d.unc.bad) hero.append(h('p',{class:'hunc',text:'⚠ '+T('Αβέβαιη πρόγνωση: τα μοντέλα καιρού διαφωνούν για τον άνεμο (','Uncertain forecast: the weather models disagree about the wind (')+d.unc.lo+'–'+d.unc.hi+' kn).'})); }catch(e){}
  /* 1.14.23: ο δείκτης μαθαίνει από το «Πότε τσιμπάνε»: τι ταίριαξε στις καλύτερες ώρες */
  try{ var lm={}, lk=[]; focusHours(d).forEach(function(q){ if(q.learn){ lk.push(q.learn.k); q.learn.m.forEach(function(x){ lm[x.f+':'+x.b]=x; }); } });
    var lv=Object.keys(lm).map(function(k){ return lm[k]; }).sort(function(a,b){ return Math.abs(Math.log(b.lift))-Math.abs(Math.log(a.lift)); }).slice(0,3);
    if(lv.length&&B.learnLabel){ var kk=lk.reduce(function(a,b){ return a+b; },0)/lk.length, pc=Math.round((kk-1)*100);
      hero.append(h('p',{class:'hlearn',text:'📊 '+T('Από όσα μετρήθηκαν: ','From what was measured: ')+lv.map(function(x){ return (x.lift>=1?'▲ ':'▼ ')+B.learnLabel(x.f,x.b)+' ×'+B.num(x.lift,1); }).join(' · ')+(pc?' ('+T('δείκτης ','score ')+(pc>0?'+':'')+pc+'%)':'')})); } }catch(e){}
  var wz=worsens(d); if(wz) hero.append(h('p',{class:'hworse',text:wz}));
  else if(!d.safe&&!tn){ var why=unsafeWhy(d); if(why) hero.append(h('p',{class:'hwhy',text:why.charAt(0).toUpperCase()+why.slice(1)+'.'})); }
  /* σήμερα δεν βγαίνει: δείξε την επόμενη καλή μέρα */
  if(isToday&&!nxt&&(!d.safe||(d.best<50))){ var nx=(fc.days||[]).filter(function(x){ return x.date>d.date&&x.safe&&x.best>=60; })[0];
    if(nx) hero.append(h('button',{class:'next',type:'button',onclick:function(){ st.view='today'; st.day=nx.date; st.hour=null; draw(); }},
      h('span',{text:T('Επόμενη καλή μέρα','Next good day')}),h('b',{text:B.dayName(nx.date,td)+', '+win(nx)}),h('i',{class:'sc',text:String(nx.best)}))); }
  /* v31z550: ο δικός σου βαθμός (προσωπική πρόγνωση), μόνο όταν έχει αποδειχθεί ότι προβλέπει καλύτερα από τον μέσο όρο σου */
  var pd=d.safe?persDay(d,isToday):null; if(pd) hero.append(h('button',{type:'button',class:'perschip',onclick:function(){ B.fcMineSheet(); }},h('span',{text:T('Για σένα','For you')}),h('b',{text:String(pd.best)}),pd.win?h('small',{text:B.pad(pd.win.s)+':00–'+B.pad((pd.win.e+1)%24)+':00'}):null));
  var rz=d.safe&&!(d.hours||[]).some(function(q){ return q.scoreOld!=null; })?reasons(d):[]; /* m-fc-fix #2: με τον νέο Δείκτη (μόνο ψάρια) όχι οι παλιοί λόγοι άνεμος/κύμα/πίεση — το «Γιατί» είναι στις Λεπτομέρειες · 1.9.30: όλοι οι λόγοι εδώ πάνω (έφυγε το διπλό «Γιατί αυτός ο βαθμός» από κάτω) */
  /* 1.9.7: η ετικέτα κύματος μόνο αν δεν φαίνεται ήδη στα «γιατί» από κάτω (ήταν διπλή) */
  /* 1.9.9: μέρα εκτός ορίων: όχι ετικέτα θάλασσας (το «γιατί» το λέει ήδη) */
  if(tg&&d.safe&&!rz.some(function(r){ return /κύμα|waves?/i.test(String(r[1])); })) hero.append(h('span',{class:'tag '+tg[0],text:tg[1]})); if(rz.length) hero.append(h('div',{class:'hwhy2 hzl'},rz.map(function(r){ var t=String(r[1]).replace(/\.$/,''), m=t.match(/^(.*?)\s*\(([^()]*)\)$/); /* Γ+ 26/11/2026: λόγος αριστερά, τιμή δεξιά */
    return h('div',{class:'hz '+r[0],title:t},h('i',{class:'hzi','aria-hidden':'true',html:reasonIcon(t)}),h('span',{class:'hzt',text:m?m[1]:t}),m?h('b',{class:'hzv',text:m[2]}):h('b',{class:'hzv'}),h('em',{'aria-hidden':'true',text:r[0]==='up'?'↑':r[0]==='down'?'↓':''})); })));
  /* 1.9.10: ήλιος και σελήνη σε μία γραμμή (έφυγε η ξεχωριστή κάρτα) */
  (function(){ var p0=st.place||current(), sm0=null; try{ sm0=PF.sunMoon(d.date,p0.lat,p0.lon,fc.tz); }catch(e){}
    var mj=sm0?(sm0.maj||[]).filter(function(m){ return m>=0&&m<1440; }).map(function(m){ return spanHm(m,45); }):[], mn=sm0?(sm0.min||[]).filter(function(m){ return m>=0&&m<1440; }).map(B.hm):[];
    var ill=Math.round(((1-Math.cos(2*Math.PI*d.f))/2)*100);
    /* 1.9.17: με λέξεις, όχι κωδικούς: ανατολή/δύση, φάση σελήνης, δυνατές/ασθενείς ώρες σελήνης */
    /* 1.9.30: μία σύντομη γραμμή· οι ώρες σελήνης φαίνονται στο «Ανά ώρα» και στο γράφημα σελήνης */
    hero.append(h('p',{class:'hsun1'},h('span',{title:T('ανατολή – δύση','sunrise – sunset')},ik('rise'),B.hm(d.rise)+' – '+B.hm(d.set)),h('span',{class:'mphw',title:moonName(d.f),html:moonImg(d.f)+' '+ill+'%'}),nmSpan(),mj.length?h('span',{class:'mj',title:T('Περίοδοι solunar: παράδοση, δεν μετρούν στον Δείκτη','Solunar periods: tradition, not counted in the Index'),text:T('περίοδοι σελήνης ','moon periods ')+mj.join(' · ')}):null)); })();
  (function(){ var q=sqBest(fc); if(q) hero.append(q); })();
  if(d.date>=td&&d.safe) hero.append(planBtn(d)); /* 1.9.9: όχι «Θα βγω» σε μέρα που δεν συνιστάται έξοδος */
  if(d.date>=td&&B.planSheet){ var pd=d; hero.append(h('button',{type:'button',class:'btn fcplan',text:(B.plans.get(d.date)&&B.plans.get(d.date).dep?T('Σχέδιο εξόδου ›','Trip plan ›'):T('Ετοίμασε έξοδο ›','Plan a trip ›')),onclick:function(){ var p0=st.place||current(); B.planSheet(pd.date,{place:p0&&p0.lat!=null?{id:p0.id,name:p0.gps?T('Η θέση μου','My location'):p0.name,lat:p0.lat,lon:p0.lon}:null,hr:pd.win?pd.win.s:null,onSave:draw}); }})); } /* m-plan-a */
  if(B.planCard){ var pcd=B.planCard(draw); if(pcd) page.append(pcd); }
  var k0=page.children.length; page.append(hero);
  /* ψαροντούφεκο: ορατότητα νερού (δορυφόρος όταν υπάρχει, αλλιώς εκτίμηση από κύμα και βροχή) */
  if(FP()==='spear'&&B.clarityCard){ var cc=B.clarityCard(fc,d,st.place,isToday,isToday?nh:null); if(cc) page.append(cc); }
  /* v31z545: θερμοκλινές (σκάφος και ψαροντούφεκο), μόνο για σήμερα */
  /* «Σήμερα με μια ματιά»: ο καιρός αυτή την ώρα και γρήγορες ενέργειες */
  var oppsLater=false, nowLn=null;
  if(isToday){ var hn=hourOf(d,nh), lake=FP()==='lake', onTrip=!!(B.trip&&B.trip.active&&B.trip.active());
    if(hn){ var gst=(hn.gust!=null&&hn.gust-(hn.wind||0)>=4)?hn.gust:null; /* 1.6.8: οι ριπές φαίνονται στο «Τώρα» (πορτοκαλί από 5 Bft) */
      /* data-quality (§21): ένδειξη μόνο στις εξαιρέσεις (εκτίμηση / λείπει / παλιό)· με πάτημα πηγή και ώρα */
      var DQ=B.dq, dqc={t:st.t,wf:st.place&&st.place.lat!=null?waveFactor(st.place.lat,st.place.lon):null}, dq=function(k,ex){ return DQ?DQ.of(k,hn,Object.assign({},dqc,ex||null)):null; };
      var cells=[[U.windP(hn.wind)[0],U.windP(hn.wind)[1]+(calm(hn.wind)?' · '+T('νηνεμία','calm'):' '+dirTxt(hn.dir)),(gst!=null?T('ριπές ','gusts ')+U.windP(gst)[0]:T('άνεμος','wind')),gst!=null&&gst>=17?'gw':'',calm(hn.wind)?null:hn.dir,dq('wind')]];
      var hwv=wvV(hn,fc); /* m-fc-fix #1 */
      if(!lake) cells.push(hwv!=null?[U.waveP(hwv)[0],U.waveP(hwv)[1],T('κύμα','waves'),'',null,dq('wave')]:['–','',T('κύμα','waves'),'',null,dq('wave',{missNote:T('Η πηγή θάλασσας δεν απάντησε.','The sea source did not answer.')})]); /* §21: δεν κρύβεται σιωπηλά */
      if(hn.pres!=null) cells.push([String(Math.round(hn.pres)),({fast:'↓↓',slow:'↘',rise:'↗',stable:'→'}[hn.ptrend]||''),T('πίεση','pressure'),'',null,dq('pres')]);
      cells.push([U.tempP(lake?hn.temp:(hn.sst!=null?hn.sst:hn.temp))[0],U.tempP(lake?hn.temp:(hn.sst!=null?hn.sst:hn.temp))[1],lake||hn.sst==null?T('αέρας','air'):T('νερό','water'),'',null,lake?dq('air'):hn.sst==null?dq('sst',{missNote:T('Δεν υπάρχει θερμοκρασία νερού· δείχνει τη θερμοκρασία αέρα.','No water temperature; showing the air temperature.')}):dq('sst')]);
      var nc=h('div',{class:'nowcard nowin','aria-label':T('Τώρα','Now')},h('div',{class:'nwh'},h('b',{text:T('Τώρα','Now')+', '+B.pad(nh)+':00'}),h('span',{class:'sub skyw',html:skyImg(hn.code,nh)+sky(hn.code)})),
        h('div',{class:'nwg'},cells.map(function(c){ return h('div',{class:'nwc'+(c[3]?' '+c[3]:'')},h('b',null,c[4]!=null?h('i',{class:'nwar','aria-hidden':'true',html:'<svg viewBox="0 0 24 24" style="transform:rotate('+Math.round((c[4]+180)%360)+'deg)"><path d="M12 20V4M6 10l6-6 6 6"/></svg>'}):null,c[0],h('small',{text:' '+c[1]}),c[5]&&DQ?DQ.badge(c[5]):null),h('span',{text:c[2]})); })),
        /* 1.1.0: εδώ αποφασίζεις πού και πότε· η έναρξη εξόδου και το νέο ψάρι είναι στο κεντρικό κουμπί */
        h('div',{class:'nwa'},onTrip?h('button',{class:'btn pri',type:'button',text:T('Ψάρι εδώ','Catch here'),onclick:function(){ B.quickRec&&B.quickRec(false); }}):h('button',{class:'btn pri',type:'button',onclick:whereGo},ik('pin'),T('Πού να πάω','Where to go')),
          h('button',{class:'btn',type:'button',onclick:function(){ var p=st.place||current(); if(p&&p.lat!=null&&B.mapGo) B.mapGo(p.lat,p.lon,12,null,{lab:p.name||null,sea:true,ms:(selNow()||{}).ms}); else location.hash='#map'; }},ik('map'),T('Χάρτης','Map'))),
        /* 1.6.1: από πού είναι η πρόγνωση (για σύγκριση με άλλες εφαρμογές, π.χ. Windy που δείχνει ένα μοντέλο) */
        null);
      /* forecast-simple: μία γραμμή «Τώρα» (άνεμος, κύμα, ουρανός) για την απλή προβολή· το πλήρες «Τώρα» μένει στα «Περισσότερα» */
      nowLn=h('div',{class:'nowln','aria-label':T('Τώρα','Now')},h('b',{class:'nlk',text:T('Τώρα','Now')}),
        h('span',null,hn.dir!=null&&!calm(hn.wind)?h('i',{class:'nwar','aria-hidden':'true',html:'<svg viewBox="0 0 24 24" style="transform:rotate('+Math.round((hn.dir+180)%360)+'deg)"><path d="M12 20V4M6 10l6-6 6 6"/></svg>'}):null,U.windP(hn.wind)[0]+' ',h('small',{text:U.windP(hn.wind)[1]+' '+dirTxt(hn.dir)}),gst!=null?h('small',{class:'gw',text:' · '+T('ριπές ','gusts ')+U.windP(gst)[0]}):null),
        lake?null:(function(){ var v=wvV(hn,fc); return h('span',null,v!=null?U.waveP(v)[0]+' ':'–',v!=null?h('small',{text:U.waveP(v)[1]+' '+T('κύμα','waves')}):null); })(),
        hn.code!=null?h('span',{class:'skyw',html:skyImg(hn.code,nh)+sky(hn.code)}):null);
      (function(){ var t1=nc.querySelector('.nwh b'); if(B.infoAdd&&t1) B.infoAdd(t1.parentNode,T('Open-Meteo · καλύτερο μοντέλο για την περιοχή. Ο Χάρτης δείχνει μέσο όρο ECMWF, ICON και GFS.','Open-Meteo · best model for the area. The Map shows the average of ECMWF, ICON and GFS.')); })(); /* 1.14.37: η πηγή της πρόγνωσης στο (i) */
      /* 1.14.40: ο καιρός τώρα και τα κουμπιά μέσα στην πρώτη κάρτα: τιμές → ήλιος/σελήνη → κουμπιά */
      (function(){ var hs1=hero.querySelector('.hsun1'), nwa=nc.querySelector('.nwa'); if(hs1){ hero.insertBefore(nc,hs1); if(nwa) hero.insertBefore(nwa,hs1.nextSibling); } else hero.append(nc); })(); oppsLater=true; } }

  /* ανά ώρα: μπάρες και λεπτομέρειες της ώρας (σύρε το δάχτυλο πάνω στις μπάρες) */
  /* 1.6.8: σειρά = οι ερωτήσεις πριν βγεις: αξίζει/πότε → ασφαλές τώρα; → ποιες ώρες (και γιατί) → πού → με τι → εξέλιξη → κάτω από το νερό → ήλιος/σελήνη */
  var hSel=(isToday&&st.hour==null&&d.safe&&d.win&&d.win.s>nh)?d.win.s:selH; /* 1.9.10: το «Τώρα» φαίνεται ήδη πάνω· εδώ ανοίγει στην καλύτερη ώρα */
  var why2=reasons(d,tn?nightHours(fc,d):null), hcd=hr?hourCard(fc,d,hSel,isToday?nh:null):null;
  if(hcd){ if(!d.safe&&(unsafeWhy(d)||why2.length)) hcd.append(h('h3',{class:'whyh',text:T('Γιατί εκτός ορίων','Why over your limits')}),unsafeWhy(d)?h('p',{class:'why',text:unsafeWhy(d)}):h('ul',{class:'why'},why2.filter(function(r){ return r[0]==='down'; }).map(function(r){ return h('li',{class:r[0]},r[1]); }))); page.append(hcd); } /* m-fc-fix #2: δεν λέγεται «Γιατί αυτός ο βαθμός» για λόγους θάλασσας που δεν αλλάζουν τον Δείκτη */
  /* 1.9.30: σειρά κατά σημασία: απόφαση → τώρα → ανά ώρα → θα βγω → πού (σημεία σου, έκθεση ακτής) → εξέλιξη → κάτω από το νερό → σύγκριση */
  if(false&&oppsLater&&B.oppsCard){ /* 1.14.37: «Πιθανότητες στα σημεία σου» μόνο στα «Δικά μου» (ήταν διπλό) */ var opf=null, opc=B.oppsCard(2,{hideEmpty:true,inFold:true,onPaint:function(items){ var sm=opf&&opf.querySelector('summary small'); if(sm) sm.textContent=items&&items[0]?items[0].name+' · '+items[0].score:''; if(opf) opf.hidden=opc.hidden; }});
    opf=fold('opps',T('Ευκαιρίες για τα σημεία σου','Chances at your spots'),T('υπολογισμός…','calculating…'),[opc]); opf.hidden=opc.hidden; page.append(opf); }
  var p=st.place||current();
  if(d.date>=td&&FP()!=='lake'&&window.AlkyonExposure){ /* 1.10.1: και για τις επόμενες μέρες, με τον άνεμο της καλύτερης ώρας */ var exAt=isToday?null:d.date+'T'+B.pad(d.win?d.win.s:12), ex=h('div',{class:'expo'},h('div',{id:'fcDays',hidden:true})); var wv0=hr&&hr.wave!=null&&hr.wave>=0.8; var exf=fold('expo',T('Έκθεση ακτής','Coast exposure'),exAt?T('πού είσαι απάνεμα με τον άνεμο στις '+exAt.slice(11,13)+':00','where you are sheltered from the wind at '+exAt.slice(11,13)+':00'):T('πού είσαι απάνεμα με τον σημερινό άνεμο','where you are sheltered from today’s wind'),[ex]); if(wv0) exf.open=true; exf.hidden=true; page.append(exf); tidyExpo(ex);
    /* 1.10.11: όταν το σημείο δεν είναι κοντά στην ακτή, μια γραμμή εξηγεί γιατί δεν υπάρχει «Έκθεση ακτής» */
    var nox=h('p',{class:'foot expo-none',hidden:true});
    if(FP()==='shore'&&isToday){ ex.append(h('button',{type:'button',class:'btn ghost fcsect',text:T('Τομή βυθού εδώ ›','Seabed section here ›'),onclick:function(){ B.openSection(p.lat,p.lon); }})); } /* shore-section 1.14.214: από την Πρόγνωση (Ακτή) */ /* 1.14.37: η γραμμή «βγαίνει μόνο κοντά στην ακτή» αφαιρέθηκε (δεν έλεγε κάτι χρήσιμο) */
    (function(){ var tries=0; function sync(){ var b=ex.querySelector('#fcExposure'); exf.hidden=!b||b.hidden; nox.hidden=!exf.hidden||tries<1; } setTimeout(function(){ tries=1; sync(); },4000); try{ new MutationObserver(sync).observe(ex,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden']}); }catch(e){} setTimeout(sync,1500); })();
    setTimeout(function(){ try{ window.dispatchEvent(new CustomEvent('alkyon-fcloaded',{detail:{place:{lat:p.lat,lon:p.lon,name:p.name||''},fc:fc,at:exAt}})); }catch(e){} },0); }
  /* 1.9.11: και η «Πίεση, άνεμος, σελήνη» πτυσσόμενη· στον τίτλο η τάση πίεσης των επόμενων 24 ωρών */
  (function(){ var pwc=pwCard(fc,d), ph=pwc.querySelector('.pwh h2'); if(ph) ph.remove(); pwc.classList.remove('card');
    var all=[]; (fc.days||[]).forEach(function(x){ (x.hours||[]).forEach(function(q){ if(q.pres!=null) all.push(q); }); });
    var nowT=(fc.nowLocal||'').slice(0,13), i0=-1; all.forEach(function(q,i){ if(i0<0&&q.t&&q.t.slice(0,13)>=nowT) i0=i; });
    var hint=T('γράφημα 24 ωρών έως 7 ημερών','chart for 24 hours to 7 days');
    var ptx=function(dp,a,b,hrs){ return T('πίεση ','pressure ')+pWord(dp,hrs||24)+' '+Math.round(a)+' → '+Math.round(b)+' hPa'; }; /* m-fc-fix2 #1: ίδια λέξη με τη γραμμή «Επόμενες 24 ώρες» */
    if(isToday){ if(i0>=0&&all[i0+24]){ hint=ptx(all[i0+24].pres-all[i0].pres,all[i0].pres,all[i0+24].pres)+T(' τις επόμενες 24 ώρες',' over the next 24 hours'); } }
    else { /* 1.9.17: για άλλη μέρα, η πίεση εκείνης της μέρας (πριν έδειχνε πάντα τις επόμενες 24 ώρες από τώρα) */
      var dh=(d.hours||[]).filter(function(q){ return q.pres!=null; }); if(dh.length>1){ var a0=dh[0].pres, a1=dh[dh.length-1].pres; hint=ptx(a1-a0,a0,a1,Math.max(1,dh.length-1))+T(' μέσα στη μέρα',' during the day'); } }
    page.append(fold('pw',FP()!=='lake'?T('Πίεση, άνεμος, σελήνη, παλίρροια','Pressure, wind, moon, tides'):T('Πίεση, άνεμος, σελήνη','Pressure, wind, moon'),hint,[pwc])); })();
  /* 1.6.8: θερμοκρασία σε βάθος + ρεύμα σε μία κάρτα «Κάτω από την επιφάνεια» (μόνο σήμερα) */
  if(isToday){ var ug=h('section',{class:'card under'},h('h2',{text:T('Κάτω από την επιφάνεια','Below the surface')})), nU=0;
    if(B.thermoCard&&(FP()==='boat'||FP()==='spear')){ var tcd=B.thermoCard(st.place); if(tcd){ tcd.classList.remove('card'); tcd.classList.add('usub'); ug.append(tcd); nU++; } }
    if(B.currentCard&&FP()!=='lake'){ var ccd=B.currentCard(st.place||current()); if(ccd){ ccd.classList.remove('card'); ccd.classList.add('usub'); ug.append(ccd); nU++; } }
    if(nU){ var usync=function(){ ug.hidden=![].some.call(ug.querySelectorAll('.usub'),function(e){ return !e.hidden; }); }; usync();
      try{ new MutationObserver(usync).observe(ug,{subtree:true,attributes:true,attributeFilter:['hidden']}); }catch(e){} var ugh=ug.querySelector(':scope>h2'); if(ugh) ugh.remove(); ug.classList.remove('card'); var ugf=fold('under',T('Κάτω από την επιφάνεια','Below the surface'),T('θερμοκρασία σε βάθος, ρεύμα','temperature at depth, current'),[ug]); page.append(ugf); new MutationObserver(function(){ ugf.hidden=ug.hidden; }).observe(ug,{attributes:true,attributeFilter:['hidden']}); ugf.hidden=ug.hidden; } }
  var ww=workedCard(d); if(ww) page.append(ww); /* v31z545 */
  if(isToday&&B.lastYearCard){ var ly=B.lastYearCard(); if(ly) page.append(ly); }
  if(isToday&&B.bestDaysCard&&hr){ var bd=B.bestDaysCard({press:hr.pres,wind:hr.wind,wave:hr.waveOff!=null?hr.waveOff:hr.wave,sst:hr.sst,temp:hr.temp,date:d.date,hr:hr.hr}); /* m-fc-fix #11: ανοιχτό κύμα με ανοιχτό (οι παλιές μέρες έχουν το ανοιχτό του μοντέλου) */ if(bd){ var bh=bd.querySelector('h2'), pc=bd.querySelector('.simhead b'); if(bh) bh.remove(); bd.classList.remove('card'); page.append(fold('best',T('Σε σχέση με τις καλύτερες μέρες σου','Compared with your best days'),pc?pc.textContent+T(' ομοιότητα',' similar'):'',[bd])); } }

  /* forecast-simple (Dinos 5/12/2026, εκδοχή A): απάντηση πρώτα· όλα τα υπόλοιπα στα «Περισσότερα» (τίποτα δεν χάνεται) */
  var so={d:d,fc:fc,td:td,isToday:isToday,pday:pday,psc:psc,plv:plv,tn:tn,nbt:nbt,nowLn:nowLn};
  if(fcA()){ simplify(page,hero,k0,so); try{ cardA(page,hero,k0,so); }catch(e){ try{ window.AlkyonErr&&AlkyonErr.report('fca',{src:'forecast-view.js',stack:String(e&&e.stack||e).slice(0,600)}); }catch(x){} } } /* forecast-a: με τον διακόπτη η νέα κάρτα πάνω, όλη η παλιά προβολή στις «Λεπτομέρειες» */
  else if(!fcFull()) simplify(page,hero,k0,so);
  if(B.planScenAsk&&d.date===today()){ var sca=B.planScenAsk(draw); if(sca){ if(hero.parentNode===page) hero.after(sca); else page.append(sca); } } /* m-plan-b: πρόταση σεναρίου μία φορά μετά τη 2η όμοια έξοδο· κάτω από την κύρια κάρτα (ChatGPT P1) */
}
/* 24 μπάρες: πάτημα = λεπτομέρειες της ώρας. Χρώμα: καλύτερο παράθυρο, περίοδος σελήνης, μη ασφαλής ώρα. */
/* catch-baro3 (1.14.151, Dinos 12:03 Β1 + 12:45): ανά ώρα η μορφή της πίεσης «καιρού» από το μοντέλο (χωρίς το καθημερινό κύμα)
   και, χωριστά, η φάση του καθημερινού κύματος. Μόνο πληροφορία: ο Δείκτης δεν αλλάζει (απόφαση 12:17). */
function pform(fc,p,q){ try{ var PD=B.pdyn; if(!PD||!fc||!p||p.lat==null||!q||!q.t) return null; var f=PD.fcForms(fc,+p.lat,+p.lon); return f[Date.parse(q.t+':00Z')-(fc.tz||0)*60000]||null; }catch(e){ return null; } }
/* cond-turns (1.14.152): ίδιος τρόπος για άνεμο και νερό: γύρισμα ανέμου ≥ 45°, καμπή έντασης, αλλαγή νερού 24 ωρών. Μόνο πληροφορία (μοντέλο). */
function ccond(fc,q){ try{ var CD=B.cdyn; if(!CD||!fc||!q||!q.t) return null; return CD.fcCond(fc)[Date.parse(q.t+':00Z')-(fc.tz||0)*60000]||null; }catch(e){ return null; } }
function hourRows(hr,pf,cc){
  var lake=FP()==='lake', P=hr.pres!=null?U.pressP(hr.pres):null, PD=B.pdyn, tzf=st.fc&&st.fc.tz||0;
  return [
    [T('Άνεμος','Wind'),hr.wind!=null?(calm(hr.wind)?T('Νηνεμία','Calm'):[U.windP(hr.wind)[0]+'\u00a0',h('small',{text:U.windP(hr.wind)[1]+' '+dirTxt(hr.dir)})]):'–'],
    [T('Ριπές','Gusts'),val(U.windP(hr.gust))],
    lake?null:(function(){ var wo=waveOf(hr); /* m-fc-fix #1: ίδιο κύμα με την κάρτα· «ανοιχτά» μόνο η πραγματικά ανοιχτή τιμή */ return [T('Κύμα (στο σημείο)','Waves (at the spot)'),wo?[U.waveP(wo.v)[0],h('small',{text:U.waveP(wo.v)[1]}),wo.open!=null&&wo.open!==wo.v?h('small',{class:'wsub wvest',text:T('εκτίμηση, ίσως ψηλότερο','estimate, may be higher')}):null,(hr.period||(wo.diff&&wo.open!=null))?h('small',{class:'wsub',text:[hr.period?T('κάθε ','every ')+Math.round(hr.period)+'\u00a0s':'',wo.diff&&wo.open!=null?T('ανοιχτά ','offshore ')+U.wave(wo.open):''].filter(Boolean).join(' · ')}):null]:'–']; })(),
    lake?null:[T('Θάλασσα','Sea temp'),val(U.tempP(hr.sst))],
    [T('Πίεση (ωμή)','Pressure (raw)'),P?[P[0],h('small',{text:(P[1]==='hPa'?'hPa ':P[1]+' ')+({fast:'↓↓',slow:'↘',rise:'↗',stable:'→'}[hr.ptrend]||''),title:trendTxt(hr.ptrend)})]:'–'], /* m-fc-fix3 C1: ίδια στρογγυλοποίηση με το γράφημα (U.press), ετικέτα «ωμή» — η «Πίεση καιρού» από κάτω είναι χωρίς το καθημερινό κύμα */
    cc&&B.cdyn&&((cc.wind&&(cc.wind.shift||cc.wind.turn))||(cc.sst&&cc.sst.d24!=null&&Math.abs(cc.sst.d24)>=0.3))?[T('Αλλαγές','Changes'),h('small',{class:'wsub cdfc',text:[cc.wind&&(cc.wind.shift||cc.wind.turn)?T('άνεμος: ','wind: ')+B.cdyn.windTxt({shift:cc.wind.shift,turn:cc.wind.turn},tzf):'',cc.sst&&cc.sst.d24!=null&&Math.abs(cc.sst.d24)>=0.3?T('νερό: ','water: ')+B.cdyn.sstTxt({d24:cc.sst.d24},tzf):''].filter(Boolean).join(' · ')}),'wide']:null,
    pf&&pf.form&&PD?[T('Πίεση καιρού','Weather pressure'),[PD.formTxt(pf.form),h('small',{class:'wsub pdfc',text:[pf.turn?PD.turnTxt(pf.turn,tzf):'',PD.diTxt(pf.di).split(' (')[0],B.rateTip?B.rateTip('press',pf.form):''].filter(Boolean).join(' · ')})],'wide']:null,   /* fixes-1206b (1.14.171, screenshot Dinos 21:23): τα δύο μεγάλα κείμενα σε όλο το πλάτος, όχι κομμένα σε στενό κελί */
    [T('Αέρας','Air temp'),val(U.tempP(hr.temp))],
    [T('Βροχή','Rain'),hr.rain!=null?[String(Math.round(hr.rain)),h('small',{text:'%'})]:'–'],
    [T('Ουρανός','Sky'),sky(hr.code)||'–']
  ].filter(Boolean).sort(function(a,b){ return (a[2]==='wide'?1:0)-(b[2]==='wide'?1:0); }) /* m-fc-fix3 D4: οι φαρδιές σειρές στο τέλος, ώστε το πλέγμα των 4 να μένει σωστό */.map(function(r){ /* data-quality (§21): ένδειξη στις εξαιρέσεις (εκτίμηση / λείπει / παλιό) */
    var K={'Άνεμος':'wind','Wind':'wind','Ριπές':'gust','Gusts':'gust','Κύμα (σύνολο)':'wave','Waves (total)':'wave','Κύμα (στο σημείο)':'wave','Waves (at the spot)':'wave','Θάλασσα':'sst','Sea temp':'sst','Πίεση':'pres','Pressure':'pres','Πίεση (ωμή)':'pres','Pressure (raw)':'pres','Αέρας':'air','Air temp':'air','Βροχή':'rain','Rain':'rain'}[r[0]];
    var q=K&&B.dq?B.dq.of(K,hr,{t:st.t,wf:st.place&&st.place.lat!=null?waveFactor(st.place.lat,st.place.lon):null}):null, bd=q?B.dq.badge(q):null;
    return bd?[r[0],[].concat(r[1],bd)]:r; });
}
/* 24 μπάρες. Πάτημα ή σύρσιμο του δαχτύλου = λεπτομέρειες κάθε ώρας, χωρίς να ξαναζωγραφίζεται η σελίδα.
   Χρώμα: καλύτερο παράθυρο, περίοδος σελήνης, μη ασφαλής ώρα. */
function hourCard(fc,d,selH,nh){
  var p=st.place||current(), tz=fc.tz||0, per=[]; try{ per=PF.sunMoon(d.date,p.lat,p.lon,tz).periods||[]; }catch(e){}
  var hs=d.hours||[], sc=hs.map(function(q){ return q.score; }), lo=Math.min.apply(null,sc)-8, hi=Math.max.apply(null,sc);
  var c=h('section',{class:'card hcard'},h('div',{class:'hch'},h('h2',{text:T('Ανά ώρα','By hour')}),h('span',{class:'sub',text:'↑ '+B.hm(d.rise)+'  ↓ '+B.hm(d.set)})));
  var box=h('div',{class:'hbars',role:'listbox',tabindex:'0','aria-label':T('Ώρες της ημέρας. Σύρε για να δεις κάθε ώρα.','Hours of the day. Drag to see each hour.')});
  var bars=hs.map(function(q){
    var t0=Date.parse(d.date+'T'+B.pad(q.hr)+':00:00Z')-tz*60000, moon=per.some(function(x){ return x.s<t0+3600000&&x.e>t0; });
    var k=!q.safe?'bad':(d.win&&q.hr>=d.win.s&&q.hr<=d.win.e)?'best':''; /* 1.9.17: η σελήνη φαίνεται στη δική της λωρίδα από κάτω */
    var b=h('i',{role:'option',class:'hb'+(k?' '+k:' s-'+lvl(q.score))+(nh!=null&&q.hr<nh?' past':''),'aria-label':B.pad(q.hr)+':00, '+T('δείκτης ','index ')+q.score,style:{height:Math.round(10+100*Math.max(0,(q.score-lo)/Math.max(1,hi-lo)))+'px'}});
    box.append(b); return b;
  });
  var head=h('div',{class:'hsel'}), huLine=h('p',{class:'hover',hidden:true}), rows=h('div',{class:'rows'}), cur=-1;
  function set(i,quiet,init){
    i=Math.max(0,Math.min(hs.length-1,i)); if(i===cur) return; cur=i; var q=hs[i]; if(!init) st.hour=q.hr;   /* 27/11/2026: η αυτόματη αρχική επιλογή δεν «κολλάει»· κρατιέται μόνο η ώρα που διαλέγει ο χρήστης */
    /* 1.14.79: η «Έκθεση ακτής» πηγαίνει στην ίδια ώρα (και αντίστροφα) */ if(!quiet){ try{ window.dispatchEvent(new CustomEvent('alkyon-fchour',{detail:{date:d.date,hr:q.hr,src:'hourly'}})); }catch(e){} }
    bars.forEach(function(b,j){ b.classList.toggle('sel',j===i); b.setAttribute('aria-selected',String(j===i)); });
    head.className='hsel lv-'+(q.safe?lvl(q.score):'poor');
    var lw=!q.safe?T('εκτός ορίων','over limits'):q.score>=LVS().good?T('καλή ώρα','good hour'):q.score>=LVS().fair?T('μέτρια ώρα','fair hour'):T('δύσκολη ώρα','tough hour');
    head.replaceChildren.apply(head,[h('b',{text:(nh!=null&&q.hr===nh?T('Τώρα','Now')+', ':'')+B.pad(q.hr)+':00–'+B.pad((q.hr+1)%24)+':00'}),h('span',{class:'hs',text:T('δείκτης ','index ')+q.score+'/100 · '+lw+(q.bite!=null&&q.bite!==q.score?' · 🐟 '+T('τσίμπημα (μόνο ψάρια) ','bite (fish only) ')+q.bite:'')}),].filter(Boolean)); var ow=q.safe?'':overWhy(q);
    huLine.hidden=q.safe; huLine.replaceChildren(h('b',{text:T('Πάνω από τα όριά σου','Over your limits')}),h('span',{text:ow?': '+ow:''}),h('a',{href:'#',text:T('Αλλαγή ορίων','Change limits'),onclick:function(e){ e.preventDefault(); limSheet(); }}));
    rows.replaceChildren.apply(rows,hourRows(q,pform(fc,p,q),ccond(fc,q)).map(function(r){ return h('div',{class:'row'+(r[2]==='wide'?' wide':'')},h('span',{text:r[0]}),h('b',null,r[1])); }));
  }
  scrub(box,function(fx){ set(Math.floor(fx*hs.length)); });
  box.addEventListener('keydown',function(e){ if(e.key==='ArrowLeft'){ set(cur-1); e.preventDefault(); } else if(e.key==='ArrowRight'){ set(cur+1); e.preventDefault(); } });
  var si=0; hs.forEach(function(q,j){ if(q.hr===selH) si=j; }); set(si,true,true);
  hourSync={date:d.date,box:box,go:function(hr){ for(var j=0;j<hs.length;j++) if(hs[j].hr===hr){ set(j,true); return; } }};
  /* 1.9.17: νύχτα σκιασμένη πίσω από τις μπάρες, λωρίδα με τις ώρες σελήνης, εξήγηση του ύψους */
  var pc=function(min){ return Math.max(0,Math.min(100,min/1440*100)); };
  if(d.rise!=null&&d.set!=null){ box.append(h('span',{class:'hnight','aria-hidden':'true',style:{left:'0',width:pc(d.rise)+'%'}}),h('span',{class:'hnight','aria-hidden':'true',style:{left:pc(d.set)+'%',right:'0'}})); }
  if(nh!=null) box.append(h('span',{class:'hnow','aria-hidden':'true',style:{left:pc(nh*60+30)+'%'}}));
  var ms0=Date.parse(d.date+'T00:00:00Z')-tz*60000, mstrip=h('div',{class:'hmoon','aria-hidden':'true'});
  per.forEach(function(x){ var a=pc((x.s-ms0)/60000), b=pc((x.e-ms0)/60000); if(b<=a) return; mstrip.append(h('i',{class:x.kind==='major'?'mj':'mn',style:{left:a+'%',width:(b-a)+'%'}})); });
  var hasMoon=mstrip.children.length>0, hasPast=nh!=null&&nh>0, hasBad=hs.some(function(q){ return !q.safe; });
  c.append(capP(c,T('Μία μπάρα ανά ώρα· πιο ψηλή = καλύτερη. Πάτα ή σύρε.','One bar per hour; taller = better. Tap or drag.')),
    h('div',{class:'hbw'},box,hasMoon?mstrip:null,h('div',{class:'axis'},['00','06','12','18','23'].map(function(t){ return h('span',{text:t}); }))),
    h('div',{class:'hleg'},d.win?h('span',{class:'k best',text:T('καλύτερες','best')}):null,hasBad?h('span',{class:'k bad',text:T('εκτός ορίων','over limits')}):null,h('span',{class:'k night',text:T('νύχτα','night')}),
      hasMoon?h('span',{class:'k mj',text:T('σελήνη κύρια','moon major')}):null,hasMoon&&per.some(function(x){ return x.kind!=='major'; })?h('span',{class:'k mn',text:T('δευτερεύουσα','minor')}):null,
      hasPast?h('span',{class:'k past',text:T('πέρασαν','past')}):null),head,huLine,rows);
  return c;
}
/* σύρσιμο οριζόντια πάνω σε ένα στοιχείο: fn(θέση 0–1). Η κάθετη κύλιση της σελίδας δουλεύει κανονικά. */
var hourSync=null;
window.addEventListener('alkyon-fchour',function(ev){ var x=ev.detail||{}; if(x.src!=='expo'||!hourSync||hourSync.date!==x.date||!hourSync.box.isConnected) return; try{ hourSync.go(+x.hr); }catch(e){} });
function scrub(el,fn){
  var on=false;
  function at(e){ var r=el.getBoundingClientRect(); fn(Math.max(0,Math.min(0.9999,(e.clientX-r.left)/r.width))); }
  el.style.touchAction='pan-y';
  el.addEventListener('pointerdown',function(e){ on=true; try{ el.setPointerCapture(e.pointerId); }catch(x){} at(e); });
  el.addEventListener('pointermove',function(e){ if(on) at(e); });
  ['pointerup','pointercancel','lostpointercapture'].forEach(function(n){ el.addEventListener(n,function(){ on=false; }); });
}
/* όρια ασφαλείας σε παράθυρο, από την Πρόγνωση */
function limSheet(){ if(!B.limitsCard) return; var ch=false, on=function(){ ch=true; }; window.addEventListener('alkyon-limits',on);
  B.sheet({title:T('Όρια ασφαλείας','Safety limits'),body:h('div',null,B.limitsCard()),onclose:function(){ window.removeEventListener('alkyon-limits',on); if(ch) load(true); }}); }
function hourLine(hr,d){
  var bits=[B.pad(hr.hr)+':00', T('δείκτης ','index ')+hr.score];
  if(hr.wind!=null) bits.push(U.wind(hr.wind)); var hlw=wvV(hr); if(hlw!=null&&FP()!=='lake') bits.push(U.wave(hlw));
  return h('p',{class:'hline'+(hr.safe?'':' unsafe')},bits.join(' · ')+(hr.safe?'':' · '+T('πάνω από τα όρια','over your limits')));
}
/* τι βοηθά και τι δυσκολεύει, στις ώρες του καλύτερου παραθύρου */
/* v31z545: «Τι δούλεψε σε παρόμοιες μέρες»: οι δικές σου ψαριές με παρόμοιες συνθήκες (άνεμος, διεύθυνση, κύμα, νερό, τάση πίεσης, εποχή) */
function workedCard(d){
  var hs=focusHours(d); if(!hs.length) return null;
  var W=avgOf(hs,'wind'), V=avgOf(hs,'wave'), S=avgOf(hs,'sst'), dirs=hs.map(function(q){ return q.dir; }).filter(function(x){ return typeof x==='number'; }), D=null;
  if(dirs.length){ var sx=0, sy=0; dirs.forEach(function(a){ sx+=Math.sin(a*Math.PI/180); sy+=Math.cos(a*Math.PI/180); }); D=(Math.atan2(sx,sy)*180/Math.PI+360)%360; }
  var pc={}; hs.forEach(function(q){ if(q.ptrend) pc[q.ptrend]=(pc[q.ptrend]||0)+1; }); var P=Object.keys(pc).sort(function(a,b){ return pc[b]-pc[a]; })[0]||null, M=+d.date.slice(5,7);
  var fam=function(p){ return p==='shore'||p==='lake'?p:(p==='spear'?'spear':'boat'); }, pf=fam(FP()), bs=[];
  try{ bs=B.store.bites().filter(function(b){ return !b.deleted&&!b.gear&&(!b.prof||fam(b.prof)===pf); }); }catch(e){}
  var sim=bs.map(function(b){ var z=[];
    if(W!=null&&b.wind!=null) z.push((b.wind-W)/6); if(V!=null&&b.wave!=null&&pf!=='lake') z.push((b.wave-V)/0.4); if(S!=null&&b.sst!=null) z.push((b.sst-S)/2);
    if(D!=null&&b.wdeg!=null&&W>=4&&b.wind>=4){ var dd=Math.abs(b.wdeg-D)%360; if(dd>180) dd=360-dd; z.push(dd/90); }
    if(P&&b.ptrend) z.push(P===b.ptrend?0:(/fast|slow/.test(P)&&/fast|slow/.test(b.ptrend)?0.4:0.9));
    if(b.date){ var dm=Math.abs(+b.date.slice(5,7)-M); dm=Math.min(dm,12-dm); z.push(dm/2); }
    if(z.length<3) return null; var s=Math.sqrt(z.reduce(function(a,x){ return a+x*x; },0)/z.length); return s<=0.8?{b:b,s:s}:null; }).filter(Boolean).sort(function(a,b){ return a.s-b.s; }).slice(0,12);
  if(sim.length<3) return null;
  var cnt=function(f){ var m={}; sim.forEach(function(x){ [].concat(f(x.b)||[]).forEach(function(v){ v=String(v||'').trim(); if(v) m[v]=(m[v]||0)+1; }); }); return Object.keys(m).sort(function(a,b){ return m[b]-m[a]; }).slice(0,2).map(function(k){ return k+(m[k]>1?' ('+m[k]+')':''); }); };
  var tk={}; try{ B.store.raw('tackle').forEach(function(x){ tk[x.id]=x.name; }); }catch(e){}
  var deps=sim.map(function(x){ return +x.b.depth; }).filter(function(v){ return v>0; }).sort(function(a,b){ return a-b; });
  var hrs=sim.map(function(x){ return parseInt((x.b.time||'').slice(0,2),10); }).filter(function(v){ return !isNaN(v); }).sort(function(a,b){ return a-b; });
  var rows=[[T('Είδη','Species'),cnt(function(b){ return b.species&&window.dataName?window.dataName(b.species):b.species; })],[T('Δόλωμα','Bait'),cnt(function(b){ var v=b.bait&&window.baitBase?window.baitBase(b.bait):b.bait; return v; })], /* nc263: ίδιο είδος μία φορά (Καλαμάρι = Squid)· όνομα δολώματος */[T('Τεχνική','Technique'),cnt(function(b){ var v=b.tech; try{ if(v&&window.techCanon) v=window.techCanon(v); if(v&&window.dataName) v=window.dataName(v); }catch(e){} return v; })] /* nc258 γ3: παλιές «… από στεριά» μαζί, στη γλώσσα της εφαρμογής */,
    [T('Εξοπλισμός','Tackle'),cnt(function(b){ return (b.tk||[]).map(function(id){ return tk[id]; }); })],
    [T('Βάθος','Depth'),deps.length>=2?[U.depthRange(deps[Math.floor(deps.length*0.2)],deps[Math.ceil(deps.length*0.8)-1])]:deps.length?[U.depth(deps[0])]:[]],
    [T('Ώρα που τα έπιασες','When you caught them'),hrs.length>=2?[B.pad(hrs[Math.floor(hrs.length*0.2)])+':00–'+B.pad(Math.min(23,hrs[Math.ceil(hrs.length*0.8)-1]+1))+':00']:[]],
    [T('Σημείο','Spot'),cnt(function(b){ return b.place; })]].filter(function(r){ return r[1].length; });
  if(!rows.length) return null;
  var days={}; sim.forEach(function(x){ days[x.b.date]=1; });
  /* 1.12.15: ανοίγει/κλείνει όπως οι άλλες κάρτες */
  var spTop=cnt(function(b){ return b.species; }).slice(0,2).map(function(x){ return x.replace(/ \(\d+\)$/,''); }).join(', ');
  return fold('worked',T('Τι δούλεψε σε παρόμοιες μέρες','What worked on similar days'),sim.length+T(' ψαριές σε ',' catches on ')+Object.keys(days).length+T(' μέρες',' days')+(spTop?' · '+spTop:''),[h('div',{class:'worked'},
    h('p',{class:'foot',style:{margin:'0 0 8px'},text:T('Τα ψάρια σου σε μέρες με παρόμοιο καιρό και εποχή.','Your catches on days with similar weather and season.')}),
    /* 1.14.56: ίδιο πλέγμα με το «Τι κοινό είχαν τα ψαρέματά σου» */
    h('div',{class:'cmfacts wkfacts'},rows.map(function(r){ return h('div',{class:'cmfact'+(r[1].join(', ').length>26?' wide':'')},h('i',{text:r[0]}),h('b',{text:r[1].map(function(x){ var dn=r[0]===T('Δόλωμα','Bait')&&window.baitName?window.baitName:window.dataName, m=x.match(/^(.*) \((\d+)\)$/); return m?(dn?dn(m[1]):m[1])+' ×'+m[2]:(dn?dn(x):x); }).join(', ')})); })))]); } /* nc263: όνομα δολώματος */
function reasons(d,hs0){
  var hs=hs0&&hs0.length?hs0:focusHours(d); if(!hs.length) return [];
  var av=function(k){ var a=hs.map(function(q){ return q[k]; }).filter(function(v){ return typeof v==='number'; }); return a.length?a.reduce(function(x,y){ return x+y; },0)/a.length:null; };
  var out=[], wd=av('wind'), wv=av('wave'), pf=FP();
  /* 1.9.17: εύρος μέσα στο παράθυρο («1–2 Bft», «0,3–0,4 m») ώστε να συμφωνεί με ό,τι δείχνει κάθε ώρα από κάτω */
  var rng=function(k,P){ var a=hs.map(function(q){ return q[k]; }).filter(function(v){ return typeof v==='number'; }); if(!a.length) return ''; var lo=P(Math.min.apply(null,a)), hi=P(Math.max.apply(null,a)); return lo[0]===hi[0]?lo[0]+' '+lo[1]:lo[0]+'–'+hi[0]+' '+hi[1]; };
  var wr=rng('wind',U.windP), vr=rng('wave',U.waveP);
  var gm=hs.reduce(function(m,q){ return typeof q.gust==='number'&&q.gust>m?q.gust:m; },-1); if(gm<0) gm=null;
  var gusty=wd!=null&&gm!=null&&gm>=17&&gm-wd>=6; /* 1.6.8: με δυνατές ριπές δεν λέμε «ήπιος άνεμος» */
  /* 1.9.28: άνεμος και ριπές σε μία ετικέτα («Άνεμος 3 Bft, ριπές έως 5 Bft») αντί για δύο που λένε το ίδιο */
  var gx=gm!=null&&gm>=17&&gm-(wd||0)>=6, gt=gx?T(', ριπές έως ',', gusts up to ')+U.wind(gm):'', lv=function(a){ return gx&&gm>=22?'down':gx&&a==='up'?'mid':a; };
  if(wd!=null) out.push(wd<=12&&!gx?['up',T('Ήπιος άνεμος ('+wr+')','Light wind ('+wr+')')]:wd<=12?[lv('mid'),T('Ασθενής άνεμος ('+wr+')','Light wind ('+wr+')')+gt]:wd<=18?[lv('mid'),T('Μέτριος άνεμος ('+wr+')','Moderate wind ('+wr+')')+gt]:['down',T('Δυνατός άνεμος ('+wr+')','Strong wind ('+wr+')')+gt]);
  else if(gx) out.push([gm>=22?'down':'mid',T('Ριπές έως '+U.wind(gm),'Gusts up to '+U.wind(gm))]);
  if(wv!=null&&pf!=='lake') out.push(wv<=(pf==='spear'?0.3:0.5)?['up',T('Χαμηλό κύμα ('+vr+')','Low waves ('+vr+')')]:wv<=1?['mid',T('Λίγο κύμα ('+vr+')','Some waves ('+vr+')')]:['down',T('Ψηλό κύμα ('+vr+')','High waves ('+vr+')')]);
  /* 1.9.17: η πίεση με την τιμή της, για να μη μοιάζει να διαφωνεί με την κάρτα «Πίεση, άνεμος, σελήνη» */
  var tr=hs[0].ptrend, pv=av('pres'), pt=pv!=null?' ('+(U.press?U.press(Math.round(pv)):Math.round(pv)+' hPa')+(d.win?' '+T('στις','at')+' '+B.pad(d.win.s)+'–'+B.pad((d.win.e+1)%24):'')+')':''; /* 1.9.28: με τις ώρες, γιατί το «Τώρα» δείχνει άλλη ώρα */
  if(tr) out.push(tr==='fast'?['down',T('Η πίεση πέφτει απότομα','Pressure falling fast')+pt]:tr==='slow'?['mid',T('Η πίεση πέφτει αργά','Pressure falling slowly')+pt]:tr==='rise'?['up',T('Η πίεση ανεβαίνει','Pressure rising')+pt]:['up',T('Σταθερή πίεση','Steady pressure')+pt]);
  if(d.win){ var s0=d.win.s*60, e0=(d.win.e+1)*60, near=function(m){ return m>=s0-60&&m<=e0+60; };
    if(near(d.rise)) out.push(['up',T('Χαράματα μέσα στο παράθυρο','Dawn falls in the window')]);
    if(near(d.set)) out.push(['up',T('Σούρουπο μέσα στο παράθυρο','Dusk falls in the window')]); }
  if(hs.some(function(q){ return q.code!=null&&q.code>=95&&q._stq!==5; })) out.push(['down',T('Πιθανή καταιγίδα','Possible thunderstorm')]);
  return out;
}

/* πίεση, άνεμος και σελήνη: τελευταίες 24 ώρες (συνεχής γραμμή) και πρόγνωση (διακεκομμένη) για 24 ώρες, 3 ή 7 ημέρες.
   Ίδια πηγή και ίδια αποθήκευση (alkyon-fcpress2) με την κλασική έκδοση. */
var PRG={d1:{past:24,fut:25,l:T('±24 ώρες','±24 h')},d3:{past:24,fut:72,l:T('+3 μέρες','+3 days')},d7:{past:24,fut:168,l:T('+7 μέρες','+7 days')}}; /* m-fc-fix #8: το όνομα λέει τι δείχνει (24 πίσω + 24 μπροστά), όχι «24 ώρες» για ~49 */
var pwMem={};
function pwKey(){ var k=ls.get('alkyon-pwrange','d1'); return PRG[k]?k:'d1'; }
function pwSeries(p,rk){
  var key='alkyon-fcpress4'+(rk==='d1'?'':'-'+rk), c=ls.get(key,null);   /* 1.12.19: και στάθμη θάλασσας (παλίρροια) · fc-layers 1.14.170: και σύννεφα/βροχή, κύμα, νερό, ρεύμα (ίδιες 2 κλήσεις, νέο κλειδί) */
  var lk=FP()==='lake'; if(c&&(c.id!==p.id||!!c.lk!==lk)) c=null; /* m-dam-fc: γραφήματα θάλασσας δεν ξαναδείχνονται σε φράγμα */
  if(c&&c.id===p.id&&Date.now()-c.t<30*60000&&c.v&&c.v.wx===1) return Promise.resolve(c.v);   /* m-fc-wx2: παλιά αποθήκευση χωρίς τα πεδία καιρού (χωρίς wx:1) ξαναζητείται μία φορά */
  var mk=p.id+rk+(lk?'L':''); if(pwMem[mk]) return pwMem[mk];
  var url='https://api.open-meteo.com/v1/forecast?latitude='+(+p.lat).toFixed(3)+'&longitude='+(+p.lon).toFixed(3)+'&hourly=pressure_msl,wind_speed_10m,wind_gusts_10m,wind_direction_10m,cloud_cover,precipitation,weather_code,visibility,temperature_2m,apparent_temperature,cape,rain,showers,precipitation_probability&wind_speed_unit=kn&past_hours='+PRG[rk].past+'&forecast_hours='+PRG[rk].fut+'&timezone=UTC';
  var murl=FP()==='lake'?null:'https://marine-api.open-meteo.com/v1/marine?latitude='+(+p.lat).toFixed(3)+'&longitude='+(+p.lon).toFixed(3)+'&hourly=sea_level_height_msl,wave_height,wave_period,sea_surface_temperature,ocean_current_velocity,ocean_current_direction&past_hours='+PRG[rk].past+'&forecast_hours='+PRG[rk].fut+'&timezone=UTC&cell_selection=sea';
  var mp=murl?fetch(murl).then(function(r){ return r.ok?r.json():null; }).catch(function(){ return null; }):Promise.resolve(null);
  return pwMem[mk]=Promise.all([fetch(url).then(function(r){ if(!r.ok) throw new Error('HTTP'); return r.json(); }),mp]).then(function(jj){ var j=jj[0], M=jj[1]&&jj[1].hourly||{}, ML={};
    var mv=function(a,i){ return a&&typeof a[i]==='number'?a[i]:null; }, MX={};
    (M.time||[]).forEach(function(t,i){ var v=M.sea_level_height_msl&&M.sea_level_height_msl[i]; if(typeof v==='number') ML[t]=v; var cv=mv(M.ocean_current_velocity,i);
      MX[t]={wh:mv(M.wave_height,i),wp:mv(M.wave_period,i),sst:mv(M.sea_surface_temperature,i),cv:cv==null?null:Math.round(cv/1.852*100)/100,cd:mv(M.ocean_current_direction,i)}; });   /* ρεύμα km/h → kn, όπως στο ψάρι */
    var H=j.hourly||{}, ts=H.time||[], out=[], now=-1, nn=function(a,i){ return a&&typeof a[i]==='number'?a[i]:null; };
    for(var i=0;i<ts.length;i++){ var pr=nn(H.pressure_msl,i); if(pr==null) continue; var ms=Date.parse(ts[i]+'Z'); var mx=MX[ts[i]]||{}; out.push({t:ms,p:pr,w:nn(H.wind_speed_10m,i),g:nn(H.wind_gusts_10m,i),d:nn(H.wind_direction_10m,i),l:ML[ts[i]]!=null?ML[ts[i]]:null,cc:nn(H.cloud_cover,i),pr:nn(H.precipitation,i),
      /* m-fc-wx2: ίδια ονόματα με τις ώρες του forecast.js, ώστε οι κανόνες PFwx (βροχή/καταιγίδα/ομίχλη/αισθάνεσαι) να δουλεύουν αυτούσιοι· null → η ένδειξη κρύβεται */
      mm:nn(H.precipitation,i),code:nn(H.weather_code,i),vis:nn(H.visibility,i),temp:nn(H.temperature_2m,i),atp:nn(H.apparent_temperature,i),cape:nn(H.cape,i),rmm:nn(H.rain,i),shw:nn(H.showers,i),rain:nn(H.precipitation_probability,i),wh:mx.wh,wp:mx.wp,sst:mx.sst,cv:mx.cv,cd:mx.cd}); if(ms<=Date.now()) now=out.length-1; }
    var v={pts:out,now:now,wx:1}; ls.set(key,{id:p.id,t:Date.now(),v:v,lk:lk}); delete pwMem[mk]; return v;
  }).catch(function(e){ delete pwMem[mk]; if(c&&c.id===p.id&&c.v) return c.v; throw e; });
}
/* η κάρτα «Έκθεση της ακτής» (κοινός κώδικας με την κλασική): κρατά ορατά τίτλο, «Τώρα» και μπάρες, τα υπόλοιπα κείμενα σε «Λεπτομέρειες» */
function tidyExpo(ex){ var busy=false;
  /* 1.14.56: νέα κάρτα: πρώτα το συμπέρασμα και το διάγραμμα· η εξήγηση του διαγράμματος πάει στα «Αριθμοί ανά κατεύθυνση», και οι οδηγίες της ερώτησης για τη θάλασσα πίσω από «Τι είναι αυτό» */
  function fix2(c){ busy=true; try{ var det=c.querySelector(':scope>details.exdet'), how=c.querySelector(':scope>.exhow'); if(det&&how){ var nb=how.nextElementSibling; det.append(how); if(nb&&nb.classList.contains('clmpb')) det.append(nb); }
      var sl=c.querySelector(':scope>.sealog'); if(sl&&!sl.querySelector(':scope>details.sealmore')){ var notes=[].filter.call(sl.children,function(k){ return k.tagName==='P'; }); if(notes.length){ var dm=h('details',{class:'sealmore'},h('summary',{text:T('Τι είναι αυτό','What is this')})); notes.forEach(function(k){ dm.append(k); }); sl.append(dm); } } }catch(e){} busy=false; }
  function fix(){ var c=ex.querySelector('#fcExposure'); if(!c||busy) return; if(c.dataset.v==='2'){ fix2(c); return; } /* 1.9.30: η νέα κάρτα έχει δική της σειρά */ var dd=c.querySelector(':scope>details.exmore'); if(dd){ var n=dd.nextElementSibling; if(n){ busy=true; while(n){ var nx=n.nextElementSibling; dd.append(n); n=nx; } busy=false; } return; } busy=true;
    try{ var kids=[].slice.call(c.children), h3=kids[0], bars=null; kids.forEach(function(k){ if(!bars&&k.tagName==='DIV'&&k.children.length>=8) bars=k; }); if(!h3||!bars){ busy=false; return; }
      var d=h('details',{class:'exmore'},h('summary',{text:T('Λεπτομέρειες · Πώς είναι η θάλασσα εδώ;','Details · How is the sea here?')})), now=null;
      kids.forEach(function(k){ if(k===h3||k===bars) return; if(!now&&k.tagName==='P'&&!k.classList.contains('note')){ now=k; k.classList.add('exnow'); return; } d.append(k); });
      c.append(d); }catch(e){} busy=false; }
  try{ new MutationObserver(function(){ setTimeout(fix,0); }).observe(ex,{childList:true,subtree:true}); }catch(e){} setTimeout(fix,300); }
/* μετρημένη πίεση από σταθμό (METAR ή Τμήμα Μετεωρολογίας) κοντά στο μέρος, για σύγκριση με το μοντέλο (όπως η κλασική, alkyon-obsp) */
/* garmin-baro (6/12/2026, 1.14.141, απόφαση Dinos 5/12 23:21): βαρόμετρο του Garmin. Το ρολόι στέλνει κάθε 30′ από το παρασκήνιο τις τελευταίες ~4 ώρες
   (ένα σημείο/15′, ήδη στη στάθμη της θάλασσας)· ο server τα κρατά 48 ώρες σε ιδιωτική εγγραφή kind 'wbaro'. Εδώ: δεύτερη γραμμή «μετρημένη» στο γράφημα
   και, αν το κινητό δεν έχει δικό του βαρόμετρο, γραμμή «⌚ Βαρόμετρο Garmin». Μόνο ένδειξη: ο βαθμός (AlkyonScore) δεν αλλάζει. */
var wbMemo={t:0,v:null,p:null};
function wbGet(){ var cl=B.cloud&&B.cloud.session&&B.cloud.session()?B.cloud:null; if(!cl) return Promise.resolve(null);
  if(wbMemo.p) return wbMemo.p; if(Date.now()-wbMemo.t<3*60000) return Promise.resolve(wbMemo.v);
  wbMemo.p=cl.rest('records?kind=eq.wbaro&id=eq.main&deleted=eq.false&select=data&limit=1').then(function(r){ return r.ok?r.json():[]; }).then(function(a){ var d=a&&a[0]&&a[0].data||null; wbMemo={t:Date.now(),v:d,p:null}; return d; },function(){ wbMemo.p=null; return null; });
  return wbMemo.p; }
/* d = εγγραφή wbaro {pts:[[ms,hPa]], lat, lon, v, src}, p = σημείο της πρόγνωσης, model = ωριαία πίεση μοντέλου [[ms,hPa]] (ή αριθμός: μοντέλο τώρα),
   bias = διόρθωση σταθμού (METAR/ΤΜ − μοντέλο τώρα, αν υπάρχει) → null ή {pts, last:[ms,hPa], d3, fresh, src}
   watch-baro-j (Dinos 9/12 17:43): μόνο σειρά v:2 (χωρίς διπλή διόρθωση υψομέτρου)· από το ρολόι μόνο οι ΑΛΛΑΓΕΣ σε κομμάτια χωρίς άλμα,
   το επίπεδο από σταθμό/μοντέλο (όχι πια κόψιμο ±8 hPa). Όχι όταν το ρολόι ήταν > 60 km μακριά. */
function wbPick(d,p,model,now,bias){
  if(!d||!Array.isArray(d.pts)||d.v!==2) return null; now=now||Date.now(); var PD=window.AlkyonPdyn; if(!PD||!PD.wAnchor) return null;
  var a=d.pts.filter(function(q){ return Array.isArray(q)&&isFinite(q[0])&&isFinite(q[1])&&q[1]>870&&q[1]<1090&&q[0]>now-48*3600000&&q[0]<now+600000; }).map(function(q){ return [+q[0],+q[1]]; }).sort(function(x,y){ return x[0]-y[0]; });
  /* watch-baro-a 1.14.240: μόνο σημεία μέσα σε έξοδο (±15′) και χωρίς μονές ακίδες > 2 hPa */
  if(PD.tripOnly) a=PD.tripOnly(a); if(PD.despike) a=PD.despike(a);
  if(!a.length) return null;
  if(d.lat!=null&&d.lon!=null&&p&&p.lat!=null){ var dx=(d.lon-p.lon)*Math.cos(p.lat*Math.PI/180)*111.2, dy=(d.lat-p.lat)*111.2; if(Math.sqrt(dx*dx+dy*dy)>60) return null; }
  var ref=Array.isArray(model)?PD.refFrom(model,bias):(model!=null?function(){ return model+(bias||0); }:null); if(!ref) return null;
  var an=PD.wAnchor(a,ref), A=an.pts; if(A.length<2) return null;
  /* watch-baro-a: λειασμένη γραμμή (κεντρικός μέσος ±30′), ανά κομμάτι → όχι κάθετα βήματα του 1 hPa */
  if(PD.smoothLine){ var segs=[], cur=null; A.forEach(function(q){ if(!cur||q[2]){ cur=[]; segs.push(cur); } cur.push(q); }); var B2=[];
    segs.forEach(function(sg,si){ var sm=sg.length>=3?PD.smoothLine(sg.map(function(q){ return [q[0],q[1]]; })):sg.map(function(q){ return [q[0],q[1]]; }); sm.forEach(function(q,i){ B2.push([q[0],Math.round(q[1]*10)/10,si>0&&i===0?1:0]); }); }); if(B2.length>=2) A=B2; }
  var last=A[A.length-1], k0=A.length-1; while(k0>0&&!A[k0][2]) k0--;   /* αρχή του τελευταίου κομματιού */
  var d3=null, bd=1e12; A.slice(k0).forEach(function(q){ var dd=Math.abs(q[0]-(last[0]-3*3600000)); if(dd<=20*60000&&dd<bd){ bd=dd; d3=Math.round((last[1]-q[1])*10)/10; } });
  return {pts:A,last:[last[0],last[1]],d3:d3,fresh:now-last[0]<=3600000,src:d.src||'garmin',qa:an.qa}; }
B.wbPick=wbPick;
function wbName(s){ return s==='applewatch'?'Apple Watch':s==='wearos'?'Wear OS':'Garmin'; }
/* watch-baro-j: διόρθωση επιπέδου από σταθμό (ίδια λίστα σταθμών με τη «Μετρημένη πίεση», αποθηκευμένη ≤ 10′): ≤ 30 km, ≤ 2 ώρες */
function stBias(p,mn){ try{ if(mn==null||!p||p.lat==null) return 0; var c=ls.get('alkyon-obsp',null); if(!c||!c.v||Date.now()-c.t>10*60000) return 0; var best=null, bd=1e9;
    c.v.forEach(function(s2){ if(s2.pres==null||!isFinite(s2.lat)||!isFinite(s2.lon)||Date.now()-Date.parse(s2.t||0)>2*3600000) return; var dx=(s2.lon-p.lon)*Math.cos(p.lat*Math.PI/180)*111.2, dy=(s2.lat-p.lat)*111.2, d=Math.sqrt(dx*dx+dy*dy); if(d<bd){ bd=d; best=s2; } });
    if(!best||bd>30) return 0; var b=best.pres-mn; return Math.abs(b)<=6?b:0; }catch(e){ return 0; } }
function measured(box,p,modelNow,wb){
  var SUPA='https://sgfohmqwdwtkhtrebnix.supabase.co', SKEY='sb_publishable_LGuwvrvLnAj1CF22Q6g9vg_4OImZYbA';
  function pick(list){ var best=null, bd=1e9; (list||[]).forEach(function(s){ if(s.pres==null||!isFinite(s.lat)||!isFinite(s.lon)||Date.now()-Date.parse(s.t||0)>2*3600000) return;
      var dx=(s.lon-p.lon)*Math.cos(p.lat*Math.PI/180)*111.2, dy=(s.lat-p.lat)*111.2, d=Math.sqrt(dx*dx+dy*dy); if(d<bd){ bd=d; best=s; } }); return best&&bd<=60?{s:best,d:bd}:null; }
  function show(r){ if(!r) return; var s=r.s, U=window.AlkyonUnits, pf=function(v){ return U&&U.press?U.press(v):Math.round(v)+' hPa'; }, dif=modelNow!=null?Math.round((s.pres-modelNow)*10)/10:null;
    var old=box.querySelector('.measp'); if(old) old.remove();
    box.append(h('p',{class:'foot measp',text:T('Μετρημένη πίεση: ','Measured pressure: ')+pf(s.pres)+' · '+(s.name||s.id)+' ('+(s.src||'')+', '+(function(){ var d=new Date(/Z|[+-]\d\d:?\d\d$/.test(String(s.t))?s.t:String(s.t)+'Z'); return isNaN(d)?String(s.t).slice(11,16)+' UTC':B.pad(d.getHours())+':'+B.pad(d.getMinutes()); })()+', '+   /* 1.10.6: τοπική ώρα, όχι «20:50Z» */Math.round(r.d)+' km)'+(dif!=null?' · '+T('μοντέλο τώρα: ','model now: ')+pf(modelNow)+' ('+(dif>0?'+':'')+B.num(dif,1)+' hPa)':'')})); }
  /* 1.13.8: βαρόμετρο του κινητού (εφαρμογές): τελευταία μέτρηση και τάση· διορθώνεται με τον σταθμό ή το μοντέλο */
  function phone(){ if(!B.baro||!B.baro.ok()) return; var l=B.baro.last(); if(!l||Date.now()-l.t>45*60000) return; var U=window.AlkyonUnits, pf=function(v){ return U&&U.press?U.press(v):B.num(v,1)+' hPa'; }, d1=B.baro.trend(1), d3=B.baro.trend(3), sg=function(v){ return (v>0?'+':v<0?'−':'±')+B.num(Math.abs(v),1)+' hPa'; };
    var old=box.querySelector('.phonep'); if(old) old.remove();
    box.append(h('p',{class:'foot phonep',text:'📱 '+T('Βαρόμετρο κινητού: ','Phone barometer: ')+pf(l.hpa)+(d1!=null?' · '+sg(d1)+T(' την τελευταία ώρα',' in the last hour'):'')+(d3!=null?' · '+sg(d3)+T(' σε 3 ώρες',' in 3 h'):'')+(B.baro.offset()?'':T(' (χωρίς διόρθωση ακόμα)',' (not calibrated yet)'))})); }
  if(B.baro&&B.baro.ok()){ if(modelNow!=null) B.baro.calib(modelNow,'model',p); phone(); }
  /* garmin-baro: σειρά κινητό > Garmin > σταθμός > μοντέλο· η γραμμή Garmin μόνο όταν δεν φαίνεται βαρόμετρο κινητού */
  (function(){ var l=B.baro&&B.baro.ok()&&B.baro.last(), ph=l&&Date.now()-l.t<=45*60000; if(ph||!wb||!wb.fresh) return; var U=window.AlkyonUnits, pf=function(v){ return U&&U.press?U.press(v):B.num(v,1)+' hPa'; }, dt=new Date(wb.last[0]);
    var old=box.querySelector('.garminp'); if(old) old.remove();
    box.append(h('p',{class:'foot garminp',text:'⌚ '+T('Βαρόμετρο ','')+wbName(wb.src)+T(': ',' barometer: ')+pf(wb.last[1])+(wb.d3!=null?' · '+(wb.d3>0?'+':wb.d3<0?'−':'±')+B.num(Math.abs(wb.d3),1)+T(' hPa σε 3 ώρες',' hPa in 3 h'):'')+' ('+B.pad(dt.getHours())+':'+B.pad(dt.getMinutes())+')'})); })();
  var show0=show; show=function(r){ show0(r); if(r&&r.s&&r.s.pres!=null&&r.d<=30&&B.baro&&B.baro.ok()){ B.baro.calib(r.s.pres,'station',{lat:r.s.lat,lon:r.s.lon}); phone(); } };
  if(p.lat==null) return; var c=ls.get('alkyon-obsp',null); if(c&&Date.now()-c.t<10*60000&&c.v){ show(pick(c.v)); return; }
  var to; try{ to=AbortSignal.timeout(10000); }catch(e){}
  fetch(SUPA+'/functions/v1/smart-api',{signal:to,headers:{apikey:SKEY,Authorization:'Bearer '+SKEY}}).then(function(r){ if(!r.ok) throw 0; return r.json(); }).then(function(j){ var l=Array.isArray(j)?j:[]; ls.set('alkyon-obsp',{t:Date.now(),v:l}); show(pick(l)); }).catch(function(){});
}
/* 1.9.27: τι λέει η έρευνα για τη σελήνη (ώρες Knight και φάση ανά είδος) και τι δείχνουν τα δικά σου ψάρια */
function moonResearch(){
  var box=h('div',{class:'mres'}), mi=null; try{ mi=PF.moonInfo(spCfg()); }catch(e){}
  box.append(h('b',{text:T('Τι λέει η έρευνα για τη σελήνη','What research says about the moon')}));
  try{ var nm=PF.nextMoon&&PF.nextMoon(Date.now()); if(nm&&nm.nw) box.append(h('p',null,h('span',{class:'mk',text:T('Ημερολόγιο: ','Calendar: ')}),T('νέα σελήνη ','new moon ')+nmTxt(nm.nw)+(nm.full?' · '+T('πανσέληνος ','full moon ')+nmTxt(nm.full):''))); }catch(x){}
  box.append(h('p',{text:T('Ώρες σελήνης (Knight): μικρή επίδραση. Στον βαθμό η κύρια περίοδος δίνει +6 και η δευτερεύουσα +3, ενώ η αυγή και το σούρουπο +14.','Moon times (Knight): a small effect. In the score a major period adds +6 and a minor +3, while dawn and dusk add +14.')}));
  var sc=spCfg(), snm=sc?(EN&&sc.l?sc.l:sc.n):null; /* 1.9.28: λέει για ποιο ψάρι μιλά */
  if(mi) box.append(h('p',null,h('span',{class:'mk',text:T('Φάση','Phase')+(snm&&!mi.k?' ('+snm+')':'')+': '}),EN?mi.en:mi.el,mi.src?h('small',{text:' ('+mi.src+')'}):null));
  var m=null; try{ if(window.PP&&B.adv&&B.adv.model){ if(!pmMemo.m||Date.now()-pmMemo.t>120000) pmMemo={t:Date.now(),m:B.adv.model()}; m=pmMemo.m; } }catch(e){ m=null; }
  var PH=[T('νέα σελήνη','new moon'),T('πρώτο τέταρτο','first quarter'),T('πανσέληνο','full moon'),T('τελευταίο τέταρτο','last quarter')];
  if(m&&m.ready&&m.factors&&m.factors.moon){ var F=m.factors.moon, bi=0; F.forEach(function(x,i){ if(x.m>F[bi].m) bi=i; });
    box.append(h('p',null,h('span',{class:'mk',text:T('Τα δικά σου ψάρια: ','Your catches: ')}),F[bi].m>=1.15?T('πιάνεις περισσότερα κοντά στη ','you catch more near the ')+PH[bi]+' (×'+B.num(F[bi].m,1)+T(' από τον μέσο όρο σου, ανά ώρα ψαρέματος). Αυτό μετρά στην προσωπική πρόγνωση.',' your average, per fishing hour). This counts in your personal forecast.'):T('καμία φάση δεν ξεχωρίζει ακόμα.','no phase stands out yet.')));
  } else { var pg=m&&m.progress, nd=pg&&pg.need, lack=[];
    /* 1.9.28: τι λείπει ακόμα, με νούμερα */
    if(nd){ if(pg.sessions<nd.sessions) lack.push(pg.sessions+T(' από ',' of ')+nd.sessions+T(' εξόδους',' trips')); if(pg.catches<nd.catches) lack.push(pg.catches+T(' από ',' of ')+nd.catches+T(' ψάρια',' catches')); if(pg.hours<nd.hours) lack.push(B.num(pg.hours,0)+T(' από ',' of ')+nd.hours+T(' ώρες ψαρέματος',' fishing hours')); }
    box.append(h('p',null,h('span',{class:'mk',text:T('Τα δικά σου ψάρια: ','Your catches: ')}),lack.length?T('η προσωπική πρόγνωση θα δείξει αν πιάνεις περισσότερα σε κάποια φάση όταν έχει αρκετά δεδομένα. Μέχρι τώρα: ','the personal forecast will show whether you catch more in some phase once it has enough data. So far: ')+lack.join(', ')+T(' (μετρούν οι έξοδοι με ώρα έναρξης και λήξης).',' (trips with a start and end time count).'):T('με αρκετές εξόδους και ψάρια στο ημερολόγιο, η προσωπική πρόγνωση μαθαίνει αν πιάνεις περισσότερα σε κάποια φάση.','with enough trips and catches in your logbook, the personal forecast learns whether you catch more in some phase.')));
    if(B.tripFill&&B.tripFill.missing().length) box.append(h('button',{class:'btn sm',type:'button',style:{marginTop:'6px'},text:T('Πρόσθεσε τις ώρες των ψαριών σου','Add times for your catches'),onclick:function(){ B.tripFill.open(function(){ pmMemo.m=null; draw(); }); }})); }
  return box;
}
/* fc-layers (6/12/2026, 1.14.170, Dinos 18:59 «Ναι!», 21:51 «Ναι» + Κύμα ανοιχτό): κουμπιά στρώσεων όπως στο γράφημα του ψαριού.
   Ανοιχτά από την αρχή: Πίεση, Άνεμος, Φεγγάρι, Παλίρροια, Κύμα (στη λίμνη δεν υπάρχουν θάλασσα/κύμα/ρεύμα/νερό: γκρι).
   Χωριστή αποθήκευση από το ψάρι (alkyon-v4-fclayers). Χωρίς «Ψάρια εξόδου» και «Βάρκα» (αφορούν μόνο ψάρι). */
var FCL=[['press','Πίεση','Pressure'],['wind','Άνεμος','Wind'],['moon','Φεγγάρι','Moon'],['tide','Παλίρροια','Tide'],['wave','Κύμα','Waves'],['dn','Μέρα/νύχτα','Day/night'],['pw','Πίεση καιρού ▲▼','Weather pressure ▲▼'],['wshift','Γύρισμα ανέμου','Wind shift'],['sst','Νερό','Water'],['cur','Ρεύμα','Current'],['sky','Σύννεφα/βροχή/ομίχλη','Cloud/rain/fog'],['air','Θερμ. αέρα','Air temp.']];   /* m-fc-wx2 (17/12/2026): «+ ομίχλη» στο όνομα, νέα «Θερμ. αέρα» (κλειστή)· η σειρά των κουμπιών μένει ίδια, το νέο στο τέλος */
var FCLKEY='alkyon-v4-fclayers', FCLDEF={press:1,wind:1,moon:1,tide:1,wave:1,dn:0,pw:0,wshift:0,sst:0,cur:0,sky:0,air:0};
/* m-fc-wx2: ομάδες στο φύλλο «Επιλογές» (Καιρός / Θάλασσα / Ουρανός) */
var FCLG=[[T('Καιρός','Weather'),['press','wind','wshift','pw','air']],[T('Θάλασσα','Sea'),['wave','tide','sst','cur']],[T('Ουρανός','Sky'),['sky','dn','moon']]];
/* m-fcd-chart: εξήγηση μιας γραμμής για κάθε επιλογή του γραφήματος */
var FCLX={press:['Πίεση αέρα (hPa) με ▲ ψηλά και ▼ χαμηλά','Air pressure (hPa), ▲ highs and ▼ lows'],wind:['Μέσος άνεμος, ριπές, βέλη (προς τα πού φυσά)','Mean wind, gusts, arrows (where it blows to)'],moon:['Ύψος σελήνης και περίοδοι (παράδοση)','Moon height and periods (tradition)'],
  tide:['Στάθμη θάλασσας σε cm','Sea level in cm'],wave:['Κύμα ανοιχτά (m), με το όριό σου','Offshore waves (m), with your limit'],dn:['Μέρα, λυκόφως, νύχτα','Day, twilight, night'],pw:['Πίεση χωρίς το καθημερινό κύμα','Pressure without the daily wave'],
  wshift:['Πού γυρίζει ο άνεμος ≥ 45°','Where the wind turns ≥ 45°'],sst:['Θερμοκρασία θάλασσας','Sea temperature'],cur:['Ρεύμα (kn)','Current (kn)'],sky:['Βροχή σε mm/ώρα, σύννεφα, ομίχλη (ορατότητα < 1 km)','Rain in mm/h, cloud, fog (visibility < 1 km)'],air:['Θερμοκρασία αέρα και πόσο κρύο αισθάνεσαι','Air temperature and how cold it feels']};
function fcOpts(C,redraw){ var L=fcLayers(), av=(C&&C.avail)||{}, ok=function(k){ return !(k in av)||av[k]; }, onN=FCL.filter(function(x){ return L[x[0]]&&ok(x[0]); }).length, tot=FCL.length, BW=window.AlkyonBiteWx;
  /* σειρά που κυλά οριζόντια με όλες τις 12 (ανοιχτό = γεμάτο + ✓, κλειστό = περίγραμμα + «+») και «Επιλογές N/11» (φύλλο με εξήγηση) */
  var row=BW.layerChips(C,redraw,{list:FCL,get:fcLayers,set:fcSetLayer,na:FP()==='lake'?T('Δεν υπάρχει στη λίμνη','Not available on a lake'):T('Δεν υπάρχουν δεδομένα εδώ','No data here')});
  row.classList.add('fcochl');
  return h('div',{class:'fcopts'},h('button',{type:'button',class:'fcobtn','aria-haspopup':'dialog',onclick:function(){ fcOptSheet(C,redraw); }},T('Επιλογές ','Options ')+onN+'/'+tot),row); }
B.fcOptCount=function(){ var L=fcLayers(); return FCL.filter(function(x){ return L[x[0]]; }).length+'/'+FCL.length; };
function fcOptSheet(C,redraw){ var av=(C&&C.avail)||{}, list=h('div',{class:'fcosl'}), sh=null, na=FP()==='lake'?T('Δεν υπάρχει στη λίμνη','Not available on a lake'):T('Δεν υπάρχουν δεδομένα εδώ','No data here');
  var byK={}; FCL.forEach(function(x){ byK[x[0]]=x; });
  function paint(){ var L=fcLayers(); list.replaceChildren(); FCLG.forEach(function(g){ list.append(h('h3',{class:'fcog',text:g[0]})); g[1].forEach(function(k){ var x=byK[k]; if(!x) return; var ok=!(k in av)||av[k], on=!!L[k]&&ok;
    list.append(h('button',{type:'button',role:'switch',class:'fcosw'+(on?' on':''),'aria-checked':String(on),disabled:!ok,data:{k:k},onclick:function(){ fcSetLayer(k,!on); paint(); redraw(); }},
      h('span',{class:'fcost'},h('b',{text:T(x[1],x[2])}),h('small',{text:ok?T(FCLX[k][0],FCLX[k][1]):na})),h('i',{class:'fcotg','aria-hidden':'true'}))); }); });
    list.append(h('p',{class:'fcosn',text:T('⚡ Η πιθανή καταιγίδα και τα όριά σου φαίνονται πάντα.','⚡ Possible thunderstorms and your limits always show.')})); }
  paint();
  var foot=h('div',{class:'fcosf'},h('button',{type:'button',class:'btn',onclick:function(){ ls.set(FCLKEY,null); paint(); redraw(); }},T('Προεπιλογή','Default')),h('button',{type:'button',class:'btn pri',onclick:function(){ if(sh&&sh.close) sh.close(); else if(B.closeSheet) B.closeSheet(); }},T('Έτοιμο','Done')));
  sh=B.sheet({title:T('Επιλογές γραφήματος','Chart options'),body:h('div',null,list,foot)}); }
/* κλειστές επιλογές με δεδομένα: μία γραμμή με την τιμή «τώρα» + «+ γράφημα» */
function fcOffLines(C,pts,nowI,redraw,wxd){ var L=fcLayers(), av=(C&&C.avail)||{}, q=pts[nowI>=0?nowI:0]||{}, out=h('div',{class:'fcoff'});
  var val={press:q.p!=null?Math.round(q.p)+' hPa':null,wind:q.w!=null?U.wind(q.w):null,wave:q.wh!=null?U.wave(q.wh):null,sst:q.sst!=null?(U.temp?U.temp(q.sst):Math.round(q.sst)+' °C'):null,cur:q.cv!=null?curTxt(q.cv,q.cd):null,
    tide:(function(){ var lv=pts.slice(Math.max(0,nowI),Math.max(0,nowI)+25).map(function(z){ return z.l; }).filter(function(x){ return typeof x==='number'; }); return lv.length>=6?tideTxt((Math.max.apply(null,lv)-Math.min.apply(null,lv))*100):null; })(),
    sky:wxd||null}; /* m-fc-wx2 #5: κλειστό «Σύννεφα/βροχή/ομίχλη» με βροχή ή καταιγίδα στη μέρα → «⚡ πιθανή 18–21 · βροχή 20–22 · 3 mm» */
  FCL.forEach(function(x){ var k=x[0]; if(L[k]||!(k in val)||val[k]==null||((k in av)&&!av[k])) return;
    out.append(h('div',{class:'fcofr'},h('span',null,h('b',{text:T(x[1],x[2])+': '}),k==='sky'?val[k]:T('τώρα ','now ')+val[k]),h('button',{type:'button',class:'fcoadd',data:{k:k},onclick:function(){ fcSetLayer(k,true); redraw(); }},T('+ γράφημα','+ chart')))); });
  return out.children.length?out:null; }
function fcLayers(){ var o=ls.get(FCLKEY,null); return Object.assign({},FCLDEF,o&&typeof o==='object'?o:{}); }
function fcSetLayer(k,v){ var o=fcLayers(); o[k]=v?1:0; ls.set(FCLKEY,o); }
B.fcLayers=fcLayers;
function pwCard(fc,d){
  var rk=pwKey(), p=st.place||current(), c=h('section',{class:'card pw'});
  c.append(h('div',{class:'pwh'},h('h2',{text:T('Πίεση, άνεμος, σελήνη','Pressure, wind, moon')}),B.seg(Object.keys(PRG).map(function(k){ return [k,PRG[k].l]; }),rk,function(v){ ls.set('alkyon-pwrange',v); st.pwT=null; draw(); },T('Εύρος','Range'))));
  var body=h('div',null,h('div',{class:'sk',style:{height:'200px'}})); c.append(body);
  if(p.lat==null) return c;
  Promise.all([pwSeries(p,rk),wbGet().catch(function(){ return null; })]).then(function(r){ var v=r[0], mn=v&&v.pts&&v.now!=null&&v.pts[v.now]?v.pts[v.now].p:null, wb=wbPick(r[1],p,v&&v.pts?v.pts.filter(function(q){ return q.p!=null; }).map(function(q){ return [q.t,q.p]; }):mn,null,stBias(p,mn));   /* garmin-baro · watch-baro-j: επίπεδο από μοντέλο + σταθμό */
    if(body.isConnected||!root) pwFill(body,v,p,fc,rk,wb,d); else setTimeout(function(){ pwFill(body,v,p,fc,rk,wb,d); },0); measured(c,p,mn,wb); })
    .catch(function(e){ body.replaceChildren(h('p',{class:'sub',text:T('Τα δεδομένα πίεσης δεν φορτώθηκαν.','Pressure data did not load.')})); });
  return c;
}
/* m-fc-wx2 (17/12/2026, Dinos «Ναι» 14:25): ζώνες «πιθανή καταιγίδα» για το γράφημα (κανόνες PFwx, ίδιοι με τις Ημέρες).
   Κόκκινη μόνο με CAPE > 800 μέσα στην έξοδο (παράθυρο + 2 ώρες επιστροφής) κάποιας μέρας, αλλιώς κεχριμπαρί. */
function wxBands(pts,fc){ var X=window.PFwx; if(!X||!pts.length) return []; var tz=fc.tz||0, ex=[];
  (fc.days||[]).forEach(function(dy){ if(!dy.win) return; var a=Date.parse(dy.date+'T'+B.pad(dy.win.s)+':00:00Z')-tz*60000; ex.push([a,a+(dy.win.e-dy.win.s+3)*3600000]); });
  var inEx=function(t){ return ex.some(function(r){ return t>=r[0]&&t<r[1]; }); };
  /* m-fc-storm3: ζώνη ανά ώρα μόνο ως τη μέρα 4· κόκκινη μόνο στις μέρες 1–2 */
  var SQ=B.fcStq, nw=Date.now(), zq=function(q){ return SQ?SQ.at(95,q.t,nw):0; }, near=function(q){ return X.isStorm(q)&&zq(q)!==5; };
  return X.runs(pts,near).map(function(r){ return {a:pts[r.a].t-1800000,b:pts[r.b].t+1800000,red:r.hs.some(function(q){ return !zq(q)&&typeof q.cape==='number'&&q.cape>X.C.capeRed&&inEx(q.t); })}; }); }
/* m-fc-wx2 #5: βροχή/καταιγίδα της μέρας (από τώρα, αν είναι σήμερα) για τη γραμμή του κλειστού πάνελ */
function wxDayTxt(pts,fc,d,nowI){ var X=window.PFwx; if(!X||!d||!d.date) return null; var tz=fc.tz||0, td=today(), loc=function(ms){ return new Date(ms+tz*60000).toISOString(); };
  var hs=[]; pts.forEach(function(q,i){ var lt=loc(q.t); if(lt.slice(0,10)===d.date&&(d.date!==td||i>=nowI)) hs.push(Object.assign({},q,{hr:+lt.slice(11,13)})); });
  var SQ=B.fcStq, nw5=Date.now(), z5=function(q){ return !!SQ&&X.isStorm(q)&&SQ.at(95,q.t,nw5)===5; }, s5=hs.some(z5), stm=X.storm(hs.filter(function(q){ return !z5(q); })), rn=X.rain(hs), rg=function(a,b){ return B.pad(a.hr)+'–'+B.pad((b.hr+1)%24); }, bits=[];
  if(stm) bits.push('⚡ '+T('πιθανή ','possible ')+rg(stm.first,stm.last)); else if(s5) bits.push('⚡ '+T('πιθανές καταιγίδες · ώρα αβέβαιη','possible thunderstorms · timing uncertain')); /* m-fc-storm3 */
  if(rn) bits.push(T('βροχή ','rain ')+rainRuns(hs)+' · '+mmF(rn.tot)+' mm');
  return bits.length?bits.join(' · '):null; }
/* ChatGPT P0 (17/12): ξεχωριστά διαστήματα βροχής ποτέ ενωμένα — «13–15, 17–21» αντί για «13–21» (ως 3, μετά «…») */
function rainRuns(hs){ var X=window.PFwx; if(!X) return ''; var rs=X.runs(hs,X.isRain); return rs.slice(0,3).map(function(r){ return B.pad(r.hs[0].hr)+'–'+B.pad((r.hs[r.hs.length-1].hr+1)%24); }).join(', ')+(rs.length>3?', …':''); }
B.fcWxBands=wxBands; B.fcWxDayTxt=wxDayTxt; B.fcRainRuns=rainRuns; /* για τα tests */
function pwFill(body,v,p,fc,rk,wb,dday){
  var pts=v.pts||[], N=pts.length; if(N<6){ body.replaceChildren(h('p',{class:'sub',text:T('Δεν υπάρχουν δεδομένα πίεσης.','No pressure data.')})); return; }
  var nowI=-1; pts.forEach(function(q,i){ if(q.t<=Date.now()) nowI=i; });
  var tz=fc.tz||0, loc=function(ms){ return new Date(ms+tz*60000).toISOString(); }, td=today();
  /* 1.12.19: το γράφημα είναι κοινό με την κάρτα του ψαριού (pwchart.js) και έχει και την παλίρροια */
  var LL=LIM(), n=N, moonSel=null;   /* moon-sel (5/12/2026, 1.14.139): η γραμμή «Σελήνη» ακολουθεί την ώρα του γραφήματος */
  /* 27/11/2026: η επιλογή κρατιέται ως ώρα (όχι θέση στη λίστα), ώστε μετά από ανανέωση ή αλλαγή εύρους να μη δείχνει άλλη ώρα· αλλιώς «τώρα» */
  var pwi=null; if(st.pwT!=null&&pts.length&&st.pwT>=pts[0].t&&st.pwT<=pts[N-1].t){ var bd=1/0; pts.forEach(function(q,i){ var dd=Math.abs(q.t-st.pwT); if(dd<bd){ bd=dd; pwi=i; } }); }
  var LYR=fcLayers(), PDn=window.AlkyonPdyn, ptn=null, BW=window.AlkyonBiteWx;
  if(LYR.pw&&PDn) try{ var ser=pts.filter(function(q){ return q.p!=null; }).map(function(q){ return [q.t,q.p]; }), wser=PDn.smoothH(ser).map(function(q){ return [q[0],q[1]-PDn.s2(q[0],+p.lat,+p.lon)]; }); ptn=PDn.turns(wser); }catch(e){ ptn=null; }   /* ίδιο με το ψάρι: χωρίς το καθημερινό κύμα της περιοχής */
  /* m-fcd-chart (C2b, 1.14.303): λωρίδα παραθύρου σε όλα τα πάνελ, γραμμές «όριό σου» (άνεμος, κύμα), κίτρινη ζώνη όταν ο άνεμος φυσά προς την ακτή */
  var HQ={}; allDays(fc).forEach(function(dy){ (dy.hours||[]).forEach(function(q){ HQ[dy.date+'T'+B.pad(q.hr)]=q; }); });
  var qOf=function(i){ return pts[i]?HQ[loc(pts[i].t).slice(0,13)]||null:null; }, lake0=FP()==='lake';
  var wins=[]; (fc.days||[]).forEach(function(dy){ if(!dy.safe||!dy.win) return; var a=Date.parse(dy.date+'T'+B.pad(dy.win.s)+':00:00Z')-tz*60000, b2=a+(dy.win.e-dy.win.s+1)*3600000; if(b2>=pts[0].t&&a<=pts[N-1].t) wins.push({a:a,b:b2,cls:'winb'}); });
  var limC={wind:LL.wind,windTxt:T('όριό σου ','your limit ')+(U.windP?U.windP(LL.wind).join(' '):U.wind(LL.wind)),wave:lake0?null:LL.wave,waveTxt:lake0?'':T('όριό σου ','your limit ')+U.wave(LL.wave)};
  var bands=wxBands(pts,fc);
  var C=B.pwChart(pts,{wx:true,storm:bands,shade:wins,lim:limC,onshore:lake0?null:function(i){ var q=qOf(i); return !!(q&&coastF(q,fc).on); },layers:LYR,pturns:ptn,wshifts:BW&&BW.windShifts?BW.windShifts(pts):[],lat:+p.lat,lon:+p.lon,tz:tz,rk:rk,nowI:nowI,sel:pwi,meas:wb&&wb.pts,dayLabel:function(ds){ return rk==='d3'?B.dayName(ds,td):B.DAYS3[new Date(ds+'T12:00:00Z').getUTCDay()]; },
    onSel:function(ri){ st.pwT=pts[ri]&&pts[ri].t; if(moonSel) moonSel(ri); },
    timeLabel:function(ms,ri,nI){ var lt=loc(ms); return (lt.slice(0,10)!==td?B.dayName(lt.slice(0,10),td)+' ':'')+lt.slice(11,16)+(ri>nI?' ('+T('πρόγνωση','forecast')+')':ri<nI?' ('+T('πριν','past')+')':' ('+T('τώρα','now')+')'); },
    good:function(q,mid,i){ var w=pts[i].w, d3=i>=3?pts[i].p-pts[i-3].p:null;
      /* 1.9.26/1.9.28: «καλή» = ήπιος άνεμος, πίεση που δεν πέφτει γρήγορα, ριπές/καταιγίδα μέσα στα όρια· το κύμα μόνο σημειώνεται */
      var lk=loc(mid), dd=(fc.days||[]).filter(function(z){ return z.date===lk.slice(0,10); })[0], hh=dd&&(dd.hours||[]).filter(function(z){ return z.hr===+lk.slice(11,13); })[0];
      q.vOk=!hh||hh.wave==null||FP()==='lake'||hh.wave<=Math.min(1,LL.wave||1);
      q.sOk=!hh||((hh.gust==null||hh.gust<=LL.gust)&&(hh.code==null||hh.code<95));
      q.wOk=w==null||w<=LL.wind; q.pOk=d3==null||d3>-1.5; q.wv=hh&&hh.wave; q.good=!(hh?hh.closed||hh._dam:fc.dam)&&q.wOk&&q.pOk&&q.sOk&&mid>=pts[0].t&&mid<=pts[n-1].t; }});
  var svg=C.svg, rd=C.rd, per=C.per, moonAt=C.moonAt, mLbl=C.mLbl, hasM=!!(PF.moonAlt&&PF.solunarPeriods);
  var out=[svg,rd];
  if(bands.length) out.splice(1,0,h('p',{class:'sub pwtsn',text:T('⚡ πιθανή καταιγίδα · μοντέλο, όχι κεραυνοί σε πραγματικό χρόνο','⚡ possible thunderstorm · model, not live lightning')})); /* m-fc-wx2 #1: λεζάντα της ζώνης (ορατή, όχι στο «Υπόμνημα») */
  if(C.strips&&C.strips.indexOf('sky')>=0&&window.PFwx&&pts.some(window.PFwx.isFog)) out.splice(1,0,h('p',{class:'sub pwtsn pwfgn',text:T('▨ διαγράμμιση = ομίχλη, ορατότητα κάτω από 1 km (εκτίμηση)','▨ hatching = fog, visibility under 1 km (estimate)')})); /* ChatGPT P1: η διαγράμμιση εξηγείται εκεί που φαίνεται */
  /* πώς αλλάζει η πίεση στις επόμενες 24 ώρες */
  if(nowI>=0&&nowI+24<n){ var dp=pts[nowI+24].p-pts[nowI].p, pk=pKey(dp,24), tt=pk==='steady'?T('Σταθερή πίεση τις επόμενες 24 ώρες','Steady pressure over the next 24 hours')+(Math.abs(dp)>=1?' ('+(dp>0?'+':'\u2212')+Math.round(Math.abs(dp))+' hPa)':''):(dp>0?T('Ανεβαίνει ','Rising ')+Math.round(dp)+T(' hPa τις επόμενες 24 ώρες',' hPa over the next 24 hours'):T('Πέφτει ','Falling ')+Math.round(-dp)+T(' hPa τις επόμενες 24 ώρες',' hPa over the next 24 hours'));
    var past=nowI>=24?pts[nowI].p-pts[nowI-24].p:null;
    out.push(h('p',{class:'sub',style:{margin:'6px 0 0'},text:tt+(past!=null&&Math.abs(past)>=1?T('· τις τελευταίες 24 ώρες ','; last 24 hours ')+(past>0?'+':'\u2212')+Math.abs(Math.round(past))+' hPa':'')+(dp<=-4?T('. Συνήθως έρχεται αλλαγή καιρού.','. A change in the weather usually follows.'):'.')})); }
  if(hasM&&per.length){
    var now=Date.now(), ph=PF.moonPhase(now), up=per.filter(function(x){ return x.e>=now; }).slice(0,4), days=fc.days||[];
    var hmm=function(ms){ return loc(ms).slice(11,16); };
    var twN=function(x){ var ds=loc(x.t).slice(0,10), dy=days.filter(function(z){ return z.date===ds; })[0]; if(!dy) return false; var m=(Date.parse(loc(x.t).slice(0,16)+':00Z')-Date.parse(ds+'T00:00:00Z'))/60000; return Math.abs(m-dy.rise)<=90||Math.abs(m-dy.set)<=90; };
    var parts=up.map(function(x){ var ds=loc(x.s).slice(0,10); return (ds!==td?B.dayName(ds,td).toLowerCase()+' ':'')+hmm(x.s)+'–'+hmm(x.e)+' '+(x.kind==='major'?T('κύρια','major'):T('δευτερεύουσα','minor'))+(twN(x)?' ★':''); });
    /* moon-sel (1.14.139): στο «τώρα» ίδιο κείμενο με πριν· σε άλλη ώρα του γραφήματος «Σελήνη στις <ώρα>: …» (ίδια περίοδος με τα chips, μέση της ώρας) */
    var mTail=function(q){ return mLbl(q)+(q.good&&q.vOk?T(', με ήπιο άνεμο, λίγο κύμα και σταθερή πίεση',', with light wind, low waves and steady pressure'):q.good?T(', καλή για τσίμπημα, αλλά έχει ψηλό κύμα: ψάξε απάνεμο κόλπο',', good for bites, but waves are high: look for a sheltered bay'):!q.wOk?T(', αλλά ο άνεμος είναι πάνω από το όριό σου',', but wind is over your limit'):'')+'.'; };
    var mEl=h('p',{class:'sub mnow',style:{margin:'6px 0 0'}});
    var mText=function(ri){
      if(ri==null||ri<0||ri===nowI||!pts[ri]){ var cur=moonAt(now); return cur?T('Σελήνη: τώρα ','Moon: now ')+mTail(cur):''; }
      var t=pts[ri].t, ds=loc(t).slice(0,10), when=(ds!==td?B.dayName(ds,td)+' ':'')+hmm(t), q=moonAt(t+1800000);
      if(q) return T('Σελήνη στις ','Moon at ')+when+': '+mTail(q);
      var nq=per.filter(function(x){ return x.s>t+1800000; })[0], nds=nq&&loc(nq.s).slice(0,10);
      return T('Σελήνη στις ','Moon at ')+when+': '+T('εκτός περιόδου','no period')+(nq?T(' · επόμενη ',' · next ')+(nds!==ds?B.dayName(nds,td).toLowerCase()+' ':'')+hmm(nq.s):'')+'.'; };
    moonSel=function(ri){ var tx=mText(ri); mEl.textContent=tx; mEl.hidden=!tx; };
    moonSel(pwi!=null?pwi:nowI); out.push(mEl);
    /* 1.9.26: οι επόμενες καλές περίοδοι (σελήνη + άνεμος + πίεση)· ★ όταν πέφτουν και κοντά σε αυγή ή σούρουπο */
    var gd=per.filter(function(x){ return x.good&&x.e>now; }).slice(0,3);
    var lbl=function(x){ var ds=loc(x.s).slice(0,10); return (ds!==td?B.dayName(ds,td).toLowerCase()+' ':'')+hmm(x.s)+'–'+hmm(x.e)+' '+(x.kind==='major'?T('κύρια','major'):T('δευτερεύουσα','minor'))+(twN(x)?' ★':'')+(x.vOk?'':' 🌊'+(x.wv!=null?' '+B.num(x.wv,1)+' m':'')); };
    out.push(h('div',{class:'pwgood'},h('b',{text:T('Επόμενες καλές ώρες σελήνης','Next good moon times')}) /* moon-times 5/12: «Επόμενες»: μετρά από τώρα, δεν ακολουθεί την ώρα του γραφήματος */,
      h('span',{text:gd.length?gd.map(lbl).join(' · '):!per.some(function(x){ return x.e>now; })?T('Οι επόμενες φαίνονται στις 3 ή 7 μέρες.','The next ones show in 3 or 7 days.'):T('Καμία στο διάστημα του γραφήματος: ή φυσά πάνω από το όριό σου ή πέφτει η πίεση.','None in this range: wind over your limit or pressure falling.')})));
    /* 1.9.28: το κύμα δεν κόβει την «καλή ώρα» (το ψάρι τσιμπά ανεξάρτητα)· απλώς λέει να ψάξεις απάνεμο κόλπο */
    if(gd.some(function(x){ return !x.vOk; })) out.push(h('p',{class:'foot',style:{margin:'4px 0 0'},text:T('🌊 = καλή ώρα για τσίμπημα, αλλά έχει ψηλό κύμα στα ανοιχτά. Ψάξε κόλπο ή μέρος απάνεμο από το κύμα (δες «Έκθεση ακτής» πιο κάτω).','🌊 = a good time for bites, but waves are high offshore. Look for a bay or a spot sheltered from the swell (see “Coast exposure” below).')}));
    if(gd.some(twN)) out.push(h('p',{class:'foot',style:{margin:'4px 0 0'},text:T('★ = πέφτει και κοντά σε αυγή ή σούρουπο (±90′): ο πιο δυνατός συνδυασμός.','★ = also near dawn or dusk (±90′): the strongest combination.')}));
  }
  out.push(h('div',{class:'pwl'},LYR.press?h('span',{class:'k1',text:T('Πίεση','Pressure')}):null,LYR.wind?h('span',{class:'k2',text:T('Άνεμος, ριπές','Wind, gusts')}):null,LYR.pw?h('span',{class:'k8',text:T('▲▼ Πίεση καιρού (χωρίς το καθημερινό κύμα)','▲▼ Weather pressure (without the daily wave)')}):null,LYR.wshift?h('span',{class:'k9',text:T('↻ Γύρισμα ανέμου ≥ 45° σε 3 ώρες','↻ Wind shift ≥ 45° in 3 hours')}):null,hasM&&LYR.moon?h('span',{class:'k3',text:T('Σελήνη: σκούρο κύρια, ανοιχτό δευτερεύουσα','Moon: dark major, light minor')}):null,hasM&&LYR.moon?h('span',{class:'k4',text:T('Καλή: καλός και ο άνεμος και η πίεση','Good: wind, pressure too')}):null,C.hasMeas?h('span',{class:'k6',text:T('⌚ Μετρημένη (','⌚ Measured (')+wbName(wb&&wb.src)+')'}):null,C.hasTide?h('span',{class:'k5',text:T('Παλίρροια: ● ψηλή, ○ χαμηλή (cm από τη μέση στάθμη)','Tide: ● high, ○ low (cm from mean level)')}):null,bands.length?h('span',{class:'kts',text:T('⚡ Πιθανή καταιγίδα (μοντέλο): κεχριμπαρί, κόκκινη με CAPE > 800 μέσα στην έξοδο','⚡ Possible thunderstorm (model): amber, red with CAPE > 800 inside your trip')}):null,C.strips&&C.strips.indexOf('sky')>=0?h('span',{class:'krn',text:T('Βροχή mm/ώρα: γραμμές 2,5 (μέτρια) και 7,6 (δυνατή) · διαγράμμιση = ομίχλη, ορατότητα < 1 km','Rain mm/h: lines at 2.5 (moderate) and 7.6 (heavy) · hatching = fog, visibility < 1 km')}):null,C.strips&&C.strips.indexOf('air')>=0?h('span',{class:'kair',text:T('Αέρας: συνεχής = θερμοκρασία, διακεκομμένη = αισθάνεσαι','Air: solid = temperature, dashed = feels like')}):null,hasM&&per.some(function(x){ return x.good&&!x.vOk; })?h('span',{class:'k5',text:T('Καλή, αλλά ψηλό κύμα','Good, but high waves')}):null),
    h('p',{class:'foot',style:{margin:'8px 0 0'},text:T('Συνεχής γραμμή: τελευταίες 24 ώρες. Διακεκομμένη: πρόγνωση. Τα βέλη δείχνουν προς πού φυσά ο άνεμος. Σύρε το δάχτυλο πάνω στο γράφημα για κάθε ώρα.','Solid line: last 24 hours. Dashed: forecast. Arrows show where the wind blows to. Drag across the chart to see each hour.')}),
    hasM?moonResearch():null);
  /* 1.14.38: υπόμνημα, σημειώσεις και «τι λέει η έρευνα» σε ένα πτυσσόμενο, για να μένει καθαρό το γράφημα */
  var keep=[], more=[]; out.forEach(function(el){ if(el&&el.classList&&(el.classList.contains('foot')||el.classList.contains('pwl')||el.classList.contains('mres'))) more.push(el); else keep.push(el); });
  if(more.length) keep.push(h('details',{class:'pwmore'},h('summary',null,h('span',{class:'infoi2',text:'i'}),h('span',{text:T('Υπόμνημα και τι λέει η έρευνα για τη σελήνη','Legend and what research says about the moon')})),more));
  if(C.avail) C.avail.wshift=pts.some(function(q){ return q.d!=null; });   /* στην Πρόγνωση ανοίγει όταν υπάρχει κατεύθυνση ανέμου (σημάδια μόνο όπου γυρίζει) */
  /* m-fcd-chart: σειρά με τις ανοιχτές επιλογές + «Επιλογές N/11» (φύλλο με όλους τους διακόπτες)· οι κλειστές με δεδομένα = μία γραμμή «+ γράφημα» */
  if(BW&&BW.layerChips){ var redraw=function(){ pwFill(body,v,p,fc,rk,wb,dday); }; keep.unshift(fcOpts(C,redraw)); var offs=fcOffLines(C,pts,nowI,redraw,wxDayTxt(pts,fc,dday,nowI)); if(offs) keep.splice(keep.indexOf(rd)+1,0,offs); }
  body.replaceChildren.apply(body,keep);
}
/* σύντομος λόγος για μη ασφαλή μέρα: το πιο σοβαρό */
/* 1.9.9: η τιμή που χαλάει τη μέρα, για το πλακίδιο (π.χ. «0,8 m», «5 Bft») */
function whyVal(d){ var t=shortWhy(d)||''; var m=t.match(/[\d.,]+\s*\S*$/); return m&&/\d/.test(m[0])?m[0].replace(/\s+/,'\u202f'):''; }
function shortWhy(d){ var w=d.wx||{}, L=LIM();
  if(w.code!=null&&w.code>=95){ if(stNear(d)||!(d._st3||d._st5)) return T('καταιγίδα','storm'); if(d._st3) return T('⚡ πιθανή καταιγίδα','⚡ possible thunderstorm'); } /* m-fc-storm3: καταιγίδα μόνο ≥ 96 h δεν είναι αιτία */
  if(w.waveMax!=null&&w.waveMax>L.wave&&FP()!=='lake') return T('κύμα ','waves ')+U.wave(w.waveMax);
  if(w.windMax!=null&&w.windMax>L.wind) return T('άνεμος ','wind ')+U.wind(w.windMax);
  if(w.gustMax!=null&&w.gustMax>L.gust) return T('ριπές ','gusts ')+U.wind(w.gustMax);
  return T('πάνω από τα όρια','over your limits'); }
/* ---------- 7 ημέρες ---------- */
function week(page,fc){
  var all=[]; (fc.days||[]).forEach(function(d){ (d.hours||[]).forEach(function(q){ all.push(q.score); }); });
  var wlo=Math.max(0,Math.min.apply(null,all.concat([50]))-4), whi=Math.min(100,Math.max.apply(null,all.concat([60]))+4);
  var td=today(), list=h('div',{class:'list week'});
  (fc.days||[]).forEach(function(d){
    var lv=d.safe?lvl(d.best):'poor';
    var b=h('button',{class:'li wk lv-'+lv,type:'button',onclick:function(){ st.view='day'; st.day=d.date; st.hour=null; draw(); try{ window.scrollTo(0,0); }catch(e){} }});
    b.append(h('div',{class:'wd'},h('b',{text:B.dayName(d.date,td)}),h('small',{text:B.dateShort(d.date)})));
    b.append(h('div',{class:'wc'},curve(d,{w:120,h:34,mini:true,lo:wlo,hi:whi})));
    var info=h('div',{class:'wi'});
    if(d.safe){ info.append(h('b',{class:'ws',text:String(d.best)}),h('small',{text:win(d)})); }
    else info.append(h('b',{class:'ws no',text:'—'}),h('small',{text:d.why==='night'?T('χωρίς φως','no light'):shortWhy(d)}));
    b.append(info,B.icon('chev'));
    list.append(b);
  });
  page.append(list);
  var best=(fc.days||[]).filter(function(d){ return d.safe; }).sort(function(a,b){ return b.best-a.best; })[0];
  if(best) page.append(h('p',{class:'foot',text:T('Η καλύτερη μέρα της εβδομάδας: ','Best day this week: ')+B.dayName(best.date,td).toLowerCase()+', '+win(best)+'.'}));
}

/* ---------- επιλογή τοποθεσίας ---------- */
function placeSheet(){
  var body=h('div'), cur=current(), sh;
  var q=h('input',{type:'search',placeholder:T('Αναζήτηση, π.χ. Λεμεσός','Search, e.g. Limassol'),'aria-label':T('Αναζήτηση τοποθεσίας','Search for a place'),enterkeyhint:'search',autocomplete:'off'});
  var res=h('div');
  body.append(h('div',{class:'search'},B.icon('search'),q),res);
  var tm=0; q.addEventListener('input',function(){ clearTimeout(tm); var v=q.value.trim(); if(v.length<2){ res.replaceChildren(); return; } tm=setTimeout(function(){ geo(v); },350); });
  function geo(v){
    res.replaceChildren(h('p',{class:'sub',style:{margin:'10px 4px'},text:T('Αναζήτηση…','Searching…')}));
    fetch('https://geocoding-api.open-meteo.com/v1/search?name='+encodeURIComponent(v)+'&count=20&format=json&language='+(EN?'en':'el')).then(function(r){ return r.json(); }).then(function(j){
      if(q.value.trim()!==v) return; var a=(j&&j.results)||[];
      /* πρώτα τα πιο κοντινά σε σένα (θέση GPS ή η τοποθεσία που βλέπεις) */
      var me=B.lastPos()||(cur&&cur.lat!=null?cur:null)||{lat:35.0,lon:33.2};
      a.forEach(function(x){ var R=Math.PI/180, dl=(x.latitude-me.lat)*R, dn=(x.longitude-me.lon)*R, z=Math.sin(dl/2)*Math.sin(dl/2)+Math.cos(me.lat*R)*Math.cos(x.latitude*R)*Math.sin(dn/2)*Math.sin(dn/2); x._d=12742*Math.asin(Math.min(1,Math.sqrt(z))); });
      a.sort(function(x,y){ return x._d-y._d; }); a=a.slice(0,8);
      if(!a.length){ res.replaceChildren(h('p',{class:'sub',style:{margin:'10px 4px'},text:T('Δεν βρέθηκε τοποθεσία με αυτό το όνομα.','No place found with that name.')})); return; }
      var l=h('div',{class:'list',style:{marginTop:'8px'}});
      a.forEach(function(x){ var lab=[x.admin1,x.country].filter(Boolean).filter(function(v2,i,aa){ return aa.indexOf(v2)===i&&v2!==x.name; }).join(', ');
        l.append(h('button',{class:'li',type:'button',onclick:function(){ sh.close(); addPlace(x.name,x.latitude,x.longitude); }},h('span',{class:'ic'},B.icon('pin')),h('span',{class:'tx'},h('b',{text:x.name}),h('small',{text:lab+(x._d!=null?' · '+(x._d<10?B.num(x._d,1):Math.round(x._d))+' km':'')})))); });
      res.replaceChildren(l);
    }).catch(function(){ res.replaceChildren(h('p',{class:'sub',style:{margin:'10px 4px'},text:T('Η αναζήτηση χρειάζεται σύνδεση.','Search needs a connection.')})); });
  }
  /* v31z532: νέα τοποθεσία από τον χάρτη (μετακινείς τον χάρτη, το κέντρο είναι το σημείο) ή με συντεταγμένες */
  body.append(h('button',{class:'li pickmap',type:'button',onclick:function(){ sh.close(); setTimeout(mapPick,260); }},h('span',{class:'ic'},B.icon('map')),
    h('span',{class:'tx'},h('b',{text:T('Διάλεξε στον χάρτη','Pick on the map')}),h('small',{text:T('Ή γράψε συντεταγμένες','Or type coordinates')})),B.icon('chev')));
  body.append(h('h3',{class:'listh',text:T('Οι τοποθεσίες σου','Your places')}));
  var l=h('div',{class:'list'});
  allPlaces().forEach(function(p){
    var row=h('div',{class:'li',style:{padding:0}});
    var pick=h('button',{class:'li',type:'button',style:{borderBottom:0,flex:1},onclick:function(){ sh.close(); select(p.id); }},h('span',{class:'ic'},B.icon(p.gps?'gps':'pin')),h('span',{class:'tx'},h('b',{text:B.fcpTitle(p)}),h('small',{text:p.gps?T('Ακολουθεί το κινητό σου','Follows your phone'):(+p.lat).toFixed(3)+', '+(+p.lon).toFixed(3)})),p.id===cur.id?B.icon('check'):null);
    if(p.id===cur.id) pick.lastChild.setAttribute('class','ck');
    row.append(pick);
    /* 1.10.7: 🔔 ειδοποιήσεις για αυτή την τοποθεσία (ανοιχτό = ο server στέλνει καλές μέρες, άνεμο κ.λπ. γι' αυτήν) */
    if(!p.gps){ var bell=h('button',{class:'bell',type:'button'}), paint=function(on){ bell.className='bell'+(on?' on':''); bell.textContent=on?'🔔':'🔕'; bell.setAttribute('aria-pressed',String(on)); bell.setAttribute('aria-label',(on?T('Κλείσιμο ειδοποιήσεων για ','Turn off alerts for '):T('Ειδοποιήσεις για ','Alerts for '))+p.name); };
      paint(p.watch!==false);
      bell.onclick=function(){ var a=saved(), on=false; a.forEach(function(x){ if(x.id===p.id){ x.watch=x.watch===false; on=x.watch; } }); ls.set('alkyon-places',a); paint(on); if(B.pushSync) try{ B.pushSync(); }catch(e){}
        B.toast(on?T('Ειδοποιήσεις για «','Alerts on for “')+B.fcpTitle(p)+T('» ανοιχτές.','”.'):T('Ειδοποιήσεις για «','Alerts off for “')+B.fcpTitle(p)+T('» κλειστές.','”.')); };
      row.append(bell); }
    if(!p.gps) row.append(h('button',{class:'del',type:'button','aria-label':T('Διαγραφή ','Delete ')+B.fcpTitle(p),html:B.iconSvg('trash'),onclick:function(){ wrap.querySelector('.swbg').click(); }}));
    var wrap=p.gps?row:B.swipeDel(row,function(){ var before=saved(), wasSel=ls.get('alkyon-fcsel','gps')===p.id; delPlace(p.id);
      B.toast(T('Η τοποθεσία «','Place “')+p.name+T('» διαγράφηκε.','” deleted.'),5000,{label:T('Αναίρεση','Undo'),fn:function(){ ls.set('alkyon-places',before); if(wasSel) select(p.id); if(sh&&sh.el&&sh.el.isConnected) placeSheet(); B.toast(T('Επαναφέρθηκε.','Restored.')); }}); });
    l.append(wrap);
  });
  body.append(l);
  if(saved().length) body.append(h('p',{class:'foot',text:T('🔔 = σου έρχονται ειδοποιήσεις για αυτή την τοποθεσία (καλές μέρες, άνεμος). Οι νέες περιοχές μπαίνουν χωρίς ειδοποιήσεις. Σύρε μια τοποθεσία προς τα αριστερά για διαγραφή.','🔔 = you get alerts for this place (good days, wind). New places are added without alerts. Swipe a place to the left to delete it.')}));
  var spots=B.records('spots').filter(function(x){ return !x.deleted&&typeof x.lat==='number'&&typeof x.lon==='number'; });
  if(spots.length){
    body.append(h('h3',{class:'listh',text:T('Από τα σημεία σου','From your spots')}));
    var l2=h('div',{class:'list'});
    spots.slice(0,30).forEach(function(x){ l2.append(h('button',{class:'li',type:'button',onclick:function(){ sh.close(); addPlace(x.name||T('Σημείο','Spot'),x.lat,x.lon); }},h('span',{class:'ic'},B.icon('star')),h('span',{class:'tx'},h('b',{text:x.name||T('Σημείο','Spot')}),h('small',{text:x.type||''})))); });
    body.append(l2);
  }
  sh=B.sheet({title:T('Τοποθεσία','Location'),body:body});
}

/* v31z545: επιλογή σημείου: πρώτα μεγάλος χάρτης με σταυρό, από κάτω οι συντεταγμένες του κέντρου· πληκτρολόγηση/επικόλληση σε αναδιπλούμενο πεδίο */
/* map-pin (2/12/2026): και από την πάνω μπάρα του Χάρτη, όταν δεν υπάρχει θέση («Διάλεξε τόπο») */
B.fcMapPick=function(){ mapPick(); };
function mapPick(){
  /* 1.5.3: στον κανονικό Χάρτη (όχι μικρός χάρτης σε παράθυρο) */
  var c=current(), st0=(c&&c.lat!=null)?c:(B.lastPos()||null);
  B.mapPick({lat:st0?+st0.lat:undefined,lon:st0?+st0.lon:undefined,z:12,back:'#forecast',title:T('Νέα τοποθεσία πρόγνωσης','New forecast place'),saveLabel:T('Αποθήκευση και πρόγνωση','Save and show forecast'),
    onPick:function(la,lo,nm){ addPlace(nm||'Σημείο πρόγνωσης',la,lo); }}); /* m-fcpoint: κλειδί, όχι «Σημείο χάρτη» */
}

/* ---------- σύνδεση με το κέλυφος ---------- */
B.view('forecast',{
  title:T('Πρόγνωση','Forecast'),
  mount:function(el){ root=el; quietTo=0; st.view=st.view||'today'; load(false); tick();
    /* η θέση: γρήγορα από την τελευταία γνωστή, μετά ανανέωση στο παρασκήνιο */
    var p=current(); if(p.gps){ var old=B.lastPos(); B.locate(8000).then(function(n){ if(!n) return; if(!old||Math.abs(n.lat-old.lat)+Math.abs(n.lon-old.lon)>0.02) load(true); }); } },
  unmount:function(){ if(AN.on){ AN.on=false; AN.menu=false; anRestore(); AN.el=null; } AN.tried=false; root=null; clearInterval(tickT); tickT=0; },
  resume:function(){ if(st.t&&Date.now()-st.t>3600e3) load(true); else draw(); }
});
/* 26/11/2026: όσο η Πρόγνωση είναι ανοιχτή και φαίνεται: νέα ώρα → ξαναζωγράφισμα· πρόγνωση πάνω από 1 ώρα παλιά → ξαναφόρτωμα
   (το πολύ μία προσπάθεια ανά 10′ αν δεν υπάρχει σύνδεση). Χωρίς την κίνηση εισόδου της σελίδας, για να μην «αναβοσβήνει». */
var tickT=0, quietTo=0, lastTry=0;
function tick(){ clearInterval(tickT); tickT=setInterval(beat,60e3); }
/* m-sel: το «τώρα» δεν μένει πίσω: και όταν ξαναφαίνεται η σελίδα, και όσο περιμένουμε απάντηση που δεν έρχεται (> 90″ δεν μετρά ως φόρτωση) */
document.addEventListener('visibilitychange',function(){ if(!document.hidden) beat(); }); window.addEventListener('focus',function(){ beat(); }); window.addEventListener('pageshow',function(){ beat(); });
function beat(){ if(!root||document.hidden) return; var ld=st.loading&&Date.now()-(st.loadAt||0)<90e3;
  if(!ld&&st.t&&Date.now()-st.t>3600e3&&Date.now()-lastTry>600e3){ lastTry=Date.now(); quietTo=Date.now()+60e3; load(true); return; }
  if(st.fc){ liveNow(); if(nowHr()+'|'+today()!==st.drawnH){ quietTo=Date.now()+5e3; draw(); } } }
B.on('fc-redraw',function(){ if(root) draw(); });
B.on('store',function(k){ if(!root) return; if(k==='alkyon-fcsel'||k==='alkyon-places'||k==='alkyon-fprof'||k==='alkyon-units'){ if(k==='alkyon-units'&&U.reload) U.reload(); load(false); } });
window.addEventListener('online',function(){ if(root) load(true); });
window.addEventListener('offline',function(){ if(root) draw(); });
})();

/* Alkyon 4 · μηχανή «Τι να ψαρέψω» και «Δικά μου» (χωρίς οθόνη).
   Ίδιοι κανόνες με την κλασική advisor.js / mine-tab.js: ξεκινά από γενική γνώση (../knowledge.js) και περνά στα δικά σου ψάρια
   όσο μαζεύονται (../personal.js). Τρέχει μόνο στη συσκευή. */
(function(){
'use strict';
var B=window.AK, PP=window.PP, KB=window.SPKB||[], T=B.T, EN=B.EN;
var K=4, NEED_A=8, PTS=['fast','slow','stable','rise'];
function norm(s){ return String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,''); }
function clamp(v,a,b){ return Math.max(a,Math.min(b,v)); }
function windCls(w){ return w==null?null:w<8?0:w<=14?1:2; }
/* m-fc-spchip #3 (Dinos 22/12 11:07 «Ροφός αυστηρά», ChatGPT P1): ποιο είδος είναι μια καταγραφή.
   Πριν: υποσυμβολοσειρά σε όνομα + λατινικό («European flying squid» → Καλαμάρι, κάθε «… grouper» → Ροφός, Λαγοκέφαλος → Κέφαλος), και άλλαζε με τη γλώσσα της εγγραφής.
   Τώρα: (1) εγγραφή με λατινικό → ΜΟΝΟ ακριβές λατινικό· (2) χωρίς λατινικό → ακριβές πλήρες όνομα: πρώτα τα ονόματα ΕΛ/EN του ίδιου του SPKB,
   μετά του καταλόγου ειδών (SPECIES_DB) όταν το όνομα δείχνει σε ΕΝΑ μόνο είδος· (3) αμφίβολο ή άγνωστο → καμία αντιστοίχιση (μένει δικό του είδος).
   Καμία εξαίρεση για «ίδιο κοινό όνομα» (έλεγχος ChatGPT 22/12, P1): το «Σκουμπρί» του καταλόγου (S. scombrus) ΔΕΝ είναι το Σκουμπρί του SPKB (S. colias)·
   φαίνεται ως δικό του είδος με το λατινικό δίπλα («Σκουμπρί · Scomber scombrus»), για να ξεχωρίζουν τα δύο.
   Είδη εκτός SPKB ομαδοποιούνται με το λατινικό τους, ώστε «Στήρα» και «Goldblotch grouper» να είναι ένα είδος. */
function nk(s){ return norm(s).replace(/ς/g,'σ').replace(/\s*\(.*$/,'').replace(/[^a-z0-9α-ω]+/g,' ').trim(); }
var KBL={}, KBN={}, NML={}, DBL={};
KB.forEach(function(e){ KBL[nk(e.l)]=e; });
KB.forEach(function(e){ [e.n,e.en].forEach(function(x){ var k=nk(x); if(k) KBN[k]=(KBN[k]&&KBN[k]!==e)?false:e; }); });
(window.SPECIES_DB||[]).forEach(function(r){ if(!r||!r[2]) return; var l=nk(r[2]), el=r[0]?String(r[0]).split('/')[0].trim():''; if(!DBL[l]) DBL[l]={el:el,en:r[1]||'',la:String(r[2])};
  (r[0]?[r[0]].concat(String(r[0]).split('/')):[]).concat(r[1]?[r[1]]:[]).forEach(function(x){ var k=nk(x); if(k) NML[k]=(NML[k]!==undefined&&NML[k]!==l)?false:l; }); });
/* {e: εγγραφή SPKB ή null, key: κλειδί ομάδας, name: όνομα για την οθόνη} */
function spId(name,latin){ var l=nk(latin), k=nk(name), e=null;
  /* χωρίς λατινικό (agents 22/12, Dinos 18:19 «Ναι»): το όνομα του είδους της Πρόγνωσης κερδίζει («Σκουμπρί» → S. colias, όπως το γράφει η φόρμα ψαριού)·
     ΜΕ λατινικό μένει αυστηρό: «Σκουμπρί» + Scomber scombrus = δικό του είδος (Dinos 18:19: τα είδη-σωσίες χωριστά) */
  var amb=false;
  if(l){ if(!KBL[l]&&!DBL[l]&&!/[\/,;]|\bor\b| ή /i.test(String(latin))){ var l2=l.split(' ').slice(0,2).join(' '), rn=window.spRenamed||{}; if(rn[l2]) l2=nk(rn[l2]); if(KBL[l2]||DBL[l2]) l=l2; } e=KBL[l]||null; } /* «Loligo vulgaris Lamarck», παλιό λατινικό */
  else { e=KBN[k]||null; /* (α) το ίδιο το όνομα του είδους της Πρόγνωσης κερδίζει: η φόρμα ψαριού γράφει ήδη αυτό το λατινικό για το ίδιο όνομα */
    if(!e&&NML[k]){ l=NML[k]; e=KBL[l]||null; } /* (β) όνομα καταλόγου με ΕΝΑ είδος */
    else if(!e&&NML[k]===undefined&&k!=='grouper'&&k!=='barracuda'&&window.spLatin){ var sl=''; try{ sl=nk(window.spLatin(String(name||'').replace(/\s*\(.*$/,'').trim())||''); }catch(x){} if(sl){ l=sl; e=KBL[l]||null; } } /* (γ) ελεύθερη γραφή εκτός καταλόγου («Squid», «Sea bass»)· ποτέ «grouper» / «barracuda»: γενικά ονόματα που καλύπτουν και είδη που μένουν χωριστά (Dinos: Ροφός αυστηρά, είδη-σωσίες χωριστά) */
    else if(!e&&NML[k]===false) amb=true; } /* (δ) όνομα καταλόγου με δύο είδη, κανένα της Πρόγνωσης */
  if(e) return {e:e,key:e.n,name:e.n};
  var d=l?DBL[l]:null, raw=String(name||'').replace(/\s*\(.*$/,'');
  var nm=d?((EN?d.en:d.el)||d.el||d.en||raw):raw; if(l&&KBN[nk(nm)]) nm+=' · '+(d?d.la:String(latin).trim()); else if(amb) nm+=T(' · χωρίς λατινικό',' · no Latin name'); /* ίδιο όνομα με είδος του SPKB → το λατινικό δίπλα */
  return {e:null,key:l||k,name:nm}; }
function kbOf(name,latin){ return spId(name,latin).e; }
B.advSpId=spId; /* για τα tests */
/* βάρος μιας καταγραφής σε ένα επίπεδο φωτός/σελήνης: με παράθυρο ωρών μοιράζεται στα κομμάτια του (άθροισμα 1), αλλιώς 1 */
function wOf(q,fld,i){ if(!q.parts) return q[fld]===i?1:0; var s=0; q.parts.forEach(function(x){ if(x[fld]===i) s+=x.wt; }); return s; }
function sName(e){ return EN&&e.en?e.en:e.n; }
function utcMin(){ return -new Date().getTimezoneOffset(); }

/* εγγραφές όπως στην κλασική: act = ψάρια (όχι χαμένα, όχι δίχτυα), misses = χαμένα */
/* lake-split (1.14.173, Dinos 21:36 #11): η προσωπική πρόγνωση δεν ανακατεύει λίμνη και θάλασσα.
   Στη λίμνη μετρούν μόνο έξοδοι/ψάρια λίμνης· αλλού μόνο θάλασσας (ό,τι δεν έχει τύπο μετρά ως θάλασσα, όπως πριν). Ο τύπος: του ψαριού, αλλιώς της εξόδου του. */
function lakeNow(){ try{ return B.prof()==='lake'; }catch(e){ return false; } }
var tpBySid=null, tpAt=0;
function tripProfs(){ if(!tpBySid||Date.now()-tpAt>5000){ tpBySid={}; tpAt=Date.now(); B.records('trips').forEach(function(t){ if(t&&t.sid&&t.prof) tpBySid[t.sid]=t.prof; }); } return tpBySid; }
function isLakeRec(x,isTrip){ var p=x&&x.prof; if(!p&&!isTrip&&x&&x.trip) p=tripProfs()[x.trip]; return p==='lake'; }
function envOk(x,isTrip){ return isLakeRec(x,isTrip)===lakeNow(); }
function bitesAll(){ return B.records('bites').filter(function(b){ return !b.deleted&&!B.pest(b)&&envOk(b,false); }); }
/* watch-pos-f: ψάρι ρολογιού με «Άγνωστη θέση» (pna) δεν μετρά στη μάθηση μέχρι να μπει θέση */
function act(){ return bitesAll().filter(function(b){ return !b.miss&&!b.gear&&!b.pna; }); }
function misses(){ return bitesAll().filter(function(b){ return b.miss&&!b.pna; }); }
function trips(){ return B.records('trips').filter(function(t){ return !t.deleted&&envOk(t,true); }); }
function model(){ return PP.build(trips(),act(),{utcMin:utcMin(),misses:misses()}); }
function calib(){ return PP.calib(trips(),act(),{utcMin:utcMin(),misses:misses()}); }
function vsMoon(){ return PP.vsMoon?PP.vsMoon(trips(),act(),{utcMin:utcMin(),misses:misses()}):null; }

function collect(){
  var bites=act(), utc=utcMin(), m=PP.build(trips(),bites,{utcMin:utc,misses:misses()}), by={}, total=0;
  /* ίδια έξοδος και ίδιο κόψιμο παραθύρου με το personal.js (agents 22/12): αλλιώς παράθυρο 19–23 σε έξοδο έως τις 20:00 έδινε εδώ 75% νύχτα και εκεί 100% σούρουπο */
  var tripOf=null; try{ if(PP.assign&&PP.sessionsOf&&typeof Map==='function'){ var SS=PP.sessionsOf(trips()); tripOf=new Map(); PP.assign(SS,bites,utc).forEach(function(l,i){ l.forEach(function(x){ tripOf.set(x.b,SS[i]); }); }); } }catch(x){ tripOf=null; }
  bites.forEach(function(b){
    if(!b.species) return; var id=spId(b.species,b.latin), e=id.e, key=id.key; if(!key) return;
    var o=by[key]||(by[key]={key:key,kb:e,name:id.name,n:0,pcs:0,bites:[]});
    var ms=PP.biteMs(b,utc); o.n++; o.pcs+=Math.max(1,Math.round(+b.cnt)||1); total++;
    /* m-fc-spchip #4: «Ώρες που τσιμπούσαν» → κομμάτια ανά ώρα με συνολικό βάρος 1 (μόνο για φως και σελήνη· βάθος, τεχνική, σημείο μετρούν μία φορά) */
    var tr=tripOf&&tripOf.get(b), wp=PP.winParts?(tr?PP.winParts(b,utc,tr.startMs,tr.endMs):PP.winParts(b,utc)):null, parts=wp?wp.map(function(x){ return {ph:PP.phaseAt(x.ms,b.lat,b.lon,typeof b.tz==='number'?b.tz:utc),moon:PP.moonOf(x.ms),wt:x.wt}; }):null;
    o.bites.push({parts:parts,pcs:Math.max(1,Math.round(+b.cnt)||1),depth:b.depth,ph:(ms!=null?PP.phaseAt(ms,b.lat,b.lon,utc):null),hr:b.time?+b.time.slice(0,2):null,moon:ms!=null?PP.moonOf(ms):null,month:b.date?+b.date.slice(5,7)-1:null,pt:PTS.indexOf(b.ptrend),w:windCls(b.wind),tide:b.tide||null,sst:b.sst,tech:b.tech||'',bait:b.bait||'',lat:b.lat,lon:b.lon,kg:+b.kg||0});
  });
  /* δεδομένα φίλου (ext.js): ξεχωριστά, μόνο ως εποχιακή ένδειξη, όπως στην κλασική */
  var ext={}; try{ ((window.AlkyonExt&&window.AlkyonExt.use())||[]).forEach(function(r){ if(!r.sp) return; var xi=spId(r.sp,''), key=xi.key; if(!key) return; var o=ext[key]||(ext[key]={n:0,m:[0,0,0,0,0,0,0,0,0,0,0,0]}); o.n++; if(r.month!=null) o.m[r.month]++; }); }catch(e){}
  return {model:m,by:by,ext:ext,total:total,H:m.H||0};
}
function lnTod(e,hr){ var w=e.tod[Math.floor(hr/3)]; return Math.log(0.4+1.2*w); }
function lnMonth(e,mo){ var w=e.m[mo]/3; return Math.log(0.4+1.2*w); }
function lnSst(e,sst){ if(sst==null) return 0; var lo=e.sst[0], hi=e.sst[1], d=sst<lo?lo-sst:sst>hi?sst-hi:0; var w=clamp(1-d/4,0,1); return Math.log(0.4+1.2*w); }
function lnWind(e,wc){ if(wc==null) return 0; return Math.log(0.4+1.2*e.w[wc]); }
/* m-fc-fish (Dinos 16/12 14:07/15:01/16:43, brief claude/alkyon-m-fc-fish-brief-2026-12-16.md): η ώρα κατατάσσεται με τον ΗΛΙΟ της μέρας
   (νύχτα / λυκαυγές / μέρα / σούρουπο, ±1 ώρα γύρω από ανατολή/δύση), όχι με 3ωρα ρολογιού· τα βάρη από τα ΥΠΑΡΧΟΝΤΑ tod του είδους:
   μέρα = μέσος 09–18, λυκαυγές = 06–09, σούρουπο = 18–21, νύχτα = μέσος 21–03. Ο Δείκτης δεν αγγίζεται (μόνο η σειρά των ειδών). */
function lightPh(x){ if(x.rise==null||x.set==null||x.hr==null) return null; var a=x.hr*60, b=a+60, m=a+30;
  if(Math.abs(m-x.rise)<=60) return 'dawn'; if(Math.abs(m-x.set)<=60) return 'dusk'; if(m>x.rise&&m<x.set) return 'day'; return 'night'; }
function todPh(e){ var t=e.tod; return {day:(t[3]+t[4]+t[5])/3,dawn:t[2],dusk:t[6],night:(t[7]+t[0])/2}; }
var LAT={}; KB.forEach(function(k){ LAT[(k.l||'').toLowerCase()]=k; });
/* Arndt & Evans 2022, ESM Part 1 (κατηγορία ενήλικων): όπου το tod διαφωνεί, οι τιμές από είδος της ΙΔΙΑΣ κατηγορίας (όχι νέα νούμερα) */
function phW(e,x){ var l=(e.l||'').toLowerCase(), w=todPh(e), cp=function(lat){ var o=LAT[lat]; return o?todPh(o):null; };
  if(l==='lagocephalus sceleratus'){ var sg=cp('siganus rivulatus'); if(sg) w.night=sg.night; }            /* DD: ξεκουράζεται στον βυθό τη νύχτα (= σιγανός, DD) */
  else if(l==='oblada melanura'){ var dx=cp('dentex dentex'); if(dx) w=dx; }                               /* CRE: κυρίως λυκόφως (= συναγρίδα, CRE) */
  else if(l==='coryphaena hippurus'){ var tr=cp('trachurus mediterraneus'); if(tr) w.night=tr.night; }    /* CAT: τρώει μέρα και νύχτα (= σαφρίδι, CAT) */
  else if(l==='dicentrarchus labrax'&&x.month!=null&&x.month>=3&&x.month<=8) w.night=w.day;               /* CAT: νυχτόβιο μόνο τον χειμώνα, κυρίως ημερόβιο Απρ–Σεπ */
  return w; }
/* μελέτες (πόντοι ≈ 15·ln(λόγος)): πολλαπλασιαστές στη φάση φωτός */
function studyL(e,x,ph){ var l=(e.l||'').toLowerCase(), m=1, a=x.hr*60, b=a+60;
  if(l==='dentex dentex'){ if(ph==='night') m=0.5; else if(ph==='dawn'||ph==='dusk') m=1.3; }              /* Frontiers 2022, Sci Rep 2017 */
  else if(l==='seriola dumerili'){ if(ph==='night') m=0.6; }                                                /* Fishes 8:184 */
  else if(l==='loligo vulgaris'&&x.set!=null){ if(a<x.set+30&&b>x.set) m=2.6; else if(a<x.set+90&&b>x.set+30) m=2; } /* Cabanellas-Reboredo 2012: 30′ μετά τη δύση ×2,6, μετά ×2 */
  else if(l==='sepia officinalis'){ if(ph==='dusk'||ph==='night') m=1.5; }
  else if(l==='octopus vulgaris'){ if(ph==='dawn'||ph==='dusk') m=1.5; else if(x.hr>=0&&x.hr<3) m=0.8; }  /* Anim Biotelem 2024 */
  else if(l==='epinephelus marginatus'){ if(ph==='dusk') m=1.5; }                                         /* MEPS 325:187 */
  else if(l==='pterois miles'){ if(ph==='dawn'||ph==='dusk') m=1.3; }
  return Math.log(m); }
function lnLight(e,x){ var ph=lightPh(x); if(!ph) return lnTod(e,x.hr); var w=phW(e,x)[ph]; return Math.log(0.4+1.2*w)+studyL(e,x,ph); }
function prior(e,x){ return lnLight(e,x)+lnMonth(e,x.month)+lnSst(e,x.sst)+lnWind(e,x.wc); }
B.adviseLight=function(e,x){ var ph=lightPh(x); return {ph:ph,w:ph?phW(e,x)[ph]:null,L:lnLight(e,x)}; }; /* για τα tests */
function dataL(D,o,x){
  if(!D.H||D.H<2||!o||o.n<2) return 0;
  var F=D.model.factors, r=o.n/D.H, L=0;
  function lv(k,i,get){ if(i==null||i<0||!F[k][i]) return; var c=0; o.bites.forEach(function(q){ c+=typeof get==='string'?wOf(q,get,i):(get(q)===i?1:0); }); var m=((c+K*r)/(F[k][i].h+K))/r; L+=Math.log(m); }
  lv('block',PP.phaseOf(x.hr*60+30,x.rise,x.set),'ph');
  lv('moon',x.moon,'moon');
  lv('ptrend',PTS.indexOf(x.pt),function(q){ return q.pt; });
  lv('wind',x.wc,function(q){ return q.w; });
  if(x.tide==='up'||x.tide==='down'){ var cu=0,cd=0; o.bites.forEach(function(q){ if(q.tide==='up') cu++; else if(q.tide==='down') cd++; });
    var n2=cu+cd; if(n2>=3){ var cc=x.tide==='up'?cu:cd; L+=Math.log(((cc+K*0.5)/(n2+K))/0.5); } }
  return clamp(L,-2,2);
}
function lscore(D,e,o,x){ var n=o?o.n:0, a=D.H>=2?n/(n+NEED_A):0, Lp=e?prior(e,x):0, Ld=dataL(D,o,x); return (1-a)*Lp+a*Ld; }
function kbFits(e,p){
  if(p==='boat') return true;
  if(p==='lake') return false;
  if(p==='spear') return e.d[0]<=25&&e.t.some(function(t){ return t!=='Τρόλινγκ'; });
  var land=e.t.some(function(t){ return t==='Βυθού'||t==='Spinning'||t==='Ζωντανό δόλωμα'||t==='Άλλο'; });
  return land&&e.d[0]<=30;
}
var BFT_RX=/thynnus|bluefin|ερυθρ\S* τον|ερυθροτον/;
function rank(D,x){
  var out=[], seen={}, P=B.prof(), tot=0;
  KB.forEach(function(e){ seen[e.n]=1; if(!kbFits(e,P)) return; out.push({e:e,o:D.by[e.n],name:e.n,common:e.c}); });
  /* m-fc-fish: ο ερυθρός τόνος δεν προτείνεται ποτέ (ερασιτέχνες: Κύπρος απελευθέρωση αμέσως, ΤΑΘΕ 8/2024· Ελλάδα μόνο επαγγελματίες με άδεια· Καν. ΕΕ 2023/2053) */
  Object.keys(D.by).forEach(function(k){ if(!seen[k]&&!BFT_RX.test(norm(k+' '+(D.by[k].name||'')))){ seen[k]=1; out.push({e:null,o:D.by[k],name:D.by[k].name,common:1}); } });
  out.forEach(function(c){ var n=c.o?c.o.n:0; c.L=lscore(D,c.e,c.o,x); c.s=(n+0.6*c.common)*Math.exp(clamp(c.L,-2,2)); tot+=c.s; });
  out.forEach(function(c){ c.p=tot?c.s/tot:0; });
  return out.sort(function(a,b){ return b.s-a.s; });
}
function tally(c){ var t={}, bt={}; if(c.o&&c.o.n>=3) c.o.bites.forEach(function(q){ if(q.tech){ var tq=window.techCanon?window.techCanon(q.tech):q.tech; t[tq]=(t[tq]||0)+1; } if(q.bait){ var qb=window.baitBase?window.baitBase(q.bait):q.bait; bt[qb]=(bt[qb]||0)+1; } /* nc262: δόλωμα χωρίς μορφή/κατάσταση */ }); return {t:t,b:bt}; }
function topKeys(m,k){ return Object.keys(m).sort(function(a,b){ return m[b]-m[a]; }).slice(0,k); }
var KTR={'Βυθού':'Bottom fishing','Ζωντανό δόλωμα':'Live bait','Τρόλινγκ':'Trolling','Άλλο':'Other','γαρίδα':'shrimp','ζωντανή γαρίδα':'live shrimp','ζωντανή σαρδέλα':'live sardine','ζωντανό καλαμάρι':'live squid','Ζωντανό ψαράκι':'live baitfish','ζωντανό ψαράκι':'live baitfish','καλαμάρι':'squid','σαρδέλα':'sardine','σκουλήκι':'worm','χταπόδι':'octopus','ψωμί':'bread'};
function kt(a){ return EN?a.map(function(x){ return KTR[x]||x; }):a; }
B.ktr=function(x){ return KTR[x]||x; }; /* sect-c: μετάφραση τεχνικής/δολώματος για την Τομή (μόνο κείμενο) */

/* συνθήκες μιας ώρας της πρόγνωσης για το μοντέλο */
function slot(d,q){ var wx=d.wx||{}; return {rise:d.rise,set:d.set,hr:q.hr,month:+d.date.slice(5,7)-1,moon:Math.floor(d.f*4+0.5)%4,mf:d.f,pt:q.ptrend,wc:windCls(q.wind),sst:wx.sst!=null?wx.sst:null,wind:q.wind,wave:q.wave,tide:q.tide||null}; }

/* τα πιο πιθανά είδη για μία ώρα, με τεχνική, δόλωμα, βάθος */
function suggest(D,x){
  var R=rank(D,x), top=R.slice(0,6), out=top.map(function(r){
    var e=r.e, tl=tally(r), tq=topKeys(tl.t,2), bq=topKeys(tl.b,2);
    var dv=r.o?r.o.bites.filter(function(q){ return q.depth!=null&&q.depth!==''; }).map(function(q){ return +q.depth; }):[];
    var depth=dv.length>=3?(window.AlkyonUnits&&AlkyonUnits.depth?AlkyonUnits.depth(Math.round(dv.reduce(function(a,b){ return a+b; },0)/dv.length)):Math.round(dv.reduce(function(a,b){ return a+b; },0)/dv.length)+' m'):(e&&e.d?(window.AlkyonUnits&&AlkyonUnits.depthRange?AlkyonUnits.depthRange(e.d[0],e.d[1]):e.d[0]+'–'+e.d[1]+' m'):'');
    return {key:r.name,name:e?sName(e):r.name,p:r.p,n:r.o?r.o.n:0,tech:kt(tq.length?tq:(e?e.t.slice(0,2):[])),bait:kt(bq.length?bq:(e?e.b.slice(0,2):[])),depth:depth,warn:e&&e.warn?(EN?e.warn[1]:e.warn[0]):''};
  });
  var tw={};
  R.slice(0,8).forEach(function(r){ var tl=tally(r), n=r.o?r.o.n:0, a=D.H>=2?n/(n+NEED_A):0, e=r.e, sum=0;
    Object.keys(tl.t).forEach(function(k){ sum+=tl.t[k]; });
    Object.keys(tl.t).forEach(function(k){ tw[k]=(tw[k]||0)+r.p*a*tl.t[k]/sum; });
    if(e) e.t.forEach(function(k,i){ tw[k]=(tw[k]||0)+r.p*(1-a)*[.5,.3,.2][i]; }); });
  var tk=Object.keys(tw).sort(function(a,b){ return tw[b]-tw[a]; }).slice(0,3), ts=0; tk.forEach(function(k){ ts+=tw[k]; });
  return {species:out,tech:tk.map(function(k){ return {name:kt([k])[0],p:ts?tw[k]/ts:0}; })};
}

/* για ένα είδος: καλύτερες ώρες της εβδομάδας, συνθήκες που δουλεύουν, βάθη, σημεία */
function species(D,key,fc){
  var e=KB.filter(function(k){ return k.n===key; })[0]||null, o=D.by[key]||null, res=[];
  if(fc&&fc.days) fc.days.forEach(function(d){
    var hrs=d.hours.filter(function(q){ return q.safe&&(d.date>fc.nowLocal.slice(0,10)||q.t>=fc.nowLocal.slice(0,13)+':00'); }).map(function(q){
      /* m-fc-fix3 A3: οι ώρες βγαίνουν από τον Δείκτη (AlkyonScore, q.score), όχι από δεύτερο μοντέλο· το προσωπικό μοντέλο μένει μόνο για τις «συνθήκες που σου δουλεύουν» */
      return {hr:q.hr,idx:q.score!=null?Math.round(q.score):clamp(Math.round(50+38*Math.tanh(0.9*lscore(D,e,o,slot(d,q)))),5,95)}; });
    if(!hrs.length) return; var best=Math.max.apply(null,hrs.map(function(q){ return q.idx; })), thr=best-6, g=[], cur=null;
    hrs.forEach(function(q){ if(q.idx>=thr){ if(cur&&cur.e===q.hr-1) cur.e=q.hr; else { cur={s:q.hr,e:q.hr}; g.push(cur); } } });
    /* το παράθυρο που ΠΕΡΙΕΧΕΙ την ώρα του καλύτερου βαθμού (το μεγαλύτερο τέτοιο): ο αριθμός της γραμμής ανήκει πάντα στις ώρες της (agent 22/12) */
    var has=function(w){ return hrs.some(function(q){ return q.idx===best&&q.hr>=w.s&&q.hr<=w.e; }); };
    /* σειρά προτίμησης: (1) το παράθυρο που πέφτει στο παράθυρο της ίδιας της Πρόγνωσης για τη μέρα (d.win), ώστε η κάρτα να λέει τις ίδιες ώρες με τη λωρίδα ημερών· (2) αυτό που περιέχει την ώρα του καλύτερου βαθμού· (3) το μεγαλύτερο */
    var fw=d.win&&typeof d.win.s==='number'&&typeof d.win.e==='number'?d.win:null, inF=function(w){ return fw&&w.s<=fw.e&&w.e>=fw.s?1:0; };
    var wn=g.slice().sort(function(a,b){ return (inF(b)-inF(a))||((has(b)?1:0)-(has(a)?1:0))||((b.e-b.s)-(a.e-a.s)); })[0];
    /* ο βαθμός της γραμμής ανήκει ΣΤΟ παράθυρο που δείχνει (ChatGPT 22/12, 5ος γύρος): ο καλύτερος ωριαίος μέσα του· αν είναι ακριβώς το παράθυρο της Πρόγνωσης, ο δικός της αριθμός (d.best), ώστε ίδιο είδος / τόπος / μέρα / παράθυρο = ίδιος Δείκτης παντού */
    var inW=wn?hrs.filter(function(q){ return q.hr>=wn.s&&q.hr<=wn.e; }):[], wb=inW.length?Math.max.apply(null,inW.map(function(q){ return q.idx; })):best, bq=inW.filter(function(q){ return q.idx===wb; })[0]||null;
    if(fw&&wn&&wn.s===fw.s&&wn.e===fw.e&&typeof d.best==='number') wb=Math.round(d.best);
    res.push({date:d.date,best:wb,win:wn,bh:bq?bq.hr:null,peak:best}); /* bh: η ώρα του καλύτερου βαθμού μέσα στο παράθυρο (το πάτημα της μέρας ανοίγει εκεί, ώστε ο αριθμός να είναι ο ίδιος με τη γραμμή) */
  });
  res.sort(function(a,b){ return b.best-a.best; });
  var works=[];
  if(o&&o.n>=4&&D.H>=2){ var F=D.model.factors, r0=o.n/D.H;
    var LB={block:function(i){ return (EN?PP.LIGHT_EN:PP.LIGHT_EL)[i]; },moon:function(i){ return [T('νέα σελήνη','new moon'),T('α΄ τέταρτο','first quarter'),T('πανσέληνος','full moon'),T('δ΄ τέταρτο','last quarter')][i]; },ptrend:function(i){ return [T('πίεση που πέφτει απότομα','pressure falling fast'),T('πίεση που πέφτει αργά','pressure falling slowly'),T('σταθερή πίεση','steady pressure'),T('πίεση που ανεβαίνει','rising pressure')][i]; },wind:function(i){ return [T('ήπιος άνεμος','light wind'),T('μέτριος άνεμος','moderate wind'),T('δυνατός άνεμος','strong wind')][i]; }};
    var G={block:function(q){ return q.ph; },moon:function(q){ return q.moon; },ptrend:function(q){ return q.pt; },wind:function(q){ return q.w; }};
    Object.keys(G).forEach(function(k){ var best=null; F[k].forEach(function(fx,i){ var cnt=0; o.bites.forEach(function(q){ cnt+=(k==='block'||k==='moon')?wOf(q,k==='block'?'ph':'moon',i):(G[k](q)===i?1:0); }); if(!fx.h||cnt<2) return; var m=((cnt+K*r0)/(fx.h+K))/r0; if(m>=1.25&&(!best||m>best.m)) best={i:i,m:m}; }); if(best) works.push(LB[k](best.i)); }); }
  var depth=null; if(o){ var dA=o.bites.map(function(q){ return q.depth!=null&&q.depth!==''?+q.depth:null; }).filter(function(v){ return v>0; }).sort(function(a,b){ return a-b; });
    if(dA.length>=3) depth={lo:dA[Math.floor((dA.length-1)*0.25)],hi:dA[Math.ceil((dA.length-1)*0.75)],md:dA[Math.floor((dA.length-1)/2)],n:dA.length}; }
  var cells={}; if(o) o.bites.forEach(function(q){ if(typeof q.lat!=='number'||typeof q.lon!=='number') return; var k=q.lat.toFixed(2)+','+q.lon.toFixed(2), z=cells[k]||(cells[k]={n:0,pcs:0,la:0,lo:0,kg:0}); z.n++; z.pcs+=q.pcs||1; z.la+=q.lat; z.lo+=q.lon; z.kg+=q.kg; });
  var spots=Object.keys(cells).map(function(k){ var z=cells[k]; return {n:z.n,pcs:z.pcs,lat:z.la/z.n,lon:z.lo/z.n,kg:z.kg}; }).sort(function(a,b){ return b.n-a.n; }).slice(0,3);
  return {e:e,n:o?o.n:0,pcs:o?o.pcs:0,name:e?sName(e):(o?o.name:key),days:res.slice(0,4),works:works,depth:depth,spots:spots,warn:e&&e.warn?(EN?e.warn[1]:e.warn[0]):''};
}
function speciesList(D){ var m={}; KB.forEach(function(e){ m[e.n]={v:e.n,t:sName(e)}; }); Object.keys(D.by).forEach(function(k){ if(!m[k]) m[k]={v:k,t:D.by[k].name}; });
  return Object.keys(m).map(function(k){ var o=m[k]; o.n=D.by[k]?D.by[k].n:0; return o; }).sort(function(a,b){ return (b.n-a.n)||a.t.localeCompare(b.t,EN?'en':'el'); }); }

/* m-fc-fish: το καλύτερο διάστημα ενός είδους μέσα σε μια μέρα (ώρες εντός ορίων, από fromHr): η συνεχόμενη σειρά γύρω από το μέγιστο,
   όσο το είδος μένει κοντά στο καλύτερό του (λόγος ≥ 0,8)· null αν δεν υπάρχει ώρα */
function spanFor(D,name,d,fromHr){ var e=KB.filter(function(k){ return k.n===name; })[0]||null, o=D.by[name]||null; if(!e&&!o) return null;
  var hs=(d.hours||[]).filter(function(q){ return q.safe!==false&&(fromHr==null||q.hr>=fromHr); }); if(!hs.length) return null;
  var L=hs.map(function(q){ return lscore(D,e,o,slot(d,q)); }), mi=0; L.forEach(function(v,i){ if(v>L[mi]) mi=i; });
  var thr=L[mi]+Math.log(0.8), a=mi, b=mi; while(a>0&&hs[a-1].hr===hs[a].hr-1&&L[a-1]>=thr) a--; while(b<hs.length-1&&hs[b+1].hr===hs[b].hr+1&&L[b+1]>=thr) b++;
  return {s:hs[a].hr,e:hs[b].hr}; }
B.adv={spanFor:spanFor,collect:collect,suggest:suggest,species:species,speciesList:speciesList,slot:slot,model:model,calib:calib,vsMoon:vsMoon,trips:trips,act:act,utcMin:utcMin,PTS:PTS};
})();

/* Alkyon · seastate-core.js (wave-one 1.14.283, Στάδιο Β, Dinos 14/12 19:01/21:57): η ΦΥΣΙΚΗ της κατάστασης θάλασσας, χωρίς DOM/χάρτη,
   κοινή για Χάρτη (seastate.js), Πρόγνωση, Έξοδο, ψάρια (B.waveAt) και tests. Αντίγραφο ΑΥΤΟΥΣΙΟ των συναρτήσεων του seastate.js (SPM 1984,
   έκθεση στο swell, πλακίδια cx_*), που πλέον τις παίρνει από εδώ. Νέο: spot(cl,inp) = η εκτίμηση του calc για ΕΝΑ σημείο με τις τιμές μιας ώρας
   (χωρίς το πλέγμα μοντέλων του χάρτη) και conservative(…) για τον έλεγχο ορίων. ΕΚΤΙΜΗΣΗ, όχι μέτρηση. */
(function(root){
'use strict';
if(root.AlkyonSeaCore) return; /* φορτώνεται και από τον Χάρτη (lazy): μία φορά, ένα κοινό TL */
var STEP=0.01, ALG='w2a'; /* m-wave-1a / m-coastwave-2: έκδοση αλγορίθμου κύματος (μπαίνει σε κάθε αποτέλεσμα του B.waveAt και στα ψάρια ως cond.walg) */
/* m-coast-num (26/12/2026): στο alkyonfishing.com η διεύθυνση γίνεται «/» ενώ το <base> μένει /v4/, άρα τα cx_* έδιναν 404 και η Πρόγνωση έμενε στο κύμα ανοιχτά.
   Κρατάμε από πού φορτώθηκε το ίδιο το αρχείο (όπως το knots.js)· το ALKYON_BASE του Χάρτη προηγείται, χωρίς document μένει ο παλιός κανόνας. */
var SRC=(function(){ try{ var s=root.document&&root.document.currentScript&&root.document.currentScript.src; return s&&/seastate-core\.js(\?.*)?$/.test(s)?s.replace(/seastate-core\.js(\?.*)?$/,''):null; }catch(e){ return null; } })();
function base(){ if(root.ALKYON_BASE!=null) return root.ALKYON_BASE; if(SRC!=null) return SRC; try{ return /\/v4\//.test(root.location.pathname)?'../':''; }catch(e){ return ''; } }
/* ---------- φυσική ---------- */
var g=9.81;
/* SPM 1984: fetch- και duration-limited· ρηχά νερά (εξ. 3-39) όταν το βάθος περιορίζει */
function hsWind(u10,fkm,durH,depth){
  if(!(u10>0.2)) return 0;
  var ua=0.71*Math.pow(u10,1.23), U2=ua*ua, F=fkm*1000;
  if(durH>0&&isFinite(durH)){ var t=durH*3600, Fd=(U2/g)*Math.pow((g*t/ua)/68.8,1.5); if(Fd<F) F=Fd; }
  var gF=g*F/U2, deep=Math.min(0.0016*Math.sqrt(gF),0.2433);
  if(depth>0&&isFinite(depth)){
    var A=Math.tanh(0.530*Math.pow(g*depth/U2,0.75));
    if(A<0.98){ var sh=0.283*A*Math.tanh(0.00565*Math.sqrt(gF)/A); return Math.min(sh,deep)*U2/g; }
  }
  return deep*U2/g;
}
/* SPM 1984 περίοδος κορυφής κύματος ανέμου (βαθιά: 3-34, ρηχά: 3-40), με το ίδιο ενεργό fetch/διάρκεια */
function tpWind(u10,fkm,durH,depth){
  if(!(u10>0.2)) return 0;
  var ua=0.71*Math.pow(u10,1.23), U2=ua*ua, F=fkm*1000;
  if(durH>0&&isFinite(durH)){ var t=durH*3600, Fd=(U2/g)*Math.pow((g*t/ua)/68.8,1.5); if(Fd<F) F=Fd; }
  var gF=g*F/U2, deep=Math.min(0.2857*Math.pow(gF,1/3),8.134);
  if(depth>0&&isFinite(depth)){ var B=Math.tanh(0.833*Math.pow(g*depth/U2,0.375)); if(B<0.98){ var sh=7.54*B*Math.tanh(0.0379*Math.pow(gF,1/3)/B); return Math.min(sh,deep)*ua/g; } }
  return deep*ua/g;
}
function swellOpen(fkm){ return Math.max(0,Math.min(1,(fkm-5)/55)); }
function clamp01(x){ return x<0?0:x>1?1:x; }
var LV=[
  {max:0.5, el:'Ήρεμη / λεία', en:'Calm / smooth', r:'< 0,5 m', ren:'< 0.5 m'},
  {max:1.25,el:'Ελαφρά κυματώδης', en:'Slight', r:'0,5–1,25 m', ren:'0.5–1.25 m'},
  {max:2.5, el:'Μέτρια', en:'Moderate', r:'1,25–2,5 m', ren:'1.25–2.5 m'},
  {max:1e9, el:'Ταραγμένη', en:'Rough', r:'≥ 2,5 m', ren:'≥ 2.5 m'}
];
var BOUNDS=[0.5,1.25,2.5];
var GS=[[0,[52,168,120]],[0.25,[52,168,120]],[0.875,[240,200,80]],[1.875,[238,136,62]],[3,[208,66,72]]];
function grad(h){
  if(root.ALKYON_WAVEGRAD) return root.ALKYON_WAVEGRAD(h); /* v31z525: η v4 χρησιμοποιεί την κλίμακα του Windy (γαλάζιο → μπλε → μωβ) */
  if(!(h>0)) return GS[0][1];
  for(var i=1;i<GS.length;i++){ if(h<=GS[i][0]){ var a=GS[i-1], b=GS[i], t=(h-a[0])/(b[0]-a[0]); return [a[1][0]+(b[1][0]-a[1][0])*t,a[1][1]+(b[1][1]-a[1][1])*t,a[1][2]+(b[1][2]-a[1][2])*t]; } }
  return GS[GS.length-1][1];
}
function levelOf(h){ for(var i=0;i<LV.length;i++) if(h<LV[i].max) return i; return LV.length-1; }
function adiff(a,b){ var d=Math.abs(a-b)%360; return d>180?360-d:d; }

/* ---------- πλακίδια ---------- */
var IDXJ=null, IDXP=null, TL={};
function pad(n,w){ var s=String(Math.abs(n)); while(s.length<w) s='0'+s; return s; }
/* m-wave-1a: με πρόσημο (Ν/S, E/W), ώστε το (−34,−32) να μη γίνεται N34E032. Τα σημερινά ονόματα (βόρειο/ανατολικό) μένουν ίδια. */
function tkey(la,lo){ return (la<0?'S':'N')+pad(la,2)+(lo<0?'W':'E')+pad(lo,3); }
function tileInView(k,b){ var la=(k.charAt(0)==='S'?-1:1)*parseInt(k.substr(1,2),10), lo=(k.charAt(3)==='W'?-1:1)*parseInt(k.substr(4),10); return la+1>b.getSouth()&&la<b.getNorth()&&lo+1>b.getWest()&&lo<b.getEast(); }
function loadIndex(){
  if(IDXP) return IDXP;
  IDXP=fetch(base()+'cx_index.json').then(function(r){ if(!r.ok) throw new Error('HTTP '+r.status); return r.json(); })
    .then(function(j){ IDXJ=(j&&Array.isArray(j.tiles))?j:{tiles:[]}; return IDXJ; })
    .catch(function(){ IDXP=null; IDXJ=null; return null; });
  return IDXP;
}
/* m-wave-1a #5 (review ChatGPT 0e63501): ενσωματωμένη λίστα των πλακιδίων (ίδια με το cx_index.json — το test m-wave-1a το ελέγχει).
   Πριν, όσο το cx_index.json δεν είχε φορτώσει (ή αν απέτυχε), το hasTile έδινε false και η ακτή κρινόταν σαν «χωρίς κάλυψη» (🟢 από το μοντέλο).
   Τώρα η κάλυψη είναι γνωστή και χωρίς δίκτυο. */
var MAN='N34E023,N34E024,N34E025,N34E026,N34E032,N34E033,N34E034,N35E023,N35E024,N35E025,N35E026,N35E027,N35E028,N35E032,N35E033,N35E034,N36E021,N36E022,N36E023,N36E024,N36E025,N36E026,N36E027,N36E028,N36E029,N37E020,N37E021,N37E022,N37E023,N37E024,N37E025,N37E026,N37E027,N37E028,N38E020,N38E021,N38E022,N38E023,N38E024,N38E025,N38E026,N38E027,N39E019,N39E020,N39E021,N39E022,N39E023,N39E024,N39E025,N39E026,N40E019,N40E022,N40E023,N40E024,N40E025,N40E026,N40E027,N40E028,N40E029,N41E019,N41E027,N41E028,N41E029'.split(',');
function hasTile(key){ return IDXJ?IDXJ.tiles.indexOf('cx_'+key)>=0:MAN.indexOf(key)>=0; }
/* κατάσταση πλακιδίου: 'none' (χωρίς κάλυψη) · 'loading' · 'ok' · 'error' (απέτυχε· ξαναδοκιμάζει μετά από 60″) */
function tileState(key){ if(!hasTile(key)) return 'none'; var o=TL[key]; return !o?'loading':o.st==='ok'?'ok':o.st==='loading'?'loading':'error'; }
function rle(s,n,cb){ var i=0,pos=0,on=0; while(i<s.length&&pos<n){ var v=0,sh=0,b; do{ b=s.charCodeAt(i++); v|=(b&127)<<sh; sh+=7; }while(b&128&&i<s.length); if(on) cb(pos,Math.min(n,pos+v)); pos+=v; on^=1; } return pos===n; }
function bytes(b64){ var s=atob(b64), a=new Uint8Array(s.length); for(var i=0;i<s.length;i++) a[i]=s.charCodeAt(i); return a; }
function decodeTile(j){
  try{
    var n=j.w*j.h, idx=new Int32Array(n).fill(-1), k=0;
    if(!rle(atob(j.cells),n,function(a,b){ for(var q=a;q<b;q++) idx[q]=k++; })||k!==j.n) return null;
    var f=bytes(j.f); if(f.length!==k*16) return null;
    var d=j.d?bytes(j.d):null, z=j.z?bytes(j.z):null;
    var rings=[], rocks=[]; /* m-coast-rocks: rocks = βραχάκια, σχεδόν όλα κάτω από ~200 m², ΧΩΡΙΣΤΑ από το land: το διαβάζει μόνο το v4/landpt.js, κύμα και σχέδιο χάρτη δεν αλλάζουν (η διαδρομή τα έχει ήδη από τα coast/) */
    function dec(fl,to){
      var m=fl.length>>1, xy=new Float64Array(fl.length), x=0, y=0, mnx=1e9, mny=1e9, mxx=-1e9, mxy=-1e9;
      for(var i=0;i<m;i++){ x+=fl[2*i]; y+=fl[2*i+1]; var lo=x/1e5, la=y/1e5; xy[2*i]=lo; xy[2*i+1]=la; if(lo<mnx) mnx=lo; if(lo>mxx) mxx=lo; if(la<mny) mny=la; if(la>mxy) mxy=la; }
      to.push({xy:xy,b:[mnx,mny,mxx,mxy]});
    }
    (j.land||[]).forEach(function(fl){ dec(fl,rings); }); (j.rocks||[]).forEach(function(fl){ dec(fl,rocks); });
    return {lat1:j.lat1,lon0:j.lon0,w:j.w,h:j.h,idx:idx,f:f,d:d,z:z,rings:rings,rocks:rocks,hasLand:Array.isArray(j.land)};
  }catch(e){ return null; }
}
function loadTile(key){
  var o=TL[key]; if(o) return o.p;
  o={st:'loading'}; TL[key]=o;
  o.p=fetch(base()+'cx_'+key+'.json').then(function(r){ if(!r.ok) throw new Error('HTTP '+r.status); return r.json(); })
    .then(function(j){ o.t=decodeTile(j); o.st=o.t?'ok':'bad'; })
    .catch(function(){ o.st='bad'; setTimeout(function(){ if(TL[key]===o) delete TL[key]; },60000); });
  return o.p;
}
function tileAt(lat,lon){ var o=TL[tkey(Math.floor(lat),Math.floor(lon))]; return o&&o.st==='ok'?o.t:null; }
/* κελί: {t,k} */
function cellAt(lat,lon){
  var t=tileAt(lat,lon); if(!t) return null;
  var c=Math.floor((lon-t.lon0)/STEP), r=Math.floor((t.lat1-lat)/STEP);
  if(r===t.h&&Math.abs(t.lat1-t.h*STEP-lat)<1e-9) r=t.h-1; /* m-wave-1a: ακριβώς ακέραιο πλάτος = κάτω σειρά του πλακιδίου (πριν r=100 → null) */
  if(c<0||r<0||c>=t.w||r>=t.h) return null;
  var k=t.idx[r*t.w+c]; return k<0?null:{t:t,k:k};
}
function qkm(q){ return q<=200?q*0.25:50+(q-200)*3; }
function fetchKm(cl,dir){
  var x=((dir%360)+360)%360/22.5, i0=Math.floor(x)%16, i1=(i0+1)%16, t=x-Math.floor(x), F=cl.t.f, k=cl.k*16;
  return qkm(F[k+i0])*(1-t)+qkm(F[k+i1])*t;
}
/* v31z384 · Κύμα που «στρίβει» γύρω από ακρωτήρια (περίθλαση) και προς την ακτή στα ρηχά (διάθλαση), κατά προσέγγιση:
   αντί για μία μόνο κατεύθυνση, το κύμα έρχεται σε μια βεντάλια γύρω από την κύρια κατεύθυνση (κατανομή cos^2s).
   Πίσω από ακρωτήριο φτάνει μέρος της ενέργειας από τις γειτονικές κατευθύνσεις που είναι ανοιχτές.
   Στα ρηχά (βάθος < μισό μήκος κύματος) η βεντάλια ανοίγει, γιατί το κύμα στρέφεται προς την ακτή.
   Ύψος = ύψος ανοιχτά × √(μέση ενέργεια που περνά). Ενδεικτικό, όχι φασματικό μοντέλο (SWAN κ.λπ.). */
/* m-coastwave-2: τα βάρη cos^n της βεντάλιας υπολογίζονται μία φορά (ίδια νούμερα, ο χάρτης καλεί τη συνάρτηση χιλιάδες φορές) */
function fan(span,pw){ var o=[]; for(var d=-span;d<=span;d+=10){ var c=Math.cos(d*Math.PI/180); if(c>0) o.push([d,Math.pow(c,pw)]); } return o; }
/* v31z387: πιο φαρδιά βεντάλια (±60°, ρηχά ±80°): σε κόλπους πίσω από ακρωτήρια έδειχνε λιγότερο κύμα απ' όσο βλέπει κανείς */
var FAN_DEEP=fan(60,2), FAN_SHAL=fan(80,1);
function swellExpo(cl,dir,depth,per){
  var L0=1.56*Math.pow(per>0?per:7,2), shallow=isFinite(depth)&&depth<L0/2, W=shallow?FAN_SHAL:FAN_DEEP, sw=0, se=0;
  for(var i=0;i<W.length;i++){ var w=W[i][1], o=swellOpen(fetchKm(cl,dir+W[i][0])); sw+=w; se+=w*o*o; }
  return sw?Math.sqrt(se/sw):swellOpen(fetchKm(cl,dir));
}
/* ενεργό fetch για κύμα ανέμου (μέθοδος SPM: μέσος όρος ±45° με βάρος cos²), ώστε στενά ανοίγματα να μη μετρούν σαν ανοιχτή θάλασσα */
function fetchEff(cl,dir){ var sw=0, sf=0; for(var d=-45;d<=45;d+=15){ var c=Math.cos(d*Math.PI/180), w=c*c; sw+=w; sf+=w*fetchKm(cl,dir+d); } return sf/sw; }
function distKm(cl){ return cl.t.d?cl.t.d[cl.k]*0.05:5; }
function depthM(cl){ if(!cl.t.z) return Infinity; var z=cl.t.z[cl.k]; return (z>0&&z<255)?z:Infinity; }


/* ---- ένα σημείο, μία ώρα (ίδιος τύπος με το calc του χάρτη, με τα μοντέλα του σημείου αντί για το πλέγμα) ----
   inp = {windKn, windDir, dur(h), open (κύμα μοντέλου ανοιχτά), swH, swDir, swPer}
   → {spot, lo, hi, spotRaw, loRaw, hiRaw, breaking, depthQ, windSea, swellEff, wModel, distKm, depth, fetchKm, capped}
   m-wave-1a: (1) swell με ύψος χωρίς διεύθυνση = πλήρως εκτεθειμένο (πριν έπαιρνε τη διεύθυνση του ανέμου, που μπορούσε να «επινοήσει» προστασία)·
   (2) κρατιούνται και οι τιμές ΠΡΙΝ από το όριο θραύσης 0,55·βάθος (spotRaw/loRaw/hiRaw), για το conservative()·
   (3) breaking = η τιμή χωρίς όριο ξεπερνά το όριο θραύσης (πιθανή θραύση)· depthQ = ποιότητα βάθους ('unknown' / 'shallow' < 5 m / 'emodnet'). */
/* m-coastwave-2 (Dinos 25/12/2026 18:09, brief alkyon-m-coastwave-2-brief-2026-12-25): το κύμα ΤΟΥ ΜΟΝΤΕΛΟΥ στο σημείο, για το κατώτατο όριο του «own».
   Γιατί: το κύμα ανέμου που φτιάχνουμε από τον άνεμο ενός σημείου βγήκε χαμηλό απέναντι σε κυματογράφο (Αγία Νάπα 2025: 1,01 m έναντι 0,38),
   επειδή ο άνεμος έρχεται συνήθως από κελί στεριάς. Εδώ κάθε μέρος του μοντέλου (κύμα ανέμου, swell, ό,τι λείπει ως το σύνολο) κόβεται με τη ΔΙΚΗ
   του έκθεση. Ό,τι λείπει (π.χ. δεύτερο swell) παίρνει τη μέση διεύθυνση κύματος. ΔΕΝ προστίθεται στο δικό μας: παίρνουμε το μεγαλύτερο.
   Λείπει έστω ένα πεδίο → null = ακριβώς όπως πριν. inp: open, per, wvDir, wwH, wwDir, wwPer, swH, swDir, swPer. */
function fin(v){ return typeof v==='number'&&isFinite(v); }
/* διακόπτης από απόσταση «coastw2» (v4/flags.js, Dinos 25/12/2026 20:02): κλειστός = ακριβώς ο παλιός υπολογισμός, και η έκδοση γράφεται 'w1a' */
function w2on(){ try{ return !(root.AK&&root.AK.flag&&!root.AK.flag('coastw2')); }catch(e){ return true; } }
/* Ο ίδιος τύπος σε δύο βήματα, για τον Χάρτη (χιλιάδες κελιά με τους ίδιους λίγους κόμβους): nearPlan = ό,τι εξαρτάται μόνο από τον κόμβο και την ώρα
   (κατευθύνσεις της βεντάλιας), nearAt = ό,τι εξαρτάται από το κελί. Η έκθεση είναι ίδια με το swellExpo (test). */
function fanPlan(W,dir){ var n=W.length, o={n:n,a:new Uint8Array(n),b:new Uint8Array(n),t:new Float64Array(n),w:new Float64Array(n),s:0};
  for(var i=0;i<n;i++){ var x=(((dir+W[i][0])%360)+360)%360/22.5, f=Math.floor(x); o.a[i]=f%16; o.b[i]=(f+1)%16; o.t[i]=x-f; o.w[i]=W[i][1]; o.s+=W[i][1]; } return o; }
function expoPlan(h,dir,per){ return {h:h,dir:dir,lim:1.56*Math.pow(per>0?per:7,2)/2,D:null,S:null}; }
function expoAt(q,dep,e){ if(e.dir==null) return 1; var sh=isFinite(dep)&&dep<e.lim, p=sh?(e.S||(e.S=fanPlan(FAN_SHAL,e.dir))):(e.D||(e.D=fanPlan(FAN_DEEP,e.dir))), se=0;
  for(var i=0;i<p.n;i++){ var t=p.t[i], o=(q[p.a[i]]*(1-t)+q[p.b[i]]*t-5)/55; if(o>0) se+=p.w[i]*(o>=1?1:o*o); } return Math.sqrt(se/p.s); }
function openRow(cl,q){ q=q||new Float64Array(16); var F=cl.t.f, k=cl.k*16; for(var i=0;i<16;i++) q[i]=qkm(F[k+i]); return q; }
function nearPlan(inp){
  if(!fin(inp.open)||!(inp.open>=0)||!fin(inp.wvDir)||!fin(inp.wwH)||!(inp.wwH>=0)||!fin(inp.swH)||(inp.wwH>0&&!fin(inp.wwDir))) return null;
  var e=[], rest=Math.sqrt(Math.max(0,inp.open*inp.open-inp.wwH*inp.wwH-inp.swH*inp.swH));
  if(inp.wwH>0) e.push(expoPlan(inp.wwH,inp.wwDir,inp.wwPer>0?inp.wwPer:4));
  if(inp.swH>0) e.push(expoPlan(inp.swH,fin(inp.swDir)?inp.swDir:null,inp.swPer||0));
  if(rest>0) e.push(expoPlan(rest,inp.wvDir,inp.per||0));
  return {e:e,cap:Math.max(inp.open,inp.swH)}; }
function nearAt(q,dep,pl){ var s=0; for(var i=0;i<pl.e.length;i++){ var v=pl.e[i].h*expoAt(q,dep,pl.e[i]); s+=v*v; } return Math.min(Math.sqrt(s),pl.cap); }
function modelNear(cl,inp){ if(!w2on()) return null; var pl=nearPlan(inp); return pl?nearAt(openRow(cl),depthM(cl),pl):null; }
function spot(cl,inp){
  var dir=inp.windDir!=null?inp.windDir:270, F=fetchKm(cl,dir), dist=distKm(cl), dep=depthM(cl), dur=inp.dur>0?inp.dur:Infinity;
  var swE=0; if(inp.swH>0) swE=inp.swH*(inp.swDir!=null?swellExpo(cl,inp.swDir,dep,inp.swPer||0):1);
  var u=(inp.windKn||0)*0.514444, ws=hsWind(u,fetchEff(cl,dir),dur,dep), own=Math.sqrt(ws*ws+swE*swE);
  var wsLo=hsWind(u*0.85,fetchEff(cl,dir),dur,dep), wsHi=hsWind(u*1.15,fetchEff(cl,dir),dur,dep), oLo=Math.sqrt(wsLo*wsLo+swE*swE), oHi=Math.sqrt(wsHi*wsHi+swE*swE);
  var near=modelNear(cl,inp), own0=own; if(near!=null){ own=Math.max(own,near); oHi=Math.max(oHi,near); } /* m-coastwave-2: ποτέ κάτω από πριν· το lo μένει (οι δύο εκτιμήσεις διαφέρουν → φαρδύτερο εύρος) */
  var w=inp.open!=null?clamp01((dist-2)/6)*clamp01((F-10)/40):0, m=inp.open!=null?inp.open:own;
  var hcR=w*m+(1-w)*own, loR=w*m+(1-w)*oLo, hiR=w*m+(1-w)*oHi, cap=isFinite(dep)?0.55*dep:Infinity;
  var hc=Math.min(hcR,cap), lo=Math.min(loR,cap), hi=Math.min(hiR,cap);
  return {spot:hc,lo:lo,hi:hi,spotRaw:hcR,loRaw:loR,hiRaw:hiR,breaking:hiR>cap+1e-6,depthQ:!isFinite(dep)?'unknown':dep<5?'shallow':'emodnet',
    windSea:ws,swellEff:swE,near:near,byModel:near!=null&&near>own0,wModel:w,distKm:dist,depth:dep,fetchKm:F,capped:hc>=cap-1e-6};
}
/* συντηρητική τιμή σημείου για τα όρια (εγκρίθηκε 19:16): το hi· το swell δεν πέφτει κάτω από 0,5 × το swell ανοιχτά·
   έως 3 km από άκρο ακρωτηρίου, με swell προς την προστατευμένη πλευρά, κρίνει η τιμή ανοιχτά (διάθλαση, πιθανή υποτίμηση ×2–2,5).
   m-wave-1a (κοινό σχέδιο Claude + ChatGPT): ξεκινά από το hiRaw και ΔΕΝ κόβεται από το βάθος. Πριν, το τελικό min(·, 0,55·βάθος)
   ακύρωνε και το ελάχιστο 50% swell και τον κανόνα ακρωτηρίου (π.χ. βάθος 1 m: 0,55 m αντί για 2 m ανοιχτά). Το κύμα που σπάει δεν είναι ασφαλέστερο. */
function conservative(cl,inp,r){ r=r||spot(cl,inp); var v=r.hiRaw!=null?r.hiRaw:r.hi;
  if(inp.swH>0){ var floor=0.5*inp.swH; if(Math.sqrt(r.windSea*r.windSea+floor*floor)>v) v=Math.sqrt(r.windSea*r.windSea+floor*floor);
    if((inp.swDir==null||capeNear(cl,inp.swDir))&&inp.open!=null) v=Math.max(v,inp.open); } /* m-wave-1a: άγνωστη διεύθυνση swell → όπως ακρωτήριο (ανοιχτά) */
  return v; }
/* «κοντά σε ακρωτήριο»: κοντά στην ακτή (≤ 3 km), το swell κλείνεται, αλλά ±40° από την κατεύθυνσή του η θάλασσα είναι ανοιχτή (κάμψη γύρω από άκρη) */
function capeNear(cl,dir){ if(dir==null||distKm(cl)>3) return false; var f0=fetchKm(cl,dir); if(f0>=30) return false; return fetchKm(cl,dir-40)>=60||fetchKm(cl,dir+40)>=60; }
/* τα πλακίδια υπάρχουν μόνο για Κύπρο/Ελλάδα: φόρτωσε (αν χρειάζεται) και δώσε το κελί */
function cellLoad(lat,lon){ return loadIndex().then(function(){ var k=tkey(Math.floor(lat),Math.floor(lon)); if(!hasTile(k)) return null; /* m-wave-1a #5: αν απέτυχε το index, κρίνει η ενσωματωμένη λίστα */ return loadTile(k).then(function(){ return cellAt(lat,lon); }); }); }

/* m-coastwave-2: το κοντινότερο κελί θάλασσας ως ~2 km (για μέρη που η θέση τους είναι στη στεριά: χωριά, λιμάνια), από φορτωμένα πλακίδια */
function nearCell(lat,lon,km){ var c=cellAt(lat,lon); if(c) return c; var R=km||2, kx=111.2*Math.cos(lat*Math.PI/180), best=null, bd=R, n=Math.ceil(R/(STEP*Math.min(111.2,kx)));
  for(var y=-n;y<=n;y++) for(var x=-n;x<=n;x++){ var a=lat+y*STEP, o=lon+x*STEP, d=Math.sqrt(Math.pow(y*STEP*111.2,2)+Math.pow(x*STEP*kx,2)); if(d<bd){ var q=cellAt(a,o); if(q){ bd=d; best=q; } } }
  return best; }
root.AlkyonSeaCore={STEP:STEP,get ALG(){ return w2on()?ALG:'w1a'; },TL:TL,hsWind:hsWind,tpWind:tpWind,modelNear:modelNear,nearPlan:nearPlan,nearAt:nearAt,openRow:openRow,nearCell:nearCell,swellOpen:swellOpen,clamp01:clamp01,LV:LV,BOUNDS:BOUNDS,GS:GS,grad:grad,levelOf:levelOf,adiff:adiff,
  pad:pad,tkey:tkey,loadIndex:loadIndex,hasTile:hasTile,tileState:tileState,MAN:MAN,rle:rle,bytes:bytes,decodeTile:decodeTile,loadTile:loadTile,tileAt:tileAt,cellAt:cellAt,qkm:qkm,fetchKm:fetchKm,
  swellExpo:swellExpo,fetchEff:fetchEff,distKm:distKm,depthM:depthM,spot:spot,conservative:conservative,capeNear:capeNear,cellLoad:cellLoad};
})(typeof window!=='undefined'?window:globalThis);

/* Alkyon 4 · sect-aim 1.14.236 (Dinos 9/12 22:24–23:11 «Κάν' τα όλα», σχέδιο v2 με τη διάταξη που πρότεινε το ChatGPT):
   η Τομή βυθού γίνεται «οθόνη απόφασης»: πού να ρίξω, τι να βάλω, είναι ασφαλές.
   - Στόχοι (ως 3 είδη) από την ενεργή έξοδο ή από την τελευταία επιλογή· αλλάζουν μόνο την Τομή.
   - «Ρίξε εδώ»: για κάθε κατεύθυνση ανά 5° υπολογίζεται πού πέφτει το δόλωμα με τον άνεμο (μοντέλο βολής castsim) και
     βαθμολογείται: όχι στεριά / απαγόρευση, βάθος μέσα στη ζώνη των στόχων, αλλαγή βυθού, άνεμος από πίσω, λίγη παράσυρση από το ρεύμα
     πάνω σε βράχια, λίγα βράχια στο μάζεμα. Ενδεικτικό: άνεμος από πρόγνωση, ρεύμα από μοντέλο ~4 km.
   - Στον χάρτη (β, 10/12, «πολύ γεμάτος» → ChatGPT): πράσινη διαδρομή της βολής σου ως την κουκίδα «Πέφτει εδώ», ΕΝΑ πλαίσιο άνεμος | ρεύμα,
     παράσυρση μόνο στον μεγάλο χάρτη. Η θέση σου σέρνεται (section.js). Φύλλο: v2 · ⇩/⇧ · «Κρύψε» · οριζόντια δίπλα-δίπλα (section.js / map.css).
   - «Βάλε»: τεχνητό ανά στόχο (καλαμαριέρα: νούμερο από βάθος + ρεύμα, χρώμα από φως = συνήθης πρακτική· σουπιά χωριστά· λαβράκι: minnow)
     + αν το εύρος βάρους του καλαμιού δεν ταιριάζει.
   - Βράχος: κύμα κατά μέτωπο → προσοχή / κίνδυνος (εκτίμηση από πρόγνωση ανοιχτά, ποτέ «ασφαλές» με βεβαιότητα).
   - Καλύτερη ώρα, μάζεμα πάνω από βράχια, κοιλιά πετονιάς σε πλάγιο άνεμο, «ίσως καλύτερα πιο πέρα» (έλεγξε πρόσβαση και ασφάλεια).
   - Πυξίδα: δόνηση όταν το κινητό δείχνει την προτεινόμενη κατεύθυνση.
   Δεν αγγίζει Δείκτη / AlkyonScore / Καλύτερα σημεία. Τίποτα δεν στέλνεται πουθενά. */
(function(){
'use strict';
var B=window.AK, h=B.h, T=B.T, EN=B.EN, ls=B.ls;
var KTG='alkyon-sect-tg', D2R=Math.PI/180;
var S=null, plan=null, pkey='', ml=null, pills=null, buzz=false, redraw=false;
function SEC(){ return B.section; } function H(){ return B.section&&B.section._h; }
function num(v,d){ return B.num?B.num(v,d==null?1:d):(Math.round(v*10)/10).toString(); }
/* ---------- στόχοι ---------- */
function grpOf(n){ n=String(n||'').toLowerCase(); if(/σουπιοκαλ|bigfin|sepioteuthis/.test(n)) return 'squid'; if(/σουπι|cuttle|sepia/.test(n)) return 'cuttle'; if(/καλαμ|squid|loligo|θράψαλ|θραψαλ|illex|todarodes/.test(n)) return 'squid';
  if(/χταπ|octop|μοσχι/.test(n)) return 'octo'; if(/λαβρ|λαυρ|seabass|sea bass|labrax/.test(n)) return 'bass'; return 'fish'; }
function fromTrip(){ try{ var s=B.trip&&B.trip.state&&B.trip.state(); if(s&&s.active&&s.targets&&s.targets.length) return s.targets.map(function(x){ return x.name; }).filter(Boolean).slice(0,3); }catch(e){} return null; }
function shortN(n){ var g=null; try{ g=window.spName?window.spName(n):null; }catch(e){} if(g&&g!==n) return String(g).split(' / ')[0];   /* sect-ux3 Β: «Καλαμάρι» στα ελληνικά (ήταν «Squid») */
  return String(n||'').replace(/^(European|Common|Atlantic|Mediterranean)\s+/i,''); }
function tgs(){ return (S&&S.tg)||[]; }
function setTg(a){ if(!S) return; S.tg=a.slice(0,3); ls.set(KTG,S.tg); bandFromTg(); pkey=''; SEC()._info(); SEC()._req(); SEC()._draw(); }
function bandFromTg(){ if(!S) return; var t=tgs()[0]; if(!t){ return; } var R=B.habRange?B.habRange([t]):null; if(R&&R.b>R.a) S.band={a:R.a,b:R.b,sp:t}; }
function bandsOf(){ var out=[]; tgs().forEach(function(n){ var R=B.habRange?B.habRange([n]):null; if(R&&R.b>R.a) out.push({n:n,a:R.a,b:R.b}); }); return out; }
/* ---------- βάθος / βυθός σε σημείο ---------- */
/* βάθος για εμφάνιση· όταν οι πηγές διαφωνούν: «≈1–3,8 m» */
function zTxt(e){ if(e&&e.dis){ var a=num(e.dis[0],0), b=num(e.dis[1],0); return a===b?a+' m':a+'–'+b+' m'; } return num(e.z)+' m'; }   /* sect-p1 P1-6 (όλοι οι testers): όταν οι πηγές διαφωνούν, μόνο το εύρος «3–9 m» (όχι «≈9 m (3–9)»)· ίδια μορφή σε κάρτα, χάρτη, γράφημα και «Καλύτερα» */   /* sect-ux3 Β: πιθανότερη τιμή + εύρος όταν οι πηγές διαφωνούν */
function aimDeg(e){ return e&&e.x>0?Math.atan2(e.y||0,e.x)*180/Math.PI:0; }   /* >0: ο άνεμος/ρεύμα το πάει δεξιά → σημάδεψε αριστερά */
function viaTxt(e){ return e.bad==='ban'?T('Η βολή περνά από απαγορευμένη ζώνη','The cast crosses a closed area'):T('Η βολή περνά από στεριά','The cast crosses land')   /* Dinos 23/12 17:19: το κείμενο του brief */; }
function aimTxt(e){ var a=aimDeg(e); return Math.abs(a)>=3?T('Σημάδεψε ','Aim ')+Math.round(Math.abs(a))+'° '+(a>0?T('αριστερά','left'):T('δεξιά','right')):null; }
function depthAt(la,lo){ var X=H(); if(!S||!X) return null; var o=X.depthPt?X.depthPt(la,lo):null; return o?o.z:null; }
/* sect-ux3 Α: βάθος πτώσης = ΤΟ ΙΔΙΟ με το γράφημα όταν η πτώση είναι πάνω στη γραμμή που βλέπεις (πλάγια < 10 m)· αλλιώς ίδιος κανόνας πηγής */
function landDepth(b,x,y,la,lo,useP){ var X=H(); if(!S||!X) return null; var o=X.depthPt?X.depthPt(la,lo):null; if(!o) return null;
  if(useP&&Math.abs(((b-S.brg+540)%360)-180)<0.5&&X.profAt){   /* review: μόνο για τη ΔΙΚΗ σου γραμμή (όχι στην αναζήτηση/κοντινά σημεία) */ var pz=X.profAt(x); if(pz!=null&&o.z>0){ pz=Math.max(0.2,pz); return {z:pz,dis:o.dis?[Math.min(o.dis[0],pz),Math.max(o.dis[1],pz)]:null}; } }   /* fix-1211: «≈5 m (6–7)» → το εύρος περιέχει πάντα την τιμή */
  return o; }
/* sect-fix P0-3: ακτή OSM (νησάκι/κάβος) ανάμεσα σε σένα και στο σημείο πτώσης· οι πρώτες 25 m = η ακτή μπροστά σου */
function osmBlock(b,x){ var X=H(); if(!S||!S.osm||!S.osm.length||(S.grid&&S.grid.dls)) return false; var xs=[], k=Math.cos(S.lat*Math.PI/180), q=X.fwd(S.lat,S.lon,b,x), ax=0, ay=0, bx=(q[1]-S.lon)*k*111320, by=(q[0]-S.lat)*111320, L=Math.hypot(bx,by)||1;
  for(var i=0;i<S.osm.length;i++){ var w=S.osm[i]; for(var j=1;j<w.length;j++){ var cx=(w[j-1][1]-S.lon)*k*111320, cy=(w[j-1][0]-S.lat)*111320, dx=(w[j][1]-S.lon)*k*111320, dy=(w[j][0]-S.lat)*111320, den=(bx-ax)*(dy-cy)-(by-ay)*(dx-cx); if(!den) continue;
    var t=((cx-ax)*(dy-cy)-(cy-ay)*(dx-cx))/den, u=((cx-ax)*(by-ay)-(cy-ay)*(bx-ax))/den; if(t>0&&t<1&&u>=0&&u<=1&&t*L>5) xs.push(t*L); } } /* η ακτή κάτω από τα πόδια σου (≤ 5 m) δεν μετρά */ return xs.length>=2||(xs.length===1&&xs[0]>25); } /* 2 τομές = νησάκι/κάβος· 1 τομή μακριά = στεριά απέναντι */
/* m-sect-land (23/12/2026): στεριά ή ζώνη απαγόρευσης ΑΝΑΜΕΣΑ σε σένα και στην πτώση, όχι μόνο στο σημείο πτώσης (στην Κύπρο με ΤΚΧ το osmBlock δεν τρέχει καθόλου).
   Στεριά = 2 συνεχόμενα δείγματα ανά 5 m (≥ 10 m) με βάθος ≤ 0,4 m ΑΦΟΥ η γραμμή έχει βρει νερό (η ακτή κάτω από τα πόδια σου δεν μετρά)· χωρίς δεδομένα = άγνωστο, δεν μετρά.
   Ζώνες ανά 10 m, μόνο όταν υπάρχει ζώνη σε απόσταση βολής (ctx.zNear, ένας έλεγχος ανά υπολογισμό) και όχι στην αναζήτηση κοντινού σημείου (ctx.noZ: το B.zoneCheck είναι ακριβό). Η καμπύλη από πλάγιο άνεμο ΔΕΝ ελέγχεται. */
function pathBad(b,x,ctx,fine){ var X=H(), wet=false, dry=0, d, q, z, need=S.grid&&S.grid.dls?5:2, zs=fine?10:20;   /* έλεγχος 23/12: στη μάσκα ΤΚΧ (κελιά 46 m) θέλει 25 m στεριάς, αλλιώς κόβει βολές παράλληλες στην ακτή· ζώνες ανά 20 m στην πρόταση, ανά 10 m στη δική σου γραμμή. Στενός μόλος (< 10 m, ή < 25 m με ΤΚΧ) ΔΕΝ πιάνεται. Η κάρτα μπορεί να διαφωνεί με το γράφημα σε ρηχά ≤ 0,4 m. */
  for(d=5;d<x-2;d+=5){ q=X.fwd(S.lat,S.lon,b,d); z=depthAt(q[0],q[1]); if(z==null){ if(!fine) return 'unk'; dry=0; continue; }   /* ChatGPT 23/12: άγνωστο κομμάτι δεν μπλοκάρει τη δική σου γραμμή, αλλά τέτοια διόπτευση δεν προτείνεται ως «Ρίξε εδώ» */ if(z>0.4){ wet=true; dry=0; } else if(wet&&++dry>=need) return 'land'; }
  if(ctx&&ctx.zNear&&!ctx.noZ) for(d=10;d<x-2;d+=zs){ q=X.fwd(S.lat,S.lon,b,d); if(banned(q[0],q[1])) return 'ban'; }
  return null; }
function zoneNear(){ if(!B.zoneCheck||!S||!S.zReady) return false; try{ var r=B.zoneCheck(S.lat,S.lon); return !!(r&&(r.inside||r.d<=(S.L||300)+60)); }catch(e){ return false; } }
function kindAt(la,lo){ var X=H(); return S&&S.hab&&X?X.habAt(S.hab,la,lo):null; }
function banned(la,lo){ if(!B.zoneCheck||!S||!S.zReady) return false; try{ var r=B.zoneCheck(la,lo); return !!(r&&r.inside&&(!r.rule||r.rule.k==='ban')); }catch(e){ return false; } }
/* ---------- δόλωμα ανά στόχο ---------- */
var KIND={squid:{k:'egi',w:20,d:45},cuttle:{k:'egi',w:20,d:40},octo:{k:'octo',w:40,d:35},bass:{k:'minnow',w:20,d:55},fish:{k:'sinker',w:40,d:70}};
function lureOf(){ var g=grpOf(tgs()[0]); return KIND[g]||KIND.fish; }
/* ---------- πρόταση ---------- */
function castFn(lu){ var C=window.AlkyonCast, X=H(); if(!C||!X) return null; var set=X.curSet(), cal=set&&set.cal, v0;
  if(cal) v0=C.v0For(cal,lu.w,cal.k||'sinker'); else v0=C.v0From({d:Math.min(lu.d,S.L*0.9),w:lu.w},lu.k);
  return {cal:!!cal,f:function(b,wd){ return C.fly(lu.w,lu.k,v0,wd?C.windRel(wd.kn,wd.dir,b):null); }}; }
function evalB(b,ctx,useP){ var X=H(), r=ctx.cast.f(b,ctx.wd), x=Math.min(S.L,r.x), y=r.y; if(!(x>=8)) return null;
  var p0=X.fwd(S.lat,S.lon,b,x), lp=p0,   /* fix-1211: και η πρόταση = πτώση πάνω στη δική της γραμμή (ίδιο με μετά το «Γύρνα») */   /* review sect-ux3 Β: για τη δική σου γραμμή σημαδεύεις διορθωμένα («Σημάδεψε N°») ώστε να πέσει πάνω στη γραμμή */ lo0=landDepth(b,x,y,lp[0],lp[1],useP), z=lo0?lo0.z:null, dis=lo0&&lo0.dis;
  if(z==null||z<=0.4||osmBlock(b,x)) return {b:b,x:x,y:y,ll:lp,bad:'land'}; /* sect-fix P0-3: και στεριά του OSM ανάμεσα */ if(banned(lp[0],lp[1])) return {b:b,x:x,y:y,ll:lp,bad:'ban'};
  var via=pathBad(b,x,ctx,useP); if(via) return {b:b,x:x,y:y,ll:lp,bad:via,via:1};   /* m-sect-land */
  var sc=0, why=[], kd=kindAt(lp[0],lp[1]);
  var inB=ctx.bands.some(function(q){ return z>=q.a&&z<=q.b; }); if(ctx.bands.length){ if(inB){ sc+=3; } else { var dd=Math.min.apply(null,ctx.bands.map(function(q){ return z<q.a?q.a-z:z-q.b; })); sc-=Math.min(3,dd/4); } }
  var pa=X.fwd(S.lat,S.lon,b,Math.max(0,x-12)), pb=X.fwd(S.lat,S.lon,b,Math.min(S.L,x+12)), ka=kindAt(pa[0],pa[1]), kb=kindAt(pb[0],pb[1]);
  var edge=!!(kd&&kd!=='none'&&((ka&&ka!=='none'&&ka!==kd)||(kb&&kb!=='none'&&kb!==kd))); if(edge){ sc+=1; why.push('edge'); }
  if(ctx.g==='bass'&&(kd==='rock'||ka==='rock')) sc+=0.5; if((ctx.g==='squid'||ctx.g==='cuttle')&&(kd==='posi'||kd==='cymo')) sc+=0.5;
  var wr=ctx.wd&&window.AlkyonCast?window.AlkyonCast.windRel(ctx.wd.kn,ctx.wd.dir,b):null; if(wr){ sc+=Math.max(-1.5,Math.min(1.5,wr.along*0.2)); sc-=Math.min(1,Math.abs(wr.cross)*0.08); }
  /* βύθιση: πόσο το παίρνει το ρεύμα και πού καταλήγει */
  var C=window.AlkyonCast, sink=C&&C.sinkTime?C.sinkTime(ctx.lu.k,z):null, dr=0, de=null; if(sink&&ctx.cur&&ctx.cur.kn>0){ dr=ctx.cur.kn*0.5144*sink*0.6; if(dr>=1){ de=X.fwd(lp[0],lp[1],ctx.cur.dir,dr); var kz=kindAt(de[0],de[1]), zz=depthAt(de[0],de[1]); if(zz!=null&&zz<=0.4) sc-=2; else if(kz==='rock'&&ctx.lu.k!=='minnow') sc-=0.7; } }
  /* κοιλιά πετονιάς: ο πλάγιος άνεμος την τραβά και μετά την πτώση */
  var bow=wr&&sink?Math.abs(wr.cross)*Math.min(sink,20)*0.15:0;
  /* μάζεμα πάνω από βράχια (όχι τα πρώτα 10 m) */
  var rk=0, rkA=null, rkB=null; for(var d=10;d<x;d+=5){ var q=X.fwd(S.lat,S.lon,b,d); if(kindAt(q[0],q[1])==='rock'){ rk++; if(rkA==null) rkA=d; rkB=d; } } if(ctx.lu.k!=='minnow') sc-=Math.min(1,rk*0.05);
  if(dis) sc-=0.8;   /* sect-ux3 Α: προτίμηση σε σημεία όπου οι πηγές βάθους συμφωνούν */
  return {b:b,x:x,y:y,ll:lp,z:z,dis:dis||null,k:kd,sc:sc,edge:edge,inB:inB,sink:sink,dr:dr,de:de,bow:bow,rk:rk?{a:rkA,b:rkB}:null,wr:wr}; }
function rockRisk(ctx,face){ var X=H(), hs=X.hsAt(S.t||0), wd=X.wdAt?X.wdAt(S.t||0):null; if(hs==null) return null; var head=wd!=null?Math.abs(((wd-face+540)%360)-180)<=60:true;
  var lv=hs>=1.2&&head?'red':(hs>=0.8&&head)||hs>=1.5?'amber':'green'; return {hs:hs,head:head,lv:lv}; }
function bestTime(ctx){ var X=H(); if(!X) return null; var g=ctx.g, out=null;
  if(g==='squid'||g==='cuttle'||g==='bass'){ for(var t=0;t<=24;t+=0.5){ var sk=X.skyAt(t); var nx=X.skyAt(t+0.5); if(sk&&sk.ph==='dusk'&&sk.sun!=null&&sk.sun<3&&(g==='bass'||(nx&&nx.sun!=null&&nx.sun<sk.sun))){ var a=t, b=Math.min(24,t+(g==='bass'?1.5:2.5)); out={a:X.msAt(a),b:X.msAt(b)}; break; } } }
  if(!out){ var Hs=X.fcHours().filter(function(f){ return f.ms>=X.msAt(0)&&f.ms<=X.msAt(24)&&f.score!=null&&(f.wind==null||f.wind<=14); }); if(Hs.length){ var m=Hs.reduce(function(a,c){ return c.score>a.score?c:a; }); out={a:m.ms,b:m.ms+2*3600000}; } }
  return out; }
function nearby(ctx,cur){ var X=H(); if(!S.grid||!S.grid.land&&!S.grid.dls) return null; var best=null;
  for(var r=80;r<=300;r+=55) for(var a=0;a<360;a+=20){ var p=X.fwd(S.lat,S.lon,a,r); if(!X.landAt(S.grid,p[0],p[1])) continue; var sea=null;
    for(var k=0;k<360;k+=45){ var q=X.fwd(p[0],p[1],k,18), z=depthAt(q[0],q[1]); if(z!=null&&z>0.8){ sea=k; break; } } if(sea==null) continue;
    var s0={lat:S.lat,lon:S.lon}, bb=null; S.lat=p[0]; S.lon=p[1]; var cz=Object.assign({},ctx,{noZ:true}); try{ for(var b=0;b<360;b+=15){ var e=evalB(b,cz); if(e&&!e.bad&&(!bb||e.sc>bb.sc)) bb=e; } }finally{ S.lat=s0.lat; S.lon=s0.lon; }
    if(bb&&(!best||bb.sc>best.sc)){ var zb=null; S.lat=p[0]; S.lon=p[1]; try{ zb=pathBad(bb.b,bb.x,{zNear:true},true); }finally{ S.lat=s0.lat; S.lon=s0.lon; } /* ChatGPT 23/12 P0: και το «ίσως καλύτερα πιο πέρα» ελέγχει ζώνη ανάμεσα πριν φανεί (μόνο για τον καλύτερο υποψήφιο: λίγες κλήσεις) */ if(!zb) best={sc:bb.sc,lat:p[0],lon:p[1],r:r,a:a}; } }
  return best&&best.sc>=(cur?cur.sc:-9)+1.5?best:null; }
function profZ(b,x){ var X=H(), F=SEC()._profile; if(!F||!S) return null; var P=F(Object.assign({},S,{brg:b,P:null})); if(!P||!P.length) return null; for(var i=1;i<P.length;i++){ if(P[i].d>=x){ var a=P[i-1], c=P[i]; if(a.z==null||c.z==null) return a.z!=null?a.z:c.z; return a.z+(c.z-a.z)*(x-a.d)/Math.max(1e-6,c.d-a.d); } } return P[P.length-1].z; }
function compute(){ var X=H(); if(!S||!X||!window.AlkyonCast) return null; var lu=lureOf(), cast=castFn(lu); if(!cast) return null;
  var ctx={lu:lu,cast:cast,wd:X.windNow(),cur:X.curAt(S.t||0),bands:bandsOf(),g:grpOf(tgs()[0]),zNear:zoneNear()}, all=[];
  for(var b=0;b<360;b+=5){ var e=evalB(b,ctx); if(e) all.push(e); }
  var ok=all.filter(function(e){ return !e.bad; }), best=ok.reduce(function(a,c){ return !a||c.sc>a.sc?c:a; },null), line=null;
  /* fix-1211 (βίντεο 74142: «Better SE → 7.3 m», μετά το «Turn» «lands 7.6 m»): το βάθος της πρότασης από το ΙΔΙΟ προφίλ που θα δείξει το γράφημα όταν γυρίσεις εκεί */
  if(best) try{ var zb=profZ(best.b,best.x), o0=H().depthPt(best.ll[0],best.ll[1]); if(zb!=null&&o0&&o0.z>0){ best.z=Math.max(0.2,zb); if(best.dis) best.dis=[Math.min(best.dis[0],best.z),Math.max(best.dis[1],best.z)]; } }catch(e){}
  var good=best?ok.filter(function(e){ return e.sc>=best.sc-1; }).map(function(e){ return e.b; }):[];
  var face=S.brg, risk=rockRisk(ctx,face), /* sect-fix P0-1: κίνδυνος βράχου από τη ΔΙΚΗ σου γραμμή — ποτέ ανά είδος (η πρόταση αλλάζει με το είδος) */ out={ctx:ctx,best:best,line:line,good:good,risk:risk,time:bestTime(ctx),cal:cast.cal};
  if(risk&&risk.lv==='red'){ out.best=null; out.unsafe=true; }
  if(!out.unsafe&&(!best||best.sc<1)) try{ out.near=nearby(ctx,best); }catch(e){}
  return out; }
function keyOf(){ var X=H(), wd=X&&X.windNow(); return [S.lat.toFixed(5),S.lon.toFixed(5),S.L,Math.round((S.t||0)*2),tgs().join('|'),!!S.grid,!!S.sdb,!!S.hab,!!S.zReady,!!S.cop,!!S.mar,(S.osm?S.osm.length:-1),wd?wd.kn+'/'+wd.dir:'',X?X.hsAt(S.t||0):'',X&&X.wdAt?X.wdAt(S.t||0):'',X&&X.curSet()?(X.curSet().id+':'+!!X.curSet().cal):''].join(';'); }
function getPlan(){ if(!S) return null; if(S.grid===undefined&&S.sdb===undefined) return null; var k=keyOf(); if(k!==pkey){ pkey=k; var had=!!(plan&&(plan.best||plan.line)); try{ plan=compute(); }catch(e){ plan=null; } if(!had&&plan&&plan.best) redraw=true; }
  /* η γραμμή σου (αλλάζει σε κάθε σύρσιμο) χωριστά από την πρόταση (ακριβή, μία φορά ανά αλλαγή συνθηκών) */
  if(plan&&(!plan.line||plan.line.b!==S.brg||plan.lineP!==S.P)){ plan.lineP=S.P; try{ plan.line=evalB(S.brg,plan.ctx,true)||null; }catch(e){ plan.line=null; } } return plan; }   /* sect-ux3 Α: και όταν αλλάζει το προφίλ (αλλιώς βάθος από την παλιά γραμμή) */
/* ---------- κείμενα ---------- */
function hm(ms){ var d=new Date(ms); return B.pad(d.getHours())+':'+B.pad(d.getMinutes()); }
function dirW(b){ var X=H(); return X.COMP16[Math.round(((b%360)+360)%360/22.5)%16]; }
function lureText(p){ var X=H(), g=p.ctx.g, z=p.best?p.best.z:p.line&&p.line.z, sk=X.skyAt(S.t||0)||{}, cur=p.ctx.cur, night=sk.ph==='dark'||sk.ph==='moon', dim=sk.ph==='dark'||(night&&(sk.cloud||0)>=60), murky=sk.vis!=null&&sk.vis<5;
  if(g==='squid'||g==='cuttle'){ var s=z==null?3.0:z<=6?2.5:z<=15?3.0:3.5; if(cur&&cur.kn>=0.6&&s<3.5) s+=0.5;
    var col=dim?T('λάμψη (glow) / πορτοκαλί','glow / orange'):night?T('φυσικό, ασημί φύλλο','natural, silver foil'):murky?T('πορτοκαλί / ροζ','orange / pink'):T('φυσικό / καφέ, κόκκινο φύλλο','natural / brown, red foil');
    return {img:'../img/tk3/squid-jig.webp',t:T('καλαμαριέρα #','squid jig #')+s.toFixed(1),sh:'#'+s.toFixed(1)+' '+(dim?T('λάμψη','glow'):night?T('ασημί','silver'):murky?T('πορτοκαλί','orange'):T('φυσικό','natural')),s:col+(z!=null?' · '+T('βύθιση ~','sinks ~')+Math.round(z*3)+'″':''),n:(g==='cuttle'?T('Σουπιά: αργά, στον βυθό, σε άμμο ή λιβάδι','Cuttlefish: slow, on the bottom, over sand or seagrass'):T('Τη νύχτα ανεβαίνουν: δούλεψε και πιο ψηλά','At night they rise: work it higher too')),w:[10,25],src:T('συνήθης πρακτική','common practice')}; }
  if(g==='octo') return {img:'../img/tk3/k-lure.webp',t:T('χταποδιέρα','octopus jig'),sh:T('χταποδιέρα','octopus jig'),s:T('σύρε αργά στον βυθό','drag slowly on the bottom'),w:[30,80],src:T('συνήθης πρακτική','common practice')};
  if(g==='bass') return {img:'../img/tk3/minnow.webp',t:'minnow 9–12 cm, 15–25 g',sh:'minnow 9–12 cm',s:night?T('σκούρο, αργό μάζεμα, κοντά στην επιφάνεια','dark, slow retrieve, near the top'):T('ασημί / φυσικό','silver / natural')+((p.risk&&p.risk.hs>=0.8)?T(' · βυθιζόμενο με κύμα',' · sinking in waves'):''),w:[15,25],src:T('συνήθης πρακτική','common practice')};
  var gW=Math.max(20,Math.round(((z||10)*(cur&&cur.kn>=0.6?2:1.2))/10)*10); return {img:'../img/tk3/g-weights.webp',t:T('αρματωσιά βυθού, βαρίδι ~','bottom rig, sinker ~')+gW+' g',sh:T('βυθού ~','bottom ~')+gW+' g',s:cur&&cur.kn>=0.3?T('βαρύτερο με το ρεύμα','heavier for the current'):T('δόλωμα στον βυθό','bait on the bottom'),w:[gW*0.7,gW*1.3],src:T('συνήθης πρακτική','common practice')}; }
/* sect-fix 19: η προειδοποίηση λέει ΠΟΙΟ σετ· χωρίς σετ → «διάλεξε σετ» */
function rodWarn(lt){ var X=H(), set=X.curSet(); if(!lt||!lt.w) return null; if(!set) return (X.sets&&X.sets().length)?T('Δεν διάλεξες σετ για την ακτή.','No shore set chosen.'):null; var rod=X.memOf(set).rod; if(!rod||!rod.lw) return null; var a=+rod.lw[0], b=+rod.lw[1], nm='«'+(set.name||T('Σετ','Set'))+'» ';
  if(a>lt.w[1]*1.4) return T('Το σετ ','Set ')+nm+'('+a+'–'+b+T(' g) είναι πολύ βαρύ εδώ.',' g) is too heavy here.'); if(b<lt.w[0]*0.7) return T('Το σετ ','Set ')+nm+'('+a+'–'+b+T(' g) είναι πολύ ελαφρύ εδώ.',' g) is too light here.'); return null; }
function pickSet(){ var p=document.querySelector('.sectp'); var d=p&&p.querySelector('details.scdet'); if(d) d.open=true; var s=p&&p.querySelector('.scset'); if(s){ try{ s.scrollIntoView({block:'center'}); }catch(e){} s.focus(); try{ s.showPicker&&s.showPicker(); }catch(e){} } }
/* ---------- UI ---------- */
function cap(s){ s=String(s||''); return s.charAt(0).toUpperCase()+s.slice(1); }
function isOn(b){ return !!(b&&S&&Math.abs(((S.brg-b.b+540)%360)-180)<=4); }
/* review sect-ux3: όταν η γραμμή είναι πάνω στην πρόταση, η κάρτα δείχνει την ΙΔΙΑ τιμή με τη γραμμή (χάρτη/γράφημα) */
function shown(p,b){ return isOn(b)&&p&&p.line&&!p.line.bad?p.line:b; }
function skyWord(sk){ return sk.ph==='dark'?T('Σκοτεινή νύχτα','Dark night'):sk.ph==='moon'?T('Νύχτα με φεγγάρι','Moonlit night'):sk.ph==='dusk'?T('Σούρουπο','Dusk'):T('Μέρα','Day'); }
/* sect-aim 1.14.236 (β, 10/12): στόχοι σε μία σειρά (v2)· ο κύριος με ✓· πάτημα στον κύριο → εμφανίζονται τα ✕ για αφαίρεση */
function chips(pan){ var box=pan.querySelector('.sctg'); if(!box) return; var t=tgs(), ed=box.classList.contains('ed');
  var ico=function(n){ var g=grpOf(n); return g==='squid'||g==='cuttle'||g==='octo'?'🦑 ':'🐟 '; };
  box.replaceChildren.apply(box,t.map(function(n,i){ return h('span',{class:'sctgc'+(i===0?' on':'')},h('button',{type:'button',class:'sctgn','aria-label':(i===0?T('Κύριος στόχος: ','Main target: '):T('Κάνε κύριο στόχο: ','Make main target: '))+n,
      onclick:function(){ if(i===0){ box.classList.toggle('ed'); chips(pan); return; } var a=t.slice(); a.splice(i,1); a.unshift(n); box.classList.remove('ed'); setTg(a); },text:ico(n)+cap(shortN(n))+(i===0&&!ed?' ✓':'')}),
    ed?h('button',{type:'button',class:'sctgx','aria-label':T('Βγάλε ','Remove ')+n,text:'✕',onclick:function(){ setTg(t.filter(function(x){ return x!==n; })); }}):null); })
    .concat(t.length<3?[h('button',{type:'button',class:'chip sm sctga',text:'+ '+T('Στόχος','Target'),onclick:function(){ if(B.speciesPick) B.speciesPick(function(nm){ if(nm&&t.indexOf(nm)<0) setTg(t.concat([nm])); }); }})]:[])); }
/* κάρτα «Ρίξε»: δύο γραμμές (v2)· τα υπόλοιπα (παράσυρση, βράχια στο μάζεμα, ώρα, βαθμονόμηση) στις «Λεπτομέρειες» */
function aimCard(pan,p){ var bx=pan.querySelector('.scaim'); if(!bx) return; bx.hidden=false; bx.className='scaim'; var X=H(), dx=detX(pan);
  if(!p){ bx.replaceChildren(h('small',{class:'scaim0',text:T('Υπολογίζω πού να ρίξεις…','Working out where to cast…')})); if(dx) dx.hidden=true; return; }
  if(p.unsafe){ bx.classList.add('red'); bx.replaceChildren(h('b',{text:'⚠ '+T('Όχι ρίψη από τον βράχο τώρα','No casting from the rock now')}),h('small',{text:T('Κύμα ','Waves ')+num(p.risk.hs)+T(' m κατά πάνω σου (εκτίμηση από πρόγνωση). Βρες πιο προστατευμένο σημείο.',' m coming at you (forecast estimate). Find a more sheltered spot.')})); if(dx) dx.hidden=true; return; }
  var b=p.best; bx.replaceChildren();
  if(!b){ bx.classList.add('dim'); bx.append(h('b',{text:T('Δεν βρίσκω καλή βολή από εδώ','No good cast from here')}),h('small',{text:T('Στεριά, απαγόρευση ή άγνωστο βάθος σε όλες τις κατευθύνσεις.','Land, closed area or unknown depth in every direction.')})); }
  else { var on=isOn(b), e=p.line&&!p.line.bad?p.line:null, kd=function(k){ return k&&k!=='none'&&X.KN[k]?X.KN[k]:null; };
    /* sect-ux3 Β (mockup v2, Dinos 21:06): 1η γραμμή = τι κάνεις τώρα με τη ΔΙΚΗ σου γραμμή · 2η = αν υπάρχει καλύτερη κατεύθυνση */
    var act=e?(aimTxt(e)||T('Ρίξε ','Cast ')+dirW(S.brg))+' · ~'+Math.round(e.x)+' m → '+T('πέφτει ','lands ')+zTxt(e):(p.line&&p.line.via?viaTxt(p.line):p.line&&p.line.bad==='ban'?T('Η γραμμή σου: απαγόρευση','Your line: closed area'):T('Η γραμμή σου: στεριά ή άγνωστο βάθος','Your line: land or unknown depth'));
    var dd=Math.round(((b.b-S.brg+540)%360)-180), bt=on?'✓ '+T('Η καλύτερη κατεύθυνση από εδώ','The best direction from here')+(kd(b.k)?' · '+kd(b.k):''):T('Καλύτερα ','Better ')+dirW(b.b)+' '+(dd>0?'+':'−')+Math.abs(dd)+'° → '+zTxt(b)+(kd(b.k)?' · '+kd(b.k):'');
    bx.append(h('div',{class:'scaimh'+(on?' on':'')},h('div',null,h('b',{class:'scact'+(e?'':' bad'),text:act}),h('small',{class:'scbet',text:bt})),
      on?h('span',{class:'scaimok','aria-label':T('Η γραμμή σου δείχνει εκεί','Your line points there'),text:'✓'}):h('button',{type:'button',class:'btn scaimgo','aria-label':T('Γύρνα τη γραμμή προς ','Turn the line to ')+dirW(b.b),text:T('Γύρνα','Turn'),onclick:function(){ (SEC()._turn||SEC()._setBrg)(b.b); }}))); var lk=e?(p.cal?h('small',{class:'scdist',text:T('απόσταση: η βολή σου (βαθμονόμηση)','distance: your cast (calibrated)')}):h('button',{type:'button',class:'scdist lnk',text:T('απόσταση: συνηθισμένη βολή · βαθμονόμησε ›','distance: typical cast · calibrate ›'),onclick:function(){ var d=pan.querySelector('.scdet'); if(d){ d.open=true; var c=d.querySelector('.sccast')||d; setTimeout(function(){ try{ c.scrollIntoView({block:'center',behavior:'smooth'}); }catch(er){} },60); } }})):null; if(lk) bx.append(lk); }
  if(p.near){ bx.append(h('button',{type:'button',class:'chip sm scnear',text:T('Ίσως καλύτερα ','Maybe better ')+Math.round(p.near.r)+' m '+dirW(p.near.a)+' · '+T('έλεγξε πρόσβαση και ασφάλεια','check access & safety'),onclick:function(){ SEC()._moveTo(p.near.lat,p.near.lon); }})); }
  if(dx){ var x2=[]; if(b){ if(Math.abs(b.y)>=3) x2.push(T('ο αέρας το πάει ','wind bends it ')+Math.round(Math.abs(b.y))+' m '+(b.y>0?T('δεξιά','right'):T('αριστερά','left'))); if(b.edge) x2.push(T('άκρη βυθού','seabed edge')); if(b.dr>=2) x2.push(T('στη βύθιση παρασύρεται ~','drifts ~')+Math.round(b.dr+b.bow)+' m');
      if(b.rk) x2.push(T('μάζεμα πάνω από βράχια ','retrieve over rock ')+b.rk.a+'–'+b.rk.b+' m: '+T('κράτα ψηλά','keep it high')); }
    if(p.time) x2.push('⏱ '+T('καλύτερα ','best ')+hm(p.time.a)+'–'+hm(p.time.b)); if(!p.cal) x2.push(T('συνηθισμένη βολή (βαθμονόμησε το σετ σου)','typical cast (calibrate your set)'));
    x2.push(T('Ενδεικτικό: άνεμος από πρόγνωση, ρεύμα από μοντέλο ~4 km.','Indicative: forecast wind, ~4 km current model.')); dx.hidden=false; dx.textContent=(b?'📍 ':'')+x2.join(' · '); } }
function detX(pan){ var d=pan.querySelector('.scdet'); if(!d) return null; var x=d.querySelector('.scaimx'); if(!x){ x=h('small',{class:'scaimx'}); var sm=d.querySelector('summary'); if(sm) sm.after(x); else d.prepend(x); } return x; }
function lureCard(pan,p){ var bx=pan.querySelector('.sclure'); if(!bx) return; if(!p||p.unsafe||(!p.best&&!p.line)){ bx.hidden=true; return; } var lt=lureText(p), rw=rodWarn(lt), X=H(), sk=X.skyAt(S.t||0)||{}, z=p.best?p.best.z:p.line.z; bx.hidden=false;
  var open=bx.classList.contains('x');
  bx.replaceChildren(h('img',{src:lt.img,alt:'',loading:'lazy'}),h('div',null,h('b',{text:T('Βάλε ','Use ')+lt.t}),h('small',{text:cap(lt.s)}),h('small',{class:'sclsrc',text:[skyWord(sk),z!=null?num(z,0)+' m':null,lt.src].filter(Boolean).join(' · ')}),
      open&&lt.n?h('small',{class:'sclnote',text:lt.n}):null,rw?h('small',{class:'sclwarn'},rw+' ',h('button',{type:'button',class:'chip sm scsetbtn',text:(H().curSet()?T('Άλλαξε σετ ›','Change set ›'):T('Διάλεξε σετ ›','Choose set ›')),onclick:pickSet})):null),
    lt.n?h('button',{type:'button',class:'sclmore','aria-expanded':String(open),'aria-label':T('Περισσότερα για το τεχνητό','More about this lure'),text:'›',onclick:function(){ bx.classList.toggle('x'); lureCard(pan,p); }}):null); }
/* «Κρύψε»: τα 3 (στόχοι, «Ρίξε», «Βάλε») γίνονται μία γραμμή· θυμάται την επιλογή */
var KH3='alkyon-sect-h3';
function sumLine(p){ if(!p) return T('Υπολογίζω…','Working…'); if(p.unsafe) return '⚠ '+T('Όχι ρίψη από τον βράχο τώρα','No casting from the rock now'); var b=p.best||p.line; if(!b||b.bad) return T('Δεν βρίσκω καλή βολή','No good cast');
  var lt=lureText(p); return '📍 '+dirW(b.b)+' ~'+Math.round(shown(p,b).x)+' m · '+zTxt(shown(p,b))+' · '+lt.sh; }
function hide3(pan,p){ pan.classList.remove('h3'); var sm=pan.querySelector('.scsum'); if(sm) sm.hidden=true; }   /* sect-ux3 Β: το «Κρύψε» έγινε το μικρό επίπεδο (⇕) */
function mini(pan,p){ var bx=pan.querySelector('.scmini'); if(!bx) return; bx.hidden=false; if(!p){ bx.replaceChildren(h('small',{text:T('Υπολογίζω πού να ρίξεις…','Working out where to cast…')})); return; }
  if(p.unsafe){ bx.replaceChildren(h('b',{class:'scmr',text:'⚠ '+T('Όχι ρίψη από τον βράχο τώρα','No casting from the rock now')})); return; }
  var b=p.best; if(!b){ bx.replaceChildren(h('small',{text:T('Δεν βρίσκω καλή βολή από εδώ','No good cast from here')})); return; } var on=isOn(b), lt=lureText(p);
  /* sect-ux3 Β: στο μικρό επίπεδο η ίδια ενέργεια με την κάρτα σε μία γραμμή + «Γύρνα» αν υπάρχει καλύτερη κατεύθυνση */
  var e=p.line&&!p.line.bad?p.line:null, at=e?aimDeg(e):0, act=e?(Math.abs(at)>=3?Math.round(Math.abs(at))+'° '+(at>0?T('αριστ.','left'):T('δεξ.','right')):dirW(S.brg))+' → '+T('πέφτει ','lands ')+zTxt(e)+' · ~'+Math.round(e.x)+' m':(p.line&&p.line.via?viaTxt(p.line):p.line&&p.line.bad==='ban'?T('Η γραμμή σου: απαγόρευση','Your line: closed area'):T('Η γραμμή σου: στεριά','Your line: land'));
  bx.replaceChildren(h('b',{class:'scmact',text:act}),on?h('span',{class:'scmg on',text:'✓'}):h('button',{type:'button',class:'scmg','aria-label':T('Γύρνα τη γραμμή προς ','Turn the line to ')+dirW(b.b),onclick:function(){ (SEC()._turn||SEC()._setBrg)(b.b); },text:T('Γύρνα ','Turn ')+dirW(b.b)})); }
function tiles(pan,p){ var bx=pan.querySelector('.sctiles'); if(!bx) return; var X=H(), sk=X.skyAt(S.t||0)||{}, r=p&&p.risk, cp=S.cop, U=window.AlkyonUnits, t0=cp&&cp.P&&cp.P[0]?cp.P[0].t:null;
  var tl=function(cls,ic,a,b){ return h('div',{class:'sctl1 '+(cls||'')},h('b',{text:ic+' '+a}),h('small',{text:b})); }, out=[];
  if(r) out.push(tl(r.lv,'🪨',r.lv==='red'?T('Κίνδυνος','Danger'):r.lv==='amber'?T('Προσοχή','Caution'):T('Χαμηλός κίνδυνος','Low risk'),T('κύμα ','waves ')+num(r.hs)+' m · '+T('εκτίμηση','estimate')));
  if(sk.ill!=null) out.push(tl('','🌙',T('Φεγγάρι ','Moon ')+Math.round(sk.ill)+'%',sk.ph==='dark'?T('σκοτάδι','dark'):sk.ph==='moon'?T('φως φεγγαριού','moonlight'):sk.ph==='dusk'?T('σούρουπο','dusk'):T('μέρα','day')));
  if(t0!=null) out.push(tl('','💧',U&&U.temp?U.temp(t0,1):num(t0)+'°',cp.th?T('θερμοκλινές ~','thermocline ~')+Math.round(cp.th.top)+' m':T('νερό','water')));
  bx.hidden=!out.length; bx.replaceChildren.apply(bx,out); }
function zonesTidy(pan){ var z=pan.querySelector('.sczones'); if(!z||z.hidden) return; var seen={}, t=tgs().map(function(x){ return String(x).toLowerCase(); }), hid=0;
  [].forEach.call(z.querySelectorAll('.sczsp'),function(bn){ var nm=((bn.querySelector('b')||{}).textContent||'').trim(), k=nm.toLowerCase(), tg=t.some(function(x){ return x&&(k.indexOf(x)>=0||x.indexOf(k)>=0); });
    bn.classList.toggle('tgt',tg); var dup=!!seen[k]; seen[k]=1; var hide=dup||(t.length&&!tg&&!z.classList.contains('all')); bn.hidden=hide; if(hide&&!dup) hid++; });
  var mb=z.querySelector('.sczmore'); if(mb) mb.remove(); if(hid&&t.length) z.append(h('button',{type:'button',class:'chip sm sczmore',text:'+ '+hid+T(' ακόμα συνηθισμένα εδώ',' more usually found here'),onclick:function(){ z.classList.add('all'); zonesTidy(pan); }})); }
var mapKey='';
function info(pan){ S=SEC().state(); if(!S) return; var p=getPlan(); if(lastLay&&p){ var mk2=pkey+'|'+S.brg+'|'+(p.line?Math.round(p.line.x)+','+(Math.round(p.line.z*10)/10)+','+(p.line.dis?p.line.dis.join(','):''):'')+'|'+(p.best?p.best.b:''); if(mk2!==mapKey){ mapKey=mk2; try{ mapLayer(lastLay); }catch(e){} } } if(B.mcPaint) B.mcPaint();   /* fix-1211: ο χάρτης/μπάρα ακολουθούν την ώρα (βίντεο 74142) */ chips(pan); aimCard(pan,p); lureCard(pan,p); tiles(pan,p); zonesTidy(pan); hide3(pan,p); mini(pan,p); if(B.polishWalk) try{ B.polishWalk(pan); }catch(e){}   /* sect-ux3 Α: ίδια εικονίδια σε κάθε καρέ */ if(redraw){ redraw=false; setTimeout(function(){ if(SEC().state()) SEC()._draw(); },0); } }
/* ---------- γράφημα ---------- */
function chart(c,o){ S=SEC().state(); var p=plan; if(!S||!p||!p.line||p.line.bad||p.unsafe) return; /* sect-fix P0-2: «Όχι ρίψη» → χωρίς «Πέφτει» */ var e=p.line, X0=o.X, x=X0(e.x), ys=o.Y(-o.lvl), yb=o.Y(e.z-o.lvl), good=p.best&&Math.abs(((S.brg-p.best.b+540)%360)-180)<=4;
  var col=good?'#3ccf8e':'#ffd23f'; c.save(); c.strokeStyle=col; c.lineWidth=2.5; c.setLineDash([5,4]); c.beginPath(); c.moveTo(x,ys); c.lineTo(x,yb); c.stroke(); c.setLineDash([]);
  c.fillStyle=col; c.beginPath(); c.arc(x,yb,6,0,7); c.fill(); c.strokeStyle='#06231a'; c.lineWidth=2; c.stroke();
  if(e.dr>=1&&e.de){ var dx=e.dr*Math.cos(((p.ctx.cur?p.ctx.cur.dir:0)-S.brg)*D2R); c.strokeStyle='#4fd8ff'; c.lineWidth=2; c.setLineDash([3,3]); c.beginPath(); c.moveTo(x,ys+4); c.quadraticCurveTo(x,(ys+yb)/2,X0(Math.max(0,Math.min(S.L,e.x+dx))),yb-6); c.stroke(); c.setLineDash([]); }
  var t=(good?'✓ ':'')+T('Πέφτει ','Lands ')+zTxt(e);   /* sect-ux3 Β */ c.font='800 12px system-ui,sans-serif'; var w=c.measureText(t).width+14, lx=Math.max(o.pl,Math.min(o.W-o.pr-w,x-w/2)), wb=S.wbt; 
  var ly=yb-30; if(ly<o.pt+46) ly=yb+10; if(ly+20>o.Hb-2) ly=Math.max(o.pt+46,yb-30); if(wb&&lx<wb.x+wb.w+4&&lx+w>wb.x-4&&ly<wb.y+4&&ly+20>wb.y-12) ly=(wb.y+8+20<=o.Hb-2)?wb.y+8:Math.max(o.pt+2,wb.y-36);   /* review: έλεγχος και κάθετα */   /* fix-1211: η ετικέτα δίπλα στην κουκίδα της, όχι στην πάνω σειρά (άνεμος/ζώνη/κύμα/θερμοκρασία) */
  c.fillStyle=col; c.beginPath(); if(c.roundRect) c.roundRect(lx,ly,w,20,10); else c.rect(lx,ly,w,20); c.fill(); c.fillStyle='#06231a'; c.textAlign='left'; c.fillText(t,lx+7,ly+14); c.restore(); }
/* ---------- χάρτης ---------- */
/* sect-aim 1.14.236 (β, 10/12) (Dinos 10/12 00:25 «ο χάρτης είναι πολύ γεμάτος» → ChatGPT): ένας δείκτης περιβάλλοντος, ένας στόχος ρίψης, ένας ψαράς.
   Άνεμος + ρεύμα σε ΕΝΑ πλαίσιο κάτω από την αναζήτηση (όχι βέλη στο νερό)· πάτημα → λεπτομέρειες. Πράσινη διαδρομή ως την πτώση, μία ετικέτα
   στο πλάι προς το ανοιχτό νερό. Παράσυρση μόνο στον μεγάλο χάρτη. Καμία ετικέτα «καλύτερα …» στον χάρτη (είναι στην κάρτα). */
var ARW=['↑','↗','→','↘','↓','↙','←','↖'];
/* sect-ui2 1.14.238 (βίντεο Dinos 10/12 09:36): στο κινητό η πάνω μπάρα είναι πιο χαμηλά (status bar) → το πλαίσιο μπαίνει κάτω από την πραγματική μπάρα */
/* sect-rot 1.14.240: ο γονέας του χάρτη (.mapbox) δεν γυρίζει ποτέ· ο #lmap γυρίζει σε πορεία/κατεύθυνση πάνω */
function hostOf(map){ var c=map.getContainer(); return c.parentNode&&c.parentNode.classList&&c.parentNode.classList.contains('mapbox')?c.parentNode:c; }
function topBarBottom(host){ try{ var hr=host.getBoundingClientRect(), b=0; [].forEach.call(document.querySelectorAll('.mcbar,.wxbar'),function(e){ var r=e.getBoundingClientRect(), cs=getComputedStyle(e); if(r.height>0&&cs.display!=='none'&&cs.visibility!=='hidden'&&r.top<hr.top+200) b=Math.max(b,r.bottom-hr.top); }); return b; }catch(e){ return 0; } }
function capTop(host){ var b=topBarBottom(host); return b?Math.round(b+8):null; }
function topLimit(host){ var b=topBarBottom(host); if(pills&&host.contains(pills)&&pills.firstChild){ var hr=host.getBoundingClientRect(), r=pills.firstChild.getBoundingClientRect(); if(r.height) b=Math.max(b,r.bottom-hr.top); } return Math.round(b); }
function capsule(map,wd,cur){ var host=hostOf(map);   /* sect-rot: έξω από τον περιστραμμένο #lmap */ if(pills&&!host.contains(pills)){ pills.remove(); pills=null; } if(!pills){ pills=h('div',{class:'scpills'}); host.append(pills); } var ct=capTop(host); pills.style.top=ct!=null?ct+'px':'';
  if(!(wd&&wd.kn>=1)&&!cur){ pills.replaceChildren(); return; }
  var rt=SEC()._rot?SEC()._rot():0, arw=function(deg,col){ return h('i',{class:'scar','aria-hidden':'true',style:'transform:rotate('+Math.round(deg+rt)+'deg);color:'+col}); };   /* sect-ux3 Β: βέλος = προς τα πού πάει, με τη στροφή του χάρτη */
  var w=wd&&wd.kn>=1?T('Άνεμος ','Wind ')+T('από ','from ')+dirW(wd.dir)+' '+Math.round(wd.kn)+' kn':null, c=cur?T('Ρεύμα ','Current ')+T('προς ','to ')+dirW(cur.dir)+' '+num(cur.kn,1)+' kn':null;
  var full=[wd&&wd.kn>=1?T('Άνεμος ','Wind ')+dirW(wd.dir)+' '+Math.round(wd.kn)+' kn'+(wd.gust!=null&&wd.gust>=wd.kn+5?', '+T('ριπές ','gusts ')+Math.round(wd.gust):'')+T(' (πρόγνωση)',' (forecast)'):null,
    cur?T('Ρεύμα ','Current ')+num(cur.kn,2)+' kn '+T('προς ','towards ')+dirW(cur.dir)+T(' (μοντέλο ~4 km, ενδεικτικό)',' (~4 km model, indicative)'):null].filter(Boolean).join(' · ');
  pills.replaceChildren(h('button',{type:'button',class:'sccap','aria-label':full,onclick:function(){ B.toast(full,6000); }},
    w?h('span',{class:'sccap1'},arw((wd.dir+180)%360,'#fff'),h('b',{class:'scpw',text:w})):null,c?h('span',{class:'sccap1'},arw(cur.dir,'#4fd8ff'),h('b',{class:'scpc',text:c})):null,
    h('small',{text:[(S.t||0)>=0.25?T('σε +','at +')+(Math.round(S.t*4)/4).toString().replace('.',window.LANG==='en'?'.':',')+' h':null,T('ενδεικτικό','indicative'),wd?(wd.src==='pt'||wd.cor!=null?T('άνεμος εδώ · ','wind here · ')+(wd.cor!=null?T('μοντέλο + σταθμός','model + station'):T('μοντέλο','model')):T('άνεμος από την Πρόγνωση','wind from Forecast')):null,cur?T('ρεύμα ~4 km','current ~4 km'):null].filter(Boolean).join(' · ')||null}))); var chh=pills.offsetHeight; if(chh&&(capH==null||chh>capH+4)){ capH=chh; setTimeout(function(){ try{ SEC()._fit&&SEC()._fit(); }catch(e){} },0); } }   /* sect-ux3 Α: από πού είναι ο άνεμος · fix-1211: ο χάρτης ξαναχωρά τη γραμμή κάτω από το πλαίσιο όταν αλλάξει ύψος */
var lastLay=null, mvOn=null, capH=null;
function mapLayer(lay){ lastLay=lay; S=SEC().state(); var X=H(), L=window.L; if(!S||!lay||!L||!X) return; var map=window.AlkyonCore&&window.AlkyonCore.map&&window.AlkyonCore.map(); if(ml){ try{ ml.remove(); }catch(e){} } ml=L.layerGroup().addTo(lay);
  var p=getPlan()||plan, wd=X.windNow(), cur=X.curAt(S.t||0), big=SEC()._mode&&SEC()._mode()==='map', ic=function(html,w,hh,ax,ay){ return L.divIcon({className:'scam',html:html,iconSize:[w,hh],iconAnchor:[ax,ay]}); };
  document.body.classList.toggle('scaim',!!(p&&(p.best||p.line))); if(map) capsule(map,wd,cur);
  if(p&&p.line&&!p.line.bad&&!p.unsafe){ var e=p.line, pts=[]; for(var i=0;i<=24;i++){ var f=i/24, a=X.fwd(S.lat,S.lon,S.brg,e.x*f), off=0; pts.push(off>=0.3?X.fwd(a[0],a[1],(S.brg+(e.y>0?90:270))%360,off):a); }
    var good=isOn(p.best), col=good?'#3ccf8e':'#ffd23f';
    L.polyline(pts,{color:'#06231a',weight:6,opacity:.45,interactive:false}).addTo(ml); L.polyline(pts,{color:col,weight:3,dashArray:'7 5',interactive:false}).addTo(ml);
    /* μία ετικέτα κάθετα στη γραμμή (όχι πάνω στον ψαρά, στη λαβή ή στο πλαίσιο ανέμου), μέσα στην οθόνη */
    var lab=(good?'✓ ':'')+T('Πέφτει ','Lands ')+zTxt(e), side='t';   /* sect-ux3 Β: ίδια λέξη με την κάρτα */
    if(map){ try{ var s0=map.latLngToContainerPoint([S.lat,S.lon]), s1=map.latLngToContainerPoint(e.ll), s2=map.latLngToContainerPoint(X.fwd(S.lat,S.lon,S.brg,S.L)), W=map.getSize().x, lw=lab.length*7.6+22, cr=pills&&pills.firstChild?pills.firstChild.getBoundingClientRect():null, mr=map.getContainer().getBoundingClientRect();
      var box=function(sd){ return sd==='t'?[s1.x-lw/2,s1.y-46,s1.x+lw/2,s1.y-18]:sd==='b'?[s1.x-lw/2,s1.y+18,s1.x+lw/2,s1.y+46]:sd==='r'?[s1.x+16,s1.y-12,s1.x+16+lw,s1.y+14]:sd==='l'?[s1.x-16-lw,s1.y-12,s1.x-16,s1.y+14]:sd==='br'?[s1.x+8,s1.y+18,s1.x+8+lw,s1.y+46]:sd==='bl'?[s1.x-8-lw,s1.y+18,s1.x-8,s1.y+46]:sd==='tr'?[s1.x+8,s1.y-46,s1.x+8+lw,s1.y-18]:sd==='tl'?[s1.x-8-lw,s1.y-46,s1.x-8,s1.y-18]:sd==='bb'?[s1.x-lw/2,s1.y+44,s1.x+lw/2,s1.y+72]:[s1.x-lw/2,s1.y-72,s1.x+lw/2,s1.y-44]; };
      var hit=function(r,x,y,m){ return x>r[0]-m&&x<r[2]+m&&y>r[1]-m&&y<r[3]+m; };
      var tl=topLimit(hostOf(map))+4, bad=function(sd){ var r=box(sd), v=0; if(r[0]<4||r[2]>W-4||r[1]<tl) v+=4; if(hit(r,s0.x,s0.y,24)) v+=5;   /* sect-ux3 Α: ούτε πάνω στον ψαρά */ if(hit(r,s2.x,s2.y,26)) v+=5;   /* sect-ux3 Α: ποτέ πάνω στη λαβή */
        if(cr){ var c=[cr.left-mr.left,cr.top-mr.top,cr.right-mr.left,cr.bottom-mr.top]; if(r[0]<c[2]&&r[2]>c[0]&&r[1]<c[3]&&r[3]>c[1]) v+=5; } return v; };
      var hz=Math.abs(s1.x-s0.x)>=Math.abs(s1.y-s0.y), order=(hz?['t','b','r','l']:['r','l','t','b']).concat(['br','bl','tr','tl','bb','tt']); side=order.reduce(function(a,c){ return bad(c)<bad(a)?c:a; }); }catch(er){} }
    L.marker(e.ll,{interactive:false,keyboard:false,icon:ic('<div class="scrw"><i class="scpin'+(good?'':' y')+'"></i><b class="scpinl '+side+(good?'':' y')+'">'+lab+'</b></div>',28,28,14,14)}).addTo(ml);
    /* sect-ux3 Β: σημάδεψε (μόνο όταν η διόρθωση είναι ≥3°, Dinos 21:06) — ξεκινά λίγο μπροστά από τον ψαρά για να μη μπλέκεται με τη γραμμή */
    var ad=aimDeg(e); if(Math.abs(ad)>=3){ var ab=(S.brg-ad+360)%360, aL=Math.max(15,e.x*0.9), a0=X.fwd(S.lat,S.lon,ab,Math.min(8,e.x*0.15)), a1=X.fwd(S.lat,S.lon,ab,aL);
      L.polyline([a0,a1],{color:'#06231a',weight:7,opacity:.4,interactive:false}).addTo(ml); L.polyline([a0,a1],{color:'#4fd8ff',weight:3.5,interactive:false,className:'scaimln'}).addTo(ml);
      var hl=Math.max(2.5,aL*0.12); [ab+155,ab-155].forEach(function(q){ L.polyline([a1,X.fwd(a1[0],a1[1],(q+360)%360,hl)],{color:'#4fd8ff',weight:3.5,interactive:false}).addTo(ml); });
      /* fix-1211 (βίντεο 74142): η ετικέτα «Σημάδεψε» ψάχνει θέση που δεν πέφτει πάνω στο «Πέφτει», στον ψαρά, στη λαβή ή στο πλαίσιο· αλλιώς μένει μόνο το βέλος (το κείμενο είναι στην κάρτα) */
      var aT=Math.round(Math.abs(ad))+'° '+(ad>0?T('αριστ.','left'):T('δεξ.','right')), aw=aT.length*7.4+20, apos=null;   /* fix-1211: σύντομο στον χάρτη (ολόκληρο στην κάρτα) ώστε να χωρά δίπλα στο βέλος */
      if(map){ try{ var mR=typeof box==='function'?box(side):null, s0b=map.latLngToContainerPoint([S.lat,S.lon]), s2b=map.latLngToContainerPoint(X.fwd(S.lat,S.lon,S.brg,S.L)), Wb=map.getSize().x, tl2=topLimit(hostOf(map))+4, crb=pills&&pills.firstChild?pills.firstChild.getBoundingClientRect():null, mrb=map.getContainer().getBoundingClientRect();
        var ov=function(r,q){ return q&&r[0]<q[2]&&r[2]>q[0]&&r[1]<q[3]&&r[3]>q[1]; }, near=function(r,pt,m){ return pt.x>r[0]-m&&pt.x<r[2]+m&&pt.y>r[1]-m&&pt.y<r[3]+m; }, best2=null;
        [0.6,0.4,0.8,1.0].forEach(function(f){ ['l','r','t','b'].forEach(function(sd){ var q=map.latLngToContainerPoint(X.fwd(S.lat,S.lon,ab,aL*f)), r=sd==='l'?[q.x-12-aw,q.y-12,q.x-12,q.y+12]:sd==='r'?[q.x+12,q.y-12,q.x+12+aw,q.y+12]:sd==='t'?[q.x-aw/2,q.y-38,q.x+aw/2,q.y-14]:[q.x-aw/2,q.y+14,q.x+aw/2,q.y+38]   /* ίδιο με το CSS (.scaiml.l right:26px μέσα σε κουτί 28 px → άκρη στα 12 px από το σημείο) */, v=0;
          if(r[0]<4||r[2]>Wb-4||r[1]<tl2) v+=4; if(ov(r,mR)) v+=6; if(near(r,s0b,26)) v+=5; try{ var meE=document.querySelector('.leaflet-marker-icon.scme'); if(meE){ var mb=meE.getBoundingClientRect(); if(ov(r,[mb.left-mrb.left-4,mb.top-mrb.top-4,mb.right-mrb.left+4,mb.bottom-mrb.top+4])) v+=5; } }catch(er2){} if(near(r,s2b,26)) v+=5;   /* ψαράς 44 px, λαβή 34 px */ if(crb&&ov(r,[crb.left-mrb.left,crb.top-mrb.top,crb.right-mrb.left,crb.bottom-mrb.top])) v+=5; if(sd!==(ad>0?'l':'r')) v+=(sd==='t'||sd==='b')?1:0.5;
          if(!best2||v<best2.v) best2={v:v,f:f,sd:sd}; }); });
        apos=best2&&best2.v<5?best2:null; }catch(er){ apos={f:0.6,sd:ad>0?'l':'r'}; } } else apos={f:0.6,sd:ad>0?'l':'r'};
      if(apos) L.marker(X.fwd(S.lat,S.lon,ab,aL*apos.f),{interactive:false,keyboard:false,icon:ic('<div class="scrw"><b class="scaiml '+apos.sd+'">'+aT+'</b></div>',28,28,14,14)}).addTo(ml); }
    if(p.best&&!good){ var g1=X.fwd(S.lat,S.lon,p.best.b,Math.min(e.x*0.45,30)); L.polyline([[S.lat,S.lon],g1],{color:'#3ccf8e',weight:2.5,opacity:.75,dashArray:'2 5',interactive:false,className:'scbestln'}).addTo(ml);
      L.marker(g1,{interactive:false,keyboard:false,icon:ic('<div class="scrw"><b class="scbestl">'+dirW(p.best.b)+'</b></div>',28,28,14,14)}).addTo(ml); }
    if(big&&e.dr>=1&&e.de){ L.polyline([e.ll,e.de],{color:'#06231a',weight:12,opacity:0.01}).on('click',function(){ B.toast(T('Στη βύθιση το ρεύμα το παρασύρει ~','While sinking the current drifts it ~')+Math.round(e.dr)+' m '+T('προς ','towards ')+dirW(p.ctx.cur.dir)+T(' (ενδεικτικό)',' (indicative)'),4500); }).addTo(ml);
      L.polyline([e.ll,e.de],{color:'#4fd8ff',weight:2.5,dashArray:'3 4',interactive:false}).addTo(ml); L.circleMarker(e.de,{radius:4,color:'#4fd8ff',fillColor:'#4fd8ff',fillOpacity:1,weight:1,interactive:false}).addTo(ml); } }
  if(map){ if(mvOn!==map){ mvOn=map; map.on('zoomend moveend',function(){ if(S&&ml&&lastLay&&SEC().state()) try{ mapLayer(lastLay); }catch(er){} }); } } }
function closeAll(){ capH=null; if(ml){ try{ ml.remove(); }catch(e){} ml=null; } if(pills){ pills.remove(); pills=null; } document.body.classList.remove('scaim'); S=null; plan=null; pkey=''; }
/* ---------- πυξίδα: δόνηση στην προτεινόμενη κατεύθυνση ---------- */
function ori(hd){ var p=plan; if(!p||!p.best) return; var d=Math.abs(((hd-p.best.b+540)%360)-180); if(d<=5&&!buzz){ buzz=true; try{ if(navigator.vibrate) navigator.vibrate(80); }catch(e){} } else if(d>10) buzz=false; }
function open(st){ S=st; plan=null; pkey=''; buzz=false; if(!S.tg){ var t=fromTrip()||ls.get(KTG,null)||(S.band&&S.band.sp?[S.band.sp]:[]); S.tg=(t||[]).slice(0,3); } if(S.tg.length) bandFromTg(); }
B.sectAim={_zTxt:function(e){ return zTxt(e); },_pathBad:function(st,b,x,ctx,fine){ var o=S; S=st; try{ return pathBad(b,x,ctx,fine); } finally{ S=o; } },_evalB:function(st,b,ctx){ var o=S; S=st; try{ return evalB(b,ctx); } finally{ S=o; } },_viaTxt:viaTxt,topPad:function(){ var m=window.AlkyonCore&&window.AlkyonCore.map&&window.AlkyonCore.map(); return m?topLimit(hostOf(m))+14:0; },open:open,info:info,chart:chart,map:mapLayer,ori:ori,close:closeAll,dim:function(){ return !!(plan&&(plan.best||plan.line)); },_plan:function(){ return getPlan(); },_grp:grpOf,_setTg:setTg,_nm:function(n){ return cap(shortN(n)); }};
})();

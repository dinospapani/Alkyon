/* Alkyon 4 · m-map-wxcard α (22/12/2026 · Dinos 21/12 22:04 «Εκδοχή 3», 22/12 11:07 «Ναι για όλα», 22/12 22:01 «Οκ»):
   ετικέτα καιρού ΠΑΝΩ στον σταυρό του Χάρτη και βάθος ΚΑΤΩ από αυτόν. Μόνιμη για όλους από το m-wxcard-on (1/1/2027)·
   η πάνω κάρτα (wxtop.js) μένει όπως είναι.
   - Στο τώρα: λευκή · σύμβολο ✓ / ! / ✕ / ☾ + σταθερός άνεμος + κύμα + ρεύμα (αν είναι ανοιχτά τα Ρεύματα), με βέλη «προς τα πού πάει».
   - Εκτός τώρα: σκούρα (navy), μπροστά η ώρα («Τετ 14:00»)· το ρεύμα φεύγει. Ώρα που πέρασε: γκρι, «πέρασε» αντί για σύμβολο, καμία κρίση. «?» όταν δεν φτάνουν τα δεδομένα.
   - Ριπές ΜΟΝΟ όταν αυτές φταίνε («ριπές 25 kn»). Αν φταίει άνεμος ή κύμα, χρωματίζεται η τιμή του. Καταιγίδα: «⚡» δίπλα στο σύμβολο.
   - Κύμα = το κύμα του μοντέλου (με αυτό κρίνονται τα όρια). m-map-wxcard-d (Dinos 25/12 18:05): η «εκτίμηση κύματος κοντά στην ακτή» ΔΕΝ γράφεται, ώσπου να διορθωθεί ο υπολογισμός (θέμα 8, m-coastwave-2).
   - m-map-declutter (Dinos 1/1/2027 10:16, 10:24): ΜΙΑ ετικέτα. 2η σειρά «κύμα ανοιχτά», 3η η εκτίμηση «Alkyon εδώ ≈ …» (ήταν δεύτερη σκούρα ετικέτα κάτω από τον σταυρό). Μπαίνει στην πρώτη θέση που δεν σκεπάζει
     τη θέση του χρήστη, ζώνη, πινέζα, κουμπί ή κάρτα: πάνω → πάνω αριστερά → πάνω δεξιά → κάτω αριστερά → κάτω δεξιά → άκρη του χάρτη («Στον σταυρό») → πρώτη σειρά της κάτω κάρτας. ΠΟΤΕ δεν κρύβεται.
     Πάτημα = αναλυτικά· σύρσιμο που ξεκινά πάνω της κουνά τον χάρτη. Οι τιμές και η κρίση έρχονται από το B.wxTop (ίδια με την πάνω κάρτα).
   NOT VERIFIED ON REAL DEVICE. */
(function(){
'use strict';
var B=window.AK; if(!B) return; var T=B.T, EN=B.EN, HR=3600000;
var KEY='alkyon-v4-wxcard', pill=null, dep=null, raf=0, lastHtml='', lastCls='', lastDep='', depKey='', depVal, depL=null, depT=0, depSeq=0;
var ICO={w:'M3 9h11a3 3 0 1 0-3-3M3 14h15a3 3 0 1 1-3 3',h:'M2 15c3 0 3-5 6.5-5s3.5 5 7 5 3.5-5 6.5-5',c:'M3 8h13m-4-4 4 4-4 4M21 16H8m4 4-4-4 4-4'}; /* m-map-wxcard-c Β12: τι είναι κάθε τιμή (άνεμος, κύμα, ρεύμα) */
function ico(k){ return '<span class="wpi" aria-hidden="true"><svg viewBox="0 0 24 24" width="15" height="15"><path d="'+ICO[k]+'"/></svg></span>'; }
/* m-wxcard-on (Dinos 1/1/2027 19:50, και 26/12 19:40 «Να είναι μόνιμο»): η νέα κάρτα είναι μόνιμη για όλους, χωρίς διακόπτη· παλιό αποθηκευμένο «κλειστή» δεν μετρά. Μόνο τα tests της παλιάς εμφάνισης την κλείνουν, με το `alkyon-v4-wxcard-test` */
var EN_=null; function enabled(){ if(EN_==null){ try{ EN_=B.ls.get(KEY+'-test',false)===true?B.ls.get(KEY,false)===true:true; }catch(e){ EN_=true; } } return EN_; } /* μία ανάγνωση: όχι localStorage σε κάθε καρέ */
function bc(c){ return document.body.classList.contains(c); }
function eligible(){ return bc('mapon')&&bc('mapclean')&&!bc('mappick')&&!bc('replaying')&&!bc('ruling')&&!bc('secton')&&!bc('nocross')&&!bc('ontrip')&&!bc('maptrip'); }
function num(x,d){ return B.num?B.num(x,d):(EN?x.toFixed(d):x.toFixed(d).replace('.',',')); }
function esc(s){ return String(s).replace(/[&<>"]/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }
function pad(n){ return (n<10?'0':'')+n; }
function arrow(deg){ if(deg!=null&&B.mapRot) deg-=B.mapRot(); /* γυρισμένος χάρτης: το βέλος δείχνει πάνω στον χάρτη, όπως οι σταθμοί (ChatGPT P1) */ return B.arrowSvg&&deg!=null?'<span class="wpa" aria-hidden="true">'+B.arrowSvg(((deg%360)+360)%360,'currentColor',14)+'</span>':''; }
function ensure(){ if(pill) return; pill=document.createElement('div'); pill.className='wxpill'; pill.hidden=true; pill.setAttribute('role','button'); pill.tabIndex=0; tapDrag(pill); pill.addEventListener('keydown',function(e){ if(e.key==='Enter'||e.key===' '){ e.preventDefault(); sheet(); } });
  dep=document.createElement('div'); dep.className='wxdep'; dep.hidden=true; document.body.appendChild(pill); document.body.appendChild(dep); }
function hide(){ if(pill&&!pill.hidden){ pill.hidden=true; lastHtml=''; } if(dep&&!dep.hidden){ dep.hidden=true; lastDep=''; } row(null); cur=null; }
function row(r){ try{ return !!(B.wxCard&&B.wxCard.xrow&&B.wxCard.xrow(r)); }catch(e){ return false; } }
/* τι γράφει η ετικέτα: καθαρή συνάρτηση (για τα tests). o = {land,w,d,g,h,hd,cur:{kn,dir}|null,lv,cz:{k,lv},dh,ms}· σε στεριά χωρίς κύμα και ρεύμα */
function build(o){ var X=B.wxTop&&B.wxTop.fmt, wt=X?X.wind:function(k){ return Math.round(k)+' kn'; }, vt=X?X.wave:function(m){ return num(m,1)+' m'; };
  var away=!!o.dh, past=o.dh<0, lv=past?-1:o.lv, k=lv<0?'':(o.cz?o.cz.k:''), /* ώρα που πέρασε: τιμές ναι, κρίση όχι */ cl=lv===2?'bad':lv===1?'warn':lv===0?'ok':'na', nightOnly=k==='night';
  var sym=lv===2?'✕':lv===1?(nightOnly?'☾':'!'):lv===0?'✓':past?T('πέρασε','past'):'?', parts=[], say=[];
  if(away){ var dt=new Date(o.ms), tl=X?X.hour(o.ms,true):pad(dt.getHours())+':00'; parts.push('<b class="wpt">'+esc(tl)+'</b>'); say.push(tl); }
  parts.push('<span class="wps '+(past?'past':nightOnly?'night':cl)+'">'+sym+(k==='storm'||k==='cap'?' ⚡':'')+(lv===0?'<em>'+T('καιρός','weather')+'</em>':'')+'</span>'); /* το «✓» λέει μόνο για τα όρια καιρού, όχι ασφάλεια ή άδεια ψαρέματος */
  say.push(lv===2?T('εκτός ορίων','over your limits'):lv===1?(nightOnly?T('νύχτα','night'):T('προσοχή','caution')):lv===0?T('ο καιρός είναι μέσα στα όριά σου','weather within your limits'):past?T('ώρα που πέρασε','past hour'):T('χωρίς συμπέρασμα','no verdict'));
  if(k==='storm') say.push(T('καταιγίδα','thunderstorm')); else if(k==='cap') say.push(T('πιθανή καταιγίδα','thunderstorm possible')); else if(k==='obs') say.push(T('σταθμός κοντά μετρά πάνω από το όριό σου','a nearby station measures over your limit'));
  if(k==='own') say.push(T('η εκτίμηση Alkyon περνά το όριό σου','the Alkyon estimate is over your limit')); /* m-own-big: τα «ανοιχτά» δεν υπογραμμίζονται, δεν φταίνε αυτά */
  if(!o.mini){
  if(o.w!=null){ var g=k==='gust'&&o.g!=null?' <b class="wpg '+cl+'">'+T('ριπές ','gusts ')+esc(wt(o.g))+'</b>':''; parts.push('<span class="wpv'+(k==='wind'?' '+cl:'')+'">'+(o.ic?ico('w'):'')+arrow(o.d!=null?o.d+180:null)+esc(wt(o.w))+'</span>'+g); say.push(T('άνεμος ','wind ')+wt(o.w)+(g?T(', ριπές ',', gusts ')+wt(o.g):'')); }
  var two=!!o.off; if(o.h!=null&&!o.land){ if(!two) parts.push('<span class="wpv'+(k==='wave'||k==='steep'?' '+cl:'')+'">'+(o.ic?ico('h'):'')+arrow(o.hd!=null?o.hd+180:null)+esc(vt(o.h))+'</span>'); say.push((o.off?T('κύμα ανοιχτά ','open-sea waves '):T('κύμα ','waves '))+vt(o.h)); }
  if(!away&&!o.land&&o.cur&&o.cur.kn!=null){ var ck=num(o.cur.kn,1)+' kn'; parts.push('<span class="wpv wpc">'+(o.ic?ico('c'):'')+arrow(o.cur.dir)+esc(ck)+'</span>'); say.push(T('ρεύμα ','current ')+ck); }
  } /* m-map-wxcard γ: με ανοιχτή την κάτω κάρτα οι τιμές φαίνονται εκεί· στον σταυρό μένουν ώρα και σύμβολο (Βήμα 0 §4.2) */
  if(k==='miss'&&o.g==null) say.push(T('χωρίς δεδομένα ριπών','no gust data'));
  if(o.ind&&!past) say.push(T('ενδεικτική εκτίμηση','indicative estimate'));
  var wc=k==='wave'||k==='steep'?' '+cl:'', l2=o.off&&!o.mini&&o.h!=null&&!o.land?'<span class="wp2"><span>'+T('Ανοιχτά','Open sea')+'</span> <span class="wpv'+wc+'">'+(o.ic?ico('h'):'')+arrow(o.hd!=null?o.hd+180:null)+'<b>'+esc(vt(o.h))+'</b></span></span>':'', l3=''; /* δύο τιμές κύματος, η καθεμιά με το όνομά της */
  if(o.own&&o.own.v!=null&&o.own.n&&!o.mini&&!o.land){ var wt3=o.own.warn?T('πάνω από το όριό σου','over your limit'):T('ίσως ψηλότερο','may be higher'); l3='<span class="wp3'+(o.own.warn?' warn':'')+'"><span>'+T('Εκτίμηση εδώ ','Estimate here ')+'<b>'+esc(o.own.n)+'</b><i>,</i></span> <span>'+wt3+'</span></span>'; say.push(T('εκτίμηση Alkyon εδώ ','Alkyon estimate here ')+o.own.n.replace('≈ ',T('περίπου ','about '))+', '+wt3); } /* ο αριθμός ποτέ χωρίς «ίσως ψηλότερο» ή «πάνω από το όριό σου» */
  return {v:(past?'':sym+(k==='storm'||k==='cap'?' ⚡':'')+' ')+say[away?1:0],html:'<span class="wp1">'+parts.join('<i class="wpd" aria-hidden="true">·</i>')+'</span>'+l2+l3,cls:(past?'away past ':away?'away ':'')+(o.ind&&!past?'ind ':'')+cl,say:EN?say.join(', '):say.join(', ').replace(/(\d)\.(\d)/g,'$1,$2')}; } /* το aria-label δεν περνά από τον μετατροπέα δεκαδικών της σελίδας */
function coastVal(lat,lon,h){ if(h==null) return ''; var r=null; try{ var S=window.AlkyonSeaState; r=S&&S.pointInfo?S.pointInfo(lat,lon):null; }catch(e){}
  if(!r||!(r.hs>=0)||Math.abs(r.hs-h)<0.2) return ''; var X=B.wxTop&&B.wxTop.fmt; return X?X.wave(r.hs):num(r.hs,1)+' m'; }
function coastTxt(lat,lon,h){ var v=coastVal(lat,lon,h); return v?T('εκτίμηση κύματος κοντά στην ακτή ≈ ','estimated nearshore waves ≈ ')+v:''; }
/* Β12: αν δεν χωρά στην οθόνη, φεύγουν πρώτα τα εικονίδια, μετά το ρεύμα· ποτέ τιμή που φταίει */
function fit(){ pill.classList.remove('noic','nocur','noar','two'); pill.style.maxWidth=''; if(tight()) pill.classList.add('noic'); if(tight()) pill.classList.add('nocur'); if(tight()) pill.classList.add('noar'); if(tight()){ var s=span(); pill.style.maxWidth=(s[1]-s[0])+'px'; pill.classList.add('two'); } } /* σειρά: εικονίδια, ρεύμα, βέλη, μετά δεύτερη σειρά· ποτέ αριθμός */
/* κουμπιά της στήλης (θέση, στρώματα, καμπανάκι, πυξίδα) στο ύψος της ετικέτας: ποτέ πάνω σε τιμή (26/12 02:51 Dinos «Ναι»: «0,2 m» φαινόταν «0») */
var BTN='.gpsb,.mclay,.mapbar>.bellb,.mo-btn,.mo-n';
function shown(e){ var r=e.getBoundingClientRect(); if(!r.width||!r.height) return null; var c=getComputedStyle(e); return c.visibility==='hidden'||c.display==='none'||+c.opacity<0.1?null:{left:r.left,top:r.top,right:r.right,bottom:r.bottom}; }
function avail(y0,y1){ var L=8, R=window.innerWidth-8, m=window.innerWidth/2; [].forEach.call(document.querySelectorAll(BTN),function(e){ var r=shown(e); if(!r||r.bottom<=y0||r.top>=y1) return; if((r.left+r.right)/2>m) R=Math.min(R,r.left-6); else L=Math.max(L,r.right+6); }); return [L,R]; }
var cxy=null; function span(){ var h=pill.offsetHeight||32; return cxy?avail(cxy.y-20-h-4,cxy.y-16):[8,window.innerWidth-8]; }
function tight(){ var s=span(), k=pill.querySelector('.wp1'); return pill.scrollWidth>pill.clientWidth+1||!!(k&&k.scrollWidth>k.clientWidth+1)||pill.offsetWidth>s[1]-s[0]; }
/* ---------- πού μπαίνει η ετικέτα ---------- */
/* σημείο του χάρτη → οθόνη· με γυρισμένο χάρτη το αντίστροφο του AlkyonOrient.local (στροφή και μετατόπιση) */
function scr(c,box,O){ if(!O) return {x:box.left+c.x,y:box.top+c.y}; var a=O.local(0,0), b=O.local(100,0), d=O.local(0,100); if(!a||!b||!d) return null; var ux=(b.x-a.x)/100, uy=(b.y-a.y)/100, vx=(d.x-a.x)/100, vy=(d.y-a.y)/100, D=ux*vy-uy*vx, X=c.x-a.x, Y=c.y-a.y; return D?{x:(X*vy-Y*vx)/D,y:(Y*ux-X*uy)/D}:null; }
function hit(a,b,g){ g=g||0; return a.left<b.right+g&&a.right>b.left-g&&a.top<b.bottom+g&&a.bottom>b.top-g; }
/* ορθογώνιο και πολύγωνο ακουμπούν: κορυφή μέσα, γωνία μέσα ή πλευρά που περνά. Όχι δείγματα: μια στενή ζώνη έπεφτε ανάμεσα στα 8 σημεία του παλιού ελέγχου */
function polyHit(r,p){ var n=p.length, i, j, ins=false, x=r.left, y=r.top; for(i=0;i<n;i++) if(p[i][0]>=r.left&&p[i][0]<=r.right&&p[i][1]>=r.top&&p[i][1]<=r.bottom) return true;
  for(i=0,j=n-1;i<n;j=i++){ var a=p[i], b=p[j]; if(((a[1]>y)!==(b[1]>y))&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0]) ins=!ins;
    if(Math.max(a[0],b[0])<r.left||Math.min(a[0],b[0])>r.right||Math.max(a[1],b[1])<r.top||Math.min(a[1],b[1])>r.bottom) continue; /* η πλευρά μπορεί να περνά: οι 4 γωνίες από τις δύο μεριές της */
    var s0=0; [[r.left,r.top],[r.right,r.top],[r.left,r.bottom],[r.right,r.bottom]].forEach(function(q){ var c=(b[0]-a[0])*(q[1]-a[1])-(b[1]-a[1])*(q[0]-a[0]); s0|=c>0?1:c<0?2:3; }); if(s0===3) return true; } return ins; }
function theMap(){ try{ return window.AlkyonCore.map(); }catch(e){ return null; } }
/* ζώνες του ορατού χάρτη σε σημεία οθόνης. Κρατιούνται όσο μένουν ίδια: θέση χάρτη, θέση του χάρτη στην οθόνη, ΠΟΙΕΣ ζώνες (όχι μόνο πόσες), μέρα, τρόπος ψαρέματος (B.zonesSig). Σφάλμα → δεν κρατιέται ως «καμία ζώνη» */
var zc={k:'',p:[]};
function zones(mk){ if(!B.zonesIn) return []; var m=theMap(); if(!m) return []; var box=m.getContainer().getBoundingClientRect(), k=[mk,Math.round(box.left),Math.round(box.top),Math.round(box.width),Math.round(box.height),B.zonesSig?B.zonesSig():Math.random()].join('|'); if(k===zc.k) return zc.p;
  var b=m.getBounds(), O=window.AlkyonOrient, rot=!!(O&&O.on&&O.on()), out=[]; try{ B.zonesIn([b.getSouth(),b.getWest(),b.getNorth(),b.getEast()]).forEach(function(r){ var p=[]; r.forEach(function(q){ var c=m.latLngToContainerPoint([q[0],q[1]]), s=scr(c,box,rot?O:null); if(s) p.push([s.x,s.y]); }); if(p.length>2) out.push(p); }); }catch(e){ return out; } zc={k:k,p:out}; return out; }
function mapKey(){ var m=theMap(); if(!m) return ''; var c=m.getCenter(); return [c.lat.toFixed(6),c.lng.toFixed(6),m.getZoom(),Math.round((B.mapRot?B.mapRot():0)*10),window.innerWidth,window.innerHeight].join('|'); }
/* η θέση του χρήστη και η πινέζα πρόγνωσης (κύκλος και όνομα) */
function marks(){ var a=[]; [].forEach.call(document.querySelectorAll('.mk.me i'),function(e){ var r=shown(e); if(r&&r.right>0&&r.left<window.innerWidth) a.push({left:r.left-4,top:r.top-4,right:r.right+4,bottom:r.bottom+4}); });
  [].forEach.call(document.querySelectorAll('.fcpmk .fcpt,.fcpmk b'),function(x){ var q=shown(x); if(q) a.push(q); }); return a; }
function hard(){ var a=[]; try{ a=B.mapObs?B.mapObs():[]; }catch(e){} var h=0; try{ h=B.wxCard&&B.wxCard.xrowH?B.wxCard.xrowH():0; }catch(e){} if(h){ var c=document.querySelector('.wxcard'), t=c&&c.getBoundingClientRect().top; a.forEach(function(r){ if(Math.abs(r.top-t)<1) r.top+=h; else if(r.bottom<=t+2&&r.bottom>t-30){ r.top+=h; r.bottom+=h; } /* η αναφορά πηγών κάθεται πάνω στην κάρτα */ }); } /* η σειρά που έβαλε η ίδια δεν μετρά: αλλιώς θα πηγαινοερχόταν */ return a; }
function safeTop(){ return (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--safe-t'))||0)+4; }
/* θέσεις γύρω από τον σταυρό· w,h της ετικέτας, d = το βάθος κάτω από τον σταυρό */
function slots(x,y,w,h,d){ var u=y-20, lo=(d?Math.max(d.bottom,y+20):y+14)+6; return {t:[x-w/2,u-h],tl:[x-10-w,u-h],tr:[x+10,u-h],bl:[x-10-w,lo],br:[x+10,lo]}; }
var ORD=['t','tl','tr','bl','br'], cur=null, moving=false, mvT0=0; /* cur = {s:θέση, k:χάρτης, o:κουμπιά και κάρτες, v:όλα} */
function spot(n,w,h,env){ var x, y, c, L; if(n==='el'||n==='et'){ x=8; var cd=document.querySelector('.wxcard'), cr=cd&&shown(cd), xh=0; try{ xh=B.wxCard.xrowH(); }catch(e){} if(n==='el'){ var ct=cr?cr.top+xh:window.innerHeight-90; y=ct-8-h; env.hard.forEach(function(r){ if(r.bottom<=ct+2&&r.bottom>ct-30&&r.right-r.left>r.bottom-r.top) y=Math.min(y,r.top-6-h); }); /* πάνω από την αναφορά πηγών, που κάθεται πάνω στην κάρτα */ } else { y=env.top; env.hard.forEach(function(r){ if(r.top<window.innerHeight*.3&&r.right-r.left>window.innerWidth*.5&&r.bottom+6>y) y=r.bottom+6; }); } }
  else { var dn=env.dep?env.dep.bottom:0; env.marks.forEach(function(m){ if(m.left<env.x+40&&m.right>env.x-40&&m.top>env.y-20&&m.bottom<env.y+90) dn=Math.max(dn,m.bottom); }); /* η θέση σου κοντά κάτω από τον σταυρό: οι κάτω θέσεις αρχίζουν κάτω από αυτήν */ c=slots(env.x,env.y,w,h,dn?{bottom:dn}:null)[n]; x=c[0]; y=c[1]; }
  L=avail(y-4,y+h+4); if(w>L[1]-L[0]) return null; x=Math.min(Math.max(x,L[0]),L[1]-w); var r={left:x,top:y,right:x+w,bottom:y+h}; if(r.top<env.top||r.bottom>window.innerHeight-4) return null;
  if(env.hard.some(function(o){ return hit(r,o,2); })||env.marks.some(function(o){ return hit(r,o,2); })||(env.dep&&hit(r,env.dep,2))||hit(r,{left:env.x-13,top:env.y-13,right:env.x+13,bottom:env.y+13})) return null;
  var big={left:r.left-2,top:r.top-2,right:r.right+2,bottom:r.bottom+2}; return env.zones.some(function(p){ return polyHit(big,p); })?null:r; }
/* μακριά από τον σταυρό (όχι ακριβώς από πάνω) → γράφει «Στον σταυρό», ώστε να μη μοιάζει να μιλά για το σημείο που σκεπάζει */
function off(v){ pill.classList.toggle('off',!!v); }
function put(r){ pill.style.left=Math.round((r.left+r.right)/2)+'px'; pill.style.top=Math.round(r.bottom)+'px'; }
function sig(a){ return a.map(function(r){ return [r.left,r.top,r.right,r.bottom].map(Math.round).join(); }).join(';'); }
function lay(R,force){ if(!cxy||pill.hidden&&!(cur&&cur.s==='card')) return; if(moving&&cur&&cur.s!=='card'&&cur.w===pill.offsetWidth&&cur.h===pill.offsetHeight) return;
  var mk=mapKey(), env={x:cxy.x,y:cxy.y,top:safeTop(),hard:hard(),marks:marks(),dep:dep.hidden?null:shown(dep)}, ok=sig(env.hard)+'#'+cxy.x+','+cxy.y; env.zones=zones(mk);
  if(cur&&cur.s==='card') pill.hidden=false; /* για μέτρηση· κρύβεται πάλι πιο κάτω, στο ίδιο καρέ */
  var edge=cur&&(cur.s==='el'||cur.s==='et'), v=[mk,ok,sig(env.marks),env.dep?sig([env.dep]):'',R.html,R.cls,zc.k,pill.style.fontSize].join('~'); if(!force&&cur&&cur.v===v){ if(cur.s==='card') pill.hidden=true; return; }
  var same=cur&&cur.k===mk&&cur.o===ok, n=null, r=null, st=cur?cur.s:'';
  pill.classList.toggle('edge',!!(same&&edge)); off(st&&st!=='t'&&same); fit(); var w=pill.offsetWidth, h=pill.offsetHeight;
  if(same&&st==='card') n='card'; else if(same&&(r=spot(st,w,h,env))) n=st; /* ακίνητος χάρτης: μένει όπου είναι όσο δεν σκεπάζει κάτι */
  if(!n){ pill.classList.remove('edge'); for(var i=0;i<5&&!n;i++){ if(i<2){ off(i); fit(); w=pill.offsetWidth; h=pill.offsetHeight; } if((r=spot(ORD[i],w,h,env))) n=ORD[i]; } }
  if(!n){ pill.classList.add('edge'); off(1); fit(); w=pill.offsetWidth; h=pill.offsetHeight; if((r=spot('el',w,h,env))) n='el'; else if((r=spot('et',w,h,env))) n='et'; }
  if(!n) n='card'; if(n==='card'&&!row(R)){ pill.classList.remove('edge'); off(0); fit(); w=pill.offsetWidth; h=pill.offsetHeight; var c=slots(env.x,env.y,w,h,env.dep).t, L=avail(c[1]-4,c[1]+h+4), x=Math.max(L[0],Math.min(c[0],L[1]-w)); r={left:x,top:c[1],right:x+w,bottom:c[1]+h}; n='t'; } /* χωρίς κάτω κάρτα: ποτέ κρυμμένη */
  if(n!=='card'){ put(r); if(st==='card') setTimeout(sync,350); /* φεύγει η σειρά της κάρτας → κατεβαίνει η αναφορά πηγών· ξανακρίνει, να μην τη σκεπάζει */ row(null); } pill.hidden=n==='card'; cur={s:n,k:mk,o:ok,v:v,w:w,h:h}; try{ if(B.ovSoon) B.ovSoon(); if(B.ownZone&&B.ownZone.intro) B.ownZone.intro(); }catch(e){} }
/* πάτημα → αναλυτικά. Σύρσιμο: ο χάρτης το παίρνει ως σύρσιμο ποντικιού (ο δρόμος που έχει ήδη το Leaflet για υπολογιστή), άρα η ετικέτα δεν «κλειδώνει» κομμάτι του χάρτη */
function tapDrag(el){ var p=null, t0=0, two=false;
  function ev(n,x,y){ var m=theMap(), O=window.AlkyonOrient; if(!m) return; try{ if(O&&O.on&&O.on()) m.getContainer().dispatchEvent(new PointerEvent('pointer'+n,{bubbles:true,cancelable:true,pointerId:991,isPrimary:true,button:0,clientX:x,clientY:y})); /* γυρισμένος χάρτης: το σύρσιμο το κάνει το orient.js */
      else m.getPane('mapPane').dispatchEvent(new MouseEvent('mouse'+n,{bubbles:true,cancelable:true,view:window,button:0,buttons:n==='up'?0:1,clientX:x,clientY:y})); }catch(e){} }
  function stop(e){ if(p&&p.d){ ev('up',e.clientX,e.clientY); t0=Date.now(); } p=null; }
  el.addEventListener('pointerdown',function(e){ if(p||two||e.button>0) return; p={id:e.pointerId,x:e.clientX,y:e.clientY,d:false}; try{ el.setPointerCapture(e.pointerId); }catch(x){} });
  el.addEventListener('pointermove',function(e){ if(!p||e.pointerId!==p.id) return; if(!p.d){ if(Math.abs(e.clientX-p.x)<6&&Math.abs(e.clientY-p.y)<6) return; p.d=true; ev('down',p.x,p.y); } ev('move',e.clientX,e.clientY); });
  function end(e){ if(p&&e.pointerId===p.id) stop(e); } el.addEventListener('pointerup',end); el.addEventListener('pointercancel',end);
  /* δύο δάχτυλα (ζουμ, περιστροφή) που ξεκινούν πάνω της: πάνε στον χάρτη */
  ['touchstart','touchmove','touchend','touchcancel'].forEach(function(n){ el.addEventListener(n,function(e){ if(!two&&!(e.touches&&e.touches.length>1)) return; if(!two){ two=true; if(p) stop({clientX:p.x,clientY:p.y}); } e.stopPropagation(); if(e.cancelable) e.preventDefault(); var m=theMap(); try{ if(m) m.getContainer().dispatchEvent(new TouchEvent(n,{bubbles:true,cancelable:true,touches:[].slice.call(e.touches),targetTouches:[].slice.call(e.targetTouches),changedTouches:[].slice.call(e.changedTouches)})); }catch(x){} if(!e.touches.length){ two=false; t0=Date.now(); } },{passive:false}); });
  el.addEventListener('wheel',function(e){ var m=theMap(); if(!m) return; e.preventDefault(); try{ m.getContainer().dispatchEvent(new WheelEvent('wheel',{bubbles:true,cancelable:true,deltaY:e.deltaY,deltaMode:e.deltaMode,clientX:e.clientX,clientY:e.clientY})); }catch(x){} },{passive:false});
  el.addEventListener('click',function(e){ e.stopPropagation(); if(Date.now()-t0<400) return; sheet(); }); }
var now0=null; /* τι δείχνει τώρα η ετικέτα, για το φύλλο */
function sheet(){ var o=now0, h=B.h; if(!o||!h||!B.sheet) return; var X=B.wxTop&&B.wxTop.fmt, wt=X?X.wind:function(k){ return Math.round(k)+' kn'; }, vt=X?X.wave:function(m){ return num(m,1)+' m'; }, rows=h('dl',{class:'wpsh'});
  function add(l,v,c){ rows.append(h('div',null,h('dt',{text:l}),h('dd',{class:c||null,html:v}))); } var bad=function(k){ return o.cz&&o.cz.k===k&&o.lv>0&&o.dh>=0?'bad':null; };
  if(o.w!=null) add(T('Άνεμος','Wind'),arrow(o.d!=null?o.d+180:null)+esc(wt(o.w)),bad('wind')); if(o.g!=null) add(T('Ριπές','Gusts'),esc(wt(o.g)),bad('gust'));
  if(!o.land){ if(o.h!=null) add(T('Κύμα ανοιχτά','Open-sea waves'),arrow(o.hd!=null?o.hd+180:null)+esc(vt(o.h)),bad('wave')); var w=o.ow; if(w) add(T('Εκτίμηση Alkyon εδώ','Alkyon estimate here'),w.v!=null&&w.n?esc(w.n):T('χωρίς αριθμό, κοίτα τα ανοιχτά','no number, use the open sea'),w.warn?'bad':null);
    if(!o.dh&&o.cur&&o.cur.kn!=null) add(T('Ρεύμα','Current'),arrow(o.cur.dir)+esc(num(o.cur.kn,1)+' kn')); } if(curDep) add(T('Βάθος','Depth'),esc(curDep.replace(/^(βάθος|depth) /,'')));
  var tl=X?X.hour(o.ms,true):''; B.sheet({stack:true,title:T('Στον σταυρό, ','At the crosshair, ')+(o.dh?tl:T('τώρα','now')),body:h('div',null,h('p',{class:'sub wpshv',text:o.v}),rows,
    o.ow&&o.ow.v!=null?h('p',{class:'sub',text:T('Εκτίμηση Alkyon: δοκιμή. Το πραγματικό κύμα μπορεί να είναι ψηλότερο.','Alkyon estimate: a trial. Real waves may be higher.')}):null,
    o.lv===0&&o.dh>=0?h('p',{class:'sub',text:T('Το «✓» αφορά μόνο τον καιρό και τα όρια που έβαλες. Δεν λέει ότι είναι ασφαλές ή ότι επιτρέπεται το ψάρεμα.','The “✓” is only about the weather and the limits you set. It does not mean it is safe or that fishing is allowed.')}):null,
    o.off?h('p',{class:'sub',text:o.off}):null,
    B.ownZone&&B.ownZone.can()?h('button',{type:'button',class:'linkbtn wpdq',text:T('Τι είναι οι τελείες στη θάλασσα; ›','What are the dots on the sea? ›'),onclick:function(){ B.ownZone.sheet(); }}):null)}); }
function depTxt(d,L){ var lk=L&&L.k; if(L&&L.m&&d>0) lk=/^(land|edge)$/.test(lk)?'m':''; if(lk==='land') return T('Στεριά','Land'); if(lk==='edge') return T('Ακτή ή βράχια · βάθος άγνωστο','Shore or rocks · depth unknown'); if(d==null||!(d>0)) return ''; var U=window.AlkyonUnits, s=''; var v=d<10?Math.round(d*10)/10:Math.round(d); try{ s=U&&U.depth?U.depth(v):''; }catch(e){} return T('βάθος ≈ ','depth ≈ ')+(s||v+' m')+(!L||L.m?(lk==='m'?T(' · μετρημένο δίπλα',' · measured nearby'):''):lk==='unknown'&&L.cov?T(' · ανεπιβεβαίωτο',' · unconfirmed'):lk==='sea'&&L.near?T(' · κοντά σε ακτή',' · close to shore'):''); } /* ρηχά: ένα δεκαδικό */
function askDepth(c){ var k=c.lat.toFixed(5)+','+c.lng.toFixed(5); if(k===depKey) return; depKey=k; depVal=undefined; depL=null; /* m-depth-land: 5 δεκαδικά (~1 m)· με 3 το βάθος της θάλασσας έμενε πάνω στο νησάκι */ clearTimeout(depT); /* νέο σημείο: το παλιό βάθος κρύβεται ώσπου να έρθει το νέο */ var seq=++depSeq;
  depT=setTimeout(function(){ if(!B.depthAt){ depKey=''; return; } var land=isLand(c);
    if(land){ depVal=null; depL={k:'land'}; sync(); return; }
    try{ B.depthAt(c.lat,c.lng).then(function(d){ if(seq!==depSeq) return; var sr=B.lastDepthSrc; depL=B.landPtNow?B.landPtNow(c.lat,c.lng):null; if(depL&&d!=null&&(sr==='sounder'||sr==='mine')) depL=Object.assign({m:1},depL); depVal=d; if(d==null&&!(depL&&(depL.k==='land'||depL.k==='edge'))) depKey=''; sync(); },function(){ if(seq===depSeq){ depVal=null; depKey=''; sync(); } }); }catch(e){ depVal=null; depKey=''; } },350); }
function isLand(c){ if(B.landIs) return B.landIs(c.lat,c.lng); var ld=null; try{ ld=B.landAt?B.landAt(c.lat,c.lng):null; }catch(e){} return ld===1||ld===true; } /* ίδιος έλεγχος με το seaPt της πάνω κάρτας */
function place(){ var o=B.crossXY, map=null; try{ map=window.AlkyonCore.map(); }catch(e){} if(!o||!map) return false;
  var mc=map.getContainer(); mc=mc.parentNode&&mc.parentNode.classList.contains('mapbox')?mc.parentNode:mc; var R=mc.getBoundingClientRect(), x=Math.round(R.left+o.x), y=Math.round(R.top+o.y);
  cxy={x:x,y:y}; dep.style.left=x+'px'; dep.style.top=(y+20)+'px'; return true; }
var roDone=false, curDep='';
function paint(){ raf=0; if(!enabled()||!eligible()){ hide(); return; } ensure();
  if(!roDone&&window.ResizeObserver){ var wt0=document.querySelector('div.wxtop'); if(wt0){ roDone=true; try{ new ResizeObserver(function(){ setTimeout(sync,90); }).observe(wt0); }catch(e){} } } /* η πάνω κάρτα άλλαξε ύψος → ο σταυρός μετακινείται λίγο μετά */ var c=null; try{ c=(B.crossFrozen&&B.crossFrozen())||B.crossLL||(B.crossAt&&B.crossAt()); }catch(e){} if(!c||!place()){ hide(); return; }
  var Wt=B.wxTop, s=null, i=-1, cu=null; if(Wt&&Wt.active&&Wt.active()){ try{ s=Wt.series(); i=Wt.idx(); cu=Wt.cur(); }catch(e){ s=null; } }
  var own=null, R=null, bo=null, dOpen=!!(B.wxCard&&B.wxCard.open&&B.wxCard.open());
  var ms=s&&i>=0?s.ms[i]:null, n0=Math.floor(Date.now()/HR)*HR, dh=ms!=null?Math.round((ms-Wt.nowMs())/HR):NaN; if(ms!=null&&ms<n0&&dh>=0) dh=Math.round((ms-n0)/HR); /* παλιό «τώρα» του ανέμου: το «πέρασε» το κρίνει το ρολόι */
  if(cu&&cu.obs) dh=dh<0?dh:0; /* εικόνα ραντάρ / δορυφόρου: τιμές της ώρας του ανέμου, χωρίς ώρα πρόγνωσης μπροστά */
  if(s&&i>=0&&cu&&isFinite(dh)&&(cu.obs||Math.abs(cu.ms-ms)<=HR)&&(s.w[i]!=null||s.h[i]!=null||s.lv[i]===2)){ var cur=null; try{ cur=B.curNear?B.curNear(c.lat,c.lng):null; }catch(e){}
    var land=isLand(c), cz=Wt.cause(s,i), lvv=Wt.lvOf?Wt.lvOf(s,i,cz):s.lv[i]>=0?Math.max(s.lv[i],cz.lv):s.lv[i], ax=false, ag=function(){ return ax||!!(s.aged&&s.aged[i]&&lvv<0); }; /* m-map-offwx: «?» επειδή κάτι είναι παλιό */ /* η πάνω κάρτα ανεβάζει 0→1 και από το πλέγμα της Βροχής (lvMap)· ποτέ «✓ ⚡» */
    try{ if((lvv===0||ag())&&B.wxCard&&B.wxCard.stormDay&&B.wxCard.stormDay(ms)){ lvv=1; cz={k:'cap',lv:1}; } }catch(e){} /* m-map-wxcard γ: μέρα με καταιγίδα → καμία ώρα της σκέτο «✓», ίδια με την κάτω κάρτα */
    try{ if((lvv===0||cz.k==='night')&&Wt.stale&&Wt.stale()){ lvv=-1; cz={k:'',lv:-1}; ax=true; } }catch(e){} /* m-map-wxcard-c: με παλιά δεδομένα κανένα «✓» ούτε στον σταυρό */
    try{ if((lvv===0||cz.k==='night'||ag())&&!s.land&&!s.edge&&ms>=n0&&B.wxCard&&B.wxCard.ownOver&&B.wxCard.ownOver(c,ms,s.h[i],Wt.limOf(s,i).wave)){ lvv=1; cz={k:'own',lv:1}; } }catch(e){} /* m-coast-num: ίδια με την κάτω κάρτα */
    if(s.land||((s.edge||s.unk)&&(lvv===0||cz.k==='night'))){ lvv=-1; cz={k:'',lv:-1}; } /* m-map-wxcard-d */
    try{ if((lvv===0||cz.k==='night')&&Wt.sdUnk&&Wt.sdUnk(s,ms)){ lvv=-1; cz={k:'',lv:-1}; } }catch(e){} /* m-map-storm-edge: ίδιος κανόνας με την ταινία */
    var ind=false; try{ ind=!!(B.wxUnc&&B.wxUnc.at&&B.wxUnc.at(ms).ind); }catch(e){}
    if(!land&&!s.edge&&ms>=n0&&s.h[i]!=null) try{ own=B.wxCard&&B.wxCard.own?B.wxCard.own(c,ms,s.h[i],Wt.limOf(s,i).wave):null; }catch(e){} /* m-own-big: κλειστή κάρτα → η εκτίμηση κάτω από τον σταυρό */
    var mini=!!(B.wxCard&&B.wxCard.open&&B.wxCard.open()), bo={off:!!(own||(B.ownZone&&B.ownZone.shown())),own:own,mini:mini,ic:1,ind:ind,land:land,w:s.w[i],d:s.d[i],g:s.g[i],h:s.h[i],hd:s.hd[i],cur:cur,lv:lvv,cz:cz,dh:dh,ms:ms}, r=build(bo);
    var oT=Wt.offTxt?Wt.offTxt(s):''; if(oT) r.say+=', '+oT; /* m-map-offwx: και ο αναγνώστης οθόνης λέει από πότε είναι */ now0=Object.assign({},bo,{ow:own,off:oT,v:r.v+(oT?' · '+oT:'')}); r.say+=T('. Άνοιξε αναλυτικά','. Open details'); R=r; if(r.html!==lastHtml){ pill.innerHTML='<b class="wpx">'+T('Στον σταυρό','At crosshair')+'</b>'+r.html; lastHtml=r.html; } if(pill.getAttribute('aria-label')!==r.say) pill.setAttribute('aria-label',r.say); if(r.cls!==lastCls){ var kp=['noic','nocur','noar','two','edge','off'].filter(function(q){ return pill.classList.contains(q); }); pill.className='wxpill '+r.cls+(kp.length?' '+kp.join(' '):''); lastCls=r.cls; } if(!(cur&&cur.s==='card')) pill.hidden=false;
  } else { if(!pill.hidden||cur){ pill.hidden=true; lastHtml=''; } row(null); cur=null; now0=null; }
  askDepth(c); var dt=depTxt(depVal,depL); if(dt!==curDep){ curDep=dt; try{ if(B.wxCard) B.wxCard.sync(); }catch(e){} }
  var lt=dt&&!dOpen?dt.replace(/^(βάθος|depth) /,''):''; /* m-map-declutter: κάτω από τον σταυρό μόνο το βάθος, «≈ 81 m» */ if(lt!==lastDep){ dep.textContent=lt; lastDep=lt; } if(dep.getAttribute('aria-label')!==dt) dep.setAttribute('aria-label',dt); dep.hidden=!lt; depFit(); if(R) lay(R); }
/* το βάθος δεν πέφτει κάτω από κουμπί (πάει πλάι ή στενεύει) και, με τον χάρτη ακίνητο, κατεβαίνει λίγο αν σκεπάζει ζώνη ή τη θέση σου */
function depFit(){ dep.style.marginLeft=''; dep.classList.remove('two'); if(dep.hidden){ dep.style.marginTop=''; return; } if(moving) return; dep.style.marginTop='';
  var r=dep.getBoundingClientRect(), S=avail(r.top-4,r.bottom+4); if(r.width>S[1]-S[0]){ dep.classList.add('two'); r=dep.getBoundingClientRect(); } var d=0; if(r.right>S[1]) d=S[1]-r.right; if(r.left+d<S[0]) d=S[0]-r.left; dep.style.marginLeft=d?Math.round(d)+'px':'';
  var Z=zones(mapKey()), M=marks(), q={left:r.left+d,right:r.right+d,top:r.top,bottom:r.bottom}; function bad(a){ var t={left:q.left-2,right:q.right+2,top:q.top+a-2,bottom:q.bottom+a+2}; return Z.some(function(p){ return polyHit(t,p); })||M.some(function(m){ return hit(t,m); }); }
  if(bad(0)) for(var a=14;a<=70;a+=14) if(!bad(a)){ dep.style.marginTop=a+'px'; break; } }
function sync(){ if(raf) return; raf=requestAnimationFrame(paint); }
var hooked=false; function hook(){ if(hooked) return; var map=null; try{ map=window.AlkyonCore.map(); }catch(e){} if(!map) return; hooked=true; var mvT=0; map.on('move',function(){ if(!enabled()) return; var t=Date.now(); if(t-mvT<160) return; mvT=t; sync(); }); map.on('movestart zoomstart',function(){ mv(true); }); map.on('moveend zoomend resize',function(){ mv(false); sync(); }); window.addEventListener('alkyon-rot',function(){ var a=B.mapRot?B.mapRot():0; if(Math.abs(a-rot0)>.5){ rot0=a; mv(true,500); } /* το γεγονός έρχεται και χωρίς νέα γωνία */ }); window.addEventListener('alkyon-rotend',function(){ mv(false); sync(); }); window.addEventListener('alkyon-pos',sync); }
var mvF=0, rot0=0; function mv(v,ms){ moving=v; clearTimeout(mvF); if(v) mvF=setTimeout(function(){ moving=false; sync(); },ms||1500); } /* ασφάλεια: αν δεν έρθει τέλος κίνησης */
window.addEventListener('alkyon-windhour',sync); window.addEventListener('alkyon-seareg',sync); window.addEventListener('alkyon-landpt',function(){ depKey=''; sync(); }); /* m-depth-land: ήρθε αργά η ακτή → ξαναελέγχεται */ window.addEventListener('resize',sync);
try{ new MutationObserver(function(){ hook(); sync(); }).observe(document.body,{attributes:true,attributeFilter:['class']}); }catch(e){}
setInterval(function(){ if(enabled()&&eligible()){ hook(); sync(); } },4000);
B.wxPill={sheet:sheet,slot:function(){ return cur?cur.s:''; },geo:{scr:scr,hit:hit,polyHit:polyHit,zones:function(){ return zones(mapKey()); },marks:marks,hard:hard,safeTop:safeTop,_slots:slots},sync:function(){ hook(); sync(); },on:enabled,set:function(v){ B.ls.set(KEY,!!v); EN_=!!v; hook(); sync(); try{ if(B.wxCard) B.wxCard.sync(); }catch(e){} },_build:build,_reset:function(){ depKey=''; depVal=undefined; depL=null; lastHtml=''; curDep=''; cur=null; },_depTxt:depTxt,coast:coastVal,depth:function(){ return curDep; },isLand:isLand,el:function(){ return dep&&!dep.hidden?dep:null; },KEY:KEY};
})();

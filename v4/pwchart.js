/* Alkyon 4 · 1.12.19: κοινό γράφημα «Πίεση, άνεμος, σελήνη, παλίρροια».
   Το ίδιο γράφημα στην Πρόγνωση και στην κάρτα κάθε ψαριού.
   pts: [{t:ms UTC, p:hPa, w:kn, g:kn, d:°, l:στάθμη m}] ωριαία.
   cfg: {lat, lon, tz (λεπτά), rk:'d1'|'d3'|'d7'|'catch', nowI, good(q,mid,i) για «καλή» περίοδο σελήνης,
         timeLabel(ms,i,nowI), marks:[{t,cls,lbl}], shade:[{a,b,cls}], sel (αρχική θέση), onSel(i)}
   Επιστρέφει {svg, rd, per, moonAt, mLbl, setSel}. */
(function(){
'use strict';
var B=window.AK, h=B.h, s=B.s, T=B.T, PF=window.PF, U=window.AlkyonUnits;
var fogN=0;
var DIRS=B.EN?['N','NE','E','SE','S','SW','W','NW']:['Β','ΒΑ','Α','ΝΑ','Ν','ΝΔ','Δ','ΒΔ'];
function dirTxt(d){ return d==null?'':DIRS[Math.round((((d%360)+360)%360)/45)%8]; }
function scrub(el,fn){ var on=false; function at(e){ var r=el.getBoundingClientRect(); fn(Math.max(0,Math.min(0.9999,(e.clientX-r.left)/r.width))); }
  el.style.touchAction='pan-y';
  /* m-fc-fix #8: επιλογή ώρας μόνο με πάτημα ή οριζόντιο σύρσιμο ≥ 8 px. Πριν διάλεγε στο pointerdown, άρα η κάθετη κύλιση της σελίδας με το δάχτυλο
     πάνω στο γράφημα άλλαζε την ώρα (και το φύλλο «Σήμερα» άνοιγε στο «Αύριο 19:00»). */
  var x0=0, y0=0, drag=false;
  el.addEventListener('pointerdown',function(e){ on=true; drag=false; x0=e.clientX; y0=e.clientY; });
  el.addEventListener('pointermove',function(e){ if(!on) return; if(!drag){ var dx=Math.abs(e.clientX-x0), dy=Math.abs(e.clientY-y0); if(dy>8&&dy>dx){ on=false; return; } if(dx<8) return; drag=true; try{ el.setPointerCapture(e.pointerId); }catch(x){} } at(e); });
  el.addEventListener('pointerup',function(e){ if(on&&!drag&&Math.abs(e.clientX-x0)<8&&Math.abs(e.clientY-y0)<8) at(e); on=false; drag=false; });
  ['pointercancel','lostpointercapture'].forEach(function(n){ el.addEventListener(n,function(){ on=false; drag=false; }); }); }
B.pwScrub=scrub;
/* cond-turns: ύψος ήλιου (μοίρες), ίδιοι τύποι χαμηλής ακρίβειας με το bitewx.js (~0,3°) */
function sunAlt(ms,lat,lon){ var RD=Math.PI/180, d=ms/86400000+2440587.5-2451545, M=(357.529+0.98560028*d)*RD, lam=(M/RD+1.9148*Math.sin(M)+0.02*Math.sin(2*M)+180+102.9372)*RD, e=(23.4393-3.6e-7*d)*RD;
  var ra=Math.atan2(Math.sin(lam)*Math.cos(e),Math.cos(lam)), dec=Math.asin(Math.sin(e)*Math.sin(lam)), Hh=(280.1470+360.9856235*d)*RD /* m-fc-fix #8: σταθερές του ίδιου (χαμηλής ακρίβειας) συστήματος με τα λ/M· με τις GMST η ανατολή/δύση έβγαινε 2′ νωρίτερα (PyEphem Πόλις 15/12: 06:50:47 / 16:39:52) */+lon*RD-ra, ph=lat*RD;
  return Math.asin(Math.sin(ph)*Math.sin(dec)+Math.cos(ph)*Math.cos(dec)*Math.cos(Hh))/RD; }
B.sunAlt=sunAlt;
B.pwChart=function(pts,cfg){
  cfg=cfg||{}; var n=pts.length, rk=cfg.rk||'d1', tz=cfg.tz||0, nowI=cfg.nowI!=null?cfg.nowI:-1, lat=+cfg.lat, lon=+cfg.lon;
  var loc=function(ms){ return new Date(ms+tz*60000).toISOString(); };
  var hasM=!!(PF&&PF.moonAlt&&PF.solunarPeriods&&isFinite(lat)&&isFinite(lon));
  /* cond-turns (1.14.152, Dinos 13:05): στρώσεις στο γράφημα του ψαριού. cfg.layers = {press,wind,dn,trip,pw,wshift,sst,cur,wave,moon,sky,boat} (true = ανοιχτή).
     Χωρίς cfg.layers (Πρόγνωση) όλα όπως πριν. */
  var LY=cfg.layers||null, on=function(k){ return !LY||!!LY[k]; };
  /* fc-layers (1.14.170): η παλίρροια γίνεται στρώση μόνο όταν το cfg.layers έχει κλειδί «tide» (Πρόγνωση)· το γράφημα του ψαριού δεν έχει, άρα όπως πριν */
  var hasL=pts.filter(function(q){ return typeof q.l==='number'; }).length>=Math.min(6,n)&&(!LY||!('tide' in LY)||!!LY.tide);
  var hasK=function(k){ return pts.filter(function(q){ return typeof q[k]==='number'; }).length>=Math.min(4,n); };
  var shP=on('press'), shW=on('wind'), shM=hasM&&on('moon'), EV=LY&&LY.trip?(cfg.events||[]).filter(function(e){ return e&&e.t>=pts[0].t&&e.t<=pts[n-1].t; }):[];
  var BO=cfg.boat||{spd:[],dep:[]}, strips=[];
  /* m-fc-wx2 (17/12/2026): μόνο από την Πρόγνωση (cfg.wx): «Σύννεφα/βροχή/ομίχλη» με mm/ώρα, νέα «Θερμ. αέρα», ζώνη «πιθανή καταιγίδα» (cfg.storm). Το ψάρι δεν στέλνει cfg.wx → όπως πριν. */
  var WXM=!!cfg.wx, PX=window.PFwx, hasT=hasK('temp')||hasK('atp');
  if(LY){ if(LY.sst&&hasK('sst')) strips.push('sst'); if(LY.cur&&hasK('cv')) strips.push('cur'); if(LY.wave&&hasK('wh')) strips.push('wave'); if(LY.sky&&(hasK('cc')||hasK('pr'))) strips.push('sky'); if(WXM&&LY.air&&hasT) strips.push('air'); if(LY.boat&&((BO.spd||[]).length>=2||(BO.dep||[]).length>=2)) strips.push('boat'); }
  var W=340, Lm=6, R=38, pT=14+(EV.length?14:0), pH=shP?86:0, wT=pT+(shP?pH+22:0), wH=shW?56:0, mT=wT+(shW?wH+34:0), mH=LY?(shM?30:0):30, tT=mT+mH+(hasL?24:0), tH=hasL?34:0, bot=hasL?tT+tH:mT+mH;
  var SH=26, SG=22, sY={}, sH=function(k){ return WXM&&k==='sky'?46:WXM&&k==='air'?36:SH; }; strips.forEach(function(k){ sY[k]=bot+SG; bot=sY[k]+sH(k); }); var H=bot+(hasL||strips.length?24:16);
  /* garmin-baro (6/12/2026): μετρημένη πίεση (π.χ. βαρόμετρο Garmin) [[ms,hPa],…] ως δεύτερη γραμμή, στην ίδια κλίμακα */
  var meas=(cfg.meas||[]).filter(function(m){ return m&&isFinite(m[0])&&isFinite(m[1])&&m[0]>=pts[0].t-1800000&&m[0]<=pts[n-1].t+1800000; });
  /* catch-baro3 (1.14.151): και η πίεση του κινητού [[ms,hPa]] (μπλε διακεκομμένη), στην ίδια κλίμακα */
  var meas2=(cfg.meas2||[]).filter(function(m){ return m&&isFinite(m[0])&&isFinite(m[1])&&m[0]>=pts[0].t-1800000&&m[0]<=pts[n-1].t+1800000; });
  var ps=pts.map(function(q){ return q.p; }).filter(function(v){ return v!=null; }).concat(meas.map(function(m){ return m[1]; })).concat(meas2.map(function(m){ return m[1]; })), pmin=Math.floor(Math.min.apply(null,ps)-0.5), pmax=Math.ceil(Math.max.apply(null,ps)+0.5); if(pmax-pmin<4){ pmin-=1; pmax+=1; }
  var LIMC=cfg.lim||null; /* m-fcd-chart (C2b, 1.14.303): γραμμές «όριό σου» (μόνο από την Πρόγνωση) */
  var wmaxKn=Math.max(rk==='catch'?16:30,Math.max.apply(null,pts.map(function(q){ return q.g||q.w||0; })),LIMC&&LIMC.wind?LIMC.wind*1.15:0);
  var X=function(i){ return Lm+(W-Lm-R)*i/(n-1); }, Y=function(pv){ return pT+pH-(pv-pmin)/(pmax-pmin)*pH; }, YW=function(kn){ return wT+wH-Math.min(1,kn/wmaxKn)*wH; };
  var svg=s('svg',{viewBox:'0 0 '+W+' '+H,class:'pwc',role:'img','aria-label':T('Πίεση, άνεμος, σελήνη και παλίρροια ανά ώρα','Pressure, wind, moon and tide by hour')});
  var tx=function(x,y,t,cls,anc){ var e=s('text',{x:x,y:y,class:cls||'ax','text-anchor':anc||'start'}); e.textContent=t; svg.appendChild(e); return e; };
  var t0=pts[0].t, t1=pts[n-1].t, Xt=function(ms){ return Lm+(W-Lm-R)*(ms-t0)/(t1-t0); };
  /* σκιασμένα διαστήματα (π.χ. όσο τσιμπούσαν) */
  (cfg.shade||[]).forEach(function(z){ var a=Math.max(Lm,Xt(z.a)), b=Math.min(W-R,Xt(z.b)); if(b>a) svg.appendChild(s('rect',{x:a,y:pT,width:b-a,height:bot-pT,class:'shd '+(z.cls||'')})); });
  /* m-fc-wx2 #1: «πιθανή καταιγίδα» πάντα ορατή, πίσω από όλα τα πάνελ (κεχριμπαρί· κόκκινη μόνο με CAPE > 800 μέσα στην έξοδο) */
  var stB=[]; (cfg.storm||[]).forEach(function(z){ var a=Math.max(Lm,Xt(z.a)), b=Math.min(W-R,Xt(z.b)); if(b<=a) return; stB.push(z); var cl=z.red?' red':'';
    svg.appendChild(s('rect',{x:a,y:pT,width:b-a,height:bot-pT,class:'tsb'+cl}));
    svg.appendChild(s('line',{x1:a,x2:a,y1:pT,y2:bot,class:'tse'+cl})); svg.appendChild(s('line',{x1:b,x2:b,y1:pT,y2:bot,class:'tse'+cl}));
    tx(Math.min(W-R-2,Math.max(Lm+24,(a+b)/2)),pT-3,b-a>=54?T('⚡ πιθανή','⚡ possible'):'⚡','tsl'+cl,'middle'); });
  /* πλέγμα πίεσης */
  /* cond-turns: μέρα / λυκόφως / νύχτα (στρώση 1) */
  if(LY&&LY.dn&&isFinite(lat)&&isFinite(lon)) dayNight();
  var stp=Math.max(1,Math.round((pmax-pmin)/3));
  if(shP){ for(var g=pmin;g<=pmax;g+=stp){ svg.appendChild(s('line',{x1:Lm,x2:W-R,y1:Y(g),y2:Y(g),class:'gl'})); tx(W-R+4,Y(g)+3.5,String(g)); }
    tx(Lm,pT-4,'hPa','axh'); }
  if(shW){ [[0,0],[11,4],[28,7]].forEach(function(b){ if(b[0]>wmaxKn) return; svg.appendChild(s('line',{x1:Lm,x2:W-R,y1:YW(b[0]),y2:YW(b[0]),class:'gl'})); tx(W-R+4,YW(b[0])+3.5,String(b[1])); });
    tx(Lm,wT-4,'Bft','axh wk');
    if(LIMC&&LIMC.wind){ var yl=YW(LIMC.wind); svg.appendChild(s('line',{x1:Lm,x2:W-R,y1:yl,y2:yl,class:'limln'})); tx(W-R-2,yl<wT+24?yl+11:yl-3,LIMC.windTxt||'',"limt",'end'); /* m-fc-fix3 D1: κοντά στην κορυφή (εκεί που γράφεται η «στροφή») η ετικέτα πάει κάτω από τη γραμμή */ } }
  /* χρόνος */
  pts.forEach(function(q,i){ var lt=loc(q.t), hr=+lt.slice(11,13);
    if(hr===0&&i>0) svg.appendChild(s('line',{x1:X(i),x2:X(i),y1:pT,y2:bot,class:'dl'}));
    if(rk==='d1'){ if(hr%6===0) tx(X(i),H-3,B.pad(hr),'dt','middle'); }
    else if(rk==='catch'){ if(hr%3===0) tx(X(i),H-3,B.pad(hr)+':00','dt','middle'); }
    else if(hr===12) tx(X(i),H-3,cfg.dayLabel?cfg.dayLabel(lt.slice(0,10)):lt.slice(5,10),'dt','middle'); });
  var path=function(a,b,fy,cls){ var dd=''; for(var i=a;i<=b;i++){ var yv=fy(pts[i]); if(yv==null) continue; dd+=(dd?' L':'M')+X(i).toFixed(1)+','+yv.toFixed(1); } if(dd) svg.appendChild(s('path',{d:dd,class:cls})); };
  var ni=nowI>=0?nowI:n-1;
  if(shP){ path(0,ni,function(q){ return q.p==null?null:Y(q.p); },'pl'); if(ni<n-1) path(ni,n-1,function(q){ return q.p==null?null:Y(q.p); },'pl fut');
  /* cond-turns στρώση 3: πίεση «καιρού» (χωρίς το καθημερινό κύμα) διακεκομμένη, στο ίδιο ύψος κατά μέσο όρο */
  var PDn=window.AlkyonPdyn; if(LY&&LY.pw&&PDn&&isFinite(lat)){ var mS=0, nS=0; pts.forEach(function(q){ if(q.p!=null){ mS+=PDn.s2(q.t,lat,lon); nS++; } }); mS=nS?mS/nS:0; path(0,n-1,function(q){ return q.p==null?null:Y(q.p-PDn.s2(q.t,lat,lon)+mS); },'pwx'); }
  if(meas.length>=2){ var md=''; meas.forEach(function(m,k){ var mx=Math.max(Lm,Math.min(W-R,Xt(m[0]))), gap=k>0&&(m[0]-meas[k-1][0]>5400000||m[2]===1);   /* watch-baro-j: νέο κομμάτι μετά από άλμα */ md+=(md&&!gap?' L':'M')+mx.toFixed(1)+','+Y(m[1]).toFixed(1); }); svg.appendChild(s('path',{d:md,class:'pml'})); }
  if(meas2.length>=2){ var md2=''; meas2.forEach(function(m,k){ var mx=Math.max(Lm,Math.min(W-R,Xt(m[0]))), gap=k>0&&m[0]-meas2[k-1][0]>5400000; md2+=(md2&&!gap?' L':'M')+mx.toFixed(1)+','+Y(m[1]).toFixed(1); }); svg.appendChild(s('path',{d:md2,class:'pml2'})); }
  /* catch-baro3: καμπές της πίεσης «καιρού» (χωρίς το καθημερινό κύμα): ▲ κορυφή, ▼ πάτος */
  (!LY||LY.pw?(cfg.pturns||[]):[]).forEach(function(z){ if(z.t<t0||z.t>t1) return; var i0=0; pts.forEach(function(q,i){ if(Math.abs(q.t-z.t)<Math.abs(pts[i0].t-z.t)) i0=i; }); if(pts[i0].p==null) return;
    tx(Xt(z.t),z.k==='peak'?Y(pts[i0].p)-6:Y(pts[i0].p)+12,z.k==='peak'?'▲':'▼','ptk '+z.k,'middle'); });
  var iHi=0,iLo=0; pts.forEach(function(q,i){ if(q.p==null) return; if(pts[iHi].p==null||q.p>pts[iHi].p) iHi=i; if(pts[iLo].p==null||q.p<pts[iLo].p) iLo=i; });
  if(rk!=='catch'){ tx(X(iHi),Y(pts[iHi].p)-6,'▲','hl','middle'); tx(X(iLo),Y(pts[iLo].p)+12,'▼','hl','middle'); } }
  var every=Math.max(1,Math.round(n/18));
  if(shW){ var wd='M'+X(0)+','+YW(0); pts.forEach(function(q,i){ if(q.w!=null) wd+=' L'+X(i).toFixed(1)+','+YW(q.w).toFixed(1); }); wd+=' L'+X(n-1)+','+YW(0)+' Z';
  /* m-fcd-chart: ώρες που ο άνεμος φυσά προς την ακτή = κίτρινη ζώνη πίσω από τον άνεμο (όπως η λωρίδα των Ημερών) */
  if(cfg.onshore){ var hw=(W-Lm-R)/Math.max(1,n-1)/2; pts.forEach(function(q,i){ if(cfg.onshore(i)) svg.appendChild(s('rect',{x:Math.max(Lm,X(i)-hw),y:wT,width:Math.min(W-R,X(i)+hw)-Math.max(Lm,X(i)-hw),height:wH+18,class:'onsh'})); }); }
  svg.appendChild(s('path',{d:wd,class:'wa'}));
  path(0,ni,function(q){ return q.w==null?null:YW(q.w); },'wl'); if(ni<n-1) path(ni,n-1,function(q){ return q.w==null?null:YW(q.w); },'wl fut');
  path(0,n-1,function(q){ return q.g==null?null:YW(q.g); },'gl2');
  pts.forEach(function(q,i){ if(i%every||q.d==null) return; var a=s('text',{x:X(i),y:wT+wH+14,class:'arr'+(cfg.onshore&&cfg.onshore(i)?' on':''),'text-anchor':'middle',transform:'rotate('+((q.d+180)%360)+' '+X(i).toFixed(1)+' '+(wT+wH+10)+')'}); a.textContent='↑'; svg.appendChild(a); });
  /* cond-turns στρώση 4: γύρισμα ανέμου ≥ 45° */
  if(LY&&LY.wshift) (cfg.wshifts||[]).forEach(function(z){ if(z.t<t0||z.t>t1) return; var x=Xt(z.t); svg.appendChild(s('line',{x1:x,x2:x,y1:wT,y2:wT+wH,class:'wsh'})); tx(Math.min(W-R-2,Math.max(Lm+14,x)),wT+9,T('στροφή ','turns ')+Math.abs(z.deg)+'°','wshl','middle'); /* m-fc-fix #8: «στροφή ανέμου 128°» αντί για σκέτο «↻128°» */ }); }
  /* σελήνη */
  var per=[];
  if(hasM){ try{ per=PF.solunarPeriods(t0,t1,lat,lon); }catch(e){ per=[]; } }
  /* fc-layers (1.14.170): το «καλή περίοδος» υπολογίζεται και με κλειστή τη στρώση Φεγγάρι (το χρειάζονται τα «Επόμενες καλές ώρες σελήνης») */
  if(hasM){ var iAt=function(ms){ var b=0; pts.forEach(function(q,i){ if(Math.abs(q.t-ms)<Math.abs(pts[b].t-ms)) b=i; }); return b; };
    per.forEach(function(q){ var mid=(q.s+q.e)/2; q.good=false; q.vOk=true; if(cfg.good) try{ cfg.good(q,mid,iAt(mid)); }catch(e){} }); }
  if(hasM&&(!LY||shM)){
    tx(Lm,mT-4,T('σελήνη','moon'),'axh mk');
    svg.appendChild(s('line',{x1:Lm,x2:W-R,y1:mT+mH,y2:mT+mH,class:'gl'}));
    per.forEach(function(q){ var a=Math.max(Lm,Xt(q.s)), b=Math.min(W-R,Xt(q.e)); if(b-a<0.5) return; svg.appendChild(s('rect',{x:a,y:mT,width:b-a,height:mH,rx:2,class:(q.kind==='major'?'mp maj':'mp')+(q.good?' ok':'')}));
      if(q.good) svg.appendChild(s('rect',{x:a,y:mT-3,width:b-a,height:3,rx:1.5,class:q.vOk?'mg':'mg wv'})); });
    var steps=Math.min(240,n*4), dm='', on=false;
    for(var k=0;k<=steps;k++){ var ms=t0+(t1-t0)*k/steps, al=PF.moonAlt(ms,lat,lon), xx=Xt(ms).toFixed(1);
      if(al>0){ var yy=(mT+mH-mH*Math.min(1,al/90)).toFixed(1); dm+=(on?'L':'M'+xx+' '+(mT+mH)+' L')+xx+' '+yy+' '; on=true; } else if(on){ dm+='L'+xx+' '+(mT+mH)+' '; on=false; } }
    if(on) dm+='L'+Xt(t1).toFixed(1)+' '+(mT+mH);
    if(dm) svg.appendChild(s('path',{d:dm,class:'ma'}));
    /* cond-turns στρώση 8: μεσουράνηση (το ψηλότερο σημείο της σελήνης) */
    if(LY){ var bt=null, ba=-99; for(var k2=1;k2<steps;k2++){ var ms2=t0+(t1-t0)*k2/steps, a2=PF.moonAlt(ms2,lat,lon); if(a2>ba){ ba=a2; bt=ms2; } }
      if(bt&&ba>0&&PF.moonAlt(t0,lat,lon)<ba-0.5&&PF.moonAlt(t1,lat,lon)<ba-0.5){ var xt=Xt(bt); svg.appendChild(s('line',{x1:xt,x2:xt,y1:mT,y2:mT+mH,class:'mtr'})); tx(Math.min(W-R-2,xt),mT+8,T('μεσουράνηση ','transit ')+loc(Math.round(bt/60000)*60000).slice(11,16),'mtrl',xt>W-R-60?'end':'middle'); } }
  }
  /* παλίρροια (στάθμη θάλασσας): καμπύλη, ψηλές (●) και χαμηλές (○) με ώρα */
  var lmean=null;
  if(hasL){
    var lv=pts.map(function(q){ return q.l; }).filter(function(v){ return typeof v==='number'; }), lmn=Math.min.apply(null,lv), lmx=Math.max.apply(null,lv); if(lmx-lmn<0.04){ lmx+=0.02; lmn-=0.02; }
    lmean=lv.reduce(function(a,b){ return a+b; },0)/lv.length;
    var YL=function(v){ return tT+tH-(v-lmn)/(lmx-lmn)*tH; };
    tx(Lm,tT-4,T('παλίρροια · cm','tide · cm'),'axh tk'); /* m-fc-fix #8: μονάδα */
    svg.appendChild(s('line',{x1:Lm,x2:W-R,y1:tT+tH,y2:tT+tH,class:'gl'}));
    tx(W-R+4,YL(lmx)+3.5,'+'+Math.round((lmx-lmean)*100)+' cm'); tx(W-R+4,YL(lmn)+3.5,String(Math.round((lmn-lmean)*100)).replace('-','−')+' cm');
    var ld='', la='M'+X(0)+','+(tT+tH); pts.forEach(function(q,i){ if(typeof q.l!=='number') return; var p0=X(i).toFixed(1)+','+YL(q.l).toFixed(1); ld+=(ld?' L':'M')+p0; la+=' L'+p0; }); la+=' L'+X(n-1)+','+(tT+tH)+' Z';
    svg.appendChild(s('path',{d:la,class:'ta'})); svg.appendChild(s('path',{d:ld,class:'tl'}));
    /* 1.14.53: πρώτα μαζεύονται οι ψηλές/χαμηλές· μικρά «δοντάκια» (κάτω από 18% του εύρους) δεν σημειώνονται, και οι ώρες δεν πέφτουν η μία πάνω στην άλλη */
    var EX=[], lv=pts.map(function(q){ return q.l; }).filter(function(v){ return typeof v==='number'; }), rng=lv.length?Math.max.apply(null,lv)-Math.min.apply(null,lv):0;
    for(var i2=1;i2<n-1;i2++){ var a=pts[i2-1].l, b=pts[i2].l, c=pts[i2+1].l; if(typeof a!=='number'||typeof b!=='number'||typeof c!=='number') continue;
      var hi=b>a&&b>=c, lo=b<a&&b<=c; if(!hi&&!lo) continue;
      var den=a-2*b+c, off=den?Math.max(-0.5,Math.min(0.5,0.5*(a-c)/den)):0; EX.push({hi:hi,v:b-0.25*(a-c)*off,x:X(i2+off),t:pts[i2].t+off*3600000}); }
    for(var guard=0;guard<40&&EX.length>2;guard++){ var bi=-1, bd=1e9; for(var e2=0;e2<EX.length-1;e2++){ var dd=Math.abs(EX[e2].v-EX[e2+1].v); if(dd<bd){ bd=dd; bi=e2; } } if(bi<0||bd>=0.18*rng) break; EX.splice(bi,2); }
    var lastX={h:-99,l:-99};
    EX.forEach(function(e){ var ym=YL(e.v); svg.appendChild(s('circle',{cx:e.x.toFixed(1),cy:ym.toFixed(1),r:3,class:e.hi?'th':'tlo'}));
      if(rk==='d1'||rk==='catch'){ var k=e.hi?'h':'l'; if(e.x-lastX[k]<40) return; if(e.hi&&e.x<Lm+90) return; /* m-fc-fix3 D1: ο τίτλος «παλίρροια» πιάνει ~90 px */   /* δίπλα στον τίτλο «παλίρροια» δεν χωρά ώρα */
        lastX[k]=e.x; var mm=Math.round(e.t/60000)*60000; tx(Math.min(W-R-14,e.x),e.hi?ym-5:ym+11,loc(mm).slice(11,16),'tt',e.x<Lm+14?'start':'middle'); } });
  }
  /* cond-turns στρώσεις 5–7, 9, 10: λωρίδες κάτω από το γράφημα (νερό, ρεύμα, κύμα, σύννεφα/βροχή, βάρκα) */
  var STL={sst:T('νερό °C','water °C'),cur:T('ρεύμα kn','current kn'),wave:T('κύμα (m) · περίοδος (s)','waves (m) · period (s)'),sky:WXM?T('σύννεφα · βροχή mm/ώρα · ομίχλη','cloud · rain mm/h · fog'):T('σύννεφα · βροχή','cloud · rain'),air:T('αέρας °C · αισθάνεσαι','air °C · feels like'),boat:T('βάρκα kn · βάθος','boat kn · depth')};
  var fogId=null; if(WXM&&strips.indexOf('sky')>=0&&PX){ fogId='pwfog'+(++fogN); var pat=s('pattern',{id:fogId,width:5,height:5,patternUnits:'userSpaceOnUse',patternTransform:'rotate(45)'}); pat.appendChild(s('rect',{width:5,height:5,class:'fgb'})); pat.appendChild(s('rect',{width:2,height:5,class:'fgs'})); var df=s('defs',{}); df.appendChild(pat); svg.insertBefore(df,svg.firstChild); }
  strips.forEach(function(k){ var y0=sY[k], y1=y0+sH(k); tx(Lm,y0-4,STL[k],'axh sk '+k); svg.appendChild(s('line',{x1:Lm,x2:W-R,y1:y1,y2:y1,class:'gl'}));
    var rng=function(a){ var v=a.filter(function(x){ return typeof x==='number'; }); if(!v.length) return null; var lo=Math.min.apply(null,v), hi=Math.max.apply(null,v); if(hi-lo<1e-6){ lo-=0.5; hi+=0.5; } return [lo,hi]; };
    var line=function(key,cls,inv){ var r=rng(pts.map(function(q){ return q[key]; })); if(!r) return null; var fy=function(v){ var f=(v-r[0])/(r[1]-r[0]); return inv?y0+2+f*(SH-4):y1-2-f*(SH-4); }; path(0,n-1,function(q){ return typeof q[key]==='number'?fy(q[key]):null; },cls); return r; };
    var lbl=function(r,d){ if(!r) return; tx(W-R+4,y0+8,B.num(r[1],d)); tx(W-R+4,y1,B.num(r[0],d)); };
    if(k==='sst') lbl(line('sst','stl'),1);
    else if(k==='cur'){ lbl(line('cv','cvl'),1); pts.forEach(function(q,i){ if(i%every||q.cd==null||!(q.cv>0.05)) return; var a=s('text',{x:X(i),y:y0+SH/2+4,class:'carr','text-anchor':'middle',transform:'rotate('+q.cd+' '+X(i).toFixed(1)+' '+(y0+SH/2)+')'}); a.textContent='↑'; svg.appendChild(a); }); }
    else if(k==='wave'){ var r=rng(pts.map(function(q){ return q.wh; })); if(r){ r[0]=Math.min(0,r[0]); if(LIMC&&LIMC.wave) r[1]=Math.max(r[1],LIMC.wave*1.15); var dd='M'+X(0)+','+y1; pts.forEach(function(q,i){ if(typeof q.wh==='number') dd+=' L'+X(i).toFixed(1)+','+(y1-(q.wh-r[0])/(r[1]-r[0])*(SH-2)).toFixed(1); }); dd+=' L'+X(n-1)+','+y1+' Z'; svg.appendChild(s('path',{d:dd,class:'wvh'})); lbl(r,1);
      if(LIMC&&LIMC.wave){ var yw=y1-(LIMC.wave-r[0])/(r[1]-r[0])*(SH-2); svg.appendChild(s('line',{x1:Lm,x2:W-R,y1:yw,y2:yw,class:'limln'})); tx(W-R-2,yw-2,LIMC.waveTxt||'','limt','end'); }
        var limTop=LIMC&&LIMC.wave&&(y1-(LIMC.wave-r[0])/(r[1]-r[0])*(SH-2))<y0+16; /* m-fc-fix3 D1: η περίοδος δεν πέφτει πάνω στην ετικέτα του ορίου */
        pts.forEach(function(q,i){ if(i%(every*3)||typeof q.wp!=='number') return; if(limTop&&X(i)>W-R-78) return; tx(X(i),y0+8,Math.round(q.wp)+'s','wvp','middle'); }); } }
    else if(k==='sky'&&WXM){ var cw=(W-Lm-R)/(n-1), cT=8, rT=y0+cT+3, rH=y1-rT, YR=function(mm){ return y1-Math.min(10,mm)/10*rH; };
      /* πάνω σειρά: νεφοκάλυψη· διαγράμμιση όπου ομίχλη (code 45/48 ή ορατότητα < 1 km) */
      pts.forEach(function(q,i){ if(PX&&PX.isFog(q)) svg.appendChild(s('rect',{x:X(i)-cw/2,y:y0,width:cw,height:cT,fill:'url(#'+fogId+')',class:'fgc'})); else if(typeof q.cc==='number'&&q.cc>0) svg.appendChild(s('rect',{x:X(i)-cw/2,y:y0,width:cw,height:cT,class:'cc',style:'opacity:'+(0.08+0.6*Math.min(1,q.cc/100)).toFixed(2)})); });
      /* βροχή σε mm/ώρα (κλίμακα 0–10), γραμμές 2,5 και 7,6 · μόνο ώρες με «βροχή» κατά PFwx (≥ 0,2 mm και πιθανότητα ≥ 30%) */
      [[2.5,'2,5'],[7.6,'7,6']].forEach(function(z){ var y=YR(z[0]); svg.appendChild(s('line',{x1:Lm,x2:W-R,y1:y,y2:y,class:'rnl'})); tx(W-R+4,y+4,B.EN?z[1].replace(',','.'):z[1],'rnt'); });
      pts.forEach(function(q,i){ if(!PX||!PX.isRain(q)) return; var lv=PX.lvl(q.mm), y=YR(q.mm); svg.appendChild(s('rect',{x:X(i)-cw*0.35,y:y,width:cw*0.7,height:Math.max(1.5,y1-y),class:'rn r'+lv})); }); }
    else if(k==='air'){ var ra=rng(pts.map(function(q){ return q.temp; }).concat(pts.map(function(q){ return q.atp; }))); if(ra){ var fy=function(v){ return y1-2-(v-ra[0])/(ra[1]-ra[0])*(sH(k)-4); };
        path(0,n-1,function(q){ return typeof q.temp==='number'?fy(q.temp):null; },'atl'); path(0,n-1,function(q){ return typeof q.atp==='number'?fy(q.atp):null; },'afl');
        tx(W-R+4,y0+8,Math.round(ra[1])+'°'); tx(W-R+4,y1,Math.round(ra[0])+'°'); } }
    else if(k==='sky'){ var cw=(W-Lm-R)/(n-1); pts.forEach(function(q,i){ if(typeof q.cc==='number'&&q.cc>0) svg.appendChild(s('rect',{x:X(i)-cw/2,y:y0,width:cw,height:SH/2,class:'cc',style:'opacity:'+(0.08+0.6*Math.min(1,q.cc/100)).toFixed(2)})); });
      var pm=Math.max(1,Math.max.apply(null,pts.map(function(q){ return typeof q.pr==='number'?q.pr:0; }))); pts.forEach(function(q,i){ if(typeof q.pr==='number'&&q.pr>=0.1){ var hh=Math.max(2,q.pr/pm*(SH/2)); svg.appendChild(s('rect',{x:X(i)-cw*0.3,y:y1-hh,width:cw*0.6,height:hh,class:'rn'})); } }); }
    else if(k==='boat'){ var sp=(BO.spd||[]).filter(function(q){ return q[0]>=t0&&q[0]<=t1; }), dp=(BO.dep||[]).filter(function(q){ return q[0]>=t0&&q[0]<=t1; });
      var pl2=function(a,cls,inv){ if(a.length<2) return null; var v=a.map(function(q){ return q[1]; }), lo=inv?0:0, hi=Math.max.apply(null,v)||1, dd=''; a.forEach(function(q,j){ var f=(q[1]-lo)/(hi-lo), y=inv?y0+2+f*(SH-4):y1-2-f*(SH-4), gap=j>0&&q[0]-a[j-1][0]>1800000; dd+=(dd&&!gap?' L':'M')+Xt(q[0]).toFixed(1)+','+y.toFixed(1); }); svg.appendChild(s('path',{d:dd,class:cls})); return hi; };
      var hs=pl2(sp,'bsp'), hd=pl2(dp,'bdp',true); if(hs) tx(W-R+4,y0+8,B.num(hs,1)); if(hd) tx(W-R+4,y1,Math.round(hd)+'m'); } });
  /* cond-turns στρώση 2: ψάρια, «Χάθηκε» και χαμένος εξοπλισμός της ίδιας εξόδου */
  EV.forEach(function(e){ var x=Xt(e.t); svg.appendChild(s('line',{x1:x,x2:x,y1:pT-14,y2:bot,class:'evl '+e.k})); tx(x,pT-16,{catch:'🐟',lost:'✕',snag:'⚓'}[e.k]||'•','evg noik '+e.k,'middle'); });   /* noik: το polish.js δεν αλλάζει τα emoji μέσα στο SVG */
  /* σημάδια (π.χ. «πιάστηκε», «σταμάτησαν») */
  (cfg.marks||[]).forEach(function(m){ if(m.t<t0||m.t>t1) return; var x=Xt(m.t); svg.appendChild(s('line',{x1:x,x2:x,y1:pT-2,y2:bot,class:'pmk '+(m.cls||'')})); if(m.lbl) tx(Math.min(W-R-2,Math.max(Lm+2,x)),pT-4,m.lbl,'pmkl '+(m.cls||''),x>W-R-40?'end':x<Lm+40?'start':'middle'); });
  if(nowI>=0&&rk!=='catch'){ svg.appendChild(s('line',{x1:X(nowI),x2:X(nowI),y1:pT,y2:bot,class:'now'})); if(shP&&pts[nowI].p!=null) svg.appendChild(s('circle',{cx:X(nowI),cy:Y(pts[nowI].p),r:3.5,class:'nd'})); }
  var sl=s('line',{y1:pT,y2:bot,class:'sel',visibility:'hidden'}), sd=s('circle',{r:4.5,class:'dot',visibility:'hidden'}), sw=s('circle',{r:4,class:'dot w',visibility:'hidden'});
  svg.append(sl,sd,sw);
  var moonAt=function(ms){ var b=null; per.forEach(function(q){ if(ms>=q.s&&ms<=q.e&&(!b||q.kind==='major')) b=q; }); return b; };
  var mLbl=function(q){ return (q.kind==='major'?T('κύρια περίοδος','major period'):T('δευτερεύουσα περίοδος','minor period'))+' ('+(q.ev==='upper'?T('σελήνη από πάνω','moon overhead'):q.ev==='lower'?T('σελήνη από κάτω','moon underfoot'):q.ev==='rise'?T('ανατολή σελήνης','moonrise'):T('δύση σελήνης','moonset'))+')'; };
  var rd=h('p',{class:'hline'});
  function setSel(ri,show){
    ri=Math.max(0,Math.min(n-1,ri)); var q=pts[ri], d3=ri>=3&&q.p!=null&&pts[ri-3].p!=null?q.p-pts[ri-3].p:null;
    if(show){ [sl,sd,sw].forEach(function(e){ e.setAttribute('visibility','visible'); }); sl.setAttribute('x1',X(ri)); sl.setAttribute('x2',X(ri)); if(shP&&q.p!=null){ sd.setAttribute('cx',X(ri)); sd.setAttribute('cy',Y(q.p)); } else sd.setAttribute('visibility','hidden');
      if(shW&&q.w!=null){ sw.setAttribute('cx',X(ri)); sw.setAttribute('cy',YW(q.w)); } else sw.setAttribute('visibility','hidden'); if(cfg.onSel) cfg.onSel(ri); }
    var bits=[cfg.timeLabel?cfg.timeLabel(q.t,ri,nowI):loc(q.t).slice(11,16)], tsk=-1; if(q.p!=null) bits.push(U.press(q.p));
    if(stB.some(function(z){ return q.t>=z.a&&q.t<z.b; })){ bits.push(T('⚡ πιθανή καταιγίδα','⚡ possible thunderstorm')); tsk=bits.length-1; } /* m-fc-wx2: η ζώνη φαίνεται πάντα, άρα και στο άγγιγμα */
    if(d3!=null) bits.push(T('τάση ','trend ')+(d3>0?'+':d3<0?'−':'')+B.num(Math.abs(d3),1)+'\u00a0hPa/3'+T('\u00a0ώρες','\u00a0h'));
    if(q.w!=null) bits.push(T('άνεμος ','wind ')+U.wind(q.w)+(q.d!=null?' '+dirTxt(q.d):'')+(q.g!=null?', '+T('ριπές ','gusts ')+U.wind(q.g):''));
    /* moon-times (5/12/2026): η σελήνη στην ώρα που διάλεξες, πάντα (όχι μόνο μέσα σε περίοδο)· «✓ καλή» όταν η περίοδος είναι και καλή (άνεμος, πίεση, ριπές), αλλιώς «εκτός περιόδου · επόμενη …» */
    var mq=moonAt(ri===nowI?Date.now():q.t+1800000), mk=null; /* m-fc-fix3 B1: στη στήλη «τώρα» η σελήνη τώρα (όπως το κείμενο), όχι στο μέσο της ώρας */
    if(mq){ bits.push(T('σελήνη: ','moon: ')+mLbl(mq)+(mq.good?T(' ✓ καλή',' ✓ good'):'')); if(mq.good) mk=bits.length-1; }
    else if(per.length&&rk!=='catch'){ var nq=per.filter(function(x){ return x.s>q.t+1800000; })[0]; bits.push(T('σελήνη: εκτός περιόδου','moon: no period')+(nq?T(' · επόμενη ',' · next ')+loc(nq.s).slice(11,16):'')); }
    if(LY){ if(strips.indexOf('sst')>=0&&typeof q.sst==='number') bits.push(T('νερό ','water ')+(U&&U.temp?U.temp(q.sst,1):B.num(q.sst,1)+'\u00a0°C'));
      if(strips.indexOf('cur')>=0&&typeof q.cv==='number') bits.push(q.cv<0.05?T('ρεύμα: κανένα αισθητό','current: none noticeable'):T('ρεύμα ','current ')+B.num(q.cv,q.cv<1?2:1)+'\u00a0kn'+(q.cd!=null?T(' προς ',' towards ')+dirTxt(q.cd):'')); /* m-fc-fix #5: ίδιο όριο και ίδια σύμβαση «προς» με την κάρτα ρεύματος */
      if(strips.indexOf('wave')>=0&&typeof q.wh==='number') bits.push(T('κύμα ','waves ')+(U&&U.wave?U.wave(q.wh):B.num(q.wh,1)+'\u00a0m')+(typeof q.wp==='number'?' · '+Math.round(q.wp)+'\u00a0s':''));
      if(strips.indexOf('sky')>=0&&WXM){ /* m-fc-wx2: «βροχή 3 mm · 70% · ορατότητα < 500 m (εκτίμηση)» — ίδιοι κανόνες με τη διαγράμμιση */
        if(PX&&PX.isRain(q)) bits.push(T('βροχή ','rain ')+B.num(q.mm,1)+' mm'+(typeof q.rain==='number'?' · '+Math.round(q.rain)+'%':''));
        if(PX&&PX.isFog(q)) bits.push(typeof q.vis==='number'&&q.vis<1000?T('ορατότητα ','visibility ')+(q.vis<200?'< 200 m':q.vis<500?'< 500 m':'< 1 km')+T(' (εκτίμηση)',' (estimate)'):T('ομίχλη (εκτίμηση)','fog (estimate)'));
        if(typeof q.cc==='number') bits.push(T('νέφωση ','cloud ')+Math.round(q.cc)+'%'); }
      else if(strips.indexOf('sky')>=0&&(typeof q.cc==='number'||typeof q.pr==='number')) bits.push((typeof q.cc==='number'?T('νέφωση ','cloud ')+Math.round(q.cc)+'%':'')+(q.pr>=0.1?' · '+T('βροχή ','rain ')+B.num(q.pr,1)+' mm':''));
      if(strips.indexOf('air')>=0&&(typeof q.temp==='number'||typeof q.atp==='number')) bits.push([typeof q.temp==='number'?T('αέρας ','air ')+Math.round(q.temp)+'°':null,typeof q.atp==='number'?T('αισθ. ','feels ')+Math.round(q.atp)+'°':null].filter(Boolean).join(' · '));
      if(strips.indexOf('boat')>=0){ var bq=null; (BO.spd||[]).forEach(function(z){ if(Math.abs(z[0]-q.t)<=1800000&&(!bq||Math.abs(z[0]-q.t)<Math.abs(bq[0]-q.t))) bq=z; }); if(bq) bits.push(T('βάρκα ','boat ')+B.num(bq[1],1)+' kn'); } }
    if(lmean!=null&&typeof q.l==='number'){ var nx=pts[Math.min(n-1,ri+1)].l, pv=pts[Math.max(0,ri-1)].l, tr=typeof nx==='number'&&typeof pv==='number'?nx-pv:0, cmv=Math.round((q.l-lmean)*100);
      bits.push(T('στάθμη ','sea level ')+(cmv>0?'+':'')+cmv+' cm'+(Math.abs(tr)<0.006?T(' (νεκρό νερό)',' (slack)'):tr>0?' ↑':' ↓')); }
    /* 1.14.39: η ώρα ως τίτλος και οι τιμές σε ετικέτες, αντί για μία πυκνή γραμμή */
    rd.replaceChildren(h('b',{class:'hlt',text:bits[0]}),h('span',{class:'hlc'},bits.slice(1).map(function(x,j){ return h('span',{class:'hlchip'+(j+1===mk?' mgood':'')+(j+1===tsk?' tsc':''),text:x}); })));
  }
  function dayNight(){ var steps=Math.min(288,Math.max(24,n*6)), seg=null, out=[], alt=function(ms){ return sunAlt(ms,lat,lon); };
    for(var k=0;k<=steps;k++){ var ms=t0+(t1-t0)*k/steps, a=alt(ms), c=a<-6?'n':a<0?'t':null; if(seg&&seg.c===c) seg.e=ms; else { if(seg&&seg.c) out.push(seg); seg={c:c,s:ms,e:ms}; } }
    if(seg&&seg.c) out.push(seg); out.forEach(function(z){ var a=Xt(z.s), b=Xt(z.e+(t1-t0)/steps); b=Math.min(W-R,b); if(b>a) svg.insertBefore(s('rect',{x:a,y:pT,width:b-a,height:bot-pT,class:'dn'+z.c}),svg.firstChild); });
    for(var k2=1;k2<=steps;k2++){ var m0=t0+(t1-t0)*(k2-1)/steps, m1=t0+(t1-t0)*k2/steps, a0=alt(m0)+0.833, a1=alt(m1)+0.833; if((a0<0)!==(a1<0)){ var tc=m0+(m1-m0)*a0/(a0-a1), xx=Xt(tc); tx(Math.min(W-R-2,Math.max(Lm+16,xx)),pT+9,(a1>a0?'↑':'↓')+loc(Math.round(tc/60000)*60000).slice(11,16),'dnl','middle'); } } }
  scrub(svg,function(fx){ var x=fx*W; setSel(Math.round((x-Lm)/((W-Lm-R)/(n-1))),true); });
  if(cfg.sel!=null&&cfg.sel<n) setSel(cfg.sel,true); else setSel(Math.max(0,nowI),false);
  return {svg:svg,rd:rd,per:per,moonAt:moonAt,mLbl:mLbl,setSel:setSel,hasTide:hasL,hasMeas:meas.length>=2,hasMeas2:meas2.length>=2,
    avail:{air:hasT,tide:pts.filter(function(q){ return typeof q.l==='number'; }).length>=Math.min(6,n),sst:hasK('sst'),cur:hasK('cv'),wave:hasK('wh'),sky:hasK('cc')||hasK('pr'),boat:(BO.spd||[]).length>=2||(BO.dep||[]).length>=2,moon:hasM,trip:(cfg.events||[]).length>0,wshift:(cfg.wshifts||[]).length>0,pw:!!window.AlkyonPdyn},strips:strips};
};
})();

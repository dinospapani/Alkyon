/* Χάρτης ανέμου (κινούμενα σωματίδια, τύπου Windy): πλέγμα ανέμου από Open-Meteo για την περιοχή που βλέπεις,
   ωριαίο, 48 ώρες μπροστά. Ενδεικτικό (μοντέλο, χοντρό πλέγμα), όχι μέτρηση στο σημείο. */
(function(){
'use strict';
var C=window.AlkyonCore, mb=document.querySelector('.mapbtns'), L=window.L; if(!C||!mb||!L) return;
var map=C.map&&C.map(); if(!map) return;
var EN=window.LANG==='en', T=function(a,b){ return EN?b:a; };
var btn=document.createElement('button'); btn.type='button'; btn.id='bWind'; btn.className='mbtn'; btn.setAttribute('aria-pressed','false');
btn.setAttribute('aria-label',T('Άνεμος στον χάρτη','Wind on the map')); btn.title=btn.getAttribute('aria-label');
btn.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 8h11a3 3 0 1 0-3-3M3 12h16a3 3 0 1 1-3 3M3 16h8a3 3 0 1 1-3 3"/></svg>';
mb.appendChild(btn);
var coolUntil=0, N=11, MODELS=[['ecmwf_ifs025','ECMWF'],['icon_global','ICON'],['gfs_global','GFS']], SEL=0, nowIdx=0, stations=null, stLayer=null, stErr=null, grid=null, hours=[], hi=0, on=false, cv=null, ctx=null, panel=null, parts=[], raf=0, loadId=0, mvT=null, last=0;
var wxSrc='', wxAt=null, gridAt=NaN, hq=false, mine=false /* ο χρήστης διάλεξε ώρα: δεν ακολουθεί το «Τώρα», ούτε όταν το ρολόι φτάσει εκεί */, back=0, refresh='', busyId=0, shown=false, stOn=false; /* από πού ήρθε το πλέγμα: live (νέο από την πηγή), cache (κοινή μνήμη), stale (παλαιότερο, η πηγή δεν απαντούσε), direct (απευθείας) */
var COLS=[[0,'#6c78d8'],[3,'#4f9fd8'],[7,'#3fc4a6'],[11,'#66d46a'],[16,'#c9dc4a'],[22,'#f2b134'],[28,'#ec6a3c'],[34,'#d6394f'],[41,'#a62a8a']];
function col(kn){ var c=COLS[0][1]; for(var i=0;i<COLS.length;i++){ if(kn>=COLS[i][0]) c=COLS[i][1]; } return c; }
function unit(){ try{ return window.AlkyonUnits.wind(1)!==undefined; }catch(e){ return false; } }
function W(kn){ try{ return window.AlkyonUnits.wind(kn); }catch(e){ return Math.round(kn)+' kn'; } }
var COMP=EN?['N','NE','E','SE','S','SW','W','NW']:['Β','ΒΑ','Α','ΝΑ','Ν','ΝΔ','Δ','ΒΔ'];
function dn(d){ return COMP[Math.round((((d%360)+360)%360)/45)%8]; }
/* v31z351: οι καμβάδες καιρού μπαίνουν σε δικό τους «pane» του Leaflet, κάτω από τις περιοχές, τα ψάρια, τα σημεία και τους σταθμούς.
   Σειρά (κάτω → πάνω): χάρτης, βάθη (χρώματα), κατάσταση θάλασσας (340), γραμμές βάθους πάνω από τη θάλασσα (345), άνεμος (360), περιοχές (400), σημάδια (600). */
function wxPane(name,z){ var p=map.getPane(name)||map.createPane(name); p.style.zIndex=String(z); p.style.pointerEvents='none'; return p; }
function pin(c){ try{ L.DomUtil.setPosition(c,map.containerPointToLayerPoint([0,0])); }catch(e){} }
/* Ένα κοινό κάτω πλαίσιο για «Κατάσταση θάλασσας» και «Άνεμο», αντί για δύο κάρτες τη μία πάνω στην άλλη */
function dock(){
  var d=document.getElementById('ndMapDock'); if(d) return d;
  d=document.createElement('div'); d.id='ndMapDock'; d.hidden=true;
  d.style.cssText='position:fixed;left:8px;right:8px;bottom:calc(var(--navh,64px) + 30px + env(safe-area-inset-bottom,0px));z-index:900;background:var(--card,var(--bg,#fff));color:var(--ink,#111);border:1px solid var(--line,#8886);border-radius:14px;box-shadow:0 4px 18px #0004;max-height:52vh;overflow:auto';
  document.body.appendChild(d);
  function vis(c){ if(c.hidden) return false; try{ return getComputedStyle(c).display!=='none'; }catch(e){ return true; } } /* m-topcard: με την πάνω κάρτα ο άνεμος/υπόμνημα κρύβονται με CSS */
  function sync(){ var any=[].some.call(d.children,vis); d.hidden=!any; [].forEach.call(d.children,function(c,i){ c.style.borderTop=(i>0&&!c.hidden&&[].slice.call(d.children,0,i).some(function(x){ return !x.hidden; }))?'1px solid var(--line,#8883)':'0'; });
    document.documentElement.style.setProperty('--ndwh',any?Math.round(d.getBoundingClientRect().height)+'px':'0px'); }
  try{ new MutationObserver(function(ms){ if(ms.some(function(m){ return m.type==='childList'||m.target.parentNode===d; })) sync(); }).observe(d,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden']}); }catch(e){}
  try{ if(window.ResizeObserver) new ResizeObserver(sync).observe(d); }catch(e){}
  d._sync=sync; return d;
}
window.AlkyonMapDock=dock;
function ensure(){
  if(!cv){
    cv=document.createElement('canvas'); cv.id='ndWindCv'; cv.setAttribute('aria-hidden','true');
    cv.style.cssText='position:absolute;left:0;top:0;pointer-events:none';
    wxPane('ndWindPane',360).appendChild(cv); ctx=cv.getContext('2d'); fit();
    map.on('move zoomend viewreset resize',function(){ if(cv) pin(cv); }); map.on('resize',refit); /* m-map-wxcard-d */
  }
  if(panel&&panel.isConnected) return;
  panel=document.createElement('div'); panel.id='ndWindPanel'; panel.setAttribute('role','group'); panel.setAttribute('aria-label',T('Άνεμος','Wind'));
  panel.style.cssText='padding:8px 10px';
  var D=dock(); D.appendChild(panel); if(D._sync) D._sync();
}
function fit(){ var s=map.getSize(), r=Math.min(window.devicePixelRatio||1,2); cv.width=s.x*r; cv.height=s.y*r; cv.style.width=s.x+'px'; cv.style.height=s.y+'px'; ctx.setTransform(r,0,0,r,0,0); pin(cv); }
/* m-map-wxcard-d (Dinos 21/12 16:09, 25/12 17:52 «φορτώνει τον αέρα μόνο στη μισή μεριά»): ο καμβάς ακολουθεί ΠΑΝΤΑ το μέγεθος του χάρτη (γύρισμα με δύο δάχτυλα, στροφή οθόνης, επιστροφή στην εφαρμογή).
   Πριν το fit() έτρεχε μόνο στο start() και στο window resize, όπου το Leaflet έδινε ακόμη το παλιό μέγεθος */
function refit(){ if(!cv||!ctx) return; var s=map.getSize(), r=Math.min(window.devicePixelRatio||1,2); if(!s.x||!s.y) return; if(cv.width===Math.floor(s.x*r)&&cv.height===Math.floor(s.y*r)&&cv.style.width===s.x+'px') { pin(cv); return; } fit(); if(on&&grid&&shown) seed(); }
function clear(){ if(ctx){ var s=map.getSize(); ctx.clearRect(0,0,s.x,s.y); } }
var detOpen=false, tapLL=null, tapPop=null;
function pu(){ return window.AlkyonUnits; }
function diffTxt(d){ var p=pu(), c=p&&p.cfg&&p.cfg.wind; var sg=d>0?'+':d<0?'−':''; var a=Math.abs(d);
  if(c==='kmh') return sg+Math.round(a*1.852)+' km/h'; if(c==='ms') return sg+(Math.round(a*0.514444*10)/10)+' m/s'; if(c==='mph') return sg+Math.round(a*1.15078)+' mph';
  return sg+Math.round(a)+' kn'; }
function drawPanel(msg){
  if(!panel) return; var sc=panel.scrollTop; panel.replaceChildren();
  var top=document.createElement('div'); top.style.cssText='display:flex;align-items:center;gap:8px';
  var pb=document.createElement('button'); pb.type='button'; pb.id='ndWindPlay'; pb.className='btn sm'; pb.style.cssText='min-width:40px;min-height:40px;flex:none;font-size:16px;padding:0'; pb.textContent=playing?'⏸':'▶'; pb.setAttribute('aria-label',playing?T('Παύση','Pause'):T('Αναπαραγωγή','Play')); pb.setAttribute('aria-pressed',String(!!playing));
  var sl=document.createElement('input'); sl.type='range'; sl.id='ndWindSl'; sl.min=0; sl.max=Math.max(0,hours.length-1); sl.value=hi; sl.style.cssText='flex:1;min-width:0'; sl.setAttribute('aria-label',T('Ώρα','Hour')); if(msg||!hours.length){ sl.disabled=true; pb.disabled=true; }
  sl.addEventListener('input',function(){ hi=+sl.value; hq=false; pause(); mine=hi!==nowIdx; label(); seed(); });
  pb.addEventListener('click',function(){ playing?pause():play(); });
  var tg=document.createElement('button'); tg.type='button'; tg.className='btn ghost sm'; tg.style.cssText='min-width:40px;min-height:40px;flex:none;padding:0'; tg.textContent=detOpen?'▾':'▴'; tg.setAttribute('aria-expanded',String(detOpen)); tg.setAttribute('aria-label',T('Λεπτομέρειες','Details')); tg.addEventListener('click',function(){ detOpen=!detOpen; drawPanel(); });
  var x=document.createElement('button'); x.type='button'; x.className='btn ghost sm'; x.style.cssText='min-width:40px;min-height:40px;flex:none;padding:0'; x.textContent='✕'; x.setAttribute('aria-label',seaOn()?T('Απόκρυψη ανέμου (η κατάσταση θάλασσας μένει)','Hide wind (sea state stays on)'):T('Κλείσιμο','Close')); if(window.ALKYON_WINDY) x.setAttribute('aria-label',T('Κλείσιμο ανέμου και κύματος','Close wind and waves')); x.addEventListener('click',function(){ if(window.ALKYON_WINDY){ var S2=window.AlkyonSeaState; if(seaOn()&&S2&&S2.stop) S2.stop(); if(on) stop(); try{ window.dispatchEvent(new Event('alkyon-wxchange')); }catch(e){} return; } if(seaOn()) show(false); else stop(); });
  top.append(pb,sl,tg); if(!seaOn()||shown||window.ALKYON_WINDY) top.append(x); panel.append(top);
  var lab=document.createElement('div'); lab.id='ndWindLab'; lab.style.cssText='font-weight:600;font-size:13px;margin-top:4px'; lab.setAttribute('aria-live','polite'); panel.append(lab);
  if(msg){ lab.textContent=msg; return; }
  var hint=document.createElement('div'); hint.className='note'; hint.style.cssText='font-size:11px'; hint.hidden=seaOn()&&!detOpen; hint.textContent=T('Πάτα στον χάρτη για να δεις κατεύθυνση και ένταση σε οποιοδήποτε σημείο.','Tap the map to see direction and strength at any point.'); panel.append(hint);
  if(wxSrc&&(!seaOn()||detOpen)){ var sr=document.createElement('div'); sr.className='note'; sr.style.cssText='font-size:11px';
    var hhmm=wxAt?new Date(wxAt).toLocaleTimeString(EN?'en-GB':'el-GR',{hour:'2-digit',minute:'2-digit'}):'';
    sr.textContent=wxSrc==='saved'?T('Αποθηκευμένη πρόγνωση, από '+hhmm+'.','Saved forecast, from '+hhmm+'.'):wxSrc==='stale'?T('Πρόγνωση από κοινή μνήμη, ώρα λήψης '+hhmm+'. Η πηγή δεν απαντούσε, τα δεδομένα μπορεί να είναι παλιά.','Forecast from shared cache, fetched '+hhmm+'. The source was not responding; data may be old.'):wxSrc==='direct'?T('Πρόγνωση απευθείας από την πηγή (η κοινή μνήμη δεν απάντησε).','Forecast straight from the source (shared cache did not respond).'):T('Πρόγνωση από κοινή μνήμη, ώρα λήψης '+hhmm+'.','Forecast from shared cache, fetched '+hhmm+'.');
    panel.append(sr); }
  if(detOpen){
    var d=document.createElement('div'); d.style.cssText='margin-top:6px;border-top:1px solid var(--line,#8883);padding-top:6px';
    var rw=document.createElement('div'); rw.style.cssText='display:flex;gap:8px';
    function sel(labTxt,opts,val,fn){ var l=document.createElement('label'); l.className='f'; l.style.cssText='flex:1;margin:0'; l.append(document.createTextNode(labTxt)); var s=document.createElement('select'); opts.forEach(function(o){ var op=document.createElement('option'); op.value=o[0]; op.textContent=o[1]; s.append(op); }); s.value=String(val); s.addEventListener('change',function(){ fn(s.value); }); l.append(s); return l; }
    var mo=[[0,(grid&&grid.m.length>1?T('Μέσος όρος μοντέλων','Model average'):grid.m[0].name)]]; if(grid.m.length>1) grid.m.forEach(function(m,i){ mo.push([i+1,m.name]); });
    rw.append(sel(T('Μοντέλο','Model'),mo,SEL,function(v){ SEL=+v; label(); seed(); }));
    var P=pu(); if(P&&P.options&&P.options.wind) rw.append(sel(T('Μονάδα ανέμου','Wind unit'),P.options.wind,P.cfg.wind,function(v){ P.set('wind',v); }));
    d.append(rw);
    var lg=document.createElement('div'); lg.style.cssText='display:flex;height:8px;border-radius:4px;overflow:hidden;margin:8px 0 2px'; COLS.forEach(function(c){ var s=document.createElement('span'); s.style.cssText='flex:1;background:'+c[1]; lg.append(s); }); d.append(lg);
    var lt=document.createElement('div'); lt.className='note'; lt.style.cssText='display:flex;justify-content:space-between;font-size:11px'; [0,7,16,28,41].forEach(function(k,i){ var s=document.createElement('span'); s.textContent=W(k)+(i===4?'+':''); lt.append(s); }); d.append(lt);
    var ag=document.createElement('div'); ag.id='ndWindAg'; ag.style.cssText='margin-top:8px;font-size:13px'; d.append(ag);
    var lo=document.createElement('div'); lo.id='ndWindLocal'; lo.style.cssText='margin-top:10px;font-size:13px;border-top:1px solid var(--line,#8883);padding-top:8px'; d.append(lo);
    var st=document.createElement('div'); st.id='ndWindSt'; st.style.cssText='margin-top:8px;font-size:13px'; d.append(st);
    var nt=document.createElement('p'); nt.className='note'; nt.style.marginTop='6px'; nt.textContent=T('Μοντέλα (Open-Meteo): ανάλυση περίπου 7–25 km, πλέγμα 11×11 για την περιοχή που βλέπεις. Ενδεικτικό: δεν δείχνει τοπικά φαινόμενα κοντά στην ακτή (π.χ. θαλάσσια αύρα). Οι μετρήσεις σταθμών είναι το μόνο πραγματικό στοιχείο.','Models (Open-Meteo): roughly 7–25 km resolution, 11×11 grid for the area in view. Indicative: it does not show local effects near the coast (e.g. sea breeze). Station observations are the only real measurements.'); d.append(nt);
    panel.append(d);
  }
  label(); panel.scrollTop=sc;
}
function tapData(ll){
  var v=sample(ll.lat,ll.lng); if(!v) return null;
  var P=pu(), kn=Math.round(v.sp), bf=P&&P.bft?P.bft(v.sp):'', main=W(v.sp), alt=(P&&P.cfg.wind==='kn')?(bf!==''?bf+' Bft':''):kn+' kn';
  /* ύψος κύματος στο σημείο, όταν είναι ανοιχτό το επίπεδο «Κατάσταση θάλασσας» */
  var wv=''; try{ var S=window.AlkyonSeaState; if(S&&S.pointInfo&&document.body.classList.contains('ndsea')){ var r=S.pointInfo(ll.lat,ll.lng); if(r&&r.hs>=0){ var f1=function(x){ var q=x.toFixed(1); return EN?q:q.replace('.',','); };
    wv='🌊 ≈'+f1(r.hs)+' m'+(r.wdir!=null?' '+dn(r.wdir)+' <svg viewBox="0 0 24 24" width="14" height="14" style="vertical-align:-2px;transform:rotate('+Math.round(r.wdir)+'deg)"><path d="M12 4v15M7 14l5 5 5-5" stroke="#7fd3ff" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>':'')+(r.period>0?' · '+Math.round(r.period)+' s':'')+(isFinite(r.distKm)?' · '+T('ακτή ','shore ')+(r.distKm<1?Math.round(r.distKm*1000)+' m':f1(r.distKm)+' km'):''); } } }catch(e){}
  return {v:v,txt:dn(v.dir)+' '+Math.round(v.dir)+'° · '+main+(alt?' ('+alt+')':''),sea:wv};
}
function tapIcon(ll){
  var d=tapData(ll), body;
  /* v31z519: στη v4 τα στοιχεία του σημείου φαίνονται σε κάρτα στο κάτω πλαίσιο· στον χάρτη μένει μόνο η κουκκίδα */
  if(window.ALKYON_TAPCARD){ try{ window.dispatchEvent(new CustomEvent('alkyon-wxtap',{detail:{lat:ll.lat,lng:ll.lng}})); }catch(e){} return L.divIcon({className:'',iconSize:[0,0],html:'<div style="position:absolute;left:-8px;top:-8px;width:16px;height:16px;border-radius:50%;background:#fff;border:4px solid '+(d?col(d.v.sp):'#888')+';box-shadow:0 1px 5px #0009"></div>'}); }
  if(!d) body='<span>'+T('Εκτός περιοχής δεδομένων','Outside the data area')+'</span>';
  else body='<svg viewBox="0 0 24 24" width="18" height="18" style="vertical-align:-3px;margin-right:5px;transform:rotate('+Math.round(d.v.dir)+'deg)"><path d="M12 3v16M6 13l6 6 6-6" stroke="'+col(d.v.sp)+'" stroke-width="3.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg><span>'+d.txt+'</span>'+(d.sea?'<div style="font-weight:600;font-size:12px;opacity:.95;margin-top:2px">'+d.sea+'</div>':'');
  return L.divIcon({className:'',iconSize:[0,0],html:'<div style="position:relative"><div style="position:absolute;left:-7px;top:-7px;width:14px;height:14px;border-radius:50%;background:#fff;border:3px solid '+(d?col(d.v.sp):'#888')+';box-shadow:0 1px 4px #0008"></div><div style="position:absolute;bottom:12px;left:0;transform:translateX(-50%);background:rgba(10,20,30,.93);color:#fff;border-radius:10px;padding:5px 10px;font:600 13px system-ui;white-space:nowrap;box-shadow:0 2px 8px #0008">'+body+'</div></div>'});
}
function clearTap(q){ if(tapPop){ try{ map.removeLayer(tapPop); }catch(e){} tapPop=null; } tapLL=null; if(window.ALKYON_TAPCARD&&!q) try{ window.dispatchEvent(new CustomEvent('alkyon-wxtap',{detail:{clear:true}})); }catch(e){} }
function onTap(e){
  if(!on||!grid||(!shown&&!seaOn())) return;
  var t=e.target; if(t&&t.closest&&(t.closest('.mapbtns')||t.closest('#ndMapDock')||t.closest('#ndRuler')||t.closest('.leaflet-marker-icon')||t.closest('.leaflet-control')||t.closest('.ndbar')||t.closest('.ndsheet')||t.closest('.ndsb')||t.closest('button,a,input,select'))) return;
  if(document.getElementById('ndRuler')) return;
  e.stopPropagation(); e.preventDefault();
  var ll=map.mouseEventToLatLng(e); tapLL=ll;
  if(tapPop) try{ map.removeLayer(tapPop); }catch(x){}
  tapPop=L.marker(ll,{icon:tapIcon(ll),interactive:false,keyboard:false,zIndexOffset:3000}).addTo(map);
}
function refreshTap(){ if(tapPop&&tapLL) tapPop.setIcon(tapIcon(tapLL)); }
var playing=false, ptm=null;
function sync(){ var sl=document.getElementById('ndWindSl'), pb=document.getElementById('ndWindPlay'); if(sl) sl.value=hi; if(pb){ pb.textContent=playing?'⏸':'▶'; pb.setAttribute('aria-label',playing?T('Παύση','Pause'):T('Αναπαραγωγή','Play')); pb.setAttribute('aria-pressed',String(!!playing)); } }
function pause(){ if(playing) mine=hi!==nowIdx; playing=false; clearInterval(ptm); ptm=null; sync(); }
function play(){
  if(!hours.length) return; playing=true; hq=false; clearInterval(ptm); sync();
  ptm=setInterval(function(){ if(!on||!grid){ pause(); return; } if(document.hidden) return; hi=hi>=hours.length-1?Math.max(0,nowIdx):hi+1; sync(); label(); },700);
}
function label(){
  try{ window.dispatchEvent(new CustomEvent('alkyon-windhour',{detail:{t:hours[hi]||null}})); }catch(e){}
  var el=document.getElementById('ndWindLab'); if(!el||!hours.length) return; refreshTap();
  var t=hours[hi], ms=Date.parse(t+'Z'), s;
  try{ s=new Date(ms).toLocaleString(EN?'en-GB':'el-GR',{weekday:'short',hour:'2-digit',minute:'2-digit',hour12:false,timeZone:'Asia/Nicosia'}); }catch(e){ s=t.slice(11,16)+'Z'; }
  var c=(window.AK&&window.AK.crossLL)||map.getCenter(), v=sample(c.lat,c.lng); /* 1.8.3: στον σταυρό (που δεν είναι πάντα στο κέντρο) */
  el.textContent=s+(v?' · '+T('στον σταυρό: ','at the cross: ')+dn(v.dir)+' '+W(v.sp):'');
  var ag=document.getElementById('ndWindAg'); if(ag){ var a=agree(c.lat,c.lng); ag.replaceChildren();
    if(!a){ ag.textContent=grid&&grid.m.length<2?T('Διαθέσιμο μόνο ένα μοντέλο: δεν μπορεί να μετρηθεί η διαφωνία.','Only one model available: agreement cannot be measured.'):''; }
    else{ var lvTxt=[T('Τα μοντέλα συμφωνούν','Models agree'),T('Μέτρια διαφωνία μοντέλων','Moderate disagreement'),T('Μεγάλη διαφωνία: χαμηλή βεβαιότητα','Large disagreement: low confidence')][a.lv];
      var bd=document.createElement('b'); bd.textContent=(a.lv===0?'✅ ':a.lv===1?'⚠️ ':'🔴 ')+lvTxt; ag.append(bd,document.createElement('br'));
      ag.append(document.createTextNode(a.vs.map(function(x){ return x.n+' '+dn(x.v.dir)+' '+W(x.v.sp); }).join(' · ')+' ('+T('διαφορά ','spread ')+diffTxt(a.dsp).replace(/^[+−]/,'')+(a.dd?', '+Math.round(a.dd)+'°':'')+')')); } }
  var lo=document.getElementById('ndWindLocal'); if(lo&&window.AlkyonWindLocal){ var kk=c.lat.toFixed(2)+','+c.lng.toFixed(2)+':'+(v?Math.round(v.dir/45):'-'); if(lo.dataset.k!==kk){ lo.dataset.k=kk; clearTimeout(lo._t); lo._t=setTimeout(function(){ window.AlkyonWindLocal.render(lo,c.lat,c.lng,v); },700); } }
  var sd=document.getElementById('ndWindSt'); if(sd){ sd.replaceChildren(); var cp=compare();
    if(cp.length){ var b2=document.createElement('b'); b2.textContent=T('Μετρήσεις τώρα vs μοντέλο (σταθμοί στην περιοχή)','Observed now vs model (stations in view)'); sd.append(b2); cp.forEach(function(x){ var d=document.createElement('div'); d.textContent=(x.st.name||x.st.id||'').split(',')[0]+': '+W(x.st.spd)+' '+T('μετρήθηκε','observed')+' · '+W(x.mod)+' '+T('μοντέλο','model')+' ('+diffTxt(x.d)+')'; sd.append(d); }); }
    else if(stErr==='nofn') sd.textContent=T('Σταθμοί: δεν έχει ενεργοποιηθεί ακόμα η συνάρτηση «metar» στο Supabase.','Stations: the "metar" Supabase function is not set up yet.');
    else if(stErr) sd.textContent=T('Οι μετρήσεις σταθμών δεν φορτώθηκαν.','Station observations did not load.'); }
}
/* πλέγμα: g.lat[j], g.lon[i], g.m[k]={name,u[h],v[h]} (kn, προς τα πού πάει ο αέρας) · g.mean = μέσος όρος μοντέλων */
function bil(A,lat,lon){
  var g=grid, n=g.N||N, fy=(lat-g.lat[0])/(g.lat[n-1]-g.lat[0])*(n-1), fx=(lon-g.lon[0])/(g.lon[n-1]-g.lon[0])*(n-1);
  if(!(fx>=0&&fx<=n-1&&fy>=0&&fy<=n-1)) return null;
  var i=Math.min(n-2,Math.floor(fx)), j=Math.min(n-2,Math.floor(fy)), a=fx-i, bb=fy-j;
  return A[j*n+i]*(1-a)*(1-bb)+A[j*n+i+1]*a*(1-bb)+A[(j+1)*n+i]*(1-a)*bb+A[(j+1)*n+i+1]*a*bb;
}
function vec(u,v){ var sp=Math.sqrt(u*u+v*v); return isFinite(sp)?{u:u,v:v,sp:sp,dir:(Math.atan2(-u,-v)*180/Math.PI+360)%360}:null; }
function sampleSrc(src,h,lat,lon){ if(!grid) return null; var u=bil(src.u[h],lat,lon), v=bil(src.v[h],lat,lon); if(u==null||v==null) return null; var r=vec(u,v); if(r&&grid.pad) r.sp+=grid.pad; /* m-map-offwx: άνεμος από την αποθήκη: το περιθώριο του στρογγυλέματος, ποτέ πιο ήπιος από τον αρχικό */ return r; }
/* m-map-obs-verdict (Μ5.40, ασφάλεια, 26/12/2026): ο άνεμος του χάρτη είναι ΜΟΝΟ πρόγνωση. Ως το 1.14.383 σταθμός ως 20 km τον τραβούσε προς τη μέτρησή του,
   και πάνω από τη θάλασσα: σταθμός στεριάς με 4 kn έκανε τους 18 kn του μοντέλου 6,5 και το «✕» γινόταν «μέσα στα όρια». Μαζί άλλαζε και το κύμα ακτής και η Τομή.
   Η μέτρηση φαίνεται χωριστά (δείκτης στον χάρτη, γραμμή «Σταθμός» στο φύλλο σημείου), με ώρα, και δεν αλλάζει καμία τιμή, χρώμα ή κρίση. */
var OBS_MAX=20;
/* μέτρηση κοντά στο σημείο (≤ 20 km, ≤ 90′), μόνο με ανοιχτούς Σταθμούς. L = {wind,gust}: αν κάποιος σταθμός περνά το όριο, γυρίζει ο χειρότερος με over:true (ένας απάγκιος
   δεν κρύβει τον δυνατό δίπλα)· αλλιώς ο πιο κοντινός. Η πρόγνωση δεν αλλάζει: το wxtop.js κάνει μόνο το «✓» της ΤΩΡΙΝΗΣ ώρας «!», ποτέ το αντίθετο. */
function obsNear(lat,lon,L){
  if(!stOn||!stations||!stations.length) return null; var now=Date.now(), best=null, bd=OBS_MAX, wo=null, wr=1;
  dedupe(stations.filter(function(x){ var a=now-Date.parse(x.t||''); return a>-10*60000&&a<90*60000; })).forEach(function(st){ var dx=(st.lon-lon)*Math.cos(lat*Math.PI/180)*111.2, dy=(st.lat-lat)*111.2, d=Math.sqrt(dx*dx+dy*dy); if(!(d<=OBS_MAX)) return; if(d<=bd){ bd=d; best=[st,d]; }
    var r=L?Math.max(L.wind>0?st.spd/L.wind:0,L.gust>0&&st.gust!=null?st.gust/L.gust:0):0; if(r>wr){ wr=r; wo=[st,d]; } });
  var q=wo||best; if(!q) return null; var b=q[0]; return {name:b.name||b.id||'',sp:+b.spd,gust:b.gust!=null?+b.gust:null,dir:b.dir!=null&&b.spd>=1?+b.dir:null,t:Date.parse(b.t),dist:q[1],over:!!wo};
}
function sample(lat,lon,h){ if(!grid) return null; var src=SEL===0||!grid.m[SEL-1]?grid.mean:grid.m[SEL-1]; return sampleSrc(src,h==null?hi:h,lat,lon); }
function adiff(a,b){ var d=Math.abs(a-b)%360; return d>180?360-d:d; }
function agree(lat,lon){
  if(!grid||grid.m.length<2) return null;
  var vs=grid.m.map(function(m){ var v=sampleSrc(m,hi,lat,lon); return v&&{n:m.name,v:v}; }).filter(Boolean); if(vs.length<2) return null;
  var sp=vs.map(function(x){ return x.v.sp; }), dsp=Math.max.apply(null,sp)-Math.min.apply(null,sp), dd=0, mean=sp.reduce(function(a,b){return a+b;},0)/sp.length;
  if(mean>=4) for(var i=0;i<vs.length;i++) for(var j=i+1;j<vs.length;j++) dd=Math.max(dd,adiff(vs[i].v.dir,vs[j].v.dir));
  var lv=(dsp>=6||dd>=60)?2:(dsp>=3||dd>=30)?1:0;
  return {vs:vs,dsp:dsp,dd:dd,lv:lv};
}
/* 1.14.113: κοινό AbortController με όριο χρόνου και σύνδεση με το σήμα του φορτώματος (νέο φόρτωμα ή κλείσιμο ακυρώνει τα παλιά αιτήματα).
   Όταν λήγει ο χρόνος, το σφάλμα είναι «timeout» (όχι AbortError), ώστε να ξεχωρίζει από την ακύρωση. */
function acFor(ms,sig){ var ac=new AbortController(); ac.tm=setTimeout(function(){ ac.to=true; ac.abort(); },ms);
  if(sig){ if(sig.aborted) ac.abort(); else sig.addEventListener('abort',function(){ ac.abort(); },{once:true}); } return ac; }
function acErr(ac,e){ clearTimeout(ac.tm); return ac.to?new Error('timeout'):e; }
/* σφάλμα δικτύου (δεν έφτασε στον server ή άργησε): τα επόμενα σετ μοντέλων θα πάθουν το ίδιο, οπότε δεν τα δοκιμάζουμε */
function netErr(e){ var m=String(e&&e.message||''); return (e&&e.name==='TypeError')||/timeout|Failed to fetch|NetworkError|Load failed|network|offline/i.test(m); }
async function fetchGrid(url,sig){
  var ac=acFor(20000,sig);
  try{ var r=await fetch(url,{signal:ac.signal}); if(!r.ok) throw new Error('HTTP '+r.status); return await r.json(); } catch(e){ throw acErr(ac,e); } finally{ clearTimeout(ac.tm); }
}
/* Μοντέλα: δοκιμάζει σετ από πιο λεπτομερή σε πιο απλά. Τα ονόματα προέρχονται από τα κλειδιά της απάντησης, όχι από το αίτημα. */
var SETS=[['ecmwf_ifs','icon_eu','icon_global','gfs_global'],['ecmwf_ifs025','icon_global','gfs_global'],[]];
var LABEL={ecmwf_ifs:'ECMWF 9 km',ecmwf_ifs025:'ECMWF 25 km',icon_eu:'ICON-EU 7 km',icon_global:'ICON 11 km',gfs_global:'GFS 25 km',dwd_icon_eu:'ICON-EU 7 km'};
/* Κοινή μνήμη στο Supabase (συνάρτηση wind-grid): το πλέγμα έρχεται από εκεί, όχι από το Open-Meteo απευθείας, ώστε να μη γεμίζει το όριο αιτημάτων. */
async function fetchPx(px,set,sig){
  var u=(window.ALKYON_WIND_URL||(SUPA+'/functions/v1/wind-grid'))+'?s='+px.s.toFixed(3)+'&n='+px.n.toFixed(3)+'&w='+px.w.toFixed(3)+'&e='+px.e.toFixed(3)+'&N='+N+'&models='+set.join(',');
  /* 1.14.62: η ίδια απάντηση μένει 10′ στη μνήμη (και η προφόρτωση τη μοιράζεται με το πρώτο άνοιγμα του στρώματος) */
  var mm=pxMem[u]; if(mm&&Date.now()-mm.t<600e3) return mm.p;
  var pr=(async function(){ var ac=acFor(25000,sig);
    try{ var r=await fetch(u,{signal:ac.signal,headers:{apikey:SKEY,Authorization:'Bearer '+SKEY}}); if(!r.ok) throw new Error('HTTP '+r.status); var j=await r.json(); if(!j||!Array.isArray(j.data)||!Array.isArray(j.lat)||!Array.isArray(j.lon)||j.N!==N) throw new Error('badproxy'); return j; } catch(e){ throw acErr(ac,e); } finally{ clearTimeout(ac.tm); } })();
  pxMem[u]={t:Date.now(),p:pr}; function out(){ if(pxMem[u]&&pxMem[u].p===pr) delete pxMem[u]; }
  pr.then(function(j){ if(j.stale||!(Date.now()-dataAt(j.fetched_at,j.data[0]&&j.data[0].hourly&&j.data[0].hourly.time)<=A4)) out(); /* m-wind-fresh: παλιά απάντηση δεν ξαναδίνεται από τη μνήμη */ },out); return pr;
}
var pxMem={};
function qBounds(){ var b=map.getBounds().pad(0.6), s=b.getSouth(), n=b.getNorth(), w=b.getWest(), e=b.getEast();
  var qd=Math.max(0.125,Math.pow(2,Math.ceil(Math.log(Math.max(n-s,e-w)/4)/Math.LN2))); return {s:Math.floor(s/qd)*qd,n:Math.ceil(n/qd)*qd,w:Math.floor(w/qd)*qd,e:Math.ceil(e/qd)*qd}; }
/* 1.8.4: κοινό πλέγμα για τα νερά της Κύπρου, φτιαγμένο κάθε 3 ώρες από το GitHub (wind_build.py → κλαδί wind-data). Ένα αρχείο για όλους:
   χωρίς όριο αιτημάτων όσο κι αν μεγαλώσουν οι χρήστες. Αν λείπει ή είναι παλιό (> 8 ώρες), πάμε στον παλιό δρόμο. */
/* m-protect-data (Dinos 19/12): ο άνεμος Κύπρου πρώτα από το alkyonfishing.com/live/wind/ (R2), εφεδρεία το GitHub όπως πριν */
var ST_URLS=window.ALKYON_WIND_STATIC?[window.ALKYON_WIND_STATIC]:['https://alkyonfishing.com/live/wind/cy-wind.json','https://raw.githubusercontent.com/dinospapani/alkyon/wind-data/cy-wind.json'], ST_URL=ST_URLS[0], ST_BOX=[33.0,36.4,31.0,35.8], stMem=null;
function stInside(s,n,w,e){ return s>=ST_BOX[0]&&n<=ST_BOX[1]&&w>=ST_BOX[2]&&e<=ST_BOX[3]; }
function stAt(j){ return dataAt(j.fetched_at,j.data[0].hourly.time); }
async function stFetch(sig){
  if(stMem&&Date.now()-stMem.t<20*60e3&&Date.now()-stAt(stMem.j)<=A8) return stMem.j;
  var ac=acFor(12000,sig);
  try{ var j=null, last=null;
    for(var u=0;u<ST_URLS.length&&!j;u++){ try{ var r=await fetch(ST_URLS[u]+'?h='+new Date().toISOString().slice(0,13),{signal:ac.signal}); if(!r.ok) throw new Error('HTTP '+r.status); var j0=await r.json();
      if(!j0||j0.v!==1||!Array.isArray(j0.data)||j0.data.length!==j0.N*j0.N||!j0.data[0].hourly||!j0.data[0].hourly.time) throw new Error('badstatic');
      if(!(Date.now()-stAt(j0)<=A8)) throw new Error('oldstatic'); /* m-wind-fresh: η πραγματική ώρα των στοιχείων, όχι μόνο του αρχείου */
      j=j0; } catch(e1){ last=e1; if(ac.signal&&ac.signal.aborted) throw e1; } }
    if(!j) throw last||new Error('nostatic');
    stMem={t:Date.now(),j:j}; return j; } catch(e){ throw acErr(ac,e); } finally{ clearTimeout(ac.tm); } }
function namesOf(arr){ var H=arr[0].hourly, names=[]; Object.keys(H).forEach(function(k){ var m=k.match(/^wind_speed_10m_(.+)$/); if(m&&H['wind_direction_10m_'+m[1]]){ var ok=arr.every(function(p){ var a=p.hourly['wind_speed_10m_'+m[1]]; return a&&a.some(function(x){ return typeof x==='number'; }); }); if(ok) names.push({id:m[1],name:LABEL[m[1]]||m[1],sfx:'_'+m[1]}); } }); return names; }
async function modelFetch(base,px,sig,max){ /* max: πόσα σετ μοντέλων (αθόρυβη ανανέωση = 1) */
  var err=null, again=false;
  for(var i=0;i<Math.min(max||9,SETS.length);i++){
    try{
      var arr; if(px){ var pj=await fetchPx(px,SETS[i],sig); arr=pj.data; px.meta=pj; } else { var url=SETS[i].length?base+'&models='+SETS[i].join(','):base; arr=await fetchGrid(url,sig); }
      arr=Array.isArray(arr)?arr:[arr];
      var H=arr[0]&&arr[0].hourly; if(!H) throw new Error('nodata');
      var names=[]; Object.keys(H).forEach(function(k){ var m=k.match(/^wind_speed_10m_(.+)$/); if(m&&H['wind_direction_10m_'+m[1]]){ var ok=arr.every(function(p){ var a=p.hourly['wind_speed_10m_'+m[1]]; return a&&a.some(function(x){ return typeof x==='number'; }); }); if(ok) names.push({id:m[1],name:LABEL[m[1]]||m[1],sfx:'_'+m[1]}); } });
      if(!names.length){ if(H.wind_speed_10m) names=[{id:'auto',name:T('Μοντέλο','Model'),sfx:''}]; else throw new Error('nodata'); }
      return {arr:arr,names:names};
    }catch(e){ err=e; if(sig&&sig.aborted&&!netErr(e)) throw e;
      /* κοινή απάντηση (pxMem) από φόρτωμα που ακυρώθηκε: ξανά το ίδιο σετ μία φορά, όχι το επόμενο */
      if(e&&e.name==='AbortError'&&!again){ again=true; i--; continue; } if(/429/.test(String(e&&e.message))||netErr(e)) break; }
  }
  throw err||new Error('fail');
}
/* ---------- m-wind-fresh (Dinos 30/12/2026 17:15 «old · updated 09:13» με 4G): ο ανοιχτός Χάρτης ανανεώνει μόνος του τον άνεμο ----------
   dataAt = η πραγματική ώρα των στοιχείων, για κάθε πηγή: το παλιότερο από την ώρα λήψης και το «πρώτη ώρα + 18» (ζητάμε πάντα past_hours=18). Μια απάντηση που η πηγή έδωσε
   από μνήμη έχει νέα ώρα λήψης αλλά παλιά πρώτη ώρα. NaN = άκυρη (λείπει ή είναι στο μέλλον πάνω από 5′) → μετρά ως παλιά. */
var HR=3600e3, A4=4*HR, A45=4.5*HR, A75=7.5*HR, A8=8*HR;
function dataAt(f,t){ var n=Date.now(), h=t&&t[0]?Date.parse(String(t[0]).slice(0,16)+'Z')+18*HR:NaN, a=f==null?h:Date.parse(f); if(!(h<=n+3e5)||!(a<=n+3e5)) return NaN; return Math.min(a,h); }
function gv(g){ return g&&isFinite(g.at)?g.at:0; }
function ageOf(g){ return Date.now()-gv(g); }
function cov(g,b){ var L1=g.lat.length-1, O1=g.lon.length-1; return b.getSouth()>=g.lat[0]-0.001&&b.getNorth()<=g.lat[L1]+0.001&&b.getWest()>=g.lon[0]-0.001&&b.getEast()<=g.lon[O1]+0.001; }
function coarse(g){ var b=map.getBounds(); return !g.st&&b.getNorth()-b.getSouth()<(g.lat[g.lat.length-1]-g.lat[0])/4.5; }
/* τα 3 τελευταία πλέγματα. Προτιμάται το νεότερο που καλύπτει την οθόνη. Χοντρό πλέγμα (μεγάλης περιοχής, μετά από ζουμ) υποχωρεί μόνο σε πιο λεπτό ως 4,5 ωρών· ποτέ σε αργοπορημένο αρχείο.
   pref: ποιο κερδίζει στην ίδια ώρα */
var kept=[];
function step(g){ var n=g.lat.length-1, m=g.lon.length-1; return Math.max((g.lat[n]-g.lat[0])/n,(g.lon[m]-g.lon[0])/m*Math.cos(g.lat[0]*Math.PI/180)); } /* η αραιότερη από τις δύο διαστάσεις */
function best(b,pref){ var c=kept.filter(function(g){ return cov(g,b); }), nw=function(a){ return a.reduce(function(m,g){ return !m||gv(g)>gv(m)||(gv(g)===gv(m)&&g===pref)?g:m; },null); }, m=nw(c);
  return m&&coarse(m)&&nw(c.filter(function(g){ return !coarse(g)&&ageOf(g)<=A45&&step(g)<step(m); }))||m; }
function same(x,g){ return x.st===g.st&&gv(x)===gv(g)&&x.N===g.N&&x.lat[0]===g.lat[0]&&x.lon[0]===g.lon[0]&&x.lat[x.N-1]===g.lat[g.N-1]&&x.lon[x.N-1]===g.lon[g.N-1]; }
function keep(g){ var a=[g]; (grid?[grid]:[]).concat(kept).forEach(function(x){ if(!a.some(function(y){ return y===x||same(y,x); })) a.push(x); }); kept=a.slice(0,3); } /* το ίδιο πλέγμα δεν πιάνει δύο θέσεις, και αυτό που φαίνεται δεν πετιέται */
function fire(){ try{ window.dispatchEvent(new CustomEvent('alkyon-wxchange')); }catch(e){} }
function setRef(v){ if(refresh===v) return; refresh=v; fire(); }
/* πλέγμα, ώρες, πηγή και ηλικία αλλάζουν ΜΑΖΙ (πριν η νέα ώρα γραφόταν πριν ελεγχθεί η απάντηση: κομμένη απάντηση άφηνε παλιό άνεμο με νέα ώρα, δηλαδή ψεύτικο «✓») */
function use(g){ var t=hours.length?hours[hi]:null, wasNow=!mine&&!hq, nowK=new Date().toISOString().slice(0,13); grid=g; hours=g.hours; wxSrc=g.src; gridAt=g.at; wxAt=isFinite(g.at)?new Date(g.at).toISOString():null;
  if(SEL>g.m.length) SEL=0; nowIdx=0; for(var z=0;z<hours.length;z++){ if(hours[z].slice(0,13)<=nowK) nowIdx=z; }
  if(!t||(wasNow&&!playing)){ hi=nowIdx; hq=false; }
  else { var k=hours.indexOf(t); if(k>=0) hi=k; else { var ms=Date.parse(t+'Z'), d=Infinity; hi=0; hours.forEach(function(x,i){ var e=Math.abs(Date.parse(x+'Z')-ms); if(e<d){ d=e; hi=i; } }); hq=!playing; } } /* η ώρα που διάλεξες λείπει: η πλησιέστερη, χωρίς κρίση ώσπου να διαλέξεις (meta().ask) */
  expAt(); }
/* στη λήξη των 8 ωρών φεύγει κάθε «✓» ακριβώς τότε, και σε ακίνητη οθόνη χωρίς σήμα */
var expT=null; function expAt(){ clearTimeout(expT); expT=null; var w=gridAt+A8-Date.now(); if(w>0) expT=setTimeout(function(){ expT=null; if(Date.now()-gridAt<=A8){ expAt(); return; } nowTick(); fire(); auto('tick'); },Math.min(w+50,6*HR)); }
function noRetry(){ clearTimeout(window._wRetry); window._wRetry=null; }
function retryIn(ms,fn){ noRetry(); window._wRetry=setTimeout(function(){ window._wRetry=null; fn(); },ms); } /* γίνεται null μόλις τρέξει: αλλιώς μια παλιά προσπάθεια θα μπλόκαρε την ανανέωση για πάντα */
/* πότε: κάθε 60″, σε επιστροφή στην εφαρμογή και όταν γυρίσει το σήμα ('wake'). Ως 8 ώρες το πολύ ανά 30′, μετά ανά 5′. Στις 4,5–7,5 ώρες κάθε κινητό περιμένει τυχαία 0–10′, να μη ζητούν όλα μαζί. */
var lastTry=0, JIT=Math.random()*600e3, sil=[], autoT=null;
function saver(){ try{ return !!(navigator.connection&&navigator.connection.saveData); }catch(e){ return false; } }
function inSt(){ var q=qBounds(); return stInside(q.s,q.n,q.w,q.e); }
function auto(why){ if(!on||!grid||!(shown||seaOn())||document.hidden||navigator.onLine===false||playing||busyId||window._wRetry) return false;
  var n=Date.now(), a=ageOf(grid), since=n-lastTry; if(!(a>A4)||(saver()&&a<=A8)||(since>=0&&since<15e3)) return false;
  var must=(a>A8&&!grid.t8)||(a>=A75&&!grid.t75), st=a<=A8&&inSt(), px=!st||a>A45; /* στην Κύπρο ως 4,5 ώρες ζητιέται μόνο το κοινό αρχείο */
  if(!must){ if(grid.tried&&why==='tick'&&since>=0&&since<(a>A8?5*60e3:30*60e3)) return false;
    if(st&&px&&a<A75&&n<Math.max(grid.at+A45,grid.seen||0)+(grid.now?0:JIT)) return false;
    if(a<=A8&&px){ sil=sil.filter(function(t){ return n-t<HR&&t<=n; }); if(sil.length>=6) return false; } }
  if(a>=A75) grid.t75=1; if(a>A8) grid.t8=1; grid.tried=1; lastTry=n; if(a<=A8&&px) sil.push(n); load({silent:true,px:px,wake:why==='wake'}); return true; }
function autoIn(ms,why){ clearTimeout(autoT); autoT=setTimeout(function(){ autoT=null; auto(why||'tick'); },Math.max(0,ms)+20); }
/* «Τώρα» = η τωρινή ώρα και σε Χάρτη που μένει ανοιχτός: πριν έμενε στην ώρα που φόρτωσε ο άνεμος («ΠΕΡΑΣΕ · 07:00» στις 15:00). Ώρα που διάλεξες και το ▶ δεν πειράζονται */
function nowTick(){ if(!on||!grid||!hours.length) return; var k0=new Date().toISOString().slice(0,13), k=0; for(var z=0;z<hours.length;z++){ if(hours[z].slice(0,13)<=k0) k=z; } if(k===nowIdx) return; var was=!mine&&!hq&&!playing; nowIdx=k; if(was){ hi=k; sync(); label(); seed(); } }
setInterval(function(){ if(document.hidden) return; if(on&&drop24()) return; nowTick(); auto('tick'); },60e3);
document.addEventListener('visibilitychange',function(){ if(document.hidden||!on) return; if(drop24()) return; nowTick(); fire(); if(!busyId&&!window._wRetry&&navigator.onLine!==false&&(!grid||!cov(grid,map.getBounds()))) load({moved:!!grid}); else auto('wake'); });
var curAC=null, slowT=null;
function slowOff(){ clearTimeout(slowT); clearTimeout(svT); slowT=svT=null; }
/* ---------- m-map-offwx (Ε4, Ε5): ο αποθηκευμένος άνεμος (v4/wxstore.js) ----------
   Χωρίς σήμα αμέσως· με σήμα και άδειο Χάρτη μετά από 4″ χωρίς απάντηση, ή όταν αποτύχουν οι πηγές. Μπαίνει μόνο αν το φόρτωμα είναι ακόμη το τρέχον, και όταν ένα πλέγμα καλύπτει ήδη τον σταυρό μόνο αν το αποθηκευμένο είναι ΝΕΟΤΕΡΟ
   (κριτική 31/12: ο Χάρτης ανοιχτός από τις 05:00, «Θα βγω» στις 08:25 με «✕», χωρίς σήμα στις 08:30 → πριν έμενε το «✓» των 05:00). Έχει τη δική του πραγματική ώρα (at): οι κανόνες των 8 ωρών δεν αλλάζουν. */
var svT=null, A24=24*HR;
function wxs(){ return window.AK&&window.AK.wxStore||null; }
function crossC(){ var c=(window.AK&&window.AK.crossLL)||map.getCenter(); return {lat:c.lat,lng:c.lng}; }
function covC(g,c){ var n=g.N-1; return c.lat>=g.lat[0]&&c.lat<=g.lat[n]&&c.lng>=g.lon[0]&&c.lng<=g.lon[n]; }
function inView(g){ var b=map.getBounds(), n=g.N-1; return b.getSouth()<=g.lat[n]&&b.getNorth()>=g.lat[0]&&b.getWest()<=g.lon[n]&&b.getEast()>=g.lon[0]; }
/* το αποθηκευμένο που βλέπεις στον σταυρό είναι νεότερο από το k: μένει, κι ας μη γεμίζει την οθόνη (κοινός κανόνας για φόρτωμα και σύρσιμο) */
function holds(k){ return !!(grid&&grid.src==='saved'&&covC(grid,crossC())&&gv(grid)>gv(k)); }
async function fromSaved(id){ var S=wxs(), g=null; if(!S) return false; try{ g=await S.pick('wind',crossC()); }catch(e){} if(!g||id!==loadId||!on) return false; var c=crossC(); if(grid?!covC(g,c)||(covC(grid,c)&&!(gv(g)>gv(grid)+60e3)):!covC(g,c)&&!inView(g)) return false;
  keep(g); use(g); window.AlkyonWindErr=null; fire(); drawPanel(); label(); seed(); if(!raf) loop(0); return true; }
/* πάνω από 24 ώρες δεν φαίνεται τίποτα, από όπου κι αν ήρθε: σκέτος παλιός μέσος άνεμος μοιάζει ήπιος */
function tooOld(g){ return isFinite(g.at)&&ageOf(g)>A24; }
function drop24(){ kept=kept.filter(function(g){ return !tooOld(g); }); if(!grid||!tooOld(grid)||busyId) return false; grid=null; hours=[]; hi=nowIdx=0; hq=mine=false; wxSrc=''; wxAt=null; gridAt=NaN; refresh=''; noRetry(); coolUntil=0; window.AlkyonWindErr=navigator.onLine===false?'offline':'fail'; clear(); fire(); if(on) load(); return true; }
/* απάντηση → πλέγμα. full: κάθε σημείο με όλες τις ώρες (η αθόρυβη ανανέωση δεν δέχεται κομμένη) */
function build(mf,lat,lon,NN,src,at,st,full){
  var arr=mf.arr, names=mf.names; if(arr.length<NN*NN) throw new Error('short');
  var T0=arr[0].hourly.time, H=T0.length;
  if(arr.some(function(p){ var t=p&&p.hourly&&p.hourly.time; return t&&t!==T0&&(t.length!==H||t.some(function(x,i){ return x!==T0[i]; })); })) throw new Error('short'); /* σημεία με άλλες ώρες από το πρώτο: ο άνεμός τους θα έπαιρνε λάθος ώρα (το κοινό αρχείο γράφει τις ώρες μόνο στο πρώτο, τις ελέγχει το wind_build.py) */
  if(names.some(function(nm){ return arr.some(function(p){ var h=p&&p.hourly, a=h&&h['wind_speed_10m'+nm.sfx], d=h&&h['wind_direction_10m'+nm.sfx]; return !a||!d||(full&&(a.length!==H||d.length!==H)); }); })) throw new Error('short');
  var ms=names.map(function(nm){
    var U=[],V=[]; for(var h=0;h<H;h++){ var uu=new Float32Array(NN*NN), vv=new Float32Array(NN*NN);
      for(var q=0;q<NN*NN;q++){ var sp=arr[q].hourly['wind_speed_10m'+nm.sfx][h], d0=arr[q].hourly['wind_direction_10m'+nm.sfx][h], d=d0==null?NaN:d0*Math.PI/180; if(sp===0&&d!==d) d=0; if(sp==null||d!==d){ sp=NaN; d=0; } uu[q]=-sp*Math.sin(d); vv[q]=-sp*Math.cos(d); }
      U.push(uu); V.push(vv); }
    return {name:nm.name,u:U,v:V};
  });
  /* μέσος όρος διανυσμάτων μόνο από τα μοντέλα που έχουν τιμή. m-wind-fresh: όπου δεν έχει κανένα μένει ΚΕΝΟ (NaN → sample() = null → «?»)· πριν γραφόταν 0, δηλαδή άπνοια και «✓» */
  var MU=[],MV=[]; for(var h2=0;h2<H;h2++){ var mu=new Float32Array(NN*NN), mv=new Float32Array(NN*NN);
    for(var q2=0;q2<NN*NN;q2++){ var su=0,sv=0,c=0; ms.forEach(function(m){ var x=m.u[h2][q2]; if(x===x){ su+=x; sv+=m.v[h2][q2]; c++; } }); mu[q2]=c?su/c:NaN; mv[q2]=c?sv/c:NaN; }
    MU.push(mu); MV.push(mv); }
  return {lat:lat,lon:lon,N:NN,st:!!st,m:ms,mean:{name:T('Μέσος όρος','Average'),u:MU,v:MV},hours:T0,src:src,at:at,seen:Date.now()};
}
/* o.silent: ανανέωση από πίσω. Αποτυχία δεν αλλάζει τίποτα (ούτε μήνυμα)· φαίνεται μόνο στο meta().refresh. o.px: και άλλη πηγή, όχι μόνο το κοινό αρχείο. o.moved: ο χάρτης βγήκε από το πλέγμα */
async function load(o){
  o=o||{}; var quiet=!!(o.silent&&grid);
  /* 1.14.113: το προηγούμενο φόρτωμα ακυρώνεται (πριν απλώς αγνοούνταν και τα αιτήματα έτρεχαν όλα μαζί σε αδύναμο σήμα) */
  if(curAC) try{ curAC.abort(); }catch(e){} var lac=new AbortController(); curAC=lac; slowOff(); if(!quiet) noRetry();
  var id=++loadId, b=map.getBounds().pad(0.6), /* 1.14.5: 0.6 (ήταν 0.3), για το χρώμα με περιθώριο στο σύρσιμο · 1.12.10: πλέγμα μεγαλύτερο από την οθόνη, ώστε μικρή μετακίνηση να μη θέλει νέο φόρτωμα */ s=b.getSouth(), n=b.getNorth(), w=b.getWest(), e=b.getEast();
  var gn=wxs()?wxs().gen():0; /* σβήσιμο στο μεταξύ (αποσύνδεση) → αυτό που θα έρθει δεν γράφεται */
  busyId=id; if(grid&&refresh!=='fail') setRef('loading'); /* μετά από αποτυχία το κείμενο μένει «Ξαναδοκιμάζει…» ώσπου να πετύχει, να μην αναβοσβήνει */
  /* 1.12.7: όρια «κουμπωμένα» σε σταθερό πλέγμα: μικρή μετακίνηση ή ζουμ ξαναχρησιμοποιεί το ίδιο αίτημα (cache στον server)
     αντί για νέο αίτημα στο Open-Meteo κάθε φορά, που γέμιζε το όριο (429) και ο άνεμος χανόταν */
  var qd=Math.max(0.125,Math.pow(2,Math.ceil(Math.log(Math.max(n-s,e-w)/4)/Math.LN2))); s=Math.floor(s/qd)*qd; n=Math.ceil(n/qd)*qd; w=Math.floor(w/qd)*qd; e=Math.ceil(e/qd)*qd;
  var lat=[], lon=[]; for(var k=0;k<N;k++){ lat.push(s+(n-s)*k/(N-1)); lon.push(w+(e-w)*k/(N-1)); }
  var la=[], lo=[]; for(var j=0;j<N;j++) for(var i=0;i<N;i++){ la.push(lat[j].toFixed(3)); lo.push(lon[i].toFixed(3)); }
  var base='https://api.open-meteo.com/v1/forecast?latitude='+la.join(',')+'&longitude='+lo.join(',')+'&hourly=wind_speed_10m,wind_direction_10m&wind_speed_unit=kn&past_hours=18&forecast_hours=168&timezone=UTC'; /* m-topcard: 7 μέρες, όπως η Πρόγνωση (πριν 120)· και οι 18 προηγούμενες ώρες για το αριστερό μισό της ταινίας (πριν 1) */
  var keepSc=panel?panel.scrollTop:0;
  function fromSt(j){ var sn=namesOf(j.data); if(!sn.length) throw new Error('nodata'); return build({arr:j.data,names:sn},j.lat,j.lon,j.N,'cache',stAt(j),true,quiet); }
  async function fromPx(max){ var px={s:s,n:n,w:w,e:e,meta:null}, mf=await modelFetch(base,px,lac.signal,max), M=px.meta; return build(mf,M.lat,M.lon,N,M.cached?(M.stale?'stale':'cache'):'live',dataAt(M.fetched_at,mf.arr[0].hourly.time),false,quiet); }
  async function direct(){ var mf=await modelFetch(base,null,lac.signal); return build(mf,lat,lon,N,'direct',dataAt(null,mf.arr[0].hourly.time),false,quiet); }
  if(!grid){ drawPanel(T('Φόρτωση ανέμου…','Loading wind…'));
    /* 1.14.113: αν αργεί, λέμε ότι η σύνδεση είναι αργή αντί για ατελείωτο «Φόρτωση» */
    slowT=setTimeout(function(){ if(id===loadId&&on&&!grid){ window.AlkyonWindErr='slow'; drawPanel(T('Αργή σύνδεση, ακόμα προσπαθώ…','Slow connection, still trying…')); fire(); } },12000); }
  var sv0=false; try{
    if(navigator.onLine===false){ if(!quiet){ sv0=true; await fromSaved(id); if(id!==loadId||!on) return; } throw new Error('offline'); } /* χωρίς σύνδεση: όχι αιτήματα που θα κρεμάσουν */
    if(!quiet&&wxs()&&!(grid&&covC(grid,crossC()))) svT=setTimeout(function(){ fromSaved(id); },4000);
    var g=null, old8=quiet&&!(ageOf(grid)<=A8);
    if(stInside(s,n,w,e)){ try{ g=fromSt(await stFetch(lac.signal)); }catch(se){ g=null; try{ console.warn('wind-static',se&&se.message); }catch(e1){} } }
    if(id!==loadId||!on) return;
    if(quiet){
      /* κοινό αρχείο νεότερο και ως 4,5 ωρών → αρκεί. Αλλιώς η κοινή μνήμη (ένα σετ, μία προσπάθεια)· απευθείας στην πηγή μόνο όταν αυτό που φαίνεται πέρασε τις 8 ώρες */
      var endH=Date.parse(hours[hours.length-1]+'Z'), whole=function(x){ return x&&Date.parse(x.hours[x.hours.length-1]+'Z')>=endH?x:null; } /* νεότερη απάντηση που τελειώνει νωρίτερα = κομμένη */, g0=g&&gv(g)>gv(grid)?whole(g):null; if(g0&&ageOf(g0)<=A45) g=g0; else if(!o.px&&!old8) g=g0; else {
        g=null; var pe0=null; try{ g=whole(await fromPx(old8?0:1)); }catch(e5){ pe0=e5; } if(id!==loadId||!on) return;
        if(old8&&!(g&&ageOf(g)<=A8)){ try{ g=whole(await direct())||g; }catch(e6){ pe0=e6; } if(id!==loadId||!on) return; }
        if(!g||(g0&&gv(g0)>gv(g))) g=g0; if(!g&&pe0) throw pe0; }
      var bv=map.getBounds(); if(g&&!cov(g,bv)){ if(grid) grid.tried=0; g=null; } /* ο χάρτης κουνήθηκε στο μεταξύ: δεν μετρά ως προσπάθεια */
      if(!g||(cov(grid,bv)&&gv(g)<=gv(grid))) throw new Error('notnewer');
    } else {
      if(!g) try{ g=await fromPx(); }catch(pe){ try{ console.warn('wind-grid',pe&&pe.message); }catch(e0){} } /* 1.7.4: αν η κοινή μνήμη απαντά 429 (κοινή IP του server), δοκιμάζουμε απευθείας από το κινητό, που έχει δικό του όριο */
      if(id!==loadId||!on) return;
      if(!g) g=await direct();
      if(id!==loadId||!on) return;
    }
    if(tooOld(g)) throw new Error('nodata'); /* απάντηση πάνω από 24 ωρών (αποθήκη του κινητού σε νεκρό σήμα): σαν να μην ήρθε */
    keep(g); if(o.moved) g.now=1; var bb=quiet?map.getBounds():map.getBounds().pad(0.15), top=best(bb,g)||(quiet||!grid||!cov(grid,bb)?g:grid); if(top!==grid&&holds(top)) top=grid; /* ήρθε κάτι παλιότερο από το αποθηκευμένο που βλέπεις: μένει το νεότερο */ if(top!==grid) use(top); if(wxs()) wxs().last('wind',g,crossC(),gn);
    slowOff(); noRetry(); if(grid.src==='saved') retryIn(300e3,function(){ if(on&&!document.hidden) load({moved:1}); }); coolUntil=0; window.AlkyonWindErr=null; back=0; refresh=ageOf(grid)<=A8?'':'fail'; fire(); drawPanel(); if(panel&&keepSc) panel.scrollTop=keepSc; seed(); if(!raf) loop(0); if(!quiet) loadStations();
    if(ageOf(grid)>A45&&grid.src!=='saved') fromSaved(id); /* η πηγή έδωσε παλιό: ίσως το κινητό έχει νεότερο */
    if(!quiet&&ageOf(grid)>A45) autoIn(o.moved?Math.max(0,15e3-(Date.now()-lastTry)):Math.max(0,Math.min(grid.at+A75,Math.max(grid.at+A45,grid.seen)+JIT)-Date.now())); /* αργοπορημένο αρχείο: φαίνεται αμέσως με τη δική του ώρα, και από πίσω ζητιέται νεότερο */
  }catch(err){ if(!sv0&&id===loadId&&on&&(grid||N<=7||netErr(err)||/429|nodata/.test(String(err&&err.message||'')))){ slowOff(); await fromSaved(id); } /* απέτυχαν οι πηγές (αν μένει η δοκιμή με μικρότερο πλέγμα, μετά από εκείνη) */
    if(id===loadId&&on){ slowOff();
    if(quiet){ if(o.wake&&netErr(err)) autoIn(20e3,'again'); /* το κινητό λέει «σήμα» λίγο πριν δουλέψει στ’ αλήθεια το δίκτυο: μία ακόμη δοκιμή σε 20″, όχι σε 5′ */ setRef('fail'); seed(); if(!raf) loop(0); label(); return; }
    var m=String(err&&err.message||''), lim=/429/.test(m), net=!lim&&netErr(err);
    /* 1.12.7: αν υπάρχει ήδη άνεμος (πριν το ζουμ/μετακίνηση), μένει αυτός· όχι κενός χάρτης και «δοκίμασε ξανά» */
    /* 1.12.10: αν το παλιό πλέγμα δεν καλύπτει το σημείο που κοιτάς, νέα προσπάθεια σε 15″ (όχι 1–3 λεπτά)· m-wind-fresh: μετά 30″, 1′, 2′, 4′, 5′, και όχι με κρυμμένη εφαρμογή (συνεχίζει στην επιστροφή) */
    var cc=map.getCenter(), cv0=grid&&cc.lat>=grid.lat[0]&&cc.lat<=grid.lat[grid.lat.length-1]&&cc.lng>=grid.lon[0]&&cc.lng<=grid.lon[grid.lon.length-1]; if(grid) setRef('fail');
    if(grid&&!cv0&&!lim&&N<=7){ retryIn(Math.min(300e3,15e3*Math.pow(2,back++)),function(){ if(on&&!document.hidden) load({moved:1}); }); seed(); if(!raf) loop(0); return; }
    /* αποθηκευμένος άνεμος: κανένα μήνυμα, και η κίνηση του χάρτη δεν περιμένει (ίσως η άλλη θέση καλύπτει αλλού) */
    if(grid&&grid.src==='saved'&&N>7&&!lim&&!net&&m!=='nodata'){ N=7; return load(o); } /* η δοκιμή με αραιότερο πλέγμα γίνεται και με το αποθηκευμένο στην οθόνη */
    if(grid&&grid.src==='saved'&&(cv0||inView(grid))){ coolUntil=0; seed(); if(!raf) loop(0); label(); drawPanel(); retryIn(lim?180000:navigator.onLine===false?60000:Math.min(300e3,30e3*Math.pow(2,back++)),function(){ if(on&&!document.hidden) load({moved:1}); }); return; }
    if(grid&&cv0){ coolUntil=Date.now()+(lim?180000:60000); seed(); if(!raf) loop(0); label(); drawPanel();
      if(window.AK&&window.AK.toast) window.AK.toast(T('Δεν ήρθε νεότερος άνεμος για εδώ. Δείχνω τον προηγούμενο.','Could not refresh the wind here. Showing the previous one.'));
      retryIn(lim?180000:60000,function(){ coolUntil=0; if(on&&!document.hidden) load(); }); return; }
    if(N>7&&!lim&&!net&&!(err&&err.message==='nodata')){ N=7; grid=null; return load(o); } /* 1.14.113: όχι για σφάλμα δικτύου (θα διπλασίαζε την αναμονή) */
    if(net){ grid=null; window.AlkyonWindErr='offline'; fire(); drawPanel(T('Χωρίς σύνδεση. Ο άνεμος θα φορτώσει μόλις έρθει σήμα.','No connection. The wind will load as soon as there is signal.')); clear();
      retryIn(45000,function(){ if(on&&!grid&&!document.hidden) load(); }); return; }
    var why=lim?T(' Το όριο της πηγής (Open-Meteo) εξαντλήθηκε, δοκίμασε ξανά σε λίγα λεπτά.',' The data source (Open-Meteo) rate limit was reached. Try again in a few minutes.'):(/abort/i.test(m)?T(' Η πηγή άργησε να απαντήσει.',' The source was too slow.'):(m?' ('+m+')':''));
    grid=null; window.AlkyonWindErr=lim?'429':'fail'; fire(); drawPanel(T('Ο άνεμος δεν φορτώθηκε.','Wind did not load.')+why); clear();
    /* 1.7.4: νέα προσπάθεια μόνη της σε 3′ (όχι πιο συχνά, για να μη γεμίζει το όριο) */ retryIn(180000,function(){ if(on&&!grid&&!document.hidden) load(); }); } }
  finally{ if(busyId===id){ busyId=0; if(plW) setTimeout(onPlan,0); } }
}
/* Μετρήσεις σταθμών (METAR αεροδρομίων): περνούν από συνάρτηση στο Supabase, γιατί η πηγή δεν επιτρέπει κλήση απευθείας από browser. */
var SUPA='https://sgfohmqwdwtkhtrebnix.supabase.co', SKEY='sb_publishable_LGuwvrvLnAj1CF22Q6g9vg_4OImZYbA';
async function loadStations(){
  stErr=null;
  try{
    var ac=new AbortController(), tm=setTimeout(function(){ ac.abort(); },10000);
    var r=await fetch((window.ALKYON_OBS_URL||SUPA+'/functions/v1/smart-api'),{signal:ac.signal,headers:{apikey:SKEY,Authorization:'Bearer '+SKEY}}); clearTimeout(tm);
    if(r.status===404) throw new Error('nofn'); if(!r.ok) throw new Error('HTTP '+r.status);
    var j=await r.json(); stations=(Array.isArray(j)?j:(j.stations||[])).filter(function(x){ return x&&isFinite(x.lat)&&isFinite(x.lon)&&x.spd!=null; });
  }catch(e){ /* m-map-obs-verdict: αποτυχία ανανέωσης δεν σβήνει μετρήσεις που ισχύουν ακόμη (αλλιώς το «!» γινόταν «✓»)· τις λήγει το όριο των 90′ */ stErr=(e&&e.message==='nofn')?'nofn':'err'; }
  drawStations(); label(); try{ window.dispatchEvent(new CustomEvent('alkyon-obs')); }catch(e){}
}
/* m-map-overlap (Μ5.38, 26/12/2026): οι σταθμοί είναι μετρήσεις του ΤΩΡΑ. Όταν ο χάρτης δείχνει άλλη ώρα (≥ 1 ώρα από την τωρινή), γίνονται γκρι και γράφουν «μέτρηση / σήμερα 13:20»,
   για να μη διαβάζονται ως πρόγνωση. Η ώρα έρχεται από την κάρτα καιρού (και με μόνο Βροχή), αλλιώς από τον άνεμο. */
var stAw=false, stMk=[], ST_HR=3600000;
function stAwayAt(ms,obs,now){ if(!isFinite(ms)||ms==null) return false; return Math.abs(ms-(obs?now:Math.floor(now/ST_HR)*ST_HR))>=ST_HR; }
function stAway(){ var c=null; try{ var X=window.AK&&window.AK.wxTop; c=X&&X.active&&X.active()&&X.cur?X.cur():null; }catch(e){} if(c){ if(X.atNow&&X.atNow()&&Math.abs(c.ms-Date.now())<2*ST_HR) return false; /* η κάρτα γράφει «Τώρα» (και αν μόλις άλλαξε η ώρα του ρολογιού) */ return stAwayAt(c.ms,c.obs,Date.now()); } return !!(on&&shown&&hours[hi]&&(hi!==nowIdx||Math.abs(Date.parse(hours[hi]+'Z')-Date.now())>=2*ST_HR))&&stAwayAt(Date.parse(hours[hi]+'Z'),false,Date.now()); }
function stWhen(t,now){ var d=new Date(t); if(isNaN(d)) return ''; var a=new Date(now), hm=('0'+d.getHours()).slice(-2)+':'+('0'+d.getMinutes()).slice(-2); return (a.toDateString()===d.toDateString()?T('σήμερα ','today '):T('χθες ','yesterday '))+hm; } /* ως 3 ωρών: σήμερα ή χθες */
/* σταθμός κάτω από κουμπί ή κάρτα κρύβεται ολόκληρος (μισή μέτρηση διαβάζεται λάθος)· το πλαίσιο με την ώρα πάει πάνω από τον κύκλο όταν θα το σκέπαζε η πινέζα ή ο σταυρός·
   δύο σταθμοί που ακουμπούν (μεγάλα γράμματα): μένει ο πιο κοντινός στο κέντρο. Θέσεις: B.mapObs / B.mapPins (v4/map-view.js) */
function stRect(m){ var e=m._icon.firstElementChild, r=e.firstElementChild.getBoundingClientRect(), t=e.querySelector('.wstt'); if(!t){ var q=e.getBoundingClientRect(); return {left:q.left+8,top:q.top,right:q.right-8,bottom:q.bottom}; } t=t.getBoundingClientRect(); return {left:Math.min(r.left,t.left),top:Math.min(r.top,t.top),right:Math.max(r.right,t.right),bottom:Math.max(r.bottom,t.bottom)}; }
function stHits(a,L){ return L.some(function(o){ return a.left+2<o.right&&a.right-2>o.left&&a.top+2<o.bottom&&a.bottom-2>o.top; }); }
function stFit(){ var O=null, P=[]; try{ O=window.AK&&window.AK.mapObs?window.AK.mapObs():null; P=O&&window.AK.mapPins?window.AK.mapPins():[]; }catch(e){} if(!O) return; var kept=[];
  stMk.forEach(function(m){ if(!m._icon) return; var t=m._icon.querySelector('.wstt'), r=(t&&t.classList.remove('up'),stRect(m)); if(t&&stHits(t.getBoundingClientRect(),P.concat(O,kept))){ t.classList.add('up'); if(stHits(t.getBoundingClientRect(),P.concat(O,kept))) t.classList.remove('up'); r=stRect(m); }
    var h=stHits(r,O)||stHits(r,kept); if(!h) kept.push(r); [m,m.hit].forEach(function(x){ if(x&&x._icon) x._icon.style.visibility=h?'hidden':''; }); }); }
function drawStations(){
  stAw=stAway(); stMk=[];
  if(stLayer){ map.removeLayer(stLayer); stLayer=null; }
  if(!stOn||!stations||!stations.length){ try{ if(window.AK&&window.AK.ovSoon) window.AK.ovSoon(); }catch(e){} return; } stLayer=L.layerGroup().addTo(map);
  var b=map.getBounds(), c0=map.getCenter(), vis=stations.filter(function(x){ return b.contains([x.lat,x.lon])&&Date.now()-Date.parse(x.t||0)<3*3600000; });
  vis=dedupe(vis); vis.sort(function(p,q){ return dist2(p,c0)-dist2(q,c0); }); vis=vis.slice(0,30);
  /* 1.14.59: σταθμοί που πέφτουν ο ένας πάνω στον άλλο στην οθόνη: μένει ο πιο κοντινός στο κέντρο (με ζουμ φαίνονται όλοι) */
  var mcA=-(parseFloat(map.getContainer().style.getPropertyValue('--mc'))||0)*Math.PI/180, cA=Math.cos(mcA), sA=Math.sin(mcA), GX=stAw?90:48, GY=stAw?80:46; /* m-map-overlap: απόσταση στην ΟΘΟΝΗ, και με γυρισμένο χάρτη */
  var seenPt=[]; vis=vis.filter(function(st){ var p0=map.latLngToContainerPoint([st.lat,st.lon]), p={x:cA*p0.x-sA*p0.y,y:sA*p0.x+cA*p0.y}; if(seenPt.some(function(q){ return Math.abs(q.x-p.x)<GX&&Math.abs(q.y-p.y)<GY; })) return false; seenPt.push(p); return true; });
  vis.forEach(function(st){
    var rot=(st.dir==null?0:st.dir)%360, c=stAw?'#5B6B75':col(st.spd), wh=stAw?stWhen(st.t,Date.now()):'';
    var ic=L.divIcon({className:'',iconSize:[46,46],iconAnchor:[23,23],html:'<div style="position:relative;width:46px;min-height:43px;text-align:center;font:700 11px system-ui;color:#fff;text-shadow:0 1px 3px #000"><div style="width:26px;height:26px;margin:0 auto;border-radius:50%;background:'+c+';border:2px solid #fff;box-shadow:0 1px 5px #0008;display:flex;align-items:center;justify-content:center">'+((st.dir==null||!(st.spd>=1))?'<span style="font-size:16px;line-height:1">•</span>':'<svg viewBox="0 0 24 24" width="16" height="16" style="transform:rotate(calc('+rot+'deg - var(--mc,0deg)))"><path d="M12 3v16M6 13l6 6 6-6" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>')+'</div>'+(wh?'<div class="wstt"><b>'+W(st.spd)+'</b><br>'+T('μέτρηση','observed')+'<br>'+wh+'</div>':W(st.spd))+'</div>'}); /* το βέλος γυρίζει μαζί με τον χάρτη (--mc)· ως τώρα έμενε όπως με βορρά πάνω */
    var v=L.marker([st.lat,st.lon],{icon:ic,keyboard:false,interactive:false,pane:stPane()}).addTo(stLayer); stMk.push(v);
    /* η εικόνα κάτω από τις ζώνες, το πάτημα πάνω τους: ο σταθμός ανοίγει και μέσα σε ζώνη */
    var m=v.hit=L.marker([st.lat,st.lon],{icon:L.divIcon({className:'wsthit',iconSize:[40,44],iconAnchor:[20,23],html:''}),keyboard:false,interactive:true,zIndexOffset:-500,title:(st.name||st.id)+' '+W(st.spd)+(wh?' · '+T('μέτρηση ','observed ')+wh:'')}).addTo(stLayer);
    m.bindPopup('<b>'+(st.name||st.id||'')+'</b>'+(st.src?' <small>('+st.src+')</small>':'')+'<br>'+T('Μέτρηση','Observed')+': '+((st.dir!=null&&st.spd>=1)?dn(st.dir)+' '+W(st.spd):(st.spd>=1?W(st.spd)+' · '+T('μεταβλητή κατεύθυνση','variable direction'):T('άπνοια (0 κόμβοι) ή δεν δίνεται κατεύθυνση','calm (0 kn) or no direction reported')))+(st.gust?' · '+T('ριπές ','gusts ')+W(st.gust):'')+(st.pres!=null&&pu()&&pu().press?'<br>'+T('Πίεση','Pressure')+': '+pu().press(st.pres):'')+(st.t?'<br>'+(function(){ var d=new Date(st.t); if(isNaN(d)) return String(st.t).slice(11,16)+'Z'; return ('0'+d.getHours()).slice(-2)+':'+('0'+d.getMinutes()).slice(-2); })():''));
  });
  stFit(); try{ if(window.AK&&window.AK.ovSoon) window.AK.ovSoon(); }catch(e){}
}
function stPane(){ var p=map.getPane('wstPane'); if(!p){ p=map.createPane('wstPane'); p.style.zIndex='395'; } return 'wstPane'; } /* πάνω από άνεμο (360), κάτω από ζώνες (400) και σημάδια (600) */
function dedupe(list){ /* ίδιος τόπος από δύο πηγές (π.χ. METAR και DoM στο αεροδρόμιο): κρατά την πιο πρόσφατη παρατήρηση */
  var out=[]; list.slice().sort(function(a,b){ return (Date.parse(b.t||0)||0)-(Date.parse(a.t||0)||0); }).forEach(function(st){
    var dup=out.some(function(o){ var dx=(o.lon-st.lon)*Math.cos(st.lat*Math.PI/180)*111.2, dy=(o.lat-st.lat)*111.2; return dx*dx+dy*dy<1; });
    if(!dup) out.push(st); });
  return out; }
function dist2(p,c){ var dx=(p.lon-(c.lng!=null?c.lng:c.lon))*Math.cos(c.lat*Math.PI/180), dy=p.lat-c.lat; return dx*dx+dy*dy; }
function compare(){
  if(!stations||!stations.length||!grid) return [];
  var b=map.getBounds(), c=map.getCenter();
  return dedupe(stations.filter(function(x){ return b.contains([x.lat,x.lon])&&Date.now()-Date.parse(x.t||0)<3*3600000; })).sort(function(p,q){ return dist2(p,c)-dist2(q,c); }).slice(0,8)
    .map(function(st){ var v=sampleSrc(grid.mean,nowIdx,st.lat,st.lon); return v?{st:st,mod:v.sp,d:st.spd-v.sp}:null; }).filter(Boolean);
}
function seed(){
  var s=map.getSize(), cnt=Math.min(1600,Math.round(s.x*s.y/(window.ALKYON_WINDY?480:520))); parts=[];
  for(var i=0;i<cnt;i++) parts.push(np());
  clear();
}
function np(){ var s=map.getSize(); return {x:Math.random()*s.x,y:Math.random()*s.y,age:Math.floor(Math.random()*40)}; }
function onLand(la,lo){ var X=window.AlkyonExposure; try{ return !!(X&&X.isLand&&X.isLand(la,lo)===1); }catch(e){ return false; } }
var RM=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
function loop(ts){
  raf=0; if(!on||!grid||!shown||document.hidden){ if(on&&grid&&shown) raf=requestAnimationFrame(loop); return; }
  raf=requestAnimationFrame(loop); if(ts-last<33) return; last=ts;
  var s=map.getSize(); ctx.globalCompositeOperation='destination-out'; ctx.fillStyle='rgba(0,0,0,'+(RM?1:(window.ALKYON_WINDY?0.11:0.08))+')'; ctx.fillRect(0,0,s.x,s.y); ctx.globalCompositeOperation='source-over'; ctx.lineWidth=1.6; ctx.lineCap='round';
  var sc=0.12*Math.pow(2,(map.getZoom()-8)*0.35);
  /* perf-apps (§22): μία φορά ανά καρέ, όχι ανά σωματίδιο (πριν: ανάγνωση localStorage + JSON για κάθε γραμμή, χιλιάδες φορές το δευτερόλεπτο). Ίδιο αποτέλεσμα. */
  var sea=seaOn(), LWm=window.AlkyonLandWx?AlkyonLandWx():'mid';
  for(var i=0;i<parts.length;i++){
    var p=parts[i], ll=map.containerPointToLatLng([p.x,p.y]), v=sample(ll.lat,ll.lng);
    if(!v||p.age--<=0){ parts[i]=np(); parts[i].age=40+Math.floor(Math.random()*30); continue; }
    var nx=p.x+v.u*sc, ny=p.y-v.v*sc;
    var lf=LWm==='full'?1:onLand(ll.lat,ll.lng)?(LWm==='faint'?0.3:0.6):1; /* 1.6.6: αχνές γραμμές πάνω στη στεριά, για να φαίνεται */
    if(window.ALKYON_WINDY){ /* v31z520: όπως το Windy: λευκά σωματίδια πάνω στο χρωματιστό πεδίο, ορατά και στον ασθενή άνεμο */
      /* v31z524: η εικόνα δείχνει την ένταση: δυνατός άνεμος = πυκνές, μακριές, παχιές γραμμές· άπνοια = λίγες, κοντές, αχνές */
      if(p.vis==null) p.vis=Math.random();
      nx=p.x+v.u*sc*1.15; ny=p.y-v.v*sc*1.15;
      var both=sea; /* 1.9.28: με το κύμα από κάτω: λιγότερες και πιο λεπτές γραμμές ανέμου, για να διαβάζεται και το χρώμα του κύματος */
      if(p.vis>Math.min(1,0.18+v.sp/16)*(both?0.55:1)){ p.x=nx; p.y=ny; if(nx<0||ny<0||nx>s.x||ny>s.y){ parts[i]=np(); parts[i].age=40+Math.floor(Math.random()*30); } continue; }
      ctx.strokeStyle='#ffffff'; ctx.globalAlpha=lf*Math.min(0.95,0.3+v.sp/22)*(both?0.8:1); ctx.lineWidth=(0.7+Math.min(2.3,v.sp/11))*(both?0.65:1); }
    else { ctx.strokeStyle=sea?'#ffffff':col(v.sp); ctx.globalAlpha=lf*(sea?0.7:0.9); ctx.lineWidth=sea?1.3:1.6; }
    ctx.beginPath(); ctx.moveTo(p.x,p.y); ctx.lineTo(nx,ny); ctx.stroke();
    p.x=nx; p.y=ny; if(nx<0||ny<0||nx>s.x||ny>s.y){ parts[i]=np(); parts[i].age=40+Math.floor(Math.random()*30); }
  }
  ctx.globalAlpha=1;
}
function moved(){ if(!on) return; clear(); clearTimeout(mvT); mvT=setTimeout(function(){ if(!on) return; back=0; if(grid&&Date.now()<coolUntil){ seed(); label(); fromSaved(loadId); return; }
  var bp=map.getBounds().pad(0.15), had=!!grid&&cov(grid,bp), k=best(bp,grid); if(k&&k!==grid&&!holds(k)&&(!had||gv(k)>gv(grid))){ use(k); window.AlkyonWindErr=null; fire(); drawPanel(); if(!raf) loop(0); } /* m-wind-fresh: έχουμε ήδη πλέγμα για εδώ → φαίνεται αμέσως, με τη δική του ώρα */
  if(!had||!grid||coarse(grid)) load({moved:!had}); else{ seed(); label(); } },450); }
function onUnits(){ if(!on) return; drawPanel(); drawStations(); label(); }
function start(opt){ if(on) return; drop24(); on=true; shown=!(opt&&opt.hidden); document.body.classList.add('ndwind'); ensure(); cv.style.display=shown?'block':'none'; btn.setAttribute('aria-pressed',String(shown)); btn.classList.toggle('on',shown); fit(); map.on('moveend zoomend resize',moved); map.getContainer().addEventListener('click',onTap,true); window.addEventListener('alkyon-units',onUnits); window.addEventListener('resize',fit); load(); }
function stop(){ pause(); on=false; slowOff(); clearTimeout(autoT); refresh=''; busyId=0; if(curAC) try{ curAC.abort(); }catch(e){} try{ window.dispatchEvent(new Event('alkyon-windstop')); }catch(e){} document.body.classList.remove('ndwind'); document.documentElement.style.removeProperty('--ndwh'); loadId++; btn.setAttribute('aria-pressed','false'); btn.classList.remove('on'); map.off('moveend zoomend resize',moved); try{ map.getContainer().removeEventListener('click',onTap,true); }catch(e){} window.removeEventListener('alkyon-units',onUnits); clearTap(); if(raf){ cancelAnimationFrame(raf); raf=0; } if(cv) cv.style.display='none'; if(panel){ panel.remove(); panel=null; } shown=false; clear(); parts=[]; var D=document.getElementById('ndMapDock'); if(D&&D._sync) D._sync(); }
/* Κουμπί «Άνεμος στον χάρτη»: ανοίγει/κλείνει τα βελάκια. Αν είναι ανοιχτή η κατάσταση θάλασσας, ο άνεμος συνεχίζει να υπολογίζεται για αυτήν. */
function seaOn(){ return document.body.classList.contains('ndsea'); }
function show(v){ if(!on) return; shown=!!v; if(shown) refit(); if(cv){ cv.style.display=shown?'block':'none'; if(!shown) clear(); } btn.setAttribute('aria-pressed',String(shown)); btn.classList.toggle('on',shown); if(!shown) clearTap(); if(shown){ seed(); if(!raf) loop(0); } drawPanel(); }
btn.addEventListener('click',function(){ if(!on) start(); else if(!shown) show(true); else if(seaOn()) show(false); else stop(); });
/* Σταθμοί με μετρήσεις ανέμου (ανεμούρια): δικό τους κουμπί, ανεξάρτητα από τα βελάκια */
var stBtn=document.createElement('button'); stBtn.type='button'; stBtn.id='bWindSt'; stBtn.className='mbtn';
stBtn.setAttribute('aria-label',T('Σταθμοί ανέμου (μετρήσεις τώρα)','Wind stations (live)')); stBtn.title=stBtn.getAttribute('aria-label');
stBtn.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 21V4"/><path d="M6 4h11l-3 3.5 3 3.5H6"/><path d="M3 21h6"/></svg>';
mb.appendChild(stBtn);
var stTm=null;
function stSet(v){ stOn=!!v; try{ localStorage.setItem('alkyon-wst',stOn?'1':'0'); }catch(e){} stBtn.setAttribute('aria-pressed',String(stOn)); stBtn.classList.toggle('on',stOn); clearInterval(stTm); stTm=null;
  if(stOn){ loadStations(); stTm=setInterval(function(){ if(!document.hidden) loadStations(); },10*60000); } else drawStations(); }
stBtn.addEventListener('click',function(){ stSet(!stOn); if(stOn) try{ C.toast(T('Σταθμοί ανέμου: μετρήσεις των τελευταίων 3 ωρών','Wind stations: observations from the last 3 hours')); }catch(e){} });
map.on('moveend',function(){ if(stOn) drawStations(); });
/* m-map-overlap: ξαναζωγραφίζονται μόνο όταν περνά το όριο της 1 ώρας (0,7″: η ώρα αλλάζει και χωρίς άνεμο), ή όταν ο χάρτης γύρισε (όχι με ανοιχτό παράθυρο σταθμού) */
setInterval(function(){ if(stOn&&stLayer&&!document.hidden&&document.body.classList.contains('mapon')&&stAway()!==stAw) drawStations(); },700);
window.addEventListener('alkyon-rotend',function(){ if(stOn&&stLayer&&!stMk.some(function(m){ return m.hit&&m.hit.isPopupOpen&&m.hit.isPopupOpen(); })) drawStations(); });
setTimeout(function(){ var v=null; try{ v=localStorage.getItem('alkyon-wst'); }catch(e){} stSet(v==='1'); },1500);
/* 1.14.5: για το χρώμα στις άκρες (όσο σέρνεις, πριν φορτωθεί νέο πλέγμα): η τιμή του πιο κοντινού σημείου του πλέγματος */
function sampleNear(lat,lon){ if(!grid) return null; var L1=grid.lat.length-1, O1=grid.lon.length-1, a=Math.min(grid.lat[0],grid.lat[L1]), b=Math.max(grid.lat[0],grid.lat[L1]), c=Math.min(grid.lon[0],grid.lon[O1]), d=Math.max(grid.lon[0],grid.lon[O1]); var la=Math.max(a+1e-6,Math.min(b-1e-6,lat)), lo=Math.max(c+1e-6,Math.min(d-1e-6,lon)); if(Math.abs(la-lat)>3||Math.abs(lo-lon)>3) return null; return sample(la,lo); }
function sampleAll(lat,lon){ if(!grid) return []; var o=[]; grid.m.forEach(function(m){ var v=sampleSrc(m,hi,lat,lon); if(v) o.push({name:m.name,v:v}); }); return o; }
/* 1.14.62: προφόρτωση του πλέγματος ανέμου μόλις ανοίξει ο Χάρτης, πριν πατηθεί «Άνεμος» ή «Κύμα» */
setTimeout(function(){ if(on||grid) return; try{ if(navigator.onLine===false||(navigator.connection&&navigator.connection.saveData)) return;
  var q=qBounds(); if(stInside(q.s,q.n,q.w,q.e)) stFetch().catch(function(){}); else fetchPx({s:q.s,n:q.n,w:q.w,e:q.e},SETS[0]).catch(function(){}); }catch(e){} },1200);
/* 1.14.113: όταν επιστρέψει η σύνδεση, ο άνεμος ξαναφορτώνει αμέσως (όχι μετά από 45″ ή 3′) */
window.addEventListener('offline',function(){ if(on&&!busyId) fromSaved(loadId); }); /* m-map-offwx: ίσως το «Θα βγω» έχει νεότερο */
var plW=false; async function onPlan(){ plW=false; if(!on||!grid) return; if(busyId){ plW=true; return; } if(await fromSaved(loadId)){ if(navigator.onLine!==false&&!busyId) load({moved:1}); } else if(busyId) plW=true; else if(on&&grid&&!playing&&navigator.onLine!==false&&!(ageOf(grid)<=30*60e3)) load({silent:true,px:true}); }
window.addEventListener('alkyon-wxplan',onPlan); /* μόλις κατέβηκε νέος καιρός για το σχέδιο: και ο ανοιχτός Χάρτης να μη μείνει πίσω */
window.addEventListener('online',function(){ if(on&&!grid&&window.AlkyonWindErr) load(); else if(on&&grid&&grid.src==='saved'&&!busyId){ back=0; load({moved:1}); } /* m-map-offwx: ό,τι βγήκε από την αποθήκη ανανεώνεται αμέσως, όσο φρέσκο κι αν είναι */ else auto('wake'); });
/* m-topcard (16/12/2026): η ταινία ώρας της πάνω κάρτας (v4/wxtop.js) οδηγεί την ώρα του χάρτη· ο κρυφός #ndWindSl μένει για days()/jump() */
function goto(i){ if(!hours.length) return; i=Math.max(0,Math.min(hours.length-1,Math.round(i))); mine=i!==nowIdx; if(i===hi) return; hi=i; hq=false; if(playing) pause(); sync(); label(); seed(); }
window.AlkyonWindMap={refit:refit,stFetch:function(sig){ stMem=null; return stFetch(sig); },   /* m-protect-data: για τις δοκιμές (R2 → GitHub) */
  start:start,stop:stop,show:show,shown:function(){ return on&&shown; },on:function(){ return on; },sample:sample,sampleNear:sampleNear,sampleAll:sampleAll,obsNear:obsNear,stFit:stFit,stBoxes:function(){ return stMk.filter(function(m){ return m._icon&&m._icon.style.visibility!=='hidden'; }).reduce(function(a,m){ var t=m._icon.querySelector('.wstt'); return a.concat(t?[m._icon.firstElementChild.firstElementChild.getBoundingClientRect(),t.getBoundingClientRect()]:[stRect(m)]); },[]); },clearTap:function(){ clearTap(true); },col:col,hour:function(){ return hours[hi]||null; },hours:function(){ return hours; },idx:function(){ return hi; },modelFetch:modelFetch,diffTxt:diffTxt,goto:goto,nowIdx:function(){ return nowIdx; },sampleAt:function(lat,lon,i){ return sample(lat,lon,i); },play:function(){ if(!playing) play(); },pause:pause,playing:function(){ return !!playing; },meta:function(){ return {src:wxSrc,at:wxAt,refresh:refresh,ask:hq}; },pick:function(now){ if(now) mine=false; if(hq){ hq=false; label(); } } /* ο χρήστης διάλεξε ώρα */};
})();

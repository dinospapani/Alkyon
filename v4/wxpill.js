/* Alkyon 4 · m-map-wxcard α (22/12/2026 · Dinos 21/12 22:04 «Εκδοχή 3», 22/12 11:07 «Ναι για όλα», 22/12 22:01 «Οκ»):
   ετικέτα καιρού ΠΑΝΩ στον σταυρό του Χάρτη και βάθος ΚΑΤΩ από αυτόν. Πίσω από ρύθμιση συσκευής `alkyon-v4-wxcard` (κλειστή από προεπιλογή)·
   η πάνω κάρτα (wxtop.js) μένει όπως είναι.
   - Στο τώρα: λευκή · σύμβολο ✓ / ! / ✕ / ☾ + σταθερός άνεμος + κύμα + ρεύμα (αν είναι ανοιχτά τα Ρεύματα), με βέλη «προς τα πού πάει».
   - Εκτός τώρα: σκούρα (navy), μπροστά η ώρα («Τετ 14:00», «ΠΡΙΝ 10:00»)· το ρεύμα φεύγει.
   - Ριπές ΜΟΝΟ όταν αυτές φταίνε («▲ 25 kn»). Αν φταίει άνεμος ή κύμα, χρωματίζεται η τιμή του. Καταιγίδα: «⚡» δίπλα στο σύμβολο.
   - Κύμα = το κύμα του μοντέλου (με αυτό κρίνονται τα όρια). Όταν η εκτίμηση ακτής διαφέρει ≥ 0,2 m, γράφεται από κάτω «κύμα ακτής ≈ 0,5 m».
   - Δεν πιάνει αγγίγματα (ο χάρτης σέρνεται από κάτω). Οι τιμές και η κρίση έρχονται από το B.wxTop (ίδια με την πάνω κάρτα).
   NOT VERIFIED ON REAL DEVICE. */
(function(){
'use strict';
var B=window.AK; if(!B) return; var T=B.T, EN=B.EN, HR=3600000;
var KEY='alkyon-v4-wxcard', pill=null, dep=null, raf=0, lastHtml='', lastCls='', lastDep='', depKey='', depVal, depT=0, depSeq=0;
function enabled(){ try{ return B.ls.get(KEY,false)===true; }catch(e){ return false; } }
function bc(c){ return document.body.classList.contains(c); }
function eligible(){ return bc('mapon')&&bc('mapclean')&&!bc('mappick')&&!bc('replaying')&&!bc('ruling')&&!bc('secton')&&!bc('nocross')&&!bc('ontrip')&&!bc('maptrip'); }
function num(x,d){ return B.num?B.num(x,d):(EN?x.toFixed(d):x.toFixed(d).replace('.',',')); }
function esc(s){ return String(s).replace(/[&<>"]/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }
function pad(n){ return (n<10?'0':'')+n; }
function arrow(deg){ return B.arrowSvg&&deg!=null?'<span class="wpa" aria-hidden="true">'+B.arrowSvg(((deg%360)+360)%360,'currentColor',14)+'</span>':''; }
function ensure(){ if(pill) return; pill=document.createElement('div'); pill.className='wxpill'; pill.hidden=true; pill.setAttribute('role','img');
  dep=document.createElement('div'); dep.className='wxdep'; dep.hidden=true; document.body.appendChild(pill); document.body.appendChild(dep); }
function hide(){ if(pill&&!pill.hidden){ pill.hidden=true; lastHtml=''; } if(dep&&!dep.hidden){ dep.hidden=true; lastDep=''; } }
/* τι γράφει η ετικέτα: καθαρή συνάρτηση (για τα tests). o = {land,w,d,g,h,hd,cur:{kn,dir}|null,lv,cz:{k,lv},dh,ms}· σε στεριά χωρίς κύμα και ρεύμα */
function build(o){ var X=B.wxTop&&B.wxTop.fmt, wt=X?X.wind:function(k){ return Math.round(k)+' kn'; }, vt=X?X.wave:function(m){ return num(m,1)+' m'; };
  var away=!!o.dh, past=o.dh<0, k=past?'':(o.cz?o.cz.k:''), lv=past?-1:o.lv, /* ώρα που πέρασε: τιμές ναι, κρίση όχι */ cl=lv===2?'bad':lv===1?'warn':lv===0?'ok':'na', nightOnly=k==='night';
  var sym=lv===2?'✕':lv===1?(nightOnly?'☾':'!'):lv===0?'✓':'–', parts=[], say=[];
  if(away){ var dt=new Date(o.ms), tl=o.dh<0?T('ΠΡΙΝ ','EARLIER ')+pad(dt.getHours())+':00':(X?X.hour(o.ms,true):pad(dt.getHours())+':00'); parts.push('<b class="wpt">'+esc(tl)+'</b>'); say.push(tl); }
  parts.push('<span class="wps '+(nightOnly?'night':cl)+'">'+sym+(k==='storm'||k==='cap'?' ⚡':'')+'</span>');
  say.push(lv===2?T('εκτός ορίων','over your limits'):lv===1?(nightOnly?T('νύχτα','night'):T('προσοχή','caution')):lv===0?T('μέσα στα όριά σου','within your limits'):past?T('ώρα που πέρασε','past hour'):T('χωρίς συμπέρασμα','no verdict'));
  if(k==='storm') say.push(T('καταιγίδα','thunderstorm')); else if(k==='cap') say.push(T('πιθανή καταιγίδα','thunderstorm possible'));
  if(o.w!=null){ var g=k==='gust'&&o.g!=null?' <b class="wpg '+cl+'">▲ '+esc(wt(o.g))+'</b>':''; parts.push('<span class="wpv'+(k==='wind'?' '+cl:'')+'">'+arrow(o.d!=null?o.d+180:null)+esc(wt(o.w))+'</span>'+g); say.push(T('άνεμος ','wind ')+wt(o.w)+(g?T(', ριπές ',', gusts ')+wt(o.g):'')); }
  if(o.h!=null&&!o.land){ parts.push('<span class="wpv'+(k==='wave'||k==='steep'?' '+cl:'')+'">'+arrow(o.hd!=null?o.hd+180:null)+esc(vt(o.h))+'</span>'); say.push(T('κύμα ','waves ')+vt(o.h)); }
  if(!away&&!o.land&&o.cur&&o.cur.kn!=null){ var ck=num(o.cur.kn,1)+' kn'; parts.push('<span class="wpv wpc">'+arrow(o.cur.dir)+esc(ck)+'</span>'); say.push(T('ρεύμα ','current ')+ck); }
  if(k==='miss'&&o.g==null) say.push(T('χωρίς δεδομένα ριπών','no gust data'));
  return {html:parts.join('<i class="wpd" aria-hidden="true">·</i>'),cls:(away?'away ':'')+cl,say:EN?say.join(', '):say.join(', ').replace(/(\d)\.(\d)/g,'$1,$2')}; } /* το aria-label δεν περνά από τον μετατροπέα δεκαδικών της σελίδας */
function coastTxt(lat,lon,h){ if(h==null) return ''; var r=null; try{ var S=window.AlkyonSeaState; r=S&&S.pointInfo?S.pointInfo(lat,lon):null; }catch(e){}
  if(!r||!(r.hs>=0)||Math.abs(r.hs-h)<0.2) return ''; var X=B.wxTop&&B.wxTop.fmt; return T('κύμα ακτής ≈ ','coastal waves ≈ ')+(X?X.wave(r.hs):num(r.hs,1)+' m'); }
function depTxt(d){ if(d==null||!(d>0)) return ''; var U=window.AlkyonUnits, s=''; try{ s=U&&U.depth?U.depth(Math.round(d)):''; }catch(e){} return '~'+(s||Math.round(d)+' m'); }
function askDepth(c){ var k=c.lat.toFixed(3)+','+c.lng.toFixed(3); if(k===depKey) return; depKey=k; clearTimeout(depT); var seq=++depSeq;
  depT=setTimeout(function(){ if(!B.depthAt){ depVal=null; return; } var land=false; try{ land=B.landAt&&B.landAt(c.lat,c.lng)===1; }catch(e){}
    if(land){ depVal=null; sync(); return; }
    try{ B.depthAt(c.lat,c.lng).then(function(d){ if(seq!==depSeq) return; depVal=d; sync(); },function(){ if(seq===depSeq){ depVal=null; sync(); } }); }catch(e){ depVal=null; } },350); }
function place(){ var o=B.crossXY, map=null; try{ map=window.AlkyonCore.map(); }catch(e){} if(!o||!map) return false;
  var mc=map.getContainer(); mc=mc.parentNode&&mc.parentNode.classList.contains('mapbox')?mc.parentNode:mc; var R=mc.getBoundingClientRect(), x=Math.round(R.left+o.x), y=Math.round(R.top+o.y);
  pill.style.left=x+'px'; pill.style.top=(y-20)+'px'; dep.style.left=x+'px'; dep.style.top=(y+20)+'px'; return true; }
function paint(){ raf=0; if(!enabled()||!eligible()){ hide(); return; } ensure(); var c=null; try{ c=B.crossLL||(B.crossAt&&B.crossAt()); }catch(e){} if(!c||!place()){ hide(); return; }
  var Wt=B.wxTop, s=null, i=-1, cu=null; if(Wt&&Wt.active&&Wt.active()){ try{ s=Wt.series(); i=Wt.idx(); cu=Wt.cur(); }catch(e){ s=null; } }
  var low=[];
  if(s&&i>=0&&cu&&!cu.obs&&(s.w[i]!=null||s.h[i]!=null)){ var cur=null; try{ cur=B.curNear?B.curNear(c.lat,c.lng):null; }catch(e){}
    var land=false; try{ land=!!(B.landAt&&B.landAt(c.lat,c.lng)===1); }catch(e){}
    var r=build({land:land,w:s.w[i],d:s.d[i],g:s.g[i],h:s.h[i],hd:s.hd[i],cur:cur,lv:s.lv[i],cz:Wt.cause(s,i),dh:Math.round((cu.ms-Wt.nowMs())/HR),ms:cu.ms});
    if(r.html!==lastHtml){ pill.innerHTML=r.html; lastHtml=r.html; pill.setAttribute('aria-label',r.say); } if(r.cls!==lastCls){ pill.className='wxpill '+r.cls; lastCls=r.cls; } pill.hidden=false;
    var ct=land?'':coastTxt(c.lat,c.lng,s.h[i]); if(ct) low.push(ct);
  } else if(!pill.hidden){ pill.hidden=true; lastHtml=''; }
  askDepth(c); var dt=depTxt(depVal); if(dt) low.unshift(dt);
  var lt=low.join(' · '); if(lt!==lastDep){ dep.textContent=lt; lastDep=lt; } dep.hidden=!lt; }
function sync(){ if(raf) return; raf=requestAnimationFrame(paint); }
var hooked=false; function hook(){ if(hooked) return; var map=null; try{ map=window.AlkyonCore.map(); }catch(e){} if(!map) return; hooked=true; map.on('move moveend zoomend resize',sync); }
window.addEventListener('alkyon-windhour',sync); window.addEventListener('resize',sync);
try{ new MutationObserver(function(){ hook(); sync(); }).observe(document.body,{attributes:true,attributeFilter:['class']}); }catch(e){}
setInterval(function(){ if(enabled()&&eligible()){ hook(); sync(); } },4000);
B.wxPill={sync:function(){ hook(); sync(); },on:enabled,set:function(v){ B.ls.set(KEY,!!v); hook(); sync(); },_build:build,_reset:function(){ depKey=''; depVal=undefined; lastHtml=''; },_depTxt:depTxt,KEY:KEY};
})();

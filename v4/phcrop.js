/* Alkyon · m-ph-cover (Μ13.08, Dinos 26/12 02:36, 02:56, 03:18): εξώφυλλο ψαριού και περικοπή, κοινή οθόνη και για τη φωτογραφία προφίλ.
   Το αρχικό αρχείο δεν αλλάζει ποτέ. Στην εγγραφή του ψαριού: phi = σταθερά id φωτογραφιών (store.js), cov = id εξωφύλλου, crop = {id:{x,y,z}} ή {id:{w:1}} (ολόκληρη).
   x, y = κέντρο 0–1 στην εικόνα όπως φαίνεται (μετά τον προσανατολισμό EXIF)· z = 1 → το μεγαλύτερο κάδρο 3:2 που χωρά. */
(function(){
'use strict';
var B=window.AK, h=B.h, T=B.T, F0=1.5, ZMAX=4;
function S(){ return B.store; }
/* ---------- μαθηματικά (χωρίς DOM· tests/unit/m-ph-cover.test.mjs) ---------- */
function lim(v,a,b){ return Math.max(a,Math.min(b,v)); }
function vis(ar,f,z){ return {w:Math.min(1,f/ar)/z,h:Math.min(1,ar/f)/z}; }
function fix(e,ar,f){ if(e&&e.w) return {w:1}; var z=lim(+(e&&e.z)||1,1,ZMAX), v=vis(ar,f,z), x=e&&isFinite(e.x)?+e.x:.5, y=e&&isFinite(e.y)?+e.y:.5; return {x:lim(x,v.w/2,1-v.w/2),y:lim(y,v.h/2,1-v.h/2),z:z}; }
/* κομμάτι της εικόνας (κλάσματα) που γεμίζει πλαίσιο με λόγο g: μέσα στο κάδρο f, ίδιο κέντρο */
function part(e,ar,f,g){ e=fix(e,ar,f); var v=vis(ar,f,e.z), cw=v.w*ar, ch=v.h, rw=cw/ch>g?ch*g:cw, rh=rw/g; return {x:e.x-rw/ar/2,y:e.y-rh/2,w:rw/ar,h:rh}; }
/* θέση της εικόνας μέσα στο πλαίσιο, σε κλάσματα του πλαισίου */
function place(e,ar,f,g){ var w,hh; if(e&&e.w){ w=ar>=g?1:ar/g; hh=ar>=g?g/ar:1; return {w:w,h:hh,l:(1-w)/2,t:(1-hh)/2}; } var p=part(e,ar,f,g); return {w:1/p.w,h:1/p.h,l:-p.x/p.w,t:-p.y/p.h}; }
/* ό,τι ισούται με το σημερινό (ολόκληρο κάδρο στη μέση) δεν γράφεται */
function clean(e){ if(!e) return null; if(e.w) return {w:1}; if(e.z<=1.001&&Math.abs(e.x-.5)<.002&&Math.abs(e.y-.5)<.002) return null; var r=function(v){ return Math.round(v*1e4)/1e4; }; return {x:r(e.x),y:r(e.y),z:r(e.z)}; }
function okCut(c){ return c&&typeof c==='object'&&(c.w||(isFinite(c.x)&&isFinite(c.y)&&isFinite(c.z)))?c:null; }
function cutOf(b,id){ return id.charAt(0)==='m'?null:okCut(b.crop&&b.crop[id]); }
function cover(b){ var ks=S().phKeys(b), ids=S().phIds(b), i=b.cov?ids.indexOf(String(b.cov)):0; if(i<0) i=0; return {i:i,key:ks[i]||b.id,id:ids[i]||'o0',cut:ids[i]?cutOf(b,ids[i]):null}; }
function nid(){ return 'p'+Date.now().toString(36)+Math.random().toString(36).slice(2,6); }
/* νέα λίστα φωτογραφιών (null = νέα φωτογραφία): γράφει phi, και κρατά εξώφυλλο / περικοπές μόνο για όσες έμειναν */
function rekey(rec,ids){ ids=ids.map(function(x){ return x||nid(); }); var c={}, n=0;
  if(ids.length) rec.phi=ids; else delete rec.phi; rec.phu=Date.now();
  ids.forEach(function(k){ var x=okCut(rec.crop&&rec.crop[k]); if(x){ c[k]=x; n++; } }); if(n) rec.crop=c; else delete rec.crop;
  if(rec.cov&&ids.indexOf(String(rec.cov))<0) delete rec.cov; return rec; }
/* ---------- εικόνες ---------- */
var urls=[]; function url(bl){ var u=URL.createObjectURL(bl); urls.push(u); if(urls.length>400) try{ URL.revokeObjectURL(urls.shift()); }catch(e){} return u; }
function put(im,e,f,g){ var ar=im.naturalWidth/im.naturalHeight; if(!isFinite(ar)||!ar) return; var p=place(e,ar,f,g), s=im.style, q=function(v){ return (v*100).toFixed(3)+'%'; }; s.width=q(p.w); s.height=q(p.h); s.left=q(p.l); s.top=q(p.t); im.classList.add('on'); }
function img(bl,cut,g,alt){ var im=h('img',{class:'phcut',alt:alt||''}); im.addEventListener('load',function(){ put(im,cut,F0,g); }); im.src=typeof bl==='string'?bl:url(bl); return im; }
function canvas(bm,cut,g,max){ var iw=bm.width||bm.naturalWidth, ih=bm.height||bm.naturalHeight, c=document.createElement('canvas'), p; if(cut&&cut.w){ var W=Math.min(max,Math.max(iw,ih*g)), pl=place(cut,iw/ih,F0,g); c.width=Math.round(W); c.height=Math.round(W/g); c.getContext('2d').drawImage(bm,pl.l*c.width,pl.t*c.height,pl.w*c.width,pl.h*c.height); return c; }
  p=part(cut,iw/ih,F0,g); c.width=Math.max(1,Math.round(Math.min(max,p.w*iw))); c.height=Math.max(1,Math.round(c.width/g)); c.getContext('2d').drawImage(bm,p.x*iw,p.y*ih,p.w*iw,p.h*ih,0,0,c.width,c.height); return c; }
function load(bl){ return new Promise(function(res,rej){ var im=new Image(), u=URL.createObjectURL(bl); im.onload=function(){ res(im); setTimeout(function(){ URL.revokeObjectURL(u); },0); }; im.onerror=function(){ URL.revokeObjectURL(u); rej(new Error('img')); }; im.src=u; }); }
function jpeg(c,q){ return new Promise(function(res,rej){ c.toBlob(function(b){ if(b) res(b); else rej(new Error('jpeg')); },'image/jpeg',q); }); }
/* μικρογραφία λίστας: χωρίς περικοπή ακριβώς ό,τι και πριν */
function thumb(b){ var c=cover(b), P=S().Photos; if(!c.cut||c.cut.w&&!P.cut) return (P.thumb||P.get)(c.key);
  return P.cut(c.key,c.id+JSON.stringify(c.cut),function(bl){ return load(bl).then(function(im){ return jpeg(canvas(im,c.cut,F0,240),.76); }).catch(function(){ return null; }); }); }
/* ---------- οθόνη «Περικοπή» (ψάρι 3:2, προφίλ κύκλος) ---------- */
var MV=[['l',-1,0,'Μετακίνηση αριστερά','Move left'],['r',1,0,'Μετακίνηση δεξιά','Move right'],['u',0,-1,'Μετακίνηση πάνω','Move up'],['d',0,1,'Μετακίνηση κάτω','Move down']];
function edit(o){ /* o = {blob, cut, round, alt, save:fn(cut)→Promise|undefined, onclose} */
  var f=o.round?1:F0, u=URL.createObjectURL(o.blob), ar=0, e=o.cut?Object.assign({},o.cut):{x:.5,y:.5,z:1}, pts={}, d0=0, busy=false, sh, done=false;
  var big=h('img',{class:'phcut',alt:o.alt||T('Φωτογραφία','Photo'),draggable:'false'}), sm=h('img',{class:'phcut',alt:''});
  /* κύκλος: το κάδρο είναι ο κύκλος (330/358), γύρω του φαίνεται θαμπή η υπόλοιπη εικόνα */
  var hole=h('div',{class:'phhole'+(o.round?' rd':'')},big), fr=h('div',{class:'phfr'+(o.round?' rd':''),tabindex:'0',role:'group','aria-label':T('Κάδρο. Βέλη για μετακίνηση, συν και πλην για ζουμ.','Frame. Arrows to move, plus and minus to zoom.')},hole,o.round?h('i',{class:'phring','aria-hidden':'true'}):null);
  var live=h('span',{class:'vh',role:'status','aria-live':'polite'}), err=h('p',{class:'pherr',role:'alert',hidden:true});
  function draw(){ if(!ar) return; if(!e.w) e=fix(e,ar,f); put(big,e,f,f); put(sm,e,f,f); minus.disabled=o.round?e.z<=1.001:!!e.w; plus.disabled=!e.w&&e.z>=ZMAX-.001; }
  function say(){ live.textContent=e.w?T('Ολόκληρη η φωτογραφία','Whole photo'):T('Ζουμ ','Zoom ')+B.num(e.z,1); }
  function zoom(k){ if(busy) return; if(e.w){ if(k>1) e={x:.5,y:.5,z:1}; } else if(k<1&&e.z<=1.001&&!o.round) e={w:1}; else e=Object.assign({},e,{z:e.z*k}); draw(); say(); }
  function move(dx,dy){ if(busy||!ar) return; if(e.w) e={x:.5,y:.5,z:1}; var v=vis(ar,f,e.z); e=Object.assign({},e,{x:e.x+dx*v.w,y:e.y+dy*v.h}); draw(); }
  var minus=h('button',{type:'button',class:'btn phz','aria-label':T('Σμίκρυνση','Zoom out'),text:'−',onclick:function(){ zoom(1/1.25); }}), plus=h('button',{type:'button',class:'btn phz','aria-label':T('Μεγέθυνση','Zoom in'),text:'+',onclick:function(){ zoom(1.25); }});
  function dist(){ var a=Object.keys(pts).map(function(k){ return pts[k]; }); return a.length>1?Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y):0; }
  fr.addEventListener('pointerdown',function(ev){ if(ev.button>0) return; pts[ev.pointerId]={x:ev.clientX,y:ev.clientY}; d0=dist(); try{ fr.setPointerCapture(ev.pointerId); }catch(x){} });
  fr.addEventListener('pointermove',function(ev){ var p=pts[ev.pointerId]; if(!p) return; var r=hole.getBoundingClientRect(), dx=ev.clientX-p.x, dy=ev.clientY-p.y; pts[ev.pointerId]={x:ev.clientX,y:ev.clientY};
    var d=dist(); if(d&&d0){ if(!busy){ if(e.w) e={x:.5,y:.5,z:1}; e=Object.assign({},e,{z:e.z*d/d0}); draw(); } d0=d; return; } if(dx||dy) move(-dx/r.width,-dy/r.height); });
  ['pointerup','pointercancel','lostpointercapture'].forEach(function(n){ fr.addEventListener(n,function(ev){ delete pts[ev.pointerId]; d0=dist(); }); });
  fr.addEventListener('keydown',function(ev){ var k={ArrowLeft:[-.05,0],ArrowRight:[.05,0],ArrowUp:[0,-.05],ArrowDown:[0,.05]}[ev.key]; if(k){ ev.preventDefault(); move(k[0],k[1]); } else if(ev.key==='+'||ev.key==='='){ ev.preventDefault(); zoom(1.25); } else if(ev.key==='-'){ ev.preventDefault(); zoom(1/1.25); } });
  var no=h('button',{type:'button',class:'btn',text:T('Ακύρωση','Cancel'),onclick:function(){ sh.close(true); }}), ok=h('button',{type:'button',class:'btn pri',text:T('Αποθήκευση','Save'),onclick:function(){
    if(busy||!ar) return; var r, c=clean(e); err.hidden=true; function bad(){ busy=false; if(done) return; bar(false); ok.textContent=T('Δοκίμασε ξανά','Try again'); err.textContent=T('Δεν αποθηκεύτηκε. Η περικοπή σου είναι ακόμη εδώ.','Not saved. Your crop is still here.'); err.hidden=false; }
    try{ r=o.save(o.round?fix(e,ar,f):c); }catch(x){ bad(); return; } if(r===false){ bad(); return; }
    if(r&&r.then){ busy=true; bar(true); ok.textContent=T('Αποθήκευση…','Saving…'); r.then(function(){ if(!done) sh.close(true); },bad); } else sh.close(true); }});
  function bar(v){ ok.disabled=v; reset.disabled=v; fr.classList.toggle('busy',v); }
  var reset=h('button',{type:'button',class:'btn full',text:T('Επαναφορά','Revert'),onclick:function(){ e={x:.5,y:.5,z:1}; draw(); say(); }});
  var body=h('div',{class:'phedit'},h('p',{class:'phhint',text:T('Σύρε για μετακίνηση. Ζουμ με δύο δάχτυλα.','Drag to move. Pinch to zoom.')}),fr,h('div',{class:'phzz'},minus,plus),
    h('div',{class:'phmv'},MV.map(function(m){ return h('button',{type:'button',class:'btn','aria-label':T(m[3],m[4]),text:{l:'←',r:'→',u:'↑',d:'↓'}[m[0]],onclick:function(){ move(m[1]*.1,m[2]*.1); live.textContent=T(m[3],m[4]); }}); })),
    h('div',{class:'phpv card'},h('span',{class:'phsm'+(o.round?' rd':'')},sm),h('span',null,h('b',{text:T('Έτσι θα φαίνεται','How it will look')}),h('small',{text:o.round?T('Οι άλλοι βλέπουν μόνο αυτό το κομμάτι.','Others see only this part.'):T('Η αρχική φωτογραφία δεν αλλάζει.','The original photo does not change.')}))),
    reset,err,live,h('div',{class:'phbar'},no,ok));
  big.addEventListener('load',function(){ ar=big.naturalWidth/big.naturalHeight; draw(); }); big.addEventListener('error',function(){ err.textContent=T('Η φωτογραφία δεν ανοίγει.','The photo cannot be opened.'); err.hidden=false; ok.disabled=true; }); big.src=u; sm.src=u; sm.addEventListener('load',draw);
  sh=B.sheet({title:T('Περικοπή','Crop'),page:true,stack:true,cls:'phpage',body:body,onclose:function(){ done=true; setTimeout(function(){ URL.revokeObjectURL(u); },400); if(o.onclose) o.onclose(); }});
  return sh; }
/* ---------- αποθήκευση στο ψάρι ---------- */
var FL=['phi','cov','crop','phu'];
function snap(b){ return {cov:b.cov||null,crop:b.crop?JSON.parse(JSON.stringify(b.crop)):null}; }
function write(b,cov,crop){ var cur=S().get('bites',b.id); if(!cur) return false; var ks=S().phKeys(cur), ids=S().phIds(cur), nx=Object.assign({},cur);
  nx.phi=ids; if(cov) nx.cov=cov; else delete nx.cov; if(crop&&Object.keys(crop).length) nx.crop=crop; else delete nx.crop;
  if(!S().save('bites',nx)) return false; nx=S().get('bites',b.id)||nx; FL.concat(['_u']).forEach(function(k){ if(nx[k]===undefined) delete b[k]; else b[k]=nx[k]; }); return true; }
/* παλιά έκδοση άλλαξε τις φωτογραφίες (το phi δεν ταιριάζει): νέα id για ό,τι υπάρχει ΤΩΡΑ εδώ, και ανεβαίνουν ξανά */
function heal(b){ var cur=S().get('bites',b.id), ids=cur?S().phIds(cur):[], ks; if(!ids.length||ids[0].charAt(0)!=='m') return true; ks=S().phKeys(cur); var nx=rekey(Object.assign({},cur),ids.map(function(){ return null; })); if(!S().save('bites',nx)) return false;
  S().phHave(ks,nx.phi); var pup=B.ls.get('alkyon-pup',{})||{}; ks.forEach(function(k){ delete pup[k]; }); B.ls.set('alkyon-pup',pup); FL.forEach(function(k){ if(nx[k]===undefined) delete b[k]; else b[k]=nx[k]; }); return true; }
function changed(){ if(B.cloud&&B.cloud.session&&B.cloud.session()) B.cloud.sync(false); }
/* ---------- λεπτομέρεια ψαριού ---------- */
var PEN='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M4 20l1-5L16 4l4 4L9 19z"/></svg>', STAR='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l2.7 5.8 6.3.7-4.7 4.3 1.3 6.2L12 16.9 6.4 20l1.3-6.2L3 9.5l6.3-.7z"/></svg>', CROP='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 2v16h16M2 6h16v16"/></svg>';
function gallery(b){ var box=h('div',{class:'phgal'}), ks=S().phKeys(b), at=cover(b).i, bl={}, n=ks.length, name=b.species||T('Ψάρι','Fish');
  Promise.all(ks.map(function(k,i){ return S().Photos.get(k).catch(function(){ return null; }).then(function(x){ bl[i]=x||null; }); })).then(draw);
  function canon(r){ var s=snap(r), c=s.crop||{}; return JSON.stringify([s.cov||null,Object.keys(c).sort().map(function(k){ var v=c[k]; return [k,v&&typeof v==='object'?Object.keys(v).sort().map(function(q){ return [q,v[q]]; }):v]; })]); } /* ίδια τιμή όποια κι αν είναι η σειρά των κλειδιών μετά τον συγχρονισμό */
  function toast(m,was,i){ var id=S().phIds(b)[i], cut=cutOf(b,id), aft=canon(S().get('bites',b.id)||b); B.toast(m,10000,{label:T('Αναίρεση','Undo'),fn:function(){ var cur=S().get('bites',b.id); if(!cur) return; if(canon(cur)!==aft){ B.toast(T('Άλλαξε στο μεταξύ, δεν αναιρέθηκε.','It changed meanwhile, not undone.')); return; } var ids=S().phIds(cur), c={}; if(was.cov&&ids.indexOf(was.cov)<0) was.cov=null; Object.keys(was.crop||{}).forEach(function(k){ if(ids.indexOf(k)>=0) c[k]=was.crop[k]; });
      if(write(b,was.cov,c)){ draw(); changed(); B.toast(T('Αναιρέθηκε.','Undone.')); } }}); try{ var t=document.querySelector('.toast'), w=h('span',{class:'phtt'}); if(bl[i]){ w.append(cut?img(bl[i],cut,F0):h('img',{class:'phfull',alt:'',src:url(bl[i])})); t.prepend(w); } }catch(e){} }
  function opt(){ var i=at, isC=cover(b).i===i, sh, rows=h('div',{class:'phopt'});
    if(!isC&&n>1) rows.append(h('button',{type:'button',class:'btn full',html:STAR+'<span>'+T('Χρήση ως εξώφυλλο','Use as cover')+'</span>',onclick:function(){ sh.close(true); if(!heal(b)) return; var was=snap(b), id=S().phIds(b)[i]; if(write(b,i?id:null,b.crop)){ draw(); toast(T('Νέο εξώφυλλο','New cover'),was,i); changed(); } }}));
    rows.append(h('button',{type:'button',class:'btn full',html:CROP+'<span>'+T('Περικοπή','Crop')+'</span>',onclick:function(){ sh.close(true); setTimeout(function(){ if(!heal(b)) return; var id=S().phIds(b)[i];
      edit({blob:bl[i],cut:cutOf(b,id),alt:name,save:function(c){ var ids=S().phIds(S().get('bites',b.id)||{}); if(ids.indexOf(id)<0) return false; var was=snap(b), m=Object.assign({},b.crop||{}); if(c) m[id]=c; else delete m[id]; if(JSON.stringify(was.crop||{})===JSON.stringify(m)) return true; if(!write(b,b.cov||null,m)) return false; draw(); toast(T('Αποθηκεύτηκε','Saved'),was,i); changed(); return true; }}); },60); }}),
      h('button',{type:'button',class:'btn full phno',text:T('Ακύρωση','Cancel'),onclick:function(){ sh.close(true); }}));
    sh=B.sheet({title:T('Επεξεργασία φωτογραφίας','Edit photo'),stack:true,cls:'phoptsh',body:rows}); }
  function draw(){ if(at>=n) at=0; var cv=cover(b), ids=S().phIds(b), cut=cutOf(b,ids[at]), have=bl[at], alt=name+(n>1?' '+(at+1)+'/'+n:''), fc=document.activeElement&&box.contains(document.activeElement)?document.activeElement.getAttribute('data-k'):null;
    var bg=h('div',{class:'phbig'+(cut?' cut':'')+(have?'':' none')}); if(have) bg.append(cut?img(have,cut,F0,alt):h('img',{class:'phfull',alt:alt,src:url(have)})); else bg.append(h('p',{text:T('Η φωτογραφία δεν έχει κατέβει ακόμη σε αυτό το κινητό.','This photo has not been downloaded to this phone yet.')}));
    if(n>1&&cv.i===at) bg.append(h('span',{class:'phcov',text:'★ '+T('Εξώφυλλο','Cover')}));
    if(have) bg.append(h('button',{type:'button',class:'phedb','data-k':'ed',html:PEN+'<span>'+T('Επεξεργασία φωτογραφίας','Edit photo')+'</span>',onclick:opt})); box.replaceChildren(bg);
    if(n>1){ var row=h('div',{class:'phrow',role:'group','aria-label':T('Φωτογραφίες','Photos')}); ks.forEach(function(k,i){ var c=cutOf(b,ids[i]), t=h('button',{type:'button',class:'phth'+(i===at?' on':''),'data-k':'t'+i,'aria-pressed':String(i===at),'aria-label':T('Φωτογραφία ','Photo ')+(i+1)+(cv.i===i?T(', εξώφυλλο',', cover'):''),onclick:function(){ at=i; draw(); }}); if(bl[i]) t.append(c?img(bl[i],c,F0):h('img',{class:'phfull',alt:'',src:url(bl[i])})); if(cv.i===i) t.append(h('span',{class:'phst','aria-hidden':'true',html:STAR})); row.append(t); }); box.append(row); }
    if(fc){ var q=box.querySelector('[data-k="'+fc+'"]'); if(q) q.focus({preventScroll:true}); } }
  return box; }
B.phc={fix:fix,part:part,place:place,clean:clean,cover:cover,cutOf:cutOf,rekey:rekey,thumb:thumb,img:img,canvas:canvas,load:load,jpeg:jpeg,edit:edit,gallery:gallery};
})();

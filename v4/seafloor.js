/* Alkyon 4 · 1.13.8: Ανάγλυφο βυθού και Ζώνη βάθους (ιδέες της Navionics, με τα δικά μας δεδομένα EMODnet)
   - Ανάγλυφο: σκιές από το πλέγμα βάθους (φως από βορειοδυτικά), ώστε πρανή, τρύπες και υψώματα να φαίνονται με μια ματιά.
   - Ζώνη βάθους: βάφει μόνο το βάθος που διαλέγεις (π.χ. 20–60 m) ή το βάθος ενός ψαριού (από τα δικά σου ψάρια αν έχεις ≥ 3, αλλιώς από τη γενική γνώση).
   Τα κομμάτια 0,25° τα φέρνει και τα κρατά στο κινητό το shallows.js (ίδια μνήμη). Ενδεικτικό· EMODnet ~115 m. */
(function(){
var B=window.AK, h=B.h, T=B.T, EN=B.EN, ls=B.ls;
var KR='alkyon-v4-relief', KB='alkyon-v4-band', KBR='alkyon-v4-bandr';
var rel=!!ls.get(KR,false), bnd=!!ls.get(KB,false), BR=ls.get(KBR,null)||{a:20,b:60,sp:''};
var map=null, cv=null, mt=0, busy=0, legEl=null, IMG={};
function M(){ return window.AlkyonCore&&window.AlkyonCore.map&&window.AlkyonCore.map(); }
function S(){ return B.shallows&&B.shallows.tile?B.shallows:null; }
function any(){ return rel||bnd; }
function pane(){ var p=map.getPane('sfPane')||map.createPane('sfPane'); p.style.zIndex='336'; p.style.pointerEvents='none'; return p; }
function pin(c){ try{ L.DomUtil.setPosition(c,map.containerPointToLayerPoint([0,0])); }catch(e){} }
function ensure(){ var m=M(); if(!m) return false; if(m!==map){ map=m; cv=null;
    map.on('moveend zoomend',function(){ clearTimeout(mt); mt=setTimeout(refresh,250); }); }
  /* 1.14.5: πλακίδια που κινούνται μαζί με τον χάρτη */
  if(!cv){ pane(); cv=B.ovTiles(map,'sfPane',paintTile); }
  return true; }
function sat(){ var v=ls.get('alkyon-v4-map',null); return !v||v.base!=='osm'; }
/* ---------- εικόνες ανά κομμάτι ---------- */
/* ανάγλυφο: κλίση από τα γειτονικά κελιά (Horn), φως αζιμούθιο 315°, ύψος 40°, μικρή υπερβολή για να φαίνονται τα 100 m κελιά */
function relief(g){ var w=g.w, hh=g.h, d=g.data, out=new Uint8ClampedArray(w*hh*4), cx=g.dx*111320*Math.cos(((g.y0+g.dy*hh/2))*Math.PI/180), cy=Math.abs(g.dy)*111320, EX=6;
  var az=315*Math.PI/180, al=40*Math.PI/180, zs=Math.sin(al), zc=Math.cos(al);
  function z(x,y){ x=x<0?0:x>=w?w-1:x; y=y<0?0:y>=hh?hh-1:y; var v=d[y*w+x]; return v>0?-v:0; }
  for(var y=0;y<hh;y++) for(var x=0;x<w;x++){ var i=y*w+x, v=d[i]; if(!(v>0)) continue;
    var dzdx=((z(x+1,y-1)+2*z(x+1,y)+z(x+1,y+1))-(z(x-1,y-1)+2*z(x-1,y)+z(x-1,y+1)))/(8*cx)*EX,
        dzdy=((z(x-1,y+1)+2*z(x,y+1)+z(x+1,y+1))-(z(x-1,y-1)+2*z(x,y-1)+z(x+1,y-1)))/(8*cy)*EX*(g.dy>0?-1:1),
        sl=Math.atan(Math.sqrt(dzdx*dzdx+dzdy*dzdy)), asp=Math.atan2(dzdy,-dzdx),
        hs=zs*Math.cos(sl)+zc*Math.sin(sl)*Math.cos(az-Math.PI/2-asp); hs=hs<0?0:hs>1?1:hs;
    var t=Math.min(1,Math.sqrt(v/600)), o=i*4;
    /* βαθύ μπλε για τα βαθιά, ανοιχτό για τα ρηχά· η σκιά σκουραίνει/φωτίζει */
    var r=40+120*(1-t), gg=110+120*(1-t), b=170+70*(1-t), k=0.35+0.9*hs;
    out[o]=r*k; out[o+1]=gg*k; out[o+2]=b*k; out[o+3]=200; }
  return out; }
function bandImg(g,a,b){ var n=g.w*g.h, out=new Uint8ClampedArray(n*4), d=g.data;
  /* species-spots §2 (29/11/2026): με επιλεγμένο ψάρι η ζώνη γίνεται «πιθανός βιότοπος» (species-spots.js): διόρθωση βυθομέτρου, κλίση/ξέρες πιο έντονα,
     χωρίς απαγορευμένες περιοχές, ανά προφίλ (ψαροντούφεκο ως το βάθος κατάδυσης, ακτή κοντά στη στεριά, σκάφος σε ακτίνα από το λιμάνι), κοντά στην ακτή πιο αχνά (χαμηλή λεπτομέρεια). */
  var HB=B.spHabFn?B.spHabFn():null;
  if(HB){ var bb=HB.maxD!=null?Math.min(b,HB.maxD):b, w=g.w, hh=g.h, cx=Math.abs(g.dx)*111320*Math.cos((g.y0+g.dy*hh/2)*Math.PI/180), cy=Math.abs(g.dy)*111320, BS=8, blk={};
    var land=function(x,y){ x=x<0?0:x>=w?w-1:x; y=y<0?0:y>=hh?hh-1:y; return !(d[y*w+x]>0); };
    for(var y=0;y<hh;y++) for(var x=0;x<w;x++){ var i2=y*w+x, v0=d[i2]; if(!(v0>0)) continue; var bk=((y/BS)|0)+'_'+((x/BS)|0), B0=blk[bk];
      if(!B0){ var la=g.y0+g.dy*(((y/BS)|0)*BS+BS/2), lo=g.x0+g.dx*(((x/BS)|0)*BS+BS/2); B0=blk[bk]={ban:HB.ban?HB.ban(la,lo)===true:false,far:HB.far?HB.far(la,lo):false,c:HB.corr?(+HB.corr(la,lo)||0):0}; }
      var o2=i2*4, v=v0+B0.c, inr=v>=a&&v<=bb;
      if(!inr||B0.ban||B0.far){ if(!rel){ out[o2]=20; out[o2+1]=40; out[o2+2]=60; out[o2+3]=B0.ban?110:70; } continue; }
      var coast=land(x-1,y)||land(x+1,y)||land(x,y-1)||land(x,y+1)||land(x-2,y)||land(x+2,y)||land(x,y-2)||land(x,y+2);
      if(HB.shore&&!coast){ if(!rel){ out[o2]=20; out[o2+1]=40; out[o2+2]=60; out[o2+3]=70; } continue; }
      var nb=[[x-1,y],[x+1,y],[x,y-1],[x,y+1]], sl=0; nb.forEach(function(q){ var qx=q[0], qy=q[1]; if(qx<0||qy<0||qx>=w||qy>=hh) return; var dv=d[qy*w+qx]; if(dv>0){ var s=Math.abs(dv-v0)/(qx!==x?cx:cy); if(s>sl) sl=s; } });
      if(sl>=0.08){ out[o2]=255; out[o2+1]=120; out[o2+2]=40; out[o2+3]=coast?150:205; } else { out[o2]=228; out[o2+1]=87; out[o2+2]=46; out[o2+3]=coast?80:130; } }
    return out; }
  for(var i=0;i<n;i++){ var v=d[i]; if(!(v>0)) continue; var o=i*4;
    if(v>=a&&v<=b){ out[o]=228; out[o+1]=87; out[o+2]=46; out[o+3]=150; }
    else if(!rel){ out[o]=20; out[o+1]=40; out[o+2]=60; out[o+3]=70; } }
  /* όρια της ζώνης πιο έντονα */
  for(var y=1;y<g.h-1;y++) for(var x=1;x<g.w-1;x++){ var j=y*g.w+x, vv=d[j]; if(!(vv>=a&&vv<=b)) continue;
    var e=[j-1,j+1,j-g.w,j+g.w].some(function(k){ var q=d[k]; return q>0&&(q<a||q>b); }); if(e){ var p=j*4; out[p]=255; out[p+1]=150; out[p+2]=90; out[p+3]=235; } }
  return out; }
function img(k,t,kind){ var hb=kind==='b'&&B.spHabFn?B.spHabFn():null, g=t.g, key=k+'|'+kind+(kind==='b'?'|'+BR.a+'-'+BR.b+'|'+(rel?1:0)+'|'+(hb?hb.sig:''):''); if(IMG[key]) return IMG[key];
  Object.keys(IMG).forEach(function(q){ if(q.indexOf(k+'|'+kind)===0) delete IMG[q]; });
  var px=kind==='r'?relief(g):bandImg(g,BR.a,BR.b), c=document.createElement('canvas'); c.width=g.w; c.height=g.h; c.getContext('2d').putImageData(new ImageData(px,g.w,g.h),0,0); IMG[key]=c; return c; }
var visNow=false;
function paintTile(c,P,U,N){ var sh=S(); if(!visNow||!sh) return; var sw=U(0,N), ne=U(N,0), TS=0.25;
  for(var i=Math.floor(sw.lng/TS);i<=Math.floor(ne.lng/TS);i++) for(var j=Math.floor(sw.lat/TS);j<=Math.floor(ne.lat/TS);j++){ var k=i+'_'+j, t=sh._tiles[k]; if(!t) continue;
    var g=t.g, p0=P(g.y0,g.x0), p1=P(g.y0+g.dy*g.h,g.x0+g.dx*g.w); c.imageSmoothingEnabled=true;
    if(rel) c.drawImage(img(k,t,'r'),0,0,g.w,g.h,p0[0],p0[1],p1[0]-p0[0],p1[1]-p0[1]); if(bnd) c.drawImage(img(k,t,'b'),0,0,g.w,g.h,p0[0],p0[1],p1[0]-p0[0],p1[1]-p0[1]); } }
function draw(){
  if(!ensure()) return;
  var sh=S(), vis=any()&&sh&&document.body.classList.contains('mapon')&&map.getZoom()>=10; visNow=!!vis;
  if(!vis){ cv.show(false); legend(); return; }
  var hbs=B.spHabFn?B.spHabFn():null, sig=Object.keys(sh._tiles||{}).length+'|'+rel+'|'+bnd+'|'+BR.a+'-'+BR.b+'|'+sat()+'|'+(hbs?hbs.sig:''); if(cv.shown()) cv.repaint(sig); else { cv.show(true); cv.repaint(sig); } legend(); }
function refresh(){
  if(!any()||!ensure()){ draw(); return; } if(!document.body.classList.contains('mapon')) return;
  var sh=S(); if(!sh) return; if(map.getZoom()<10){ draw(); legend(T('Κάνε ζουμ (10+) για να φανεί.','Zoom in (10+) to see it.')); return; }
  var miss=sh.need(map).filter(function(x){ return !sh._tiles[x[0]+'_'+x[1]]; }).slice(0,24); draw(); if(!miss.length) return;
  busy++; legend();
  Promise.all(miss.map(function(x){ return sh.tile(x[0],x[1]).then(draw).catch(function(){}); })).then(function(){ busy--; draw(); }); }
/* ---------- ζώνη: από ψάρι ---------- */
function nrm(s){ return String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,''); }
function myDepths(sp){ var out=[]; try{ var all=(B.store&&B.store.bites?B.store.bites():[])||[]; all.forEach(function(r){ if(r&&r.depth>0&&nrm(r.species)===nrm(sp)) out.push(+r.depth); }); }catch(e){} return out.sort(function(a,b){ return a-b; }); }
function spRange(s){ var mine=myDepths(s.n).concat(s.en?myDepths(s.en):[]); mine.sort(function(a,b){ return a-b; });
  if(mine.length>=3){ var a=mine[Math.floor(mine.length*0.15)], b=mine[Math.ceil(mine.length*0.85)-1]; if(b-a<6){ a=Math.max(1,a-3); b=b+3; } return {a:Math.round(a),b:Math.round(b),mine:mine.length}; }
  return s.d?{a:s.d[0],b:s.d[1],mine:0}:null; }
/* 29/11/2026 (depth-list): η λίστα παίρνει (1) το SPKB όπως πριν, (2) τα είδη του οδηγού Κύπρου από το χωριστό SPDEPTH (spdepth.js· το SPKB ΔΕΝ αλλάζει,
   γιατί το διαβάζει ο βαθμός), με το «συνήθως» βάθος όταν υπάρχει, και (3) όποιο δικό σου ψάρι έχει 3+ πιασίματα με βάθος («δικά σου»). */
function ownSpecies(){ var c={}; try{ ((B.store&&B.store.bites?B.store.bites():[])||[]).forEach(function(r){ if(r&&r.depth>0&&r.species&&!r.miss){ var k=nrm(r.species); (c[k]=c[k]||{n:r.species,k:0}).k++; } }); }catch(e){} return Object.keys(c).filter(function(k){ return c[k].k>=3; }).map(function(k){ return c[k].n; }); }
function spList(){ var seenL={}, seenN={}, out=[];
  function add(s,src){ var r=spRange(s); if(!r) return; out.push({n:EN?(s.en||s.n):s.n,s:s,r:r,src:src}); seenN[nrm(s.n)]=1; if(s.en) seenN[nrm(s.en)]=1; }
  (window.SPKB||[]).filter(function(s){ return s.d&&s.d[1]>0; }).forEach(function(s){ if(s.l) seenL[String(s.l).toLowerCase()]=1; add(s,'kb'); });
  var D=window.SPDEPTH||{}; Object.keys(D).forEach(function(l){ if(seenL[l]) return; var o=D[l], d=o.u||o.d; if(!d||!(d[1]>0)) return; if(seenN[nrm(o.n)]||(o.e&&seenN[nrm(o.e)])) return; add({n:o.n,en:o.e,l:l,d:d},'cy'); });
  ownSpecies().forEach(function(n){ if(seenN[nrm(n)]) return; var r=spRange({n:n}); if(r&&r.mine) { out.push({n:n,s:{n:n},r:r,src:'own'}); seenN[nrm(n)]=1; } });
  return out.sort(function(a,b){ return (b.r.mine-a.r.mine)||a.n.localeCompare(b.n,EN?'en':'el'); }); }
function setBand(a,b,sp){ a=Math.max(0,Math.round(+a||0)); b=Math.max(a+1,Math.round(+b||0)); BR={a:a,b:b,sp:sp||''}; ls.set(KBR,BR); IMG={}; if(!bnd){ bnd=true; ls.set(KB,true); } refresh(); }
function pick(){ var fa=h('input',{type:'number',inputmode:'numeric',min:'0',max:'2000',value:String(BR.a),'aria-label':T('Από (m)','From (m)')}), fb=h('input',{type:'number',inputmode:'numeric',min:'1',max:'2000',value:String(BR.b),'aria-label':T('Έως (m)','To (m)')});
  var all=spList(), sh2, list=h('div',{class:'sfsp'}, all.map(function(x){ var b=h('button',{type:'button',class:'chip'+(BR.sp===x.n?' on':''),onclick:function(){ if(B.habSet) B.habSet({sp:[x.n]}); var hr=B.habRange?B.habRange([x.n]):null; setBand(hr?hr.a:x.r.a,hr?hr.b:x.r.b,x.n); sh2.close(); }},h('b',{text:x.n}),h('small',{text:' '+x.r.a+'–'+x.r.b+' m'+(x.r.mine?T(' · δικά σου',' · yours'):'')})); b._k=nrm(x.n+' '+(x.s.en||'')+' '+(x.s.l||'')); return b; }));
  /* αναζήτηση όταν η λίστα είναι μεγάλη (> 25) */
  var q=all.length>25?h('input',{type:'search',class:'sfq',placeholder:T('Αναζήτηση ψαριού','Search fish'),'aria-label':T('Αναζήτηση ψαριού','Search fish')}):null;
  if(q) q.addEventListener('input',function(){ var v=nrm(q.value.trim()); [].forEach.call(list.children,function(b){ b.hidden=!!v&&b._k.indexOf(v)<0; }); });
  sh2=B.sheet({title:T('Ζώνη βάθους','Depth band'),body:h('div',{class:'sfpick'},
    h('p',{class:'wn',text:T('Ο χάρτης βάφει μόνο αυτά τα βάθη. Διάλεξε ψάρι (από τα δικά σου ψάρια όταν έχεις 3+, αλλιώς γενικά) ή γράψε όρια.','The map paints only these depths. Pick a fish (from your own catches when you have 3+, otherwise general) or type limits.')}),
    h('div',{class:'sfrow'},h('label',{},T('Από','From'),fa,'m'),h('label',{},T('Έως','To'),fb,'m'),h('button',{type:'button',class:'btn',text:T('Εφαρμογή','Apply'),onclick:function(){ if(B.habSet) B.habSet({sp:[]}); setBand(fa.value,fb.value,''); sh2.close(); }})),
    h('h4',{text:T('Ψάρια','Fish')+' ('+all.length+')'}),q,list,h('p',{class:'wn',text:T('Βάθη από τον οδηγό του Τμήματος Αλιείας Κύπρου και τη γενική γνώση· ενδεικτικά.','Depths from the Cyprus Fisheries Department guide and general knowledge; indicative.')}))}); }
/* ---------- υπόμνημα ---------- */
var lgShown=0, lgGone=0;
function legend(note){
  var show=bnd&&document.body.classList.contains('mapon');
  if(!show){ if(legEl){ legEl.hidden=true; lgShown=0; } return; }
  if(!legEl){ legEl=h('div',{class:'sbleg sfleg mini',role:'note'}); document.body.append(legEl); var lt=0; /* 1.14.11: μαζεμένο· πάτα τον τίτλο */
    legEl.addEventListener('click',function(e){ if(e.target.closest('button,a,input,select')) return; var o=legEl.classList.toggle('mini'); clearTimeout(lt); if(!o) lt=setTimeout(function(){ legEl.classList.add('mini'); },10000); }); }
  if(legEl&&(legEl.hidden||!lgShown)){ lgShown=1; legEl.classList.remove('gone'); clearTimeout(lgGone); lgGone=setTimeout(function(){ if(legEl&&legEl.classList.contains('mini')) legEl.classList.add('gone'); },6000); } /* 1.14.13: φαίνεται ~6″ και κρύβεται */
  legEl.hidden=false; placeSoon(); legEl.replaceChildren(h('b',{text:T('Ζώνη βάθους','Depth band')}),
    h('span',{class:'sbk'},h('i',{style:'background:#E4572E'}),(BR.sp?BR.sp+' ':'')+BR.a+'–'+BR.b+' m'),
    h('button',{type:'button',class:'sfed',text:T('Αλλαγή','Change'),onclick:pick}),
    BR.sp&&B.habSheet&&(!B.habCfg||B.habCfg().on!==false)?h('button',{type:'button',class:'sfed sfwhy',text:T('Βιότοπος · γιατί','Habitat · why'),onclick:function(){ B.habSheet(); }}):null,
    (note||busy)?h('small',{text:note||T('Φόρτωση βαθών…','Loading depths…')}):null); }
/* 1.13.8: να μη μπαίνει πάνω σε άλλο υπόμνημα (ρηχά, βάθη, καιρός): μπαίνει ακριβώς πάνω από το ψηλότερο που φαίνεται */
var plT=0; function placeSoon(){ clearTimeout(plT); plT=setTimeout(place,60); }
function place(){ if(!legEl||legEl.hidden) return; legEl.style.bottom=''; var my=legEl.getBoundingClientRect(), top=1e9;
  document.querySelectorAll('.sbleg:not(.sfleg)').forEach(function(o){ if(o.hidden||getComputedStyle(o).display==='none') return; var r=o.getBoundingClientRect(); if(r.height&&r.top<top) top=r.top; });
  if(top<1e9&&my.bottom>top-6) legEl.style.bottom=Math.round(window.innerHeight-top+8)+'px'; }
setInterval(function(){ if(legEl&&!legEl.hidden) place(); },1200);
function setR(v){ rel=!!v; ls.set(KR,rel); IMG={}; refresh(); }
function setB(v){ bnd=!!v; ls.set(KB,bnd); IMG={}; refresh(); if(bnd&&!ls.get(KBR,null)) setTimeout(pick,250); }
B.seafloor={repaint:function(){ IMG={}; refresh(); },relief:function(){ return rel; },band:function(){ return bnd; },setRelief:setR,setBand:setB,range:function(){ return BR; },setRange:setBand,pick:pick,_relief:relief,_band:bandImg,_spRange:spRange};
new MutationObserver(function(){ if(any()) setTimeout(refresh,300); else legend(); }).observe(document.body,{attributes:true,attributeFilter:['class']});
setTimeout(function(){ if(any()) refresh(); },3600);
})();

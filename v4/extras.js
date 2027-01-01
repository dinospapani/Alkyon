/* Alkyon 4 · v31z525
   - Όρια ασφαλείας (alkyon-limits): πότε μια ώρα θεωρείται «ασφαλής» στην Πρόγνωση, στις Ευκαιρίες και στις ειδοποιήσεις.
   - Ειδοποίηση απαγορευμένης περιοχής κατά την έξοδο (zones.js, Τμήμα Αλιείας).
   - Βάρος από το μήκος (σχέση W = a·L^b ανά είδος, ενδεικτικές τιμές βιβλιογραφίας). */
(function(){
var B=window.AK, h=B.h, T=B.T, EN=B.EN, ls=B.ls;

/* ---------- όρια ασφαλείας ---------- */
var LIMD={wind:14,wave:0.9,gust:24};
var PRE=[['small',T('Μικρό σκάφος (έως 6 m)','Small boat (up to 6 m)'),{wind:12,wave:0.6,gust:20}],
  ['mid',T('Μεσαίο (6–8 m)','Medium (6–8 m)'),{wind:16,wave:1.1,gust:26}],
  ['big',T('Μεγάλο (πάνω από 8 m)','Large (over 8 m)'),{wind:20,wave:1.6,gust:30}],
  ['shore',T('Από ακτή','From shore'),{wind:18,wave:1.3,gust:28}],
  ['spear',T('Ψαροντούφεκο','Spearfishing'),{wind:12,wave:0.5,gust:20}]];
function getL(){ var o=ls.get('alkyon-limits',null); return Object.assign({},LIMD,o&&typeof o==='object'?o:{}); }
function setL(o){ ls.set('alkyon-limits',o); if(navigator.onLine!==false){ ls.set('alkyon-fc7',null); ls.set('alkyon-v4-opps',null); } try{ window.dispatchEvent(new Event('alkyon-limits')); }catch(e){} }
B.limits=getL;
/* 1.14.31: όρια από τον καιρό των δικών σου καταγραφών (ψάρια και χαμένα τσιμπήματα): ανά μέρα το μέγιστο, μετά το 90ό εκατοστημόριο· ≥ 8 μέρες */
function learnL(pf){ var by={}; try{ B.store.raw('bites').forEach(function(b){ if(!b||b.deleted||!b.date) return; if((b.prof||'boat')!==(pf||'boat')&&!(pf==='boat'&&!b.prof)) return;
    var o=by[b.date]=by[b.date]||{wind:null,gust:null,wave:null}; ['wind','gust','wave'].forEach(function(k){ var v=+b[k]; if(b[k]!=null&&isFinite(v)&&v>=0&&(o[k]==null||v>o[k])) o[k]=v; }); }); }catch(e){ return null; }
  var days=Object.keys(by).map(function(k){ return by[k]; }), q=function(k){ var a=days.map(function(d){ return d[k]; }).filter(function(v){ return v!=null; }).sort(function(x,y){ return x-y; }); return a.length>=8?a[Math.min(a.length-1,Math.ceil(a.length*0.9)-1)]:null; };
  var w=q('wind'), g=q('gust'), v=q('wave'); if(w==null||v==null) return null; var cl=function(x,a,b){ return Math.max(a,Math.min(b,x)); };
  return {wind:cl(Math.round(w),6,30),gust:cl(Math.round(g!=null?g:w*1.5),10,40),wave:cl(Math.round(v*10)/10,0.3,2.5),days:days.filter(function(d){ return d.wind!=null; }).length}; }
B.limitsLearn=learnL;
/* m-fc-fish (Dinos 16/12 15:01 «ό,τι προτείνεις»· agent ασφάλειας): προαιρετικά αυστηρότερα όρια τη νύχτα, ΚΛΕΙΣΤΑ από προεπιλογή:
   άνεμος −1 Bft, ριπές −5 kn, κύμα −25%. Η νύχτα δείχνει πάντα «!» (όχι σκέτο ✓), είτε είναι ανοιχτό είτε όχι. */
var BFT=[1,4,7,11,17,22,28,34,41,48,56,64];
function bftDown(kn){ var b=BFT.filter(function(x){ return x<=Math.round(kn); }).length; return b<=1?kn:BFT[b-1]-0.5; }
B.nightStrict=function(){ return ls.get('alkyon-limits-night',false)===true; };
B.nightLims=function(L){ return {wind:bftDown(L.wind),gust:Math.max(0,L.gust-5),wave:Math.round(L.wave*0.75*100)/100}; };
/* m-notif-ux1 (Dinos 22/12/2026 16:54 «Ναι»· εύρημα agent + ChatGPT): το «Εφαρμογή» μιας πρότασης δεν αλλάζει πια τα όρια χωρίς ερώτηση.
   Δείχνει πριν → μετά ανά όριο και αν γίνεται πιο αυστηρό ή πιο χαλαρό· λέει ότι οι τοποθεσίες με δικά τους όρια δεν αλλάζουν. */
function ownPlaces(){ var a=[]; try{ var nq=ls.get('alkyon-notify',{})||{}; if(nq.gpsLim&&typeof nq.gpsLim==='object') a.push(T('Η θέση μου','My location')); (ls.get('alkyon-places',[])||[]).forEach(function(p){ if(p&&p.lim&&typeof p.lim==='object') a.push(String(p.name||T('Τοποθεσία','Place'))); }); }catch(e){} return a; }
function askLimits(name,nw,done){ var U=window.AlkyonUnits, cur=getL(), wv=function(v){ return U&&U.wave?U.wave(v):B.num(v,1)+' m'; }, kn=function(v){ return Math.round(v)+' kn'; };
  function row(lab,a,b,f){ var d=b-a, tag=Math.abs(d)<1e-9?T('Χωρίς αλλαγή','Unchanged'):(d<0?T('▼ Πιο αυστηρό','▼ Stricter'):T('▲ Πιο χαλαρό','▲ Looser'));
    return h('div',{class:'limcfr'+(d>1e-9?' up':'')},h('span',{text:lab}),h('b',{text:f(a)+' → '+f(b)}),h('small',{text:tag})); }
  var own=ownPlaces(), body=h('div',{class:'limcf'},row(T('Άνεμος','Wind'),cur.wind,nw.wind,kn),row(T('Ριπές','Gusts'),cur.gust,nw.gust,kn),row(T('Κύμα','Waves'),cur.wave,nw.wave,wv),
    h('p',{class:'sub',text:T('Αλλάζουν μόνο τα γενικά όρια.','Only your default limits will change.')+(own.length?' '+T('Τα ειδικά όρια που έχεις ορίσει για κάθε τοποθεσία διατηρούνται.','Any custom limits you’ve set for individual places will be kept.'):'') /* έλεγχος ChatGPT (4.3): μια τοποθεσία μπορεί να έχει μόνο μερικά δικά της όρια και να παίρνει τα υπόλοιπα από τα γενικά· δεν λέμε «δεν επηρεάζεται» */}),
    h('div',{class:'acts'},h('button',{class:'btn',type:'button',text:T('Άκυρο','Cancel'),onclick:function(){ B.closeSheet(); }}),
      h('button',{class:'btn pri',type:'button',text:T('Αλλαγή ορίων','Apply limits'),onclick:function(){ B.closeSheet(); done(); }})));
  B.sheet({title:T('Εφαρμογή ορίων «','Apply “')+name+T('»;','” limits?'),body:body,stack:true}); }
B.limitsAsk=askLimits;
B.limitsCard=function(){
  var U=window.AlkyonUnits, L=getL(), card=h('section',{class:'card limc'});
  function wtxt(kn){ var p=U&&U.windP?U.windP(kn):[String(Math.round(kn)),'kn']; return p[0]+' '+p[1]+(p[1]!=='kn'?' ('+Math.round(kn)+' kn)':''); }
  function row(lab,key,min,max,step,fmt){ var out=h('b',{text:fmt(L[key])}), r=h('input',{type:'range',min:String(min),max:String(max),step:String(step),value:String(L[key]),'aria-label':lab});
    r.addEventListener('input',function(){ L[key]=+r.value; out.textContent=fmt(L[key]); pre.value='custom'; });
    r.addEventListener('change',function(){ setL(L); B.toast(T('Τα όρια αποθηκεύτηκαν. Η πρόγνωση θα ξαναϋπολογιστεί.','Limits saved. The forecast will be recalculated.')); });
    return h('div',{class:'limr'},h('div',{class:'limh'},h('span',{text:lab}),out),r); }
  var pre=h('select',{class:'select','aria-label':T('Προεπιλογή','Preset')}); pre.append(h('option',{value:'custom',text:T('Προσωπικά όρια','Personal limits')}));
  PRE.forEach(function(p){ pre.append(h('option',{value:p[0],text:p[1]})); });
  pre.value=(PRE.filter(function(p){ return p[2].wind===L.wind&&p[2].wave===L.wave&&p[2].gust===L.gust; })[0]||['custom'])[0];
  pre.addEventListener('change',function(){ var p=PRE.filter(function(x){ return x[0]===pre.value; })[0]; if(!p) return; setL(Object.assign({},p[2])); var nc=B.limitsCard(); card.replaceWith(nc); });
  /* v31z539: πρόταση από το μήκος του σκάφους (σελίδα Σκάφος) */
  var bl=0; try{ var bb=ls.get('alkyon-boat',null); bl=+(bb&&bb.boat&&bb.boat.len)||0; }catch(e){}
  var sg=bl>0?(bl<6?'small':bl<=8?'mid':'big'):null, sgP=sg&&PRE.filter(function(x){ return x[0]===sg; })[0], sug=null;
  /* 1.9.40: πρόταση και για ακτή/ψαροντούφεκο, από τον τύπο ψαρέματος */
  var pf=B.prof(); if(pf==='shore'||pf==='spear'){ sg=pf; sgP=PRE.filter(function(x){ return x[0]===pf; })[0]; }
  if(sgP&&pre.value!==sg&&pf!=='lake'&&(pf==='shore'||pf==='spear'||bl>0))
    sug=h('div',{class:'limsug'},h('span',{text:(pf==='shore'||pf==='spear'?T('Ψαρεύεις ','You fish ')+(pf==='shore'?T('από ακτή','from shore'):T('με ψαροντούφεκο','spearfishing'))+'. ':T('Το σκάφος σου είναι ','Your boat is ')+B.num(bl,1).replace(/[.,]0$/,'')+' m. ')+T('Ταιριάζει: ','Suggested: ')+sgP[1]+' ('+sgP[2].wind+' kn, '+B.num(sgP[2].wave,1)+' m, '+T('ριπές ','gusts ')+sgP[2].gust+' kn).'}),
      h('button',{class:'btn sm pri',type:'button',text:T('Δες αλλαγές ›','See changes ›'),onclick:function(){ askLimits(sgP[1],sgP[2],function(){ setL(Object.assign({},sgP[2])); B.toast(T('Τα όρια άλλαξαν σε «','Limits set to “')+sgP[1]+T('».','”.')); var nc=B.limitsCard(); card.replaceWith(nc); }); }}));
  /* 1.14.31: πρόταση από τις δικές σου εξόδους: σε τι καιρό βγαίνεις πραγματικά (το 90% των ημερών με ψάρι/έξοδο, ίδιο είδος ψαρέματος) */
  var mine=learnL(pf), sug2=null;
  if(mine&&(Math.abs(mine.wind-L.wind)>=2||Math.abs(mine.wave-L.wave)>=0.15||Math.abs(mine.gust-L.gust)>=3))
    sug2=h('div',{class:'limsug'},h('span',{text:T('Από τις εξόδους σου (','From your trips (')+mine.days+T(' μέρες): βγαίνεις συνήθως έως ',' days): you usually go out up to ')+mine.wind+' kn, '+T('ριπές ','gusts ')+mine.gust+' kn, '+T('κύμα ','waves ')+B.num(mine.wave,1)+' m.'}),
      h('button',{class:'btn sm pri',type:'button',text:T('Δες αλλαγές ›','See changes ›'),onclick:function(){ askLimits(T('Από τις εξόδους σου','From your trips'),mine,function(){ setL({wind:mine.wind,gust:mine.gust,wave:mine.wave}); B.toast(T('Τα όρια έγιναν όπως βγαίνεις εσύ.','Limits now match how you go out.')); var nc=B.limitsCard(); card.replaceWith(nc); }); }}));
  var h2c=h('h2',{text:T('Τα όριά μου για άνεμο και κύμα','My wind and wave limits')}); /* μέσα σε φύλλο που έχει δικό του τίτλο (Πρόγνωση, Χάρτης) δεν μπαίνει δεύτερη επικεφαλίδα */ setTimeout(function(){ try{ if(card.closest&&card.closest('.sheet')) h2c.hidden=true; }catch(e){} },0);
  card.append(h2c,sug2,sug,
    h('p',{class:'sub',text:T('Αυτά είναι τα γενικά σου όρια. Αν ο άνεμος, οι ριπές ή το κύμα τα ξεπεράσουν, η ώρα εμφανίζεται ως «Εκτός των ορίων σου»: στην Πρόγνωση, στις Ευκαιρίες και στις ειδοποιήσεις καιρού.','These are your default limits. If wind, gusts or waves exceed them, that time is marked as “Outside your limits”: in the Forecast, the Chances and the weather alerts.')}),
    pre,
    row(T('Άνεμος έως','Wind up to'),'wind',6,30,1,wtxt),
    row(T('Ριπές έως','Gusts up to'),'gust',10,40,1,wtxt),
    row(T('Κύμα έως','Waves up to'),'wave',0.3,2.5,0.1,function(v){ return U&&U.wave?U.wave(v):B.num(v,1)+' m'; }),
    (function(){ var cb=h('input',{type:'checkbox',checked:B.nightStrict()}); cb.addEventListener('change',function(){ ls.set('alkyon-limits-night',cb.checked); setL(getL()); });
      return h('label',{class:'limnight'},cb,h('span',null,h('b',{text:T('Αυστηρότερα όρια τη νύχτα','Stricter limits at night')}),h('small',{text:T('Άνεμος −1 Bft, ριπές −5 kn, κύμα −25%. Ισχύουν στην Πρόγνωση, στις ειδοποιήσεις «Καλή θάλασσα» και στους ελέγχους καιρού της εφαρμογής κατά την έξοδο. Τη νύχτα σε βλέπουν και σε βρίσκουν πιο δύσκολα· πάρε σωσίβιο με φως, PLB, κορδόνι διακοπής και πες σε κάποιον το πλάνο σου.','Wind −1 Bft, gusts −5 kn, waves −25%. They apply to the Forecast, the “Good sea” alerts and the in-app weather checks during a trip. At night you are harder to see and to find; take a lifejacket with a light, a PLB, a kill cord, and tell someone your plan.')}))); })(),
    h('p',{class:'note',text:T('Ενδεικτικά. Η απόφαση να βγεις είναι πάντα δική σου: έλεγξε και τον επίσημο καιρό.','Indicative. The decision to go out is always yours: check the official forecast too.')}));
  return card; };

/* ---------- απαγορευμένες περιοχές κατά την έξοδο ---------- */
function rings(p){ if(!p||!p.length) return []; if(typeof p[0][0]==='number') return [p]; if(typeof p[0][0][0]==='number') return p; var o=[]; p.forEach(function(x){ o=o.concat(rings(x)); }); return o; }
function inRing(pt,r){ var x=pt[1], y=pt[0], ins=false; for(var i=0,j=r.length-1;i<r.length;j=i++){ var xi=r[i][1], yi=r[i][0], xj=r[j][1], yj=r[j][0]; if(((yi>y)!==(yj>y))&&(x<(xj-xi)*(y-yi)/(yj-yi)+xi)) ins=!ins; } return ins; }
function segDist(p,a,b){ var k=Math.cos(p[0]*Math.PI/180)*111320, K=111320, ax=(a[1]-p[1])*k, ay=(a[0]-p[0])*K, bx=(b[1]-p[1])*k, by=(b[0]-p[0])*K, dx=bx-ax, dy=by-ay, t=Math.max(0,Math.min(1,-(ax*dx+ay*dy)/((dx*dx+dy*dy)||1))), cx=ax+t*dx, cy=ay+t*dy; return Math.sqrt(cx*cx+cy*cy); }
/* 1.11.3: περιοχές του ProtectedSeas Navigator σε όλο τον κόσμο, σε κομμάτια 10°×10° (nav/w_<lat>_<lon>.json).
   Κατεβαίνει μόνο το κομμάτι όπου βρίσκεσαι (και το διπλανό αν είσαι κοντά στην άκρη). Κύπρος και Ελλάδα έχουν τα δικά τους αρχεία. */
var NW={idx:null,ip:null,t:{},p:{}};
function nwIdx(){ if(NW.idx) return Promise.resolve(NW.idx); if(!NW.ip) NW.ip=fetch('../nav/index.json').then(function(r){ if(!r.ok) throw 0; return r.json(); }).then(function(j){ NW.idx=j; return j; }).catch(function(){ NW.ip=null; return null; }); return NW.ip; }
function nwKeys(lat,lon,pad){ var S=(NW.idx&&NW.idx.step)||10, out={}; [-pad,0,pad].forEach(function(dl){ [-pad,0,pad].forEach(function(dn){ var a=lat+dl, b=lon+dn; out[(Math.floor(a/S)*S)+'_'+(Math.floor(b/S)*S)]=1; }); }); return Object.keys(out); }
function nwSev(f){ return (f.rf===1||f.hl===1)?2:(f.rf===2||f.hl===2||f.tr===1||f.tr===2)?1:0; }
B.navTiles=function(lat,lon,pad){ if(lat==null||lon==null) return Promise.resolve([]);
  return nwIdx().then(function(ix){ if(!ix||!ix.t) return []; var ks=nwKeys(lat,lon,pad==null?0.3:pad).filter(function(k){ return ix.t[k]; });
    return Promise.all(ks.map(function(k){ if(NW.t[k]) return NW.t[k]; if(!NW.p[k]) NW.p[k]=fetch('../nav/w_'+k+'.json').then(function(r){ if(!r.ok) throw 0; return r.json(); }).then(function(j){ var fs=(j&&j.f)||[]; fs.forEach(function(f){ f._s=nwSev(f); f._w=1; }); NW.t[k]=fs; return fs; }).catch(function(){ NW.p[k]=null; return []; }); return NW.p[k]; }))
      .then(function(arr){ var seen={}, out=[]; arr.forEach(function(fs){ fs.forEach(function(f){ if(!seen[f.i]){ seen[f.i]=1; out.push(f); } }); }); return out; }); }); };
/* οι περιοχές του κόσμου όπου απαγορεύεται το ψάρεμα αναψυχής ή το καλάμι, στη μορφή των ZONES */
var NWZ=[];
B.navWorldZones=function(){ return NWZ; };
function nwZonesFor(lat,lon){ if(B.region&&B.region(lat,lon)) { NWZ=[]; zch(); return Promise.resolve(NWZ); }
  return B.navTiles(lat,lon,0.3).then(function(fs){ NWZ=fs.filter(function(f){ return f._s===2; }).map(function(f){ return {n:f.n,d:[f.c,f.d].filter(Boolean).join(' · '),p:f.g,b:f.b,w:1,i:f.i,se:f.se==='Seasonal'?1:0}; }); zch(); return NWZ; }); }
function zch(){ try{ if(B.wxPill) B.wxPill.sync(); }catch(e){} } /* ήρθαν άλλες ζώνες → η ετικέτα του σταυρού ξανακρίνει αμέσως */
B.navWorldZonesFor=nwZonesFor;
/* m-map-tapcard: φορτώθηκαν ΟΝΤΩΣ τα κομμάτια για το σημείο; (το nwZonesFor σε αποτυχία γυρίζει κενή λίστα, ίδια με «καμία ζώνη») */
B.navWorldOk=function(lat,lon){ if(B.region&&B.region(lat,lon)) return true; if(!NW.idx||!NW.idx.t) return false; return nwKeys(lat,lon,0).every(function(k){ return !NW.idx.t[k]||!!NW.t[k]; }); };
B.zoneCheck=function(lat,lon){ var DR=B.dlsZones&&B.dlsZones.restr?B.dlsZones.restr():[]; var Z=(window.ZONES||[]).concat(DR||[]).concat(window.ZONES_GR||[]) /* cyzones 1.14.265: Τμήμα Αλιείας (με φράγματα) για όλους· ΤΚΧ μόνο οι περιορισμοί για testers */ /* dls-data Β 1.14.221: στην Κύπρο το ΤΚΧ για admin + testers */.concat(NWZ.filter(function(z){ var b=z.b; return !b||(lat>b[0]-0.05&&lat<b[2]+0.05&&lon>b[1]-0.06&&lon<b[3]+0.06); })), pt=[lat,lon], best=null; /* 1.11.0: και Ελλάδα· 1.11.3: και ο υπόλοιπος κόσμος */
  /* 1.14.115: περιοχή με κανόνα εποχής/τρόπου (zone-rules.js) που σήμερα δεν αφορά αυτό που κάνεις → δεν μετρά */
  var md=B.zoneMode?B.zoneMode():null;
  Z.forEach(function(z){ var ru=B.zoneRule?B.zoneRule(z,md):null; if(ru&&ru.k==='ok') return; var rs=rings(z.p), inside=rs.some(function(r){ return inRing(pt,r); }), d=1e9;
    if(!inside) rs.forEach(function(r){ for(var i=0;i<r.length;i++){ var dd=segDist(pt,r[i],r[(i+1)%r.length]); if(dd<d) d=dd; } });
    var o={z:z,inside:inside,d:inside?0:d,rule:ru}; if(!best||o.d<best.d||(o.d===best.d&&best.rule&&best.rule.k==='info'&&!(ru&&ru.k==='info'))) best=o; });
  return best; };
/* m-map-declutter: τα περιγράμματα των ζωνών που ισχύουν (ίδιος κανόνας με το zoneCheck) και ακουμπούν το πλαίσιο b = [νότος, δύση, βορράς, ανατολή] */
B.zonesIn=function(b){ /* μία χαλασμένη ζώνη δεν κρύβει τις υπόλοιπες */ var DR=B.dlsZones&&B.dlsZones.restr?B.dlsZones.restr():[], md=B.zoneMode?B.zoneMode():null, out=[];
  (window.ZONES||[]).concat(DR||[]).concat(window.ZONES_GR||[]).concat(NWZ||[]).forEach(function(z){ try{ var rs=rings(z.p).filter(function(r){ var q=r._bb; if(!q){ q=r._bb=[1e9,1e9,-1e9,-1e9]; r.forEach(function(p){ if(p[0]<q[0]) q[0]=p[0]; if(p[1]<q[1]) q[1]=p[1]; if(p[0]>q[2]) q[2]=p[0]; if(p[1]>q[3]) q[3]=p[1]; }); } return q[0]<=b[2]&&q[2]>=b[0]&&q[1]<=b[3]&&q[3]>=b[1]; });
    if(!rs.length) return; var ru=B.zoneRule?B.zoneRule(z,md):null; if(ru&&ru.k==='ok') return; out=out.concat(rs); }catch(e){} });
  return out; };
/* υπογραφή όσων κρίνουν το zonesIn: ποιες ζώνες (ταυτότητα γεωμετρίας, όχι πλήθος), ποια μέρα (εποχικοί κανόνες), ποιος τρόπος ψαρέματος */
var ZID=typeof WeakMap==='function'?new WeakMap():null, ZN=0; function zid(o){ if(!o||typeof o!=='object'||!ZID) return 0; var i=ZID.get(o); if(!i){ i=++ZN; ZID.set(o,i); } return i; }
B.zonesSig=function(d){ var DR=B.dlsZones&&B.dlsZones.restr?B.dlsZones.restr():[], n=0, h=0; [window.ZONES,DR,window.ZONES_GR,NWZ].forEach(function(L){ (L||[]).forEach(function(z){ n++; h=(h*31+zid(z&&z.p))>>>0; }); h=(h*31+7)>>>0; }); d=d||new Date(); return [n,h,d.getFullYear(),d.getMonth(),d.getDate(),B.zoneMode?JSON.stringify(B.zoneMode()):''].join(); };
/* 1.13.3: τοπικές απαγορεύσεις των Λιμενικών Αρχών της Ελλάδας (gr-local.js): γεωμετρίες με συντεταγμένες και λιμάνια */
function gwIn(w,d){ if(!w) return true; d=d||new Date(); var md=('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2); return w[0]<=w[1]?(md>=w[0]&&md<=w[1]):(md>=w[0]||md<=w[1]); }
function gDist(pt,g){ var p=g.p, m=g.m||0, d=1e9, i;
  if(g.t==='poly'){ if(inRing(pt,p)) return 0; for(i=0;i<p.length;i++) d=Math.min(d,segDist(pt,p[i],p[(i+1)%p.length])); return d; }
  if(g.t==='circle') d=segDist(pt,p[0],p[0]); else for(i=0;i<p.length-1;i++) d=Math.min(d,segDist(pt,p[i],p[i+1]));
  return d<=m?0:d-m; }
var WEN=[['βλ. απόφαση','see the decision'],['βλ. κείμενο','see the text'],['βλ. κανόνες πάρκου','see park rules'],['όλο το έτος','all year'],['όλο το 24ωρο','24 hours'],['θερινή περίοδος','summer season'],['καλοκαίρι','summer'],['απόφαση','decision'],['λιμάνια','harbours'],['ακτές','shores'],['Οκτώβριος','October'],['ως νεότερη ειδοποίηση','until further notice'],['βλ. κανόνες πάρκου','see park rules'],['βλ. απόφαση','see the decision'],['βλ. κείμενο','see the text'],['όταν τρέχει','when it flows'],['έλεγξε αν ανανεώθηκε','check if renewed'],['έως ','until '],[' και ',' and ']];
function wEn(t){ if(!EN||!t) return t; WEN.forEach(function(x){ t=t.split(x[0]).join(x[1]); }); return t; }
function rTx(r){ return EN&&r[4]?r[4]:r[1]; }
B.grLocal={
  load:function(){ return window.AlkyonPacks?window.AlkyonPacks.need(['region-gr-local']).catch(function(){}):loadOne('GR_LOCAL','../gr-local.js'); },   /* 1.14.140: από το pack (εφεδρεία gr-local.js) */
  inWin:gwIn, dist:gDist, rTx:rTx, wEn:wEn, gn:function(g){ return EN&&g.ne?g.ne:g.n; }, gd:function(g){ return EN&&g.de?g.de:g.d; },
  /* σημείο → {hits:[{a,g,d}] γεωμετρίες έως 300 m (d=0 μέσα, ενεργές σήμερα), port:{a,d} πιο κοντινή Λιμενική Αρχή} */
  check:function(lat,lon,when){ var G=window.GR_LOCAL, pt=[lat,lon], out={hits:[],port:null}; if(!G) return out;
    G.a.forEach(function(a){ var dp=segDist(pt,a.c,a.c); if(!out.port||dp<out.port.d) out.port={a:a,d:dp};
      (a.g||[]).forEach(function(g){ if(!gwIn(g.w,when)) return; var d=gDist(pt,g); if(d<=300) out.hits.push({a:a,g:g,d:d}); }); });
    out.hits.sort(function(x,y){ return x.d-y.d; }); return out; },
  url:function(a){ return 'https://alieia.hcg.gr/prohibitions/local/'+a.k+'.php'; },
  sheet:function(a){ var K={x:['⛔',T('Απαγόρευση','Ban')],ok:['✅',T('Επιτρέπεται','Allowed')],s:['🤿',T('Ψαροντούφεκο','Spearfishing')],b:['🏖',T('Λουόμενοι','Bathers')],o:['ℹ️',T('Άλλο','Other')]};
    B.sheet({title:T('Τοπικοί κανόνες · ','Local rules · ')+(EN?a.e:a.n),body:h('div',{class:'grl'},EN?h('p',{class:'sub',text:'Summary of the Hellenic Coast Guard local prohibitions for recreational fishing (translated from Greek).'}):null,
      a.r.map(function(r){ var k=K[r[0]]||K.o; return h('div',{class:'grlr '+r[0]},h('p',{class:'p'},h('b',{text:k[0]+' '}),rTx(r)),h('p',{class:'sub',text:(r[2]&&r[2]!=='—'?wEn(r[2])+' · ':'')+r[3]})); }),
      h('p',{class:'foot'},T('Πηγή: Λιμενικό Σώμα, τοπικές απαγορεύσεις, ελέγχθηκε ','Source: Hellenic Coast Guard, local prohibitions, checked ')+(window.GR_LOCAL.ck||'').split('-').reverse().join('/')+'. ',h('a',{href:B.grLocal.url(a),target:'_blank',rel:'noopener',text:T('Η σελίδα της Λιμενικής Αρχής','The port authority page')}),T('. Σύντομη απόδοση, όχι νομική συμβουλή· ισχύει η απόφαση. Ρώτα το λιμεναρχείο αν έχεις αμφιβολία.','. Short summary, not legal advice; the decision applies. Ask the port authority if in doubt.')))}); }
};
var grlSeen={};
function grlTick(f){ return B.grLocal.load().then(function(){ var r=B.grLocal.check(f.lat,f.lon); if(!r) return;
  r.hits.forEach(function(x){ if(x.g.s===0) return; if(x.g.s===1&&!/^spear/.test(B.zoneMode?B.zoneMode():'')) return; /* 1.14.115: απαγόρευση μόνο για ψαροντούφεκο → μόνο σε όποιον ψαρεύει με ψαροντούφεκο */ var k='g:'+x.a.k+':'+x.g.n, now=x.d===0?'in':'near', prev=grlSeen[k]||'out'; if(now===prev) return; grlSeen[k]=now;
    if(now==='in') zNotify(x.g.s===1?T('Εδώ απαγορεύεται το ψαροντούφεκο','Spearfishing prohibited here'):T('Μέσα σε τοπική απαγόρευση','Inside a local prohibition'),B.grLocal.gn(x.g)+' · '+B.grLocal.gd(x.g));
    else if(prev==='out') zNotify(T('Πλησιάζεις τοπική απαγόρευση','Approaching a local prohibition'),B.grLocal.gn(x.g)+' · '+Math.round(x.d)+' m'); });
  if(r.port&&r.port.d<=1500&&!grlSeen['p:'+r.port.a.k]){ grlSeen['p:'+r.port.a.k]=1; var a=r.port.a, x=a.r.filter(function(y){ return y[0]==='x'||y[0]==='ok'; })[0]||a.r[0];
    if(B.inboxAdd) B.inboxAdd(T('Τοπικοί κανόνες: ','Local rules: ')+(EN?a.e:a.n),rTx(x),'zone'); B.toast('⚓ '+T('Τοπικοί κανόνες Λιμενικού εδώ: ','Coast Guard local rules here: ')+(EN?a.e:a.n)+T(' (Χάρτης › Απαγορεύσεις)',' (Map › Restrictions)'),9000); } }).catch(function(){}); }
function zOn(){ return ls.get('alkyon-v4-zonealert',true)!==false; }
B.zoneAlert={on:zOn,set:function(v){ ls.set('alkyon-v4-zonealert',!!v); }};
var zState={};
function zNotify(title,body){ try{ navigator.vibrate&&navigator.vibrate([300,120,300]); }catch(e){} if(B.inboxAdd) B.inboxAdd(title,body,'zone');
  try{ if(document.hidden&&'Notification' in window&&Notification.permission==='granted'&&navigator.serviceWorker) navigator.serviceWorker.getRegistration().then(function(r){ if(r) r.showNotification(title,{body:body,icon:'../icon-192.png',tag:'alkyon-zone',renotify:true,vibrate:[300,120,300]}); }); }catch(e){}
  B.toast('⚠ '+title+' · '+body,12000); }
function loadOne(v,src){ return window[v]?Promise.resolve():new Promise(function(res){ var s=document.createElement('script'); s.src=src; s.onload=res; s.onerror=res; document.head.appendChild(s); }); }
B.loadZones=function(){ return loadZones(); }; /* sect-a: για την Τομή βυθού */
function loadZones(){ try{ if(B.ls.get('alkyon-dls-ok',false)===true&&B.loadScripts&&!B.dlsZones) B.loadScripts(['dlsnames.js','dlszones.js']); }catch(e){} return Promise.all([window.AlkyonPacks?window.AlkyonPacks.need(['region-cy']).catch(function(){}):loadOne('ZONES','../zones.js'),window.AlkyonPacks?window.AlkyonPacks.need(['region-gr']).catch(function(){}):loadOne('ZONES_GR','../zones-gr.js')]); }   /* 1.14.140: και οι ζώνες Ελλάδας από το pack region-gr (εφεδρεία zones-gr.js) */   /* 1.14.133: ζώνες Κύπρου από το pack region-cy (εφεδρεία zones.js) */
function zTick(){
  var tr=B.trip, act=tr&&tr.active&&tr.active(); if(!act){ zState={}; grlSeen={}; return; } if(!zOn()) return;
  var f=tr.fix&&tr.fix(); if(!f||Date.now()-(f.t||0)>120000) return;
  grlTick(f);
  loadZones().then(function(){ return nwZonesFor(f.lat,f.lon).catch(function(){}); }).then(function(){ var r=B.zoneCheck(f.lat,f.lon); if(!r) return; var k=r.z.n, prev=zState[k]||'out', now=r.inside?'in':r.d<=300?'near':'out';
    if(now===prev) return; zState[k]=now;
    /* 1.14.115: «επιτρέπεται με όρους» (π.χ. καλάμι από την ακτή στη Λάρα) = υπενθύμιση μία φορά μέσα, όχι «απαγορευμένη»·
       εποχική περιοχή χωρίς ημερομηνίες = «έλεγξε τις ημερομηνίες»· ο κανόνας του τρόπου σου αντί για τη γενική περιγραφή */
    var ru=r.rule, sea=B.zoneSeasonal&&B.zoneSeasonal(r.z), body=r.z.n+(ru?' · '+ru.t:(r.z.d?' · '+r.z.d:''))+(sea?T(' · εποχική απαγόρευση, έλεγξε τις ημερομηνίες',' · seasonal restriction, check the dates'):'');
    if(ru&&ru.k==='info'){ if(now==='in'){ if(B.inboxAdd) B.inboxAdd(T('Κανόνες περιοχής','Area rules'),body,'zone'); B.toast('ℹ️ '+ru.t,10000); } return; }
    if(now==='in') zNotify(sea?T('Μέσα σε περιοχή με εποχική απαγόρευση','Inside an area with a seasonal restriction'):T('Μέσα σε απαγορευμένη περιοχή','Inside a restricted area'),body);
    else if(now==='near'&&prev==='out') zNotify(sea?T('Πλησιάζεις περιοχή με εποχική απαγόρευση','Approaching an area with a seasonal restriction'):T('Πλησιάζεις απαγορευμένη περιοχή','Approaching a restricted area'),r.z.n+' · '+Math.round(r.d)+' m'+(ru?' · '+ru.t:''));
    else if(now==='out'&&prev==='in') B.toast(T('Βγήκες από την περιοχή «','You left the area “')+r.z.n+T('».','”.'),6000); });
}
setInterval(function(){ try{ zTick(); }catch(e){} },20000);
B.on('trip',function(){ setTimeout(zTick,1500); });

/* ---------- βάρος από μήκος: W(g) = a · L(cm)^b (ενδεικτικές τιμές, ολικό μήκος) ---------- */
var LW={'Dicentrarchus labrax':[0.0099,3.03],'Sparus aurata':[0.0144,2.98],'Seriola dumerili':[0.0135,2.95],'Epinephelus marginatus':[0.0112,3.07],'Epinephelus costae':[0.0110,3.05],
  'Dentex dentex':[0.0123,3.0],'Dentex gibbosus':[0.0150,2.97],'Pagrus pagrus':[0.0164,2.95],'Diplodus sargus':[0.0157,3.03],'Diplodus vulgaris':[0.0170,2.98],'Thunnus thynnus':[0.0175,3.0],
  'Thunnus alalunga':[0.0137,3.07],'Euthynnus alletteratus':[0.0138,3.06],'Sarda sarda':[0.0068,3.18],'Sphyraena sphyraena':[0.0042,3.08],'Sphyraena viridensis':[0.0045,3.05],
  'Coryphaena hippurus':[0.0071,2.96],'Mullus surmuletus':[0.0089,3.11],'Mullus barbatus':[0.0090,3.10],'Pagellus erythrinus':[0.0112,3.03],'Oblada melanura':[0.0122,3.0],
  'Lithognathus mormyrus':[0.0098,3.06],'Spondyliosoma cantharus':[0.0146,2.98],'Sciaena umbra':[0.0115,3.05],'Lichia amia':[0.0119,3.0],'Pomatomus saltatrix':[0.0094,3.07],
  'Mugil cephalus':[0.0108,2.98],'Scorpaena scrofa':[0.0151,3.05],'Siganus rivulatus':[0.0105,3.04],'Lagocephalus sceleratus':[0.0099,3.0],'Seriola rivoliana':[0.0140,2.95],
  'Pagellus acarne':[0.0110,3.03],'Boops boops':[0.0080,3.08],'Scomber japonicus':[0.0068,3.17],'Scomber colias':[0.0068,3.17],'Trachurus mediterraneus':[0.0071,3.06],'Belone belone':[0.0012,3.1],
  'Serranus cabrilla':[0.0101,3.08],'Sargocentron rubrum':[0.0160,3.0],'Pterois miles':[0.0125,3.07],'Mycteroperca rubra':[0.0110,3.05]};
/* weight-sure 1.14.195 (Κ1.7, Dinos 7/12 21:17 «Κάνε 1 και 2»): «Σίγουρα;» για αφύσικο βάρος/μήκος. Συνηθισμένο μέγιστο ανά είδος [kg, cm]
   (στρογγυλά, περίπου τα μεγαλύτερα γνωστά· κεφαλόποδα: μήκος μανδύα). Ερώτηση μόνο πάνω από +30% στο βάρος / +20% στο μήκος· ποτέ μπλοκάρισμα. */
var SZMAX={'Seriola dumerili':[80,190],'Seriola rivoliana':[60,160],'Dentex dentex':[16,100],'Dentex gibbosus':[12,106],'Dicentrarchus labrax':[14,103],'Sparus aurata':[8,70],
  'Diplodus sargus':[3,45],'Diplodus vulgaris':[1.5,45],'Diplodus annularis':[0.4,24],'Diplodus puntazzo':[2.5,60],'Diplodus cervinus':[3.5,55],'Oblada melanura':[1.2,34],
  'Epinephelus marginatus':[60,150],'Epinephelus costae':[25,140],'Epinephelus aeneus':[30,120],'Mycteroperca rubra':[12,90],'Polyprion americanus':[100,210],
  'Pagrus pagrus':[8,91],'Pagrus caeruleostictus':[9,90],'Pagellus erythrinus':[3.3,60],'Pagellus acarne':[1,36],'Pagellus bogaraveo':[4,70],'Spondyliosoma cantharus':[1.8,60],
  'Lithognathus mormyrus':[1.5,55],'Sarpa salpa':[2.5,51],'Boops boops':[0.5,40],'Spicara smaris':[0.2,21],'Spicara maena':[0.4,25],'Mullus surmuletus':[1,40],'Mullus barbatus':[0.6,33],
  'Sciaena umbra':[4,70],'Umbrina cirrosa':[12,100],'Argyrosomus regius':[55,230],'Thunnus alalunga':[40,140],'Euthynnus alletteratus':[17,122],'Sarda sarda':[11,91],
  'Auxis rochei':[2,50],'Katsuwonus pelamis':[35,110],'Coryphaena hippurus':[40,210],'Sphyraena sphyraena':[12,165],'Sphyraena viridensis':[12,130],'Pomatomus saltatrix':[15,130],
  'Lichia amia':[32,200],'Trachurus mediterraneus':[1.5,60],'Trachurus trachurus':[2,70],'Scomber japonicus':[3,64],'Scomber colias':[3,64],'Scomber scombrus':[3.4,66],'Belone belone':[1.5,95],
  'Mugil cephalus':[8,100],'Chelon labrosus':[6,75],'Chelon auratus':[2.5,59],'Scorpaena scrofa':[3.5,60],'Scorpaena porcus':[1,37],'Serranus cabrilla':[0.7,40],'Serranus scriba':[0.6,36],
  'Siganus rivulatus':[1,30],'Siganus luridus':[0.7,30],'Lagocephalus sceleratus':[7,110],'Pterois miles':[1.5,40],'Sargocentron rubrum':[0.5,32],'Conger conger':[110,300],
  'Muraena helena':[15,150],'Zeus faber':[8,90],'Phycis phycis':[4,65],'Labrus merula':[2,45],'Labrus viridis':[2,47],'Coris julis':[0.1,25],'Sparisoma cretense':[1,50],
  'Uranoscopus scaber':[1,40],'Trachinus draco':[0.5,53],'Sardina pilchardus':[0.25,27],'Engraulis encrasicolus':[0.05,20],
  'Sepia officinalis':[4,49],'Loligo vulgaris':[2,64],'Loligo forbesii':[2.5,90],'Todarodes sagittatus':[3.5,75],'Illex coindetii':[1,38],'Ommastrephidae':[3.5,75],'Sepioteuthis lessoniana':[2.5,38],'Octopus vulgaris':[15,130],'Eledone moschata':[1,40]};
var SZBIG=/^(Thunnus|Xiphias|Tetrapturus|Kajikia|Makaira|Istiophorus|Prionace|Isurus|Carcharhinus|Carcharodon|Hexanchus|Alopias|Sphyrna|Lamna|Galeorhinus|Dasyatis|Myliobatis|Mola|Tursiops)\b/;
var SZCEPH=/^(Sepia|Sepiola|Loligo|Alloteuthis|Todarodes|Illex|Ommastrephes|Ommastrephidae|Sepioteuthis|Octopus|Eledone)\b/, SZSMALL=/^(Sardina|Sardinella|Engraulis|Spicara|Boops|Atherina|Atherinomorus)\b/;
/* {kg?:max, cm?:max} για το είδος, ή null (χωρίς όριο / άγνωστο είδος) */
B.sizeMax=function(latin){ latin=String(latin||'').trim(); if(!latin||SZBIG.test(latin)) return null; var m=SZMAX[latin];
  if(!m){ var g=latin.split(' ')[0], ks=Object.keys(SZMAX).filter(function(x){ return x.split(' ')[0]===g; });
    if(ks.length) m=[Math.max.apply(null,ks.map(function(k){ return SZMAX[k][0]; })),Math.max.apply(null,ks.map(function(k){ return SZMAX[k][1]; }))]; }
  if(m) return {kg:m[0],cm:m[1]}; if(SZCEPH.test(latin)) return {kg:15}; if(SZSMALL.test(latin)) return {kg:3}; return {kg:60}; };
/* τι είναι αφύσικο: {kg:true,cm:true,lw:true,max:{…},est:…} ή null. kg = βάρος ΕΝΟΣ ψαριού. */
B.sizeOdd=function(latin,kg,cm){ var mx=B.sizeMax(latin), r={}; if(!mx) return null;
  if(kg>0&&mx.kg&&kg>mx.kg*1.3) r.kg=true; if(cm>0&&mx.cm&&cm>mx.cm*1.2) r.cm=true;
  if(!r.kg&&!r.cm&&kg>0&&cm>0){ var est=B.weightFromLen(latin,cm); if(est&&est>0.05&&(kg>est*2.5||kg<est/2.5)){ r.lw=true; r.est=est; } }
  if(!r.kg&&!r.cm&&!r.lw) return null; r.max=mx; return r; };
B.weightFromLen=function(latin,cm){ if(!(cm>0)) return null; var k=LW[latin]||(latin&&LW[Object.keys(LW).filter(function(x){ return x.split(' ')[0]===latin.split(' ')[0]; })[0]]); if(!k) return null; return k[0]*Math.pow(cm,k[1])/1000; };

/* ---------- εικονίδια τύπου ψαρέματος (v31z525) ---------- */
var PIC={
  boat:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 16.5h20l-2.8 4H5.2z"/><path d="M7 16.5v-4h5.5l2 4"/><path d="M13.5 12.5L21 3.5"/><path d="M21 3.5v6.5"/><path d="M21 10c-.9 0-1.2.9-.6 1.4"/></svg>',
  shore:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 21l3.5-4.5 2.5 2 3-3.5 3.5 6"/><path d="M6.5 16L19 3.5"/><path d="M19 3.5c1.4 3 1.6 7.5.6 11"/><circle cx="19.4" cy="16.4" r="1.4"/><path d="M15 21c1.5-.8 3-.8 4.5 0s3 .8 4.5 0"/></svg>',
  lake:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 19c2-1.2 4-1.2 6 0s4 1.2 6 0 4-1.2 6 0"/><path d="M5 17V8M7.5 17v-5.5M5 8c1.2-.4 1.2-2.6 0-3"/><path d="M16 15.5a2 2 0 1 0 0-.1"/><path d="M16 13.5V9"/><path d="M16 9L21 4"/></svg>',
  spear:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 11h15"/><path d="M17 8.5l5 2.5-5 2.5"/><path d="M5 11v5.5h2.5L9 11"/><path d="M11 11v2.5"/><path d="M3 6.5c1.5-1.8 4.5-1.8 6 0"/><path d="M4 6.5h4"/></svg>'};
B.profBadges={"boat": "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'><defs><clipPath id='cboat'><rect width='64' height='64' rx='16'/></clipPath></defs><g clip-path='url(#cboat)'><defs><linearGradient id='bS' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#ffb36b'/><stop offset='.55' stop-color='#ff7a59'/><stop offset='1' stop-color='#d9506a'/></linearGradient>\n<linearGradient id='bW' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#2d6fa3'/><stop offset='1' stop-color='#123a63'/></linearGradient>\n<linearGradient id='bH' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#ffffff'/><stop offset='1' stop-color='#d7e2ea'/></linearGradient></defs>\n<rect width='64' height='64' fill='url(#bS)'/>\n<circle cx='46' cy='27' r='8' fill='#ffe3a3'/><circle cx='46' cy='27' r='12' fill='#ffe3a3' opacity='.25'/>\n<rect y='36' width='64' height='28' fill='url(#bW)'/>\n<path d='M0 36h64' stroke='#ffd59a' stroke-width='.8' opacity='.7'/>\n<path d='M30 37.5h14M34 40h8' stroke='#ffd59a' stroke-width='1' stroke-linecap='round' opacity='.6'/>\n<path d='M10 40.5c3-.6 6-.6 9 0M48 44c3-.6 6-.6 9 0M6 50c3-.6 6-.6 9 0M40 55c3-.6 6-.6 9 0' stroke='#6fa8d6' stroke-width='1.1' stroke-linecap='round' fill='none' opacity='.7'/>\n<path d='M7 33.5h42.5l-4.2 8.2H13.6z' fill='url(#bH)'/>\n<path d='M8.6 36.6h39.6' stroke='#e4572e' stroke-width='1.6'/>\n<path d='M7 33.5h42.5' stroke='#9fb3c2' stroke-width='.8'/>\n<path d='M22 33.5v-7.2h10.5l2.6 7.2z' fill='#eef3f7'/><path d='M24.2 28.4h7.6l1.5 4.2h-9.1z' fill='#2c5878'/>\n<path d='M21 26.3h15' stroke='#cfd9e1' stroke-width='1.4' stroke-linecap='round'/><path d='M23 26.3v-3.6h10.5v3.6' stroke='#cfd9e1' stroke-width='1.1' fill='none'/>\n<path d='M40 33.5L53 15' stroke='#3a2a1e' stroke-width='1.3' stroke-linecap='round'/><path d='M53 15c2.4 6 3 12 2 21' stroke='#fff' stroke-width='.5' fill='none' opacity='.9'/>\n<path d='M38 33.5L45 13.5' stroke='#3a2a1e' stroke-width='1.2' stroke-linecap='round'/>\n<path d='M41.8 41.7c4 .9 8 .4 12-1.4M41 43.5c5 1.3 10 .8 15-1.6' stroke='#cfe7ff' stroke-width='1' fill='none' stroke-linecap='round' opacity='.8'/></g></svg>", "shore": "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'><defs><clipPath id='cshore'><rect width='64' height='64' rx='16'/></clipPath></defs><g clip-path='url(#cshore)'><defs><linearGradient id='sS' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#7cc7e8'/><stop offset='.6' stop-color='#b9e2ef'/><stop offset='1' stop-color='#ffe2b8'/></linearGradient>\n<linearGradient id='sW' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#3aa6b9'/><stop offset='1' stop-color='#1d6f8a'/></linearGradient>\n<linearGradient id='sR' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#6d7a83'/><stop offset='1' stop-color='#3a444b'/></linearGradient></defs>\n<rect width='64' height='64' fill='url(#sS)'/>\n<path d='M0 33c8-3 14-2 20 0s12 2 18-.5 14-3 26 .5V40H0z' fill='#8fb9a3' opacity='.55'/>\n<rect y='38' width='64' height='26' fill='url(#sW)'/>\n<path d='M4 44c3-.7 6-.7 9 0M26 48c3-.7 6-.7 9 0M10 55c3-.7 6-.7 9 0' stroke='#a8e3ef' stroke-width='1.1' stroke-linecap='round' fill='none' opacity='.8'/>\n<path d='M34 64l3-14 6-5 7 2 5-6 9 3v20z' fill='url(#sR)'/><path d='M37 50l6-5 7 2 5-6 9 3' stroke='#8a979f' stroke-width='1' fill='none' stroke-linejoin='round'/>\n<path d='M52 64c-1-6 1-11 6-13l6 2v11z' fill='#2e373d'/>\n<circle cx='48.6' cy='25.6' r='2.6' fill='#1f2a33'/>\n<path d='M47 28.5c-1.6.6-2.4 2-2.4 4l.3 6.5h3.6l.6 5.6h2l.2-5.8 1.4-.4-.4-6.8c-.2-2-1.5-3.3-3.3-3.4z' fill='#1f2a33'/>\n<path d='M45.4 41.6l-.6 4.8h1.8l1-4.6M49.6 41.6l.3 4.8h1.8l-.4-4.8' fill='#1f2a33'/>\n<path d='M47.3 31.8l-4.6 2.6' stroke='#1f2a33' stroke-width='1.8' stroke-linecap='round'/>\n<path d='M43.4 34.6Q30 12 14 9.5' stroke='#2b1d14' stroke-width='1.3' fill='none' stroke-linecap='round'/>\n<path d='M14 9.5c-2.6 8-3.5 18-3 28.8' stroke='#ffffff' stroke-width='.5' fill='none' opacity='.95'/>\n<circle cx='11' cy='38.6' r='1.5' fill='#ff5a3c'/><path d='M8.2 39.4c1.8-.5 3.6-.5 5.6 0' stroke='#d4f3f8' stroke-width='.8' fill='none'/></g></svg>", "lake": "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'><defs><clipPath id='clake'><rect width='64' height='64' rx='16'/></clipPath></defs><g clip-path='url(#clake)'><defs><linearGradient id='lS' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#9fe0d6'/><stop offset='1' stop-color='#e7f7e9'/></linearGradient>\n<linearGradient id='lW' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#3cb4a8'/><stop offset='1' stop-color='#15707a'/></linearGradient></defs>\n<rect width='64' height='64' fill='url(#lS)'/>\n<path d='M0 30c7-6 14-8 22-4s12-5 20-4 14 6 22 3v9H0z' fill='#5aa883'/><path d='M0 33c10-3 18-2 26 0s16 1 24-1 10 0 14 1v3H0z' fill='#3f8f6d'/>\n<rect y='35' width='64' height='29' fill='url(#lW)'/>\n<ellipse cx='32' cy='47' rx='11' ry='3' fill='none' stroke='#bff0e6' stroke-width='1' opacity='.75'/>\n<ellipse cx='32' cy='47' rx='17' ry='4.8' fill='none' stroke='#bff0e6' stroke-width='.8' opacity='.45'/>\n<path d='M32 32v6' stroke='#2b2b2b' stroke-width='1.2' stroke-linecap='round'/>\n<path d='M32 37.4c3 0 4.6 2.6 4.6 5.4H27.4c0-2.8 1.6-5.4 4.6-5.4z' fill='#ff4b3e'/><path d='M27.4 42.8h9.2c0 2.6-2 4.4-4.6 4.4s-4.6-1.8-4.6-4.4z' fill='#ffffff'/>\n<path d='M32 32Q40 18 58 12' stroke='#2b1d14' stroke-width='.6' fill='none' opacity='.0'/>\n<path d='M6 64V40M9.5 64V44M3 64V47M58 64V42M61 64V46' stroke='#2f6b3f' stroke-width='1.6' stroke-linecap='round'/>\n<rect x='4.8' y='35' width='2.6' height='8' rx='1.3' fill='#6b4428'/><rect x='56.8' y='37' width='2.6' height='8' rx='1.3' fill='#6b4428'/>\n<path d='M9.5 44c2-3 4-4 6-4M3 47c-1-2-1-4 0-6M61 46c1.6-2.6 2-4.4 1.4-6.6' stroke='#3f8a4f' stroke-width='1.3' fill='none' stroke-linecap='round'/></g></svg>", "spear": "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'><defs><clipPath id='cspear'><rect width='64' height='64' rx='16'/></clipPath></defs><g clip-path='url(#cspear)'><defs><linearGradient id='uW' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#3fb7e6'/><stop offset='.5' stop-color='#1b78b8'/><stop offset='1' stop-color='#0c3d6e'/></linearGradient>\n<linearGradient id='uR' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#ffffff' stop-opacity='.35'/><stop offset='1' stop-color='#ffffff' stop-opacity='0'/></linearGradient></defs>\n<rect width='64' height='64' fill='url(#uW)'/>\n<path d='M10 0l-6 40h6L18 0zM30 0l-4 44h5L37 0zM48 0l2 38h5L56 0z' fill='url(#uR)'/>\n<path d='M0 58c6-3 10-2 15 1s10 2 15 0 9-3 14 0 12 3 20 0v5H0z' fill='#0a2f52'/>\n<path d='M44 60c0-3 1-5 3-7M48 60c1-4 3-6 5-8' stroke='#1f8a5c' stroke-width='1.6' fill='none' stroke-linecap='round'/>\n<g transform='rotate(-8 32 32)'>\n<path d='M10.5 30.5c2.8-1.6 6-2 9.5-1.6l13 1.4c2 .2 3.2 1.4 3.4 3l-.4 1.4-15.8 .2-9.2-1.2z' fill='#1e2a36'/>\n<path d='M3 32.8l7.5-2.3.8 3.9L3 36.6z' fill='#2bd1c4'/><path d='M4.6 29.6l5.9 1 .4 2-6.6 0z' fill='#2bd1c4' opacity='.8'/>\n<circle cx='38.6' cy='31.6' r='3.4' fill='#1e2a36'/><rect x='38.8' y='29.6' width='4.4' height='2.8' rx='1' fill='#9fe7ff' stroke='#1e2a36' stroke-width='.8'/>\n<path d='M37 27.8c-.3-2.6.5-4.6 2.6-5.6' stroke='#ffcc33' stroke-width='1.3' fill='none' stroke-linecap='round'/>\n<path d='M34 33.6l4 1.6h2' stroke='#1e2a36' stroke-width='1.6' stroke-linecap='round'/>\n<path d='M38 35.6h20' stroke='#cfd8de' stroke-width='1.1'/><path d='M40 34.6h7v2.2h-7z' fill='#3a3a3a'/><path d='M58 35.6l3-1.3v2.6z' fill='#e9eef2'/>\n</g>\n<circle cx='44' cy='18' r='1.4' fill='none' stroke='#d8f6ff' stroke-width='.8'/><circle cx='46.5' cy='13' r='1' fill='none' stroke='#d8f6ff' stroke-width='.7'/><circle cx='43' cy='9' r='.8' fill='none' stroke='#d8f6ff' stroke-width='.6'/>\n<path d='M51 48.5c2-1.6 4.4-1.6 6.4 0-2 1.6-4.4 1.6-6.4 0zM57.2 48.5l2-1.4v2.8z' fill='#ffd166'/>\n<path d='M16 50.5c1.6-1.2 3.4-1.2 5 0-1.6 1.2-3.4 1.2-5 0zM21 50.5l1.6-1.1v2.2z' fill='#c9e9f5'/></g></svg>"};
var bdN=0;
/* κάθε αντίγραφο με δικά του id (αλλιώς, αν το πρώτο είναι κρυμμένο, τα gradient/clip χάνονται και στα υπόλοιπα) */
/* v31z525d: φωτογραφίες της αρχικής οθόνης για βάρκα, ακτή, ψαροντούφεκο (η λίμνη μένει εικονογράφηση μέχρι να μπει φωτογραφία) */
var PPH={boat:'alk-th-boatrod.jpg',shore:'alk-th-shorerod.jpg',spear:'alk-th-spear.jpg',lake:'alk-th-lake.jpg'};
B.profPhoto=function(p){ return PPH[p]||null; };
B.profBadge=function(p){ if(PPH[p]) return '<img class="pbph" src="'+PPH[p]+'" alt="" draggable="false">'; var svg=B.profBadges[p]||B.profBadges.boat, u='_'+(++bdN); return svg.replace(/id='([^']+)'/g,"id='$1"+u+"'").replace(/url\(#([^)]+)\)/g,'url(#$1'+u+')'); };
B.profIcon=function(p){ return PIC[p]||PIC.boat; };
B.profIcons=PIC;
})();

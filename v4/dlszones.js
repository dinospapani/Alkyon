/* Alkyon 4 · dls-data Β 1.14.221 (Dinos 9/12/2026 10:35 «Β ΝΑΙ, χωρίς νέο κουμπί» · 11:39 «Κάνε ό,τι νομίζεις είναι σωστό» στον πίνακα):
   Απαγορεύσεις αλιείας Κύπρου από το ΤΚΧ (Hydrography_Data_EN, layer 64: 210 πολύγωνα, 36 κανόνες) — v4/data/cy-fish-rules.json.
   m-dls-public (15/12): άδεια ΤΚΧ CC BY 4.0 → για όλους (B.dlsNames.ok() = true εκτός από τους αυτόματους ελέγχους).
   Χωρίς νέο κουμπί:
   - «Απαγόρευση»: στην Κύπρο οι περιοχές του ΤΚΧ (rk ban / neut / lara / aqua) αντί για το αρχείο του Τμήματος Αλιείας (zones.js)
   - «Περιορισμοί»: οι περιοχές του ΤΚΧ ανά τρόπο / εποχή / επαγγελματικά (rk swim / nets5 / pro), πορτοκαλί· οι περιοχές ProtectedSeas που
     βρίσκονται μέσα στην Κύπρο κρύβονται (όχι διπλά περιγράμματα)
   - ειδοποιήσεις / Καλύτερα σημεία (B.zoneCheck + zone-rules.js): ο κανόνας μετρά μόνο αν αφορά τον τρόπο ψαρέματος της μέρας
   Πίνακας (εγκρίθηκε 11:39): λουόμενοι = μόνο από ακτή, όλο τον χρόνο (ψαροντούφεκο όχι) · δίχτυα ως 5 m 1/5–31/10 (δεν αφορά καλάμι/ψαροντούφεκο) ·
   επαγγελματικά εργαλεία (γριγρί, τράτα, δράγα) φαίνονται χωρίς ειδοποίηση · ουδέτερες ζώνες: απαγόρευση για ερασιτέχνες.
   Δεν αγγίζει AlkyonScore, βάρη, Καλύτερα σημεία (βαθμό), ML. NOT VERIFIED ON REAL DEVICE. */
(function(){
'use strict';
var B=window.AK, h=B.h, T=B.T, EN=B.EN;
var DATA=null, DP=null, grpR=null, map=null;
var BANK={ban:1,neut:1,lara:1,aqua:1}, RK={swim:1,nets5:1,pro:1};
function ok(){ return !!(B.dlsNames&&B.dlsNames.ok()); }
function load(){ if(DATA) return Promise.resolve(DATA); if(DP) return DP;
  DP=(B.dlsGet?B.dlsGet('cy-fish-rules.json'):fetch('data/cy-fish-rules.json')).then(function(r){ return r.ok?r.json():null; }).then(function(j){ DATA=(j&&j.z||[]).map(function(z){ z.src='dls'; return z; }); return DATA; }).catch(function(){ DP=null; return []; }); return DP; }
function active(){ return ok()&&!!DATA; }
function inCy(la,lo){ return la>34.4&&la<35.8&&lo>32.1&&lo<34.7; }
/* cyzones 1.14.265 (Dinos 12/12 10:02 «Ναι» 1–4 · 13/12 15:38): η «Απαγόρευση» της Κύπρου είναι ΠΑΝΤΑ το Τμήμα Αλιείας (zones.js, με τα 7 φράγματα).
   Το ΤΚΧ δεν αντικαθιστά πια τη λίστα· από τις ζώνες του που ταιριάζουν (≥ 90 % επικάλυψη) δίνει μόνο τα κείμενα διέλευσης (Γεροσκήπου 150 m,
   Λάρνακα 200 m, Αγία Νάπα σημεία 5–8 / KERYNIA 150 m, Ζηνοβία 500 m). Γεωμετρία, ΚΔΠ και ημερομηνίες από το Τμήμα Αλιείας. */
function bans(){ return null; }
var XN=/^(Γεροσκηπου|Γεροσκήπου|Λάρνακα|Αγία Νάπα|Ναυάγιο KERYNIA|Ναυάγιο Ζηνοβία|Ναυάγιο ΕΛΠΙΔΑ|Ναυάγιο LEF1|Χάλαβρο)$/; /* Dinos 14/12 03:02: και ΕΛΠΙΔΑ, LEF1, Χάλαβρο */
function rs(p){ if(!p||!p.length) return []; return typeof p[0][0]==='number'?[p]:typeof p[0][0][0]==='number'?p:[].concat.apply([],p.map(rs)); }
function pip(la,lo,r){ var c=false; for(var i=0,j=r.length-1;i<r.length;j=i++){ var yi=r[i][0],xi=r[i][1],yj=r[j][0],xj=r[j][1]; if(((yi>la)!==(yj>la))&&(lo<(xj-xi)*(la-yi)/(yj-yi)+xi)) c=!c; } return c; }
function inZ(la,lo,z){ return rs(z.p).some(function(r){ return pip(la,lo,r); }); }
function bbox(z){ var b=[90,180,-90,-180]; rs(z.p).forEach(function(r){ r.forEach(function(q){ b[0]=Math.min(b[0],q[0]); b[1]=Math.min(b[1],q[1]); b[2]=Math.max(b[2],q[0]); b[3]=Math.max(b[3],q[1]); }); }); return b; }
/* πόσο από το a είναι μέσα στο b (δειγματοληψία 24×24) */
function frac(a,b){ var bb=bbox(a), n=0, k=0, N=24; for(var i=0;i<N;i++) for(var j=0;j<N;j++){ var la=bb[0]+(bb[2]-bb[0])*(i+.5)/N, lo=bb[1]+(bb[3]-bb[1])*(j+.5)/N; if(!inZ(la,lo,a)) continue; n++; if(inZ(la,lo,b)) k++; } return n?k/n:0; }
var XM=null;
function extra(z){ if(!active()||!z||!z.p) return ''; if(!XM) XM=new Map(); if(XM.has(z)) return XM.get(z);
  /* cyz-p2 Z4: όλα τα κείμενα που ταιριάζουν, όχι μόνο το πρώτο (π.χ. Αγία Νάπα + KERYNIA 150 m), χωρίς διπλά */
  var tt=[]; DATA.forEach(function(d){ if(!BANK[d.rk]||!XN.test(String(d.n||'').trim())) return; if(frac(z,d)>=0.9||frac(d,z)>=0.9){ var s=String(d.d||'').trim(); if(s&&tt.indexOf(s)<0) tt.push(s); } });
  /* ένα κείμενο που ήδη περιέχεται (≥ 85 % των λέξεών του) σε άλλο δεν ξαναγράφεται */
  var W=function(s){ return String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').split(/[^0-9a-zα-ω]+/).filter(function(w){ return w.length>2; }); };
  tt=tt.filter(function(s,i){ var ws=W(s); return !tt.some(function(o,j){ if(j===i||o.length<s.length||(o.length===s.length&&j>i)) return false; var wo=W(o); return ws.length&&ws.filter(function(w){ return wo.indexOf(w)>=0; }).length/ws.length>=0.85; }); });
  var t=tt.join(' · '); XM.set(z,t); return t; }
/* «Περιορισμοί» στην Κύπρο (λουόμενοι, δίχτυα ως 5 m). Τα επαγγελματικά (γριγρί/τράτα, «Από την ακτή ως 50 m») δεν φαίνονται στον ερασιτεχνικό χάρτη. */
function restr(){ return active()?DATA.filter(function(z){ return RK[z.rk]&&z.rk!=='pro'; }):[]; }
/* ProtectedSeas: το φιλτράρει πια το navigator.js με επικάλυψη, για όλους */
function hidePS(){ return false; }
var COL={swim:'#e8890c',nets5:'#c98a1a',pro:'#8a7a5c'};
function M(){ return window.AlkyonCore&&window.AlkyonCore.map&&window.AlkyonCore.map(); }
function netAt(la,lo){ return !!DATA&&DATA.some(function(z){ if(z.rk!=='nets5') return false; var b=z._bb||(z._bb=bbox(z)); return la>=b[0]&&la<=b[2]&&lo>=b[1]&&lo<=b[3]&&inZ(la,lo,z); }); }
function sheet(z){
  if(z.rk==='nets5'&&B.nets){ var nb=B.nets.sheetBody(); nb.append(h('p',{class:'foot',text:B.dlsAttr()+' '+T('Η πηγή είναι οδηγός· ισχύει το επίσημο κείμενο.','The source is a guide; the official text applies.')})); B.sheet({title:B.nets.title,body:nb}); return; }
  var ru=B.zoneToday?B.zoneToday(z):null;
  var body=h('div',null,h('p',{class:'p',text:z.d}),
    ru?h('div',{class:'ztoday'},ru.rows.map(function(x){ return h('p',{class:'sub',text:(x.k==='ban'?'⛔ ':x.k==='info'?'ℹ️ ':'✅ ')+x.n+': '+x.t}); })):null,
    h('p',{class:'foot',text:B.dlsAttr()+' '+T('Η πηγή είναι οδηγός· ισχύει το επίσημο κείμενο.','The source is a guide; the official text applies.')}));
  B.sheet({title:z.n,body:body}); }
/* m-nets-zone: η ζώνη διχτυών ζωγραφίζεται μόνο με Δίχτυ στην έξοδο ή δίχτυ σε εξέλιξη. Το restr() μένει ίδιο (ειδοποιήσεις, κάρτα σημείου, Τομή) */
var lastOn=false, netWas=null;
function netOn(){ try{ return !!(B.nets&&B.nets.on()); }catch(e){ return false; } }
function netSync(){ if(lastOn&&netOn()!==netWas) drawR(true); }
function drawR(on){ lastOn=!!on; netWas=netOn(); map=M(); if(!map) return; if(grpR){ map.removeLayer(grpR); grpR=null; } if(!on||!active()) return;
  grpR=L.layerGroup(); restr().filter(function(z){ return z.rk!=='nets5'||netWas; }).forEach(function(z){ var c=COL[z.rk]||'#e8890c';
    L.polygon(z.p,{color:c,weight:1.3,dashArray:z.rk==='pro'?'2 6':'5 4',opacity:.85,fillColor:c,fillOpacity:z.rk==='pro'?0:.08,bubblingMouseEvents:false}).on('click',function(){ sheet(z); }).addTo(grpR); });
  grpR.addTo(map); }
B.dlsZones={ok:ok,load:load,active:active,bans:bans,restr:restr,extra:extra,frac:frac,hidePS:hidePS,drawR:drawR,netAt:netAt,sheet:sheet,_data:function(){ return DATA; }};
['trip','tripstart','tripend'].forEach(function(n){ B.on(n,function(){ setTimeout(netSync,0); }); }); B.on('store',function(k){ if(k==='alkyon-gear') setTimeout(netSync,0); });
/* φορτώνει μόνο για όσους περνούν την πύλη */
function boot(){ if(ok()) load().then(function(){ try{ window.dispatchEvent(new Event('alkyon-dlszones')); }catch(e){} }); }
boot(); setTimeout(boot,3500);
})();

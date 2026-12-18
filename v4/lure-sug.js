/* Alkyon 4 · Τεχνητά, Φάση 2 (29/11/2026): προτάσεις μόνο από τα προσωπικά δεδομένα του χρήστη.
   - Πίνακας «τι μου δουλεύει» ανά είδος και τρόπο ψαρέματος, με σειρά τύπος → μέγεθος/ταχύτητα/στρώμα → χρώμα, πάντα με ψάρια, ώρες και εξόδους.
   - Ώρες ανά τεχνητό από τα τμήματα «στο νερό» της Φάσης 1 (τα αβέβαια δεν μετρούν), κομμένες σε 30′ με το δικό τους «φως στο βάθος».
   - Ομαδοποίηση με το φως στο βάθος (ήλιος τη μέρα, φεγγάρι τη νύχτα, φως βάρκας) και με την καθαρότητα του νερού.
   - Blending είδος ← ομάδα (όπως το personal.js): ρυθμός = (ψάρια είδους + K · ρυθμός ομάδας) / (ώρες + K), K = 4 «εικονικές» ώρες.
   - Κανόνας ειλικρίνειας: κάτω από 5 τσιμπήματα σε παρόμοιες συνθήκες γράφει «λίγα δεδομένα»· χωρίς δικά του δεδομένα δείχνει «Συνήθης πρακτική» με πηγή.
   - Ειδοποιήσεις στην έξοδο: αλλαγή φωτός και «25′ χωρίς τσίμπημα» (ρυθμιζόμενο, μία φορά ανά διάστημα, όχι στις ώρες ησυχίας).
   Τίποτα δεν στέλνεται πουθενά: δεν πάει στα ανώνυμα δεδομένα (contrib), στα στιγμιότυπα πρόγνωσης ή στους φίλους.
   Ο βαθμός (AlkyonScore), οι λόγοι του, τα «Καλύτερα σημεία» και οι υπάρχουσες ειδοποιήσεις δεν αλλάζουν. Ψαροντούφεκο: χωρίς τεχνητά.
   Δίχτυα, παραγάδια και ζεμπίλια (gear / PASSIVE) δεν μπαίνουν στη μάθηση τεχνητών. */
(function(){
'use strict';
var B=window.AK, h=B.h, T=B.T, EN=B.EN, ls=B.ls;
var K=4, MIN_BITES=5, SLICE=30*60000;
var PASSIVE_RE=/^(δίχτυ|δίχτυα|παραγάδι|ζεμπίλι \/ παγίδα|ζεμπίλι|κλουβί|net|nets|longline|trap \/ pot|trap|pot)$/i;
/* ομάδες ειδών (ίδιες με τον χάρτη, map-view.js FISH_GROUPS) για το blending είδος ← ομάδα */
var GROUPS=[['ceph',/^(loligo|sepia|octopus|sepioteuthis|illex|todarodes|ommastrephidae|alloteuthis|eledone)\b/i,/καλαμ|σουπι|χταπ|θράψαλ|squid|cuttle|octopus/i],
  ['grouper',/^(epinephelus|mycteroperca|cephalopholis|polyprion)\b/i,/σφυρίδ|ροφ|στήρα|βλάχ|grouper|wreckfish/i],['bass',/^(dicentrarchus)\b/i,/λαβρ|seabass|sea bass/i],
  ['pelagic',/^(thunnus|euthynnus|sarda|seriola|lichia|coryphaena|scomber|auxis|pomatomus|sphyraena|trachinotus|scomberomorus|katsuwonus|xiphias)\b/i,/τόνο|παλαμ|μαγιάτικ|λίτσα|λύτσα|κυνηγ|σκουμπρ|κολι|γοφάρ|λούτζ|ξιφί|tuna|bonito|amberjack|leerfish|dolphinfish|mackerel|bluefish|barracuda|swordfish/i],
  ['sparid',/^(diplodus|sparus|pagrus|pagellus|dentex|oblada|lithognathus|spondyliosoma|sarpa|boops|crenidens)\b/i,/σαργ|τσιπούρ|φαγκρ|λυθρίν|μουρμ|συναγρίδ|μελανούρ|σκαθάρ|σάλπα|γόπα|bream|dentex|pandora|porgy/i],['mullet',/^(mullus)\b/i,/μπαρμπούν|κουτσομούρ|red mullet|goatfish/i]];
function groupOf(latin,name){ var la=String(latin||'').trim(), nm=String(name||'').trim(); for(var i=0;i<GROUPS.length;i++){ var g=GROUPS[i]; if((la&&g[1].test(la))||(nm&&g[2].test(nm))) return g[0]; } return 'other'; }
function spKey(latin,name){ return String(latin||name||'').trim().toLowerCase(); }
/* ---------- φως και καθαρότητα ---------- */
var BANDS=['vdark','dark','dim','bright'];
var BANDN={bright:T('φωτεινά','bright'),dim:T('λίγο φως','dim'),dark:T('σκοτάδι','dark'),vdark:T('πολύ σκοτάδι','very dark'),blight:T('με φως βάρκας','with a boat light')};
function isNight(k){ return k==='dark'||k==='vdark'||k==='blight'; }
function clrOf(m){ if(!(m>0)) return null; return m>=10?'clear':m>=5?'mid':'murky'; }
var CLRN={clear:T('καθαρό νερό','clear water'),mid:T('μέτρια ορατότητα','medium visibility'),murky:T('θολό νερό','murky water')};
/* καθαρότητα σε μια θέση/ώρα, από την υπάρχουσα εκτίμηση ορατότητας (clarity.js: δορυφόρος ή κύμα/βροχή) */
B.lureClr=function(lat,lon,date,time){ try{ if(lat==null||!B.clarityEst) return null; return clrOf(B.clarityEst(lat,lon,date,time)); }catch(e){ return null; } };
function fcCloud(ms){ try{ var c=ls.get('alkyon-fc7',null), fc=c&&c.fc, best=null, bd=1e15; ((fc&&fc.days)||[]).forEach(function(d){ (d.hours||[]).forEach(function(x){ var t=Date.parse(x.t+'Z')-((fc.tz||0)*60000); var dd=Math.abs(t-ms), cv=+x.cloud; if(dd<bd&&x.cloud!=null&&isFinite(cv)&&isFinite(t)){ bd=dd; best=cv; } }); }); return bd<=2*3600000?best:null; }catch(e){ return null; } }
/* φως στο βάθος για μια στιγμή (ίδιο μοντέλο με τη Φάση 1: AK.lureLit), με ήλιο/φεγγάρι από το bitewx */
function lightAt(ms,lat,lon,z,cloud,boat){ try{ var W=window.AlkyonBiteWx; if(!W||!W.moonLight||lat==null) return null; var m=W.moonLight(ms,+lat,+lon,cloud!=null?{t:cloud}:null);
  var vis=null; try{ if(B.clarityEst){ var dd=new Date(ms); vis=B.clarityEst(+lat,+lon,dd.getFullYear()+'-'+B.pad(dd.getMonth()+1)+'-'+B.pad(dd.getDate()),B.pad(dd.getHours())+':00'); } }catch(e){}
  var lt=B.lureLit({sunAlt:m.sun,moonAlt:m.alt,moonIll:m.ill,cloud:cloud,depth:z,kd:vis>0?1.5/vis:null}); if(!lt) return null; if(boat&&m.sun<=-6) return {k:'blight',v:lt.v,z:lt.z,sun:m.sun,moonAlt:m.alt,moonIll:m.ill}; lt.sun=m.sun; lt.moonAlt=m.alt; lt.moonIll=m.ill; return lt; }catch(e){ return null; } }
/* ---------- δεδομένα ---------- */
function tk(id){ try{ return B.store.get('tackle',id); }catch(e){ return null; } }
function raw(k){ try{ return B.store.raw(k).filter(function(x){ return x&&!x.deleted; }); }catch(e){ return []; } }
function passive(b){ return !!b.gear||PASSIVE_RE.test(String(b.tech||'').trim()); }
function kindGroupOf(t){ if(!t) return null; return (B.lure&&B.lure.grpOf&&B.lure.grpOf(t.kind))||t.kind||'other'; }
function kindName(t){ if(!t||!t.kind) return T('τεχνητό','lure'); try{ return B.tackleKind?B.tackleKind(t.kind):t.kind; }catch(e){ return t.kind; } }
function sizeOf(t){ if(!t) return null; if(t.sizeEgi) return '#'+t.sizeEgi; if(t.len>0){ var a=Math.floor(t.len/4)*4; return a+'–'+(a+4)+' cm'; } if(t.w&&t.w.length===1&&t.w[0]>0) return t.w[0]+' g'; return null; }
function colOf(t){ var c=(B.lure&&t)?(function(){ var g=kindGroupOf(t), a=g==='egi'?[t.cloth,t.foil&&t.foil!=='none'?t.foil:null]:g==='plug'?[t.back,t.belly]:[t.cl,t.cl2]; a=a.filter(Boolean); return a.length?a:B.lure.colorKeys(t.color); })():[]; return c; }
function colName(keys){ try{ var P=B.lure.PAL, F=B.lure.FOIL; return keys.map(function(k){ for(var i=0;i<P.length;i++) if(P[i][0]===k) return P[i][1]; for(var j=0;j<F.length;j++) if(F[j][0]===k) return F[j][1]; return k; }).join(' · '); }catch(e){ return keys.join(' · '); } }
/* μία ενιαία λίστα: γραμμή = τεχνητό × τρόπος × φως × καθαρότητα, με ώρες (από τα τμήματα), ψάρια/χαμένα ανά είδος και ομάδα */
var memo=null, memoKey='';
function stamp(){ var t=raw('trips'), b=raw('bites'), k=raw('tackle'); return t.length+'|'+b.length+'|'+k.length+'|'+(t.reduce(function(a,x){ return a+(x._u||0); },0))+'|'+(b.reduce(function(a,x){ return a+(x._u||0); },0)); }
function collect(){ var st=stamp(); if(memo&&memoKey===st) return memo; var rows={}, trips={}, ms0=Date.now();
  function row(tkid,ctx){ var key=tkid+'|'+(ctx.mode||'')+'|'+(ctx.light||'')+'|'+(ctx.clr||''); return rows[key]||(rows[key]={tk:tkid,mode:ctx.mode||null,light:ctx.light||null,clr:ctx.clr||null,ms:0,fish:0,lost:0,sp:{},grp:{},trips:{},spd:[],lay:{}}); }
  raw('trips').forEach(function(t){ if(t.sid) trips[t.sid]=t; });
  /* ώρες: κάθε τμήμα «στο νερό» μέχρι την επόμενη αλλαγή του ίδιου καλαμιού, σε κομμάτια 30′ */
  raw('trips').forEach(function(t){ var L=t.lure; if(!L||!L.seg||!L.seg.length||t.prof==='spear') return; if(t.fish0==='unlogged') return;
    var end=t.endMs||ms0, segs=L.seg.slice().sort(function(a,b){ return a.t-b.t; }), lat=t.lat!=null?t.lat:(t.cond0&&t.cond0.lat), lon=t.lon!=null?t.lon:(t.cond0&&t.cond0.lon);
    segs.forEach(function(s,i){ if(s.u||!s.tk) return; var nx=segs.slice(i+1).filter(function(q){ return q.r===s.r; })[0], e=Math.min(nx?nx.t:end,end), x=tk(s.tk), z=x&&x.dive>0?x.dive:10;
      for(var a=Math.max(s.t,t.startMs||s.t);a<e;a+=SLICE){ var b=Math.min(e,a+SLICE), mid=(a+b)/2, lt=lightAt(mid,lat,lon,z,null,!!L.light), r=row(s.tk,{mode:L.mode,light:lt?lt.k:null,clr:L.clr}); r.ms+=b-a; r.trips[t.sid||t.id]=1; } }); });
  /* τσιμπήματα με γνωστό τεχνητό (όχι «δεν ξέρω», όχι εργαλεία, όχι ψαροντούφεκο) */
  raw('bites').forEach(function(b){ if(passive(b)||b.prof==='spear'||b.pest) return; var id=b.lure&&b.lure.tk&&!b.lure.u?b.lure.tk:null;
    if(!id&&b.tk&&b.tk.length) b.tk.some(function(x){ var y=tk(x); if(y&&y.type==='lure'){ id=x; return true; } return false; });
    if(!id) return; var t=b.trip?trips[b.trip]:null, L=t&&t.lure, z=null, x=tk(id); z=x&&x.dive>0?x.dive:(b.depth>0?b.depth:10);
    var lk=b.lit&&b.lit.k?b.lit.k:null; if(!lk&&b.sunAlt!=null){ var l2=B.lureLit({sunAlt:b.sunAlt,moonAlt:b.moonAlt,moonIll:b.moonIll,cloud:b.cloud,depth:z}); lk=l2?l2.k:null; }
    if(L&&L.light&&lk&&(b.sunAlt==null||b.sunAlt<=-6)&&isNight(lk)) lk='blight';
    var r=row(id,{mode:(L&&L.mode)||b.lmode||null,light:lk,clr:b.clr||(L&&L.clr)||null}), n=b.miss?0:Math.max(1,+b.cnt||1), k=spKey(b.latin,b.species), g=groupOf(b.latin,b.species);
    if(b.miss) r.lost++; else r.fish+=n; var o=r.sp[k]||(r.sp[k]={fish:0,lost:0,name:b.species||'',latin:b.latin||''}); if(b.miss) o.lost++; else o.fish+=n; if(!b.species&&!b.latin) o.unk=1;
    var gg=r.grp[g]||(r.grp[g]={fish:0,lost:0}); if(b.miss) gg.lost++; else gg.fish+=n; if(b.trip) r.trips[b.trip]=1; else r.trips['d:'+b.date]=1;
    if(!b.miss&&b.spd!=null) r.spd.push(+b.spd); if(b.lay) r.lay[b.lay]=(r.lay[b.lay]||0)+1; });
  memo=Object.keys(rows).map(function(k){ return rows[k]; }); memoKey=st; return memo; }
/* βάρος συνθηκών: ίδιος τρόπος πάντα (τα ευρήματα δεν ανακατεύονται ανάμεσα σε τρόπους)· ίδιο φως = 1, γειτονικό = 0,5 μόνο όταν λείπουν δεδομένα· καθαρότητα διαφορετική = 0,5 */
function wOf(r,ctx,near){ if(ctx.mode&&r.mode&&r.mode!==ctx.mode) return 0; if(ctx.mode&&!r.mode) return 0; var w=1;
  if(ctx.light){ if(r.light===ctx.light) w*=1; else if(near&&r.light&&neighbour(r.light,ctx.light)) w*=0.5; else if(ctx.dayNight&&r.light&&isNight(r.light)===isNight(ctx.light)) w*=1; else return 0; }
  if(ctx.clr&&r.clr&&r.clr!==ctx.clr) w*=0.5; return w; }
function neighbour(a,b){ if(a==='blight'||b==='blight') return (a==='dim'||b==='dim'); var i=BANDS.indexOf(a), j=BANDS.indexOf(b); return i>=0&&j>=0&&Math.abs(i-j)===1; }
function spFish(r,target){ if(!target) return {fish:r.fish,lost:r.lost}; var o=r.sp[target.key]; return o?{fish:o.fish,lost:o.lost}:{fish:0,lost:0}; }
function grpFish(r,target){ if(!target) return {fish:r.fish,lost:r.lost}; var o=r.grp[target.grp]; return o?{fish:o.fish,lost:o.lost}:{fish:0,lost:0}; }
function mkTarget(o){ if(!o) return null; return {key:spKey(o.latin,o.name),grp:groupOf(o.latin,o.name),name:o.name||'',latin:o.latin||''}; }
/* τι δουλεύει για έναν στόχο σε κάποιες συνθήκες: ανά τεχνητό, με blending είδος ← ομάδα */
function query(target,ctx){ var rows=collect(), T0=target?mkTarget(target):null, near=false, res=build(false);
  if(res.bites<MIN_BITES&&ctx&&ctx.light&&!ctx.dayNight){ var r2=build(true); if(r2.bites>res.bites){ res=r2; near=true; } }
  res.near=near; return res;
  function build(nb){ var per={}, bites=0, fish=0, hours=0, trips={};
    rows.forEach(function(r){ var w=wOf(r,ctx||{},nb); if(!w) return; var s=spFish(r,T0), g=grpFish(r,T0), x=tk(r.tk); if(!x) return;
      var o=per[r.tk]||(per[r.tk]={tk:r.tk,t:x,ms:0,fish:0,lost:0,gfish:0,trips:{},spd:[],lay:{}}); o.ms+=w*r.ms; o.fish+=w*s.fish; o.lost+=w*s.lost; o.gfish+=w*g.fish;
      Object.keys(r.trips).forEach(function(k){ if(r.ms>0||s.fish+s.lost>0) o.trips[k]=1; }); if(s.fish>0) o.spd=o.spd.concat(r.spd); Object.keys(r.lay).forEach(function(k){ o.lay[k]=(o.lay[k]||0)+r.lay[k]; });
      if(w>=1){ bites+=s.fish+s.lost; fish+=s.fish; } hours+=w*r.ms; });
    var list=Object.keys(per).map(function(k){ var o=per[k], hr=o.ms/3600000; o.h=hr; o.nTrips=Object.keys(o.trips).length;
      var rg=hr>0?o.gfish/hr:null; o.rate=hr>=0.25?(o.fish+K*(rg||0))/(hr+K):null; o.raw=hr>=0.25?o.fish/hr:null; return o; })
      .filter(function(o){ return o.fish>0||o.h>=0.25; })
      .sort(function(a,b){ return (b.rate!=null?b.rate:-1)-(a.rate!=null?a.rate:-1)||b.fish-a.fish||b.h-a.h; });
    Object.keys(per).forEach(function(k){ Object.keys(per[k].trips).forEach(function(x){ trips[x]=1; }); });
    return {list:list,bites:Math.round(bites),fish:Math.round(fish),hours:hours/3600000,trips:Object.keys(trips).length}; } }
/* επίπεδα για «Τι μου δουλεύει»: 1 τύπος, 2 μέγεθος/ταχύτητα/στρώμα, 3 χρώμα */
function levels(q){ function agg(keyf){ var m={}; q.list.forEach(function(o){ var k=keyf(o); if(!k) return; var a=m[k]||(m[k]={k:k,fish:0,lost:0,h:0,trips:{}}); a.fish+=o.fish; a.lost+=o.lost; a.h+=o.h; Object.keys(o.trips).forEach(function(x){ a.trips[x]=1; }); });
    return Object.keys(m).map(function(k){ var a=m[k]; a.nTrips=Object.keys(a.trips).length; a.rate=a.h>=0.25?a.fish/a.h:null; return a; }).sort(function(a,b){ return (b.rate!=null?b.rate:-1)-(a.rate!=null?a.rate:-1)||b.fish-a.fish; }); }
  var spd=[]; q.list.forEach(function(o){ spd=spd.concat(o.spd); }); spd.sort(function(a,b){ return a-b; });
  var lay={}; q.list.forEach(function(o){ Object.keys(o.lay).forEach(function(k){ lay[k]=(lay[k]||0)+o.lay[k]; }); });
  return {type:agg(function(o){ return kindName(o.t); }),size:agg(function(o){ return sizeOf(o.t); }),colour:agg(function(o){ var c=colOf(o.t); return c.length?colName(c.slice(0,2)):null; }),
    spd:spd.length>=2?[spd[Math.floor(spd.length*0.25)],spd[Math.ceil(spd.length*0.75)-1]]:spd.length?[spd[0],spd[0]]:null,lay:lay}; }
var LAYN={bottom:T('κοντά στον βυθό','near the bottom'),mid:T('μέση','mid-water'),top:T('ψηλά','high')};
function conf(q){ return q.bites>=15&&q.trips>=4?'high':q.bites>=MIN_BITES?'mid':'low'; }
var CONFN={high:T('Υψηλή εμπιστοσύνη','High confidence'),mid:T('Μέτρια εμπιστοσύνη','Medium confidence'),low:T('Λίγα δεδομένα','Little data')};
function n1(x){ return B.num?B.num(x,1):String(Math.round(x*10)/10); }
function evid(o){ var f=Math.round(o.fish); return f+T(' ψάρια',' fish')+(o.h>=0.25?' · '+n1(o.h)+T(' ώρες',' h'):'')+(o.nTrips?' · '+o.nTrips+(o.nTrips===1?T(' έξοδος',' trip'):T(' έξοδοι',' trips')):''); }
/* ---------- συνθήκες τώρα ---------- */
function ctxNow(o){ o=o||{}; var p=o.pos||(B.lastPos?B.lastPos():null), ms=o.ms||Date.now(), s=ls.get('alkyon-safe',{})||{}, L=s.active&&s.lure?s.lure:null;
  var cl=fcCloud(ms), z=o.z||10, lt=p?lightAt(ms,p.lat,p.lon,z,cl,o.boat!=null?o.boat:!!(L&&L.light)):null, d=new Date(ms);
  var clr=p?B.lureClr(p.lat,p.lon,d.getFullYear()+'-'+B.pad(d.getMonth()+1)+'-'+B.pad(d.getDate()),B.pad(d.getHours())+':00'):null;
  return {mode:o.mode!==undefined?o.mode:(L&&L.mode)||null,light:lt?lt.k:null,lt:lt,clr:clr,pos:p,ms:ms,cloud:cl}; }
/* ---------- συνήθης πρακτική (όταν δεν υπάρχουν δικά του δεδομένα) ---------- */
var SRC_SQ=T('FAO (εγχειρίδιο καθετής/καλαμαριού)· Cabanellas-Reboredo κ.ά. 2012, MEPS 466· Shimano (day metal)','FAO (handline/squid jigging manual)· Cabanellas-Reboredo et al. 2012, MEPS 466· Shimano (day metal)');
function practice(target,ctx){ var T0=mkTarget(target), out=[], night=ctx&&ctx.light?isNight(ctx.light):(ctx&&ctx.lt&&ctx.lt.sun!=null?ctx.lt.sun<=-6:false);
  if(T0&&T0.grp==='ceph'){ out.push(night?{t:T('Νύχτα: φως (φεγγάρι ή φως βάρκας) και χρώμα μετράνε περισσότερο· τα καλαμάρια ανεβαίνουν πιο ψηλά.','Night: light (moon or a boat light) and colour matter more; squid rise higher.'),src:SRC_SQ}
      :{t:T('Μέρα: κοντά στον βυθό, με drift και καλαμαριέρα με βάρος· πρώτα το στρώμα, μετά το χρώμα.','Day: near the bottom, drifting with a weighted jig; layer first, colour second.'),src:SRC_SQ}); }
  var G=window.TACKLE_GUIDE||{}, gd=T0&&T0.latin?G[T0.latin]:null;
  if(gd&&gd.k&&gd.k.length){ var ks=gd.k.slice(0,3).map(function(k){ try{ return B.tackleKind?B.tackleKind(k):k; }catch(e){ return k; } }).join(', ');
    out.push({t:(T0.name?T0.name+': ':'')+ks+(gd.w&&gd.w[1]>0?' · '+gd.w[0]+'–'+gd.w[1]+' g':'')+(gd.r&&!EN?' · '+gd.r:''),src:T('Οδηγός τεχνητών του Alkyon (ανά είδος)','Alkyon lure guide (per species)'),kinds:gd.k}); }
  return out; }
/* ---------- μέγεθος/βάρος από βάθος και ρεύμα (συνήθης πρακτική, με το γιατί) ---------- */
function sizeAdvice(grp,depth,cur){ if(!(depth>0)) return null; var why=T('βυθός ','bottom ')+Math.round(depth)+' m'+(cur!=null?T(' · ρεύμα ',' · current ')+n1(cur)+' kn':'');
  if(grp==='egi'){ var s=depth<=6?2.5:depth<=15?3.0:3.5; if(cur!=null&&cur>=0.6&&s<3.5) s+=0.5; var sec=Math.round(depth*3);
    return {t:T('Καλαμαριέρα #','Squid jig #')+s.toFixed(1)+(depth>20?T(' ή με βαρίδι (sutte)',' or with a sinker (sutte)'):''),why:why+(cur!=null&&cur>=0.6?T(' → πιο βαριά/γρήγορη βύθιση',' → heavier/faster sinking'):''),sink:T('στον βυθό ~','at the bottom ~')+sec+'″ ('+T('~3″ ανά μέτρο','~3″ per metre')+')',src:T('Συνήθης πρακτική','Common practice')}; }
  if(grp==='jig'){ var gpm=cur!=null&&cur>=0.6?2:cur!=null&&cur>=0.3?1.5:1, g=Math.round(depth*gpm/10)*10; return {t:T('Jig ~','Jig ~')+Math.max(10,g)+' g',why:why+' → ~'+gpm+T(' g ανά μέτρο',' g per metre'),src:T('Συνήθης πρακτική','Common practice')}; }
  /* current-lures (1.14.174): και jighead/σιλικόνη: ~1 g ανά μέτρο, ~1,5 με ρεύμα ≥ 0,6 kn */
  if(grp==='soft'){ var gs=cur!=null&&cur>=0.6?1.5:1, hg=Math.max(5,Math.round(depth*gs)); return {t:T('Jighead ~','Jighead ~')+hg+' g',why:why+' → ~'+gs+T(' g ανά μέτρο',' g per metre'),src:T('Συνήθης πρακτική','Common practice')}; }
  return null; }
function curNow(p){ try{ var c=ls.get('alkyon-v4-clar',{})||{}, key='c'+(+p.lat).toFixed(2)+','+(+p.lon).toFixed(2), hit=c[key]; return hit&&hit.v&&hit.v.now&&Date.now()-hit.at<6*3600000?+hit.v.now.kn:null; }catch(e){ return null; } }
/* ---------- πρόταση ---------- */
function myLures(){ var pr=B.prof?B.prof():'boat'; return raw('tackle').filter(function(x){ return x.type==='lure'&&!x.archived&&(!x.water||(pr==='lake'?x.water==='fresh':x.water==='sea')); }); }
function usualTargets(mode){ var c={}; collect().forEach(function(r){ if(mode&&r.mode&&r.mode!==mode) return; Object.keys(r.sp).forEach(function(k){ var o=r.sp[k]; if(o.unk) return; var a=c[k]||(c[k]={n:0,name:o.name,latin:o.latin}); a.n+=o.fish; }); });
  return Object.keys(c).sort(function(a,b){ return c[b].n-c[a].n; }).slice(0,1).map(function(k){ return {name:c[k].name,latin:c[k].latin}; }); }
/* επιστρέφει {items:[{tk,t,o,targets,cover,little}], practice, ctx, test, conf} */
function suggest(o){ o=o||{}; var AL=Array.isArray(o.allowed)?o.allowed:null, ctx=o.ctx||ctxNow({mode:o.mode}), tg=(o.targets&&o.targets.length?o.targets:usualTargets(ctx.mode)).slice(0,4), byTk={}, per=[];
  tg.forEach(function(t){ var q=query(t,ctx); per.push({t:t,q:q}); q.list.filter(function(x){ return x.fish>0&&(!AL||AL.indexOf(x.tk)>=0); }).slice(0,3).forEach(function(x){ var a=byTk[x.tk]||(byTk[x.tk]={tk:x.tk,t:x.t,o:x,targets:[],fish:0,bites:0,near:false}); a.targets.push(t); a.fish+=x.fish; a.bites+=q.bites; a.near=a.near||q.near; if(x.rate!=null&&(a.o.rate==null||x.rate>a.o.rate)) a.o=x; }); });
  if(!tg.length){ var q0=query(null,ctx); per.push({t:null,q:q0}); q0.list.filter(function(x){ return x.fish>0&&(!AL||AL.indexOf(x.tk)>=0); }).slice(0,3).forEach(function(x){ byTk[x.tk]={tk:x.tk,t:x.t,o:x,targets:[],fish:x.fish,bites:q0.bites,near:q0.near}; }); }
  /* m-tripstart-gear (P0 1.14.321): με επιλεγμένα κουτιά, προτάσεις ΜΟΝΟ από τα τεχνητά τους (o.allowed)· χωρίς κουτιά, όλα */
  if(AL) Object.keys(byTk).forEach(function(k){ if(AL.indexOf(k)<0) delete byTk[k]; });
  var items=Object.keys(byTk).map(function(k){ var a=byTk[k]; a.cover=a.targets.length; a.little=per.filter(function(p){ return !p.t||a.targets.indexOf(p.t)>=0; }).every(function(p){ return p.q.bites<MIN_BITES; }); return a; })
    .sort(function(a,b){ return b.cover-a.cover||(b.o.rate||0)-(a.o.rate||0)||b.fish-a.fish; }).slice(0,3);
  var pr=[]; per.forEach(function(p){ if(p.q.bites<MIN_BITES&&p.t) practice(p.t,ctx).forEach(function(x){ if(!pr.some(function(y){ return y.t===x.t; })) pr.push(x); }); });
  var best=per.reduce(function(a,p){ return !a||p.q.bites>a.q.bites?p:a; },null);
  /* «Δοκίμασε για να μάθουμε»: τεχνητό του κουτιού που έχει μπει λίγο (< 30′) σε τέτοιο φως, μία φορά ανά έξοδο, πάντα σημειωμένο ως δοκιμή */
  var test=null; if(o.allowTest!==false&&ctx.light&&collect().length){ /* μόνο όταν υπάρχουν ήδη δικά του δεδομένα */ var used={}; collect().forEach(function(r){ if(r.light===ctx.light&&(!ctx.mode||r.mode===ctx.mode)) used[r.tk]=(used[r.tk]||0)+r.ms; });
    var cand=(o.box&&o.box.length?o.box.map(tk).filter(Boolean):myLures()).filter(function(x){ return !byTk[x.id]&&(!AL||AL.indexOf(x.id)>=0)&&(used[x.id]||0)<30*60000; });
    var G=window.TACKLE_GUIDE||{}, kinds=[]; tg.forEach(function(t){ var g=t.latin&&G[t.latin]; if(g&&g.k) kinds=kinds.concat(g.k); });
    cand.sort(function(a,b){ return (kinds.indexOf(b.kind)>=0)-(kinds.indexOf(a.kind)>=0)||(used[a.id]||0)-(used[b.id]||0); });
    if(cand[0]&&(items.length||kinds.indexOf(cand[0].kind)>=0||!tg.length)) test={tk:cand[0].id,t:cand[0],min:Math.round((used[cand[0].id]||0)/60000)}; }
  var adv=null; try{ var p=ctx.pos; if(p&&o.depth>0){ var grp=null; items.concat(test?[test]:[]).some(function(x){ grp=kindGroupOf(x.t); return grp==='egi'||grp==='jig'||grp==='soft'; }); if(!grp&&tg.some(function(t){ return groupOf(t.latin,t.name)==='ceph'&&!/^(octopus|eledone)\b/i.test(String(t.latin||''))&&!/χταπ|octopus/i.test(String(t.name||'')); })) grp='egi'; /* 29/11: χταπόδι → όχι μέγεθος καλαμαριέρας */ adv=sizeAdvice(grp,o.depth,curNow(p)); } }catch(e){}
  return {items:items,practice:pr,ctx:ctx,targets:tg,test:test,conf:best?conf(best.q):'low',q:best?best.q:null,adv:adv}; }
/* ---------- εμφάνιση ---------- */
function sw(t){ var c=colOf(t), P=(B.lure&&B.lure.PAL)||[], p0=null, p1=null; P.forEach(function(p){ if(p[0]===c[0]) p0=p; if(p[0]===c[1]) p1=p; }); var col=function(p){ return p&&p[2].indexOf('gradient')<0?p[2]:'#ccc'; };
  return h('i',{class:'lsw',style:{background:p0?(p1?'linear-gradient(135deg,'+col(p0)+' 50%,'+col(p1)+' 50%)':col(p0)):'var(--surface-2)'},'aria-hidden':'true'}); }
function itemLine(a){ var t=a.t, c=colOf(t), parts=[kindName(t)]; if(c.length) parts.push(colName(c.slice(0,2))); var sz=sizeOf(t); if(sz) parts.push(sz); return parts.join(', '); }
function itemSub(a){ var o=a.o, s=[]; if(o.spd&&o.spd.length){ var x=o.spd.slice().sort(function(p,q){ return p-q; }); s.push(n1(x[Math.floor(x.length/2)])+' kn'); } var lk=Object.keys(o.lay||{}).sort(function(p,q){ return o.lay[q]-o.lay[p]; })[0]; if(lk) s.push(LAYN[lk]); return s.join(' · '); }
function ctxLine(ctx){ var s=[]; if(ctx.light) s.push(isNight(ctx.light)&&ctx.light!=='blight'?T('νύχτα','night'):T('μέρα','day')); if(ctx.light) s.push(BANDN[ctx.light]); if(ctx.clr) s.push(CLRN[ctx.clr]); return s.join(' · '); }
function cardBody(sg,onPick){ var box=h('div',{class:'lsug'});
  sg.items.forEach(function(a){ var cov=a.cover>1?T('Καλύπτει ','Covers ')+a.targets.map(function(x){ return x.name; }).join(' + ')+' · ':(a.targets[0]&&sg.targets.length>1?T('Για ','For ')+a.targets[0].name+' · ':'');
    box.append(h('div',{class:'lsi'},sw(a.t),h('div',{class:'lst'},h('b',{text:itemLine(a)}),itemSub(a)?h('small',{text:itemSub(a)}):null,h('small',{class:'lev'+(a.little?' little':''),text:cov+evid(a.o)+(a.little?T(' · λίγα δεδομένα',' · little data'):'')})),
      onPick?h('button',{type:'button',class:'btn sm lgo',text:T('Ξεκίνα με αυτό','Start with this'),onclick:function(){ onPick(a.tk,false); }}):null)); });
  if(!sg.items.length&&!sg.practice.length) box.append(h('p',{class:'sub',text:T('Δεν υπάρχουν ακόμα δικά σου δεδομένα με τεχνητά. Βάλε τεχνητά στην έξοδο και γράψε τι έβαζες: οι προτάσεις βγαίνουν από αυτά.','No lure data of your own yet. Pick lures when you start a trip and log what you used: suggestions come from that.')}));
  sg.practice.forEach(function(p){ box.append(h('div',{class:'lsi lpr'},h('i',{class:'lsw lprb','aria-hidden':'true',text:T('ΣΠ','CP')}),h('div',{class:'lst'},h('b',{text:T('Συνήθης πρακτική: ','Common practice: ')+p.t}),h('small',{class:'lev',text:T('Όχι από τα δικά σου δεδομένα · πηγή: ','Not from your own data · source: ')+p.src})))); });
  if(sg.test) box.append(h('div',{class:'lsi ltest'},sw(sg.test.t),h('div',{class:'lst'},h('b',{text:T('Δοκίμασε για να μάθουμε: ','Try it so we learn: ')+(B.lure?B.lure.label(sg.test.t):sg.test.t.name)}),h('small',{class:'lev',text:(sg.test.min?T('Το έχεις βάλει μόνο ','You have used it only ')+sg.test.min+T('′ σε τέτοιο φως.','′ in this light.'):T('Δεν το έχεις βάλει ακόμα σε τέτοιο φως.','You have not used it in this light yet.'))+T(' Δοκιμή, όχι πρόταση.',' A test, not a suggestion.')})),
    onPick?h('button',{type:'button',class:'btn sm lgo',text:T('Δοκιμή','Test'),onclick:function(){ onPick(sg.test.tk,true); }}):null));
  if(sg.adv) box.append(h('p',{class:'lsadv'},h('b',{text:sg.adv.t}),' · '+sg.adv.why+(sg.adv.sink?' · '+sg.adv.sink:'')+' ('+sg.adv.src+')'));
  return box; }
/* 1) φόρμα έναρξης εξόδου: «Τι να βάλεις σήμερα» με «Ξεκίνα με αυτό» */
B.lureSugBlock=function(lb){ if((B.prof&&B.prof())==='spear'||!lb) return null; var el=h('div',{class:'fld lsugb'}), tg=[], depth=null, bp=B.prof?B.prof():null; /* trip-type-form: ο τύπος της φόρμας, και στα ξαναζωγραφίσματα μετά */
  function draw(){ if(B.withProf&&bp) return B.withProf(bp,draw0); return draw0(); }
  function draw0(){ var mode=lb.mode?lb.mode():null, sg=suggest({targets:tg,ctx:ctxNow({mode:mode,boat:lb.light?!!lb.light():null}),box:lb.box?lb.box():null,allowed:lb.allowed?lb.allowed():null,depth:depth});
    el.replaceChildren(); if(!sg.items.length&&!sg.practice.length&&!sg.test){ el.hidden=true; return; } el.hidden=false;
    el.append(h('span',{},T('Τι να βάλεις σήμερα','What to use today'),h('em',{class:'tgn',text:ctxLine(sg.ctx)?' · '+ctxLine(sg.ctx):''})),cardBody(sg,function(id,test){ lb.first(id,test); B.toast((test?T('Δοκιμή: ','Test: '):T('Στο νερό: ','In the water: '))+(B.lure?B.lure.label(tk(id)):''),2500); draw(); }),
      h('small',{class:'sub',text:CONFN[sg.conf]+(sg.q&&sg.q.near?T(' · με λίγα δεδομένα μετράνε και κοντινές συνθήκες φωτός',' · with little data, nearby light counts too'):'')})); }
  if(!window.TACKLE_GUIDE&&B.loadScripts) B.loadScripts(['../tackle-guide.js']).then(draw).catch(function(){});
  try{ var p=B.lastPos?B.lastPos():null; if(p&&B.depthAt) B.depthAt(p.lat,p.lon).then(function(d){ if(d>0){ depth=d; draw(); } }).catch(function(){}); }catch(e){}
  draw(); return {el:el,refresh:function(t){ tg=(t||[]).slice(); draw(); },draw:draw}; };
/* 2) μικρή κάρτα στο Σήμερα (Πρόγνωση › Ημέρες, σημερινή μέρα) */
/* η ώρα που ψαρεύει συνήθως με τεχνητά (διάμεσος των τσιμπημάτων του): η κάρτα δείχνει τις συνθήκες εκείνης της ώρας σήμερα (π.χ. «απόψε» για καλαμάρι) */
function usualMs(){ var hs=[]; raw('bites').forEach(function(b){ if(passive(b)||b.prof==='spear'||!(b.lure&&b.lure.tk)) return; var m=B.biteMs?B.biteMs(b):null; if(m) hs.push(new Date(m).getHours()+new Date(m).getMinutes()/60); });
  if(hs.length<3) return null; hs.sort(function(a,b){ return a-b; }); var hr=hs[Math.floor(hs.length/2)], d=new Date(); d.setHours(Math.floor(hr),Math.round((hr%1)*60),0,0); if(d.getTime()<Date.now()-3600000) return null; return d.getTime(); }
function todayCtx(mode){ var um=usualMs(); return ctxNow({mode:mode,ms:um||Date.now()}); }
B.lureTodayCard=function(){ try{ if((B.prof&&B.prof())==='spear') return null; if(!myLures().length&&!collect().length) return null;
  var last=ls.get('alkyon-lure-last',{})||{}, cx=todayCtx(last.mode||null), sg=suggest({ctx:cx,allowTest:false}); if(!sg.items.length&&!sg.practice.length) return null;
  var ceph=sg.targets.some(function(t){ return groupOf(t.latin,t.name)==='ceph'; }), a=sg.items[0], night=cx.light&&isNight(cx.light)&&cx.ms>Date.now()+1800000;
  var c=h('button',{type:'button',class:'card lstoday'},h('small',{class:'lsl',text:(ceph?(night?T('Καλαμαριέρα απόψε','Squid jig tonight'):T('Καλαμαριέρα σήμερα','Squid jig today')):(night?T('Τεχνητό απόψε','Lure tonight'):T('Τεχνητό σήμερα','Lure today')))+(sg.targets[0]&&!ceph?' · '+sg.targets[0].name:'')}),
    a?h('b',{text:itemLine(a)}):h('b',{text:T('Συνήθης πρακτική','Common practice')}),h('small',{text:a?CONFN[a.little?'low':sg.conf]+' · '+evid(a.o):sg.practice[0].t}),h('i',{class:'stgo','aria-hidden':'true',text:'›'}));
  c.addEventListener('click',function(){ B.lureSugSheet(sg); }); return c; }catch(e){ return null; } };
/* 3) φύλλο λεπτομερειών */
B.lureSugSheet=function(sg){ sg=sg||suggest({}); var lt=sg.ctx.lt, body=h('div',{class:'bform lsugsh'});
  if(lt) body.append(h('div',{class:'lslight'},h('small',{class:'lsl',text:T('Φως στα ','Light at ')+Math.round(lt.z||10)+' m'}),h('b',{text:BANDN[lt.k]||''}),
    h('small',{text:[lt.sun!=null&&lt.sun>-6?T('ήλιος σε ύψος ','sun at ')+Math.round(lt.sun)+'°':(lt.moonAlt!=null&&lt.moonAlt>0?T('φεγγάρι ','moon ')+Math.round(lt.moonIll||0)+'% '+T('σε ύψος ','at ')+Math.round(lt.moonAlt)+'°':T('φεγγάρι κάτω από τον ορίζοντα','moon below the horizon')),sg.ctx.cloud!=null?T('σύννεφα ','cloud ')+Math.round(sg.ctx.cloud)+'%':null,sg.ctx.clr?CLRN[sg.ctx.clr]:null,k2b(sg.ctx)].filter(Boolean).join(' · ')})));
  body.append(h('small',{class:'lsl',text:T('Σε τέτοιες συνθήκες σου δούλεψαν','In conditions like these, what worked for you')}),cardBody(sg,null));
  if(sg.q&&sg.q.near) body.append(h('p',{class:'sub',text:T('Με λίγα δεδομένα, μετράνε και οι έξοδοι με κοντινό φως. Όσο γράφεις, μετράνε περισσότερο τα δικά σου.','With little data, trips with nearby light count too. The more you log, the more your own count.')}));
  /* design-pass-2 (Dinos 2/12/2026): με 0 τσιμπήματα σε αυτό το φως όχι «0 · 0 · 0,0», αλλά μία πρόταση */
  if(sg.q&&!sg.q.bites&&!sg.q.trips) body.append(h('p',{class:'sub',text:T('Σε αυτό το φως δεν έχεις ακόμα δικά σου ψάρια με τεχνητό. Η πρόταση είναι «Συνήθης πρακτική».','You have no catches of your own on a lure in this light yet. The suggestion is “Common practice”.')}));
  else if(sg.q) body.append(h('p',{class:'sub',text:sg.q.bites+T(' τσιμπήματα · ',' bites · ')+sg.q.trips+T(' έξοδοι · ',' trips · ')+n1(sg.q.hours)+T(' ώρες · ',' h · ')+CONFN[sg.conf]}));
  if(sg.targets.some(function(t){ return groupOf(t.latin,t.name)==='ceph'; })&&B.squidCalendar){ var sa=B.squidArrival&&B.squidArrival(); if(sa) body.append(h('p',{class:'lsadv',text:'🦑 '+B.squidArrivalText(sa)})); body.append(h('button',{type:'button',class:'btn full',text:'🦑 '+T('Ημερολόγιο μήνα για καλαμάρι','Monthly squid calendar'),onclick:function(){ sh.close(); B.squidCalendar(); }})); } /* Φάση 3α */
  body.append(h('p',{class:'foot',text:T('Μόνο από τα δικά σου δεδομένα, στη συσκευή σου. Δεν αλλάζει τον βαθμό. Η «Συνήθης πρακτική» δεν είναι δικό σου εύρημα.','Only from your own data, on your device. It does not change the score. «Common practice» is not a finding of yours.')}),
    h('button',{type:'button',class:'btn full',text:T('Τι μου δουλεύει','What works for me'),onclick:function(){ sh.close(); B.lureWorks(); }}));
  var sh=B.sheet({title:T('Τεχνητό: λεπτομέρειες','Lure: details'),body:body}); return sh; };
function k2b(ctx){ var s=ls.get('alkyon-safe',{})||{}; return s.active&&s.lure&&s.lure.light?T('με φως βάρκας','with a boat light'):null; }
/* 4) Ημερολόγιο › «Τι μου δουλεύει»: ανά είδος, τρόπο, μέρα/νύχτα */
var MODEN={shore:T('Στεριά','Shore'),drift:T('Κάθετο','Vertical'),troll:T('Συρτή','Trolling'),deep:T('Βαθιά','Deep')};
B.lureWorks=function(){ var rows=collect(), sp={}, modes={};
  rows.forEach(function(r){ if(r.mode) modes[r.mode]=1; Object.keys(r.sp).forEach(function(k){ var o=r.sp[k]; if(o.unk||!(o.fish+o.lost)) return; var a=sp[k]||(sp[k]={n:0,name:o.name,latin:o.latin}); a.n+=o.fish; }); });
  var spl=Object.keys(sp).sort(function(a,b){ return sp[b].n-sp[a].n; }).slice(0,8).map(function(k){ return sp[k]; });
  var st={sp:spl[0]||null,mode:Object.keys(modes)[0]||'',dn:''}, body=h('div',{class:'bform lworks'}), out=h('div');
  function draw(){ out.replaceChildren(); var ctx={mode:st.mode||null,light:st.dn==='night'?'dark':st.dn==='day'?'bright':null,dayNight:!!st.dn}, q=query(st.sp,ctx), L=levels(q);
    function sec(n,title,list,fmt){ var s=h('section',{class:'lwsec'},h('small',{class:'lsl',text:n+' · '+title})); if(!list.length) s.append(h('p',{class:'sub',text:T('Δεν υπάρχουν ακόμα δεδομένα.','No data yet.')}));
      list.slice(0,4).forEach(function(a){ s.append(h('div',{class:'lwr'},h('b',{text:a.k}),h('span',{text:fmt(a)}))); }); return s; }
    var rate=function(a){ return (a.rate!=null?n1(a.rate)+T(' ψάρια / ώρα · ',' fish / h · '):'')+(a.h>=0.25&&a.fish===0?'0'+T(' σε ',' in ')+n1(a.h)+T(' ώρες',' h'):Math.round(a.fish)+T(' ψάρια',' fish'))+(a.nTrips?' · '+a.nTrips+T(' έξ.',' tr.'):''); };
    out.append(sec('1',T('Τύπος τεχνητού','Lure type'),L.type,rate));
    var s2=sec('2',T('Μέγεθος, ταχύτητα, στρώμα','Size, speed, layer'),L.size,rate); if(L.spd) s2.append(h('div',{class:'lwr'},h('b',{text:n1(L.spd[0])+(L.spd[1]!==L.spd[0]?'–'+n1(L.spd[1]):'')+' kn'}),h('span',{text:T('από το GPS','from GPS')})));
    var lk=Object.keys(L.lay).sort(function(a,b){ return L.lay[b]-L.lay[a]; }); if(lk.length) s2.append(h('div',{class:'lwr'},h('b',{text:LAYN[lk[0]]}),h('span',{text:L.lay[lk[0]]+T(' τσιμπήματα',' bites')})));
    out.append(s2,sec('3',T('Χρώμα','Colour'),L.colour,rate),
      h('p',{class:'sub',text:CONFN[conf(q)]+' · '+q.bites+T(' τσιμπήματα σε ',' bites in ')+q.trips+T(' εξόδους',' trips')+(q.bites<MIN_BITES?T(' · λίγα δεδομένα για χρώμα',' · little data for colour'):'')}),
      h('p',{class:'foot',text:T('Σειρά σημασίας: πρώτα τύπος, μετά μέγεθος και ταχύτητα, τελευταίο το χρώμα. Με λίγα δεδομένα για το είδος, μετράει και η ομάδα του (π.χ. κεφαλόποδα) με 4 «εικονικές» ώρες, όπως στην προσωπική πρόγνωση. Οι τρόποι ψαρέματος δεν ανακατεύονται. Μόνο για σένα.','Order of importance: type first, then size and speed, colour last. With little data for the species, its group (e.g. cephalopods) counts too, with 4 “virtual” hours, as in the personal forecast. Fishing modes are never mixed. Only for you.')})); }
  if(spl.length>1) body.append(B.seg(spl.map(function(o,i){ return [String(i),o.name]; }),'0',function(v){ st.sp=spl[+v]; draw(); },T('Είδος','Species')));
  var ml=Object.keys(modes); if(ml.length>1) body.append(B.seg(ml.map(function(m){ return [m,MODEN[m]||m]; }),st.mode,function(v){ st.mode=v; draw(); },T('Τρόπος','Mode')));
  body.append(B.seg([['',T('Όλα','All')],['day',T('Μέρα','Day')],['night',T('Νύχτα','Night')]],'',function(v){ st.dn=v; draw(); },T('Φως','Light')),out); draw();
  if(B.lureWorksExtra){ var ex=B.lureWorksExtra(); if(ex) body.append(ex); } /* Φάση 3α: λείπει από το κουτί, μέγεθος ↔ ψάρι, πού χάνω τεχνητά, ημερολόγιο καλαμαριού */
  return B.sheet({title:T('Τι μου δουλεύει','What works for me'),body:body}); };
/* 5) ιστορικό ανά τεχνητό (Εξοπλισμός) */
B.lureHistory=function(t){ try{ if(!t||!t.id) return null; var rows=collect().filter(function(r){ return r.tk===t.id; }); if(!rows.length) return null;
  var a={ms:0,fish:0,lost:0,trips:{},spd:[],sp:{},light:{}}; rows.forEach(function(r){ a.ms+=r.ms; a.fish+=r.fish; a.lost+=r.lost; Object.keys(r.trips).forEach(function(k){ a.trips[k]=1; }); a.spd=a.spd.concat(r.spd); if(r.light&&(r.fish||r.ms)) a.light[r.light]=(a.light[r.light]||0)+r.fish;
    Object.keys(r.sp).forEach(function(k){ var o=r.sp[k]; if(o.unk) return; a.sp[o.name||k]=(a.sp[o.name||k]||0)+o.fish; }); });
  var hr=a.ms/3600000, sps=Object.keys(a.sp).sort(function(x,y){ return a.sp[y]-a.sp[x]; }).slice(0,3), lb=Object.keys(a.light).sort(function(x,y){ return a.light[y]-a.light[x]; })[0];
  a.spd.sort(function(x,y){ return x-y; });
  return h('div',{class:'card lhist'},h('small',{class:'lsl',text:T('Ιστορικό αυτού του τεχνητού','This lure’s history')}),
    h('p',null,h('b',{text:a.fish+T(' ψάρια',' fish')+(a.lost?' + '+a.lost+T(' χαμένα',' lost'):'')}),' · '+n1(hr)+T(' ώρες στο νερό',' h in the water')+' · '+Object.keys(a.trips).length+T(' έξοδοι',' trips')+(hr>=0.25?' · '+n1(a.fish/hr)+T(' ανά ώρα',' per hour'):'')),
    sps.length?h('small',{text:T('Είδη: ','Species: ')+sps.map(function(k){ return k+' '+a.sp[k]; }).join(', ')}):null,
    a.spd.length?h('small',{text:T('Ταχύτητα στα ψάρια: ','Speed at catches: ')+n1(a.spd[Math.floor(a.spd.length/2)])+' kn'}):null,
    lb&&a.light[lb]?h('small',{text:T('Περισσότερα ψάρια σε: ','Most fish in: ')+BANDN[lb]}):null); }catch(e){ return null; } };
/* ---------- ειδοποιήσεις στην έξοδο ---------- */
/* NOTIF-START */ /* (tools/notif_i18n.py διαβάζει μόνο ως το NOTIF-END) */
var NCFG='alkyon-lure-ntcfg', NST='alkyon-lure-nt';
function ncfg(){ return Object.assign({nobite:25,light:true},ls.get(NCFG,{})||{}); }
B.lureNtCfg=function(p){ if(p) ls.set(NCFG,Object.assign(ncfg(),p)); return ncfg(); };
function quietNow(ms){ var n=ls.get('alkyon-notify',{})||{}; if(n.quiet===false) return false; var hr=new Date(ms).getHours(); return hr>=23||hr<7; }
function notify(title,body,tag,ms){ if(B.inboxAdd) B.inboxAdd(title,body,'trip'); if(quietNow(ms||Date.now())) return; B.toast&&B.toast(body,6000);
  try{ if('Notification' in window&&Notification.permission==='granted'&&navigator.serviceWorker){ navigator.serviceWorker.getRegistration(new URL('../',location.href).href).then(function(r){ if(r) r.showNotification(title,{body:body,tag:tag,icon:'../icon-192.png'}); }).catch(function(){}); } }catch(e){} }
var BRIGHT=['pink','orange','chart','yellow','white','glow','gold','holo','silver'], DARK=['black','purple','brown','red','blue','green','natural','clear','marble'];
function tone(t){ var c=colOf(t)[0]; return c?(BRIGHT.indexOf(c)>=0?'b':'d'):null; }
/* «N′ χωρίς τσίμπημα»: πρόταση σε αντίθεση, από το κουτί της βραδιάς, όσα δεν μπήκαν ακόμα απόψε, με σειρά από τον δικό του πίνακα */
function contrast(s,ctx){ var L=s.lure, cur=B.lure.active(s), now=cur[1]||cur[Object.keys(cur)[0]], ct=now&&tk(now.tk), tn=ct?tone(ct):null, tried={};
  (L.seg||[]).forEach(function(x){ tried[x.tk]=1; }); var q=query(null,ctx), rate={}; q.list.forEach(function(o){ rate[o.tk]=o.rate||0; });
  var c=(L.box||[]).map(tk).filter(function(x){ return x&&(!ct||x.id!==ct.id)&&(!tn||tone(x)!==tn); }); c.sort(function(a,b){ return (tried[a.id]?1:0)-(tried[b.id]?1:0)||(rate[b.id]||0)-(rate[a.id]||0); });
  return {cur:ct,next:c[0]||null}; }
function lastBiteMs(s){ var m=0; raw('bites').forEach(function(b){ if(b.trip!==s.id) return; var x=B.biteMs?B.biteMs(b):0; if(x>m) m=x; }); return m; }
B.lureTick=function(nowMs){ try{ var s=ls.get('alkyon-safe',{})||{}; if(!s.active||!s.lure||!(s.lure.box||[]).length||(B.prof&&B.prof()==='spear')) return null; var now=nowMs||Date.now(), cfg=ncfg(), st=ls.get(NST,{})||{}, out=null;
  if(st.id!==s.id) st={id:s.id,band:null,nb:0,moon:null};
  var ctx=ctxNow({ms:now});
  /* αλλαγή φωτός: άλλη ζώνη φωτός στο βάθος (φεγγάρι ανεβαίνει/δύει, συννεφιά, σούρουπο/χάραμα) */
  if(cfg.light&&ctx.light){ if(st.band&&st.band!==ctx.light){ var why=lightWhy(st,ctx), sg=suggest({ctx:ctx,targets:s.targets||null,allowTest:false}), a=sg.items[0];
      var msg=why+' '+(a?T('Σε τέτοιο φως σου δούλεψε: ','In this light, what worked for you: ')+itemLine(a)+' ('+evid(a.o)+(a.little?T(', λίγα δεδομένα',', little data'):'')+').':(sg.practice[0]?T('Συνήθης πρακτική: ','Common practice: ')+sg.practice[0].t:T('Δεν έχεις ακόμα δικά σου δεδομένα για αυτό το φως.','You have no data of your own for this light yet.')));
      notify('Alkyon: '+T('άλλαξε το φως','the light changed'),msg,'alk-lure-light',now); out={kind:'light',msg:msg}; }
    st.band=ctx.light; st.moon=ctx.lt?ctx.lt.moonAlt:null; st.cloud=ctx.cloud; }
  /* χωρίς τσίμπημα για N λεπτά (μία φορά ανά διάστημα) */
  if(!out&&cfg.nobite>0){ var cur=B.lure.active(s), last=Math.max(s.start||0,lastBiteMs(s)); Object.keys(cur).forEach(function(r){ if(cur[r].t>last) last=cur[r].t; });
    var gap=cfg.nobite*60000; if(now-last>=gap&&now-(st.nb||0)>=gap){ var c=contrast(s,ctx); if(c.next){ var mins=Math.round((now-last)/60000);
      var msg2=(c.cur?colName(colOf(c.cur).slice(0,1))||c.cur.name:'')+(c.cur?', ':'')+mins+T('′ χωρίς τσίμπημα. Δοκίμασε κάτι σε αντίθεση: ','′ without a bite. Try something in contrast: ')+(B.lure?B.lure.label(c.next):c.next.name)+'.';
      notify('Alkyon: '+T('τεχνητό','lure'),msg2,'alk-lure-nobite',now); st.nb=now; out={kind:'nobite',msg:msg2,next:c.next.id}; } else st.nb=now; } }
  ls.set(NST,st); return out; }catch(e){ return null; } };
function lightWhy(st,ctx){ var lt=ctx.lt||{}; if(st.moon!=null&&lt.moonAlt!=null){ if(st.moon<=0&&lt.moonAlt>0) return T('Το φεγγάρι ανέβηκε.','The moon is up.'); if(st.moon>0&&lt.moonAlt<=0) return T('Το φεγγάρι έδυσε.','The moon has set.'); }
  if(st.cloud!=null&&ctx.cloud!=null&&ctx.cloud-st.cloud>=40) return T('Έκλεισε ο ουρανός.','Cloud closed in.'); if(lt.sun!=null&&lt.sun<=-6&&!isNight(st.band)) return T('Νύχτωσε.','It is dark now.'); if(lt.sun!=null&&lt.sun>-6&&isNight(st.band)) return T('Ξημερώνει.','Dawn is coming.');
  return T('Το φως στο βάθος άλλαξε: ','The light at depth changed: ')+BANDN[ctx.light]+'.'; }
/* NOTIF-END */
setInterval(function(){ B.lureTick(); },60000);
/* ---------- current-lures (1.14.174, Dinos 21:36 #8 + 21:51 «όλα»): δυνατό ρεύμα → πιο βαριά τεχνητά ----------
   (1) ζωντανή ένδειξη στην οθόνη εξόδου όταν το ρεύμα είναι ≥ 0,6 kn ή η βάρκα παρασύρεται ≥ 1,2 kn (GPS, χωρίς μηχανή)
   (2) πρακτική ανά είδος: jig, καλαμαριέρα, jighead/σιλικόνη, βαρίδι βυθού, βυθιζόμενο minnow
   (3) drift sock ή άγκυρα όταν η βάρκα παρασύρεται γρήγορα   (4) «Πότε κόβει το ρεύμα» από την πρόγνωση ρεύματος (επόμενη ώρα < 0,3 kn)
   Συνήθης πρακτική, όχι κανόνας· ο Δείκτης/AlkyonScore δεν αλλάζει. Ρεύμα: μοντέλο (Open-Meteo Marine), μία μικρή κλήση την ώρα μόνο σε έξοδο. */
var CURK='alkyon-v4-curfc', curMem={};
function curFc(p){ var key=(+p.lat).toFixed(2)+','+(+p.lon).toFixed(2), c=ls.get(CURK,null);
  if(c&&c.k===key&&Date.now()-c.t<3600000&&Array.isArray(c.v)) return Promise.resolve(c.v);
  if(curMem[key]) return curMem[key];
  var u='https://marine-api.open-meteo.com/v1/marine?latitude='+(+p.lat).toFixed(3)+'&longitude='+(+p.lon).toFixed(3)+'&hourly=ocean_current_velocity,ocean_current_direction&past_hours=1&forecast_hours=12&timezone=UTC&cell_selection=sea';
  return curMem[key]=fetch(u).then(function(r){ return r.ok?r.json():null; }).then(function(j){ var H=j&&j.hourly||{}, out=[]; (H.time||[]).forEach(function(t,i){ var v=H.ocean_current_velocity&&H.ocean_current_velocity[i]; if(typeof v==='number') out.push({t:Date.parse(t+'Z'),kn:Math.round(v/1.852*100)/100,d:H.ocean_current_direction?H.ocean_current_direction[i]:null}); });
    ls.set(CURK,{k:key,t:Date.now(),v:out}); delete curMem[key]; return out; }).catch(function(){ delete curMem[key]; return c&&c.v||[]; }); }
function slackOf(v,now){ now=now||Date.now(); var cur=null; v.forEach(function(q){ if(q.t<=now) cur=q; }); var nx=v.filter(function(q){ return q.t>now&&q.kn<0.3; })[0]; return {cur:cur,slack:cur&&cur.kn<0.3?{t:now,now:true}:nx?{t:nx.t}:null}; }
/* o = {cur kn, drift kn (βάρκα χωρίς μηχανή), depth m, prof, slack {t,now}} → {strong, head, lines[]} */
function curTips(o){ o=o||{}; var cur=o.cur, dr=o.drift, d=o.depth>0?o.depth:null, L=[];
  var strong=(cur!=null&&cur>=0.6)||(dr!=null&&dr>=1.2), med=!strong&&cur!=null&&cur>=0.3; if(!strong&&!med) return {strong:false,med:false,head:'',lines:[]};
  var f=strong?2:1.5, why=(cur!=null?T('ρεύμα ','current ')+n1(cur)+' kn':'')+(dr!=null&&dr>=0.5?(cur!=null?' · ':'')+T('η βάρκα παρασύρεται ','boat drifting ')+n1(dr)+' kn':'');
  L.push(['jig',T('Jig: ','Jig: ')+(d?'~'+Math.max(10,Math.round(d*f/10)*10)+' g ('+f+T(' g ανά μέτρο βάθους',' g per metre of depth')+')':(strong?T('περίπου διπλάσιο βάρος από ό,τι σε ήρεμο νερό','about double the weight you use in calm water'):T('μισό ακόμα βάρος','half as much again')))]);
  L.push(['egi',T('Καλαμαριέρα: ','Squid jig: ')+(strong?T('ένα νούμερο πιο βαριά (π.χ. #3.5 αντί #3.0) ή με βαρίδι (sutte)','one size heavier (e.g. #3.5 instead of #3.0) or with a sinker (sutte)'):T('+0,5 στο νούμερο ή deep/rapid έκδοση','+0.5 in size or a deep/rapid version'))]);
  L.push(['soft',T('Σιλικόνη / jighead: ','Soft plastic / jighead: ')+(d?'~'+Math.max(7,Math.round(d*(strong?1.5:1)))+' g':(strong?T('διπλάσιο κεφάλι','double the head weight'):T('ένα μέγεθος βαρύτερο κεφάλι','one size heavier head')))]);
  L.push(['bottom',T('Βυθού: ','Bottom rig: ')+(strong?T('διπλάσιο βαρίδι, κοντύτερο παράμαλλο','double the sinker, shorter leader'):T('λίγο βαρύτερο βαρίδι','a slightly heavier sinker'))]);
  L.push(['plug',T('Minnow: ','Minnow: ')+T('βυθιζόμενο (sinking) ή heavy, ρίξε κόντρα στο ρεύμα και μάζευε πιο αργά','sinking or heavy; cast up-current and retrieve slower')]);
  if(dr!=null&&dr>=1.2&&o.prof!=='lake') L.push(['drift',T('Η βάρκα παρασύρεται γρήγορα: drift sock (θαλάσσια άγκυρα) για κάθετο/slow, ή άγκυρα για βυθού.','The boat drifts fast: a drift sock for vertical/slow jigging, or anchor for bottom fishing.')]);
  if(o.slack) L.push(['slack',o.slack.now?T('Τώρα το ρεύμα είναι χαμηλό (< 0,3 kn): καλή ώρα για ελαφριά τεχνητά.','The current is low now (< 0.3 kn): a good time for light lures.'):T('Το ρεύμα πέφτει κάτω από 0,3 kn γύρω στις ','The current drops below 0.3 kn around ')+B.pad(new Date(o.slack.t).getHours())+':00'+T(' (πρόγνωση).',' (forecast).')]);
  return {strong:strong,med:med,head:(strong?T('Δυνατό ρεύμα: πιο βαριά τεχνητά','Strong current: heavier lures'):T('Ρεύμα: λίγο πιο βαριά τεχνητά','Current: slightly heavier lures'))+(why?' · '+why:''),lines:L,src:T('Συνήθης πρακτική. Ρεύμα από μοντέλο, όχι μέτρηση στο σημείο.','Common practice. Current from a model, not measured on the spot.')}; }
/* ζωντανά στην έξοδο: ρεύμα (πρόγνωση/clarity), drift από το GPS όταν η βάρκα πάει αργά (< 3 kn), βάθος από τον «Βυθό μου»/βυθόμετρο */
function curLive(){ var p=null; try{ p=B.lastPos(); }catch(e){} if(!p||typeof p.lat!=='number'||(B.prof&&B.prof()==='lake')) return Promise.resolve(null);
  var dr=null; try{ var fx=B.trip&&B.trip.fix&&B.trip.fix(); if(fx&&fx.spd!=null&&fx.spd>=0&&Date.now()-(fx.t||0)<60000){ var kn=fx.spd*1.94384; if(kn<3) dr=Math.round(kn*10)/10; } }catch(e){}
  var dep=null; try{ var SN=B.sounder; if(SN&&SN.nearSync){ var dv=SN.nearSync(p.lat,p.lon,60); if(typeof dv==='number'&&dv>0) dep=dv; } }catch(e){}
  return curFc(p).then(function(v){ var sl=slackOf(v||[]), cur=sl.cur?sl.cur.kn:curNow(p); return curTips({cur:cur,drift:(B.prof&&B.prof()==='boat')?dr:null,depth:dep,prof:B.prof?B.prof():'boat',slack:sl.slack}); }); }
B.curTips=curTips; B.curLive=curLive; B.curSlack=slackOf;
B.curSheet=function(r){ if(!r||!r.lines||!r.lines.length) return; var body=h('div',{class:'bform curadv'});
  r.lines.forEach(function(x){ body.append(h('p',{class:'cal cal-'+x[0],text:x[1]})); }); body.append(h('p',{class:'foot',text:r.src}));
  B.sheet({title:r.head.split(' · ')[0],body:body}); };
B.lureSug={collect:collect,query:query,levels:levels,suggest:suggest,practice:practice,sizeAdvice:sizeAdvice,groupOf:groupOf,lightAt:lightAt,clrOf:clrOf,ctxNow:ctxNow,todayCtx:todayCtx,K:K,MIN_BITES:MIN_BITES,reset:function(){ memo=null; memoKey=''; }};
})();

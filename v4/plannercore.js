/* m-planner-core (31/12/2026): ο υπολογισμός του Trip Planner, ΧΩΡΙΣ οθόνη. Δεν το φορτώνει κανένα αρχείο ακόμη: η οθόνη έρχεται μετά το νέο στυλ.
   Καθαρές συναρτήσεις: ούτε DOM, ούτε δίκτυο, ούτε Date.now(), ούτε ειδοποιήσεις. Ό,τι χρειάζεται μπαίνει ως όρισμα.
   Η κρίση ορίων και καταιγίδας ΔΕΝ ξαναγράφεται εδώ: δίνεται στο make() από τα waveat.js / trip.js / extras.js (limMiss, limNear, nearWv, stormScan, stormNear, nightLims).
   Κανόνας παντού: άγνωστο = null, ποτέ 0· ό,τι λείπει ή δεν δόθηκε σωστά κλείνει σε 'unknown', ποτέ σε 'within'. Όλες οι ώρες είναι ms UTC, οι διάρκειες λεπτά.
   Πρώτη μορφή: μόνο θάλασσα. Λίμνη και ποτάμι έχουν άλλα όρια (freshlim.js) και εδώ μένουν 'unknown'. */
(function(root){
'use strict';
/* MARGIN, STEP, CELL: ΠΡΟΣΩΡΙΝΕΣ εκτιμήσεις, όχι μετρημένα όρια ούτε εγγύηση. Πόσο εκτεθειμένη είναι η ακτή ανάμεσα στα δείγματα δεν το ξέρουμε (guess.exposure). */
var M=60000, H=3600000, AFTER=15*M /* όπως η Έναρξη: επιστροφή + 15′ */, FRESH=3*H, MARGIN=0.2 /* πρόταση: +20 % όταν δεν δόθηκε χειρότερος χρόνος */, STEP=5 /* κάθε σημείο της γραμμής ως 5 km από δείγμα καιρού, και ο στόχος ως 5 km από εκεί που ζητήθηκε η πρόγνωση */, CELL=15 /* κελί του μοντέλου ως 15 km από τον στόχο */, NEARKM=0.3 /* άκρα της γραμμής */, SAME=0.02 /* ίδιο σημείο: 20 m */;
function ok(v){ return typeof v==='number'&&isFinite(v); }
function dur(v){ return ok(v)&&v>=0?v:null; }
function copy(o){ return o===undefined?undefined:JSON.parse(JSON.stringify(o)); }
function str(v,n){ return typeof v==='string'?v.slice(0,n||60):''; }
function km(a,b){ var r=Math.PI/180, x=Math.pow(Math.sin((b.lat-a.lat)*r/2),2)+Math.cos(a.lat*r)*Math.cos(b.lat*r)*Math.pow(Math.sin((b.lon-a.lon)*r/2),2); return 12742*Math.asin(Math.min(1,Math.sqrt(x))); }
function pos(p){ return p&&ok(p.lat)&&ok(p.lon)&&Math.abs(p.lat)<=90&&Math.abs(p.lon)<=180?{lat:p.lat,lon:p.lon}:null; }

/* ---------- ώρα τόπου → ms. zone(ms) = διαφορά από UTC σε λεπτά. Αλλαγή ώρας: ώρα που δεν υπάρχει ή υπάρχει δύο φορές το λέει, δεν διαλέγει σιωπηλά ---------- */
function clock(date,hm,zone){ var a=/^(\d{4})-(\d\d)-(\d\d)$/.exec(date||''), b=/^(\d\d):(\d\d)$/.exec(hm||''); if(!a||!b||+b[1]>23||+b[2]>59) return null;
  var w=Date.UTC(+a[1],+a[2]-1,+a[3],+b[1],+b[2]); if(new Date(w).toISOString().slice(0,10)!==date) return null;
  var c=[zone(w-24*H),zone(w+24*H)], r=[]; if(!c.every(function(z){ return ok(z)&&Math.abs(z)<=14*60; })) return null; /* άγνωστη ζώνη δεν γίνεται UTC */ c.forEach(function(z){ var t=w-z*M; if(zone(t)===z&&r.indexOf(t)<0) r.push(t); }); r.sort(function(x,y){ return x-y; });
  if(!r.length) return {ms:w-c[0]*M,kind:'skipped'}; return {ms:r[0],kind:r.length>1?'twice':'ok'}; }

/* ---------- δρόμος ---------- */
/* ο συνηθισμένος χρόνος του χρήστη κερδίζει την εκτίμηση· εκτίμηση για αυτοκίνητο δεν είναι χρόνος με τρέιλερ, και το γράφει */
function driveOf(usual,est,trailer){ var u=dur(usual), e=est?dur(est.min):null; if(u!=null) return {min:u,src:'user'}; if(e!=null) return {min:e,src:'est',carOnly:!!(trailer&&!est.trailer)}; return {min:null,src:null}; }
/* τι φεύγει προς πάροχο διαδρομών: ποτέ το ακριβές Σπίτι, μόνο το κέντρο τετραγώνου ~5 km, και μόνο με ρητή συγκατάθεση */
function coarse(home,consent){ var p=pos(home); if(!p||consent!==true) return null; var g=function(v){ return Math.round((Math.floor(v/0.05)*0.05+0.025)*1000)/1000; }; return {lat:g(p.lat),lon:g(p.lon),approx:true}; }

/* ---------- σκέλος θάλασσας ---------- */
/* km/ταχύτητα δίνουν χρόνο ΜΟΝΟ από διαδρομή που υπολογίστηκε. Ευθεία = απόσταση, ποτέ χρόνος (μπορεί να περνά από στεριά) */
function seaTime(o){ o=o||{}; if(dur(o.user)!=null) return {min:o.user,hi:dur(o.userHi),src:'user'}; if(o.kind!=='route') return {min:null,hi:null,src:null,why:o.kind==='straight'?'straight':'noroute'};
  if(!(ok(o.nm)&&o.nm>=0)||!(ok(o.kn)&&o.kn>0)) return {min:null,hi:null,src:null,why:'data'}; return {min:Math.ceil(o.nm/o.kn*60),hi:null,src:'route'}; }
function hiOf(s){ if(s.min==null) return null; if(dur(s.hi)!=null&&s.hi>=s.min) return s.hi; return (s.k==='sea'&&s.min>0)||(s.k==='drive'&&s.est)?Math.ceil(s.min*(1+MARGIN)):s.min; }

/* ---------- χρονολόγιο ----------
   plan = {id, port:{id,lat,lon,name}, back:{min,hi,nav,port?} (port μόνο αν γυρίζει σε άλλο λιμάνι), start:{k}, boat:{at,tow}, out:[σκέλη δρόμου], prep, stages:[{id,spot,tech,way,gear,sea:{min,hi,nav},stay}], land, home:[σκέλη δρόμου], anchor:{k:'arrive'|'exit'|'return',ms,stage?}, remind}
   start.k: 'home' | 'town' | 'parking' | 'marina' | 'port' | 'boat'. 'boat' = είμαι ήδη στη βάρκα (το ίδιο 'marina' με βάρκα σε μαρίνα). Χωρίς start δεν ξέρουμε από πού ξεκινά: καμία ώρα δρόμου ή αναχώρησης. ΠΟΤΕ συντεταγμένες μέσα στο start.
   boat.at: 'trailer' (μαζί μου) | 'parking' (αλλού, σε τρέιλερ) | 'marina' (στο νερό). boat.tow 'other' = τη φέρνει άλλος.
   σκέλος δρόμου = {k:'drive',min,hi,trailer,carOnly,est} ή {k:'stop',what:'fuel'|'kiosk'|'bait'|'hitch'|…,min}. way: 'still' | 'drift' | 'troll'. area = [{lat,lon},…] η γραμμή όπου κινείται η βάρκα στη συρτή ή στο ντριφτ (προαιρετικό). nav = {k:'route',pts:[{lat,lon},…],hazards} = η γραμμή που υπολόγισε η διαδρομή, από την αρχή ως το τέλος του σκέλους. */
var STARTS=['home','town','parking','marina','port','boat'], BOATS=['trailer','parking','marina'];
function arr(a){ return Array.isArray(a)?a:[]; }
function atBoat(p){ var s=p.start&&p.start.k; return s==='boat'||(s==='marina'&&!!p.boat&&p.boat.at==='marina'); }
function drives(a){ return arr(a).filter(function(x){ return x&&x.k==='drive'; }); }
/* γραμμή συρτής: μόνο αν ξεκινά από το ίδιο το σημείο. Το επόμενο σκέλος αρχίζει εκεί που τελειώνει */
function areaOf(x){ if(x.way!=='troll'&&x.way!=='drift') return null; /* ίχνος που έμεινε από παλιά συρτή δεν μετακινεί στατικό ψάρεμα */ var L=line({k:'route',pts:x.area}), q=pos(x.spot); return L&&q&&km(L[0],q)<=NEARKM?L:null; }
function endPos(x){ var L=areaOf(x); return L?L[L.length-1]:pos(x.spot); }
function prevPos(p,i){ return i?endPos(p.stages[i-1]):pos(p.port); }
function check(p){ var e=[]; if(!p||typeof p!=='object') return ['plan']; var A=p.anchor, S=arr(p.stages), b=p.boat&&p.boat.at, s=p.start&&p.start.k, own=!(p.boat&&p.boat.tow==='other'), out=drives(p.out), hm=drives(p.home), ids={}, tr=function(x){ return !!x.trailer; };
  if(!S.length) e.push('stages'); S.forEach(function(x,i){ if(!x||!pos(x.spot)){ e.push('spot:'+i); return; } if(!x.id||typeof x.id!=='string'||x.id.length>60||Object.prototype.hasOwnProperty.call(ids,x.id)) e.push('stageid'); ids[x.id]=1; }); if(e.length) return e;
  if(!A||!ok(A.ms)||['arrive','exit','return'].indexOf(A.k)<0||(A.stage!=null&&(A.k!=='arrive'||!Object.prototype.hasOwnProperty.call(ids,A.stage)))) e.push('anchor');
  if(p.port&&!pos(p.port)) e.push('port'); if(p.back&&p.back.port&&!pos(p.back.port)) e.push('backport');
  S.forEach(function(x,i){ var q=prevPos(p,i); if(x.sea&&x.sea.min===0&&!(q&&km(q,pos(x.spot))<=SAME)) e.push('zerosea:'+i); }); if(p.back&&p.back.min===0){ var z=pos(p.back.port)||pos(p.port); if(!(z&&km(z,endPos(S[S.length-1]))<=SAME)) e.push('zerosea:back'); }
  [p.out,p.home].forEach(function(l){ if(l!=null&&(!Array.isArray(l)||l.some(function(x){ return !x||(x.k!=='drive'&&x.k!=='stop'); }))) e.push('road'); });
  if(s==null) return e; if(STARTS.indexOf(s)<0) e.push('start'); if(BOATS.indexOf(b)<0&&s!=='boat'){ e.push('boat'); return e; }
  if(atBoat(p)&&out.length) e.push('drive-atboat'); if(b==='marina'&&(out.some(tr)||hm.some(tr))) e.push('trailer-marina');
  for(var i=1;i<out.length;i++) if(tr(out[i-1])&&!tr(out[i])){ e.push('trailer-order'); break; } for(i=1;i<hm.length;i++) if(!tr(hm[i-1])&&tr(hm[i])){ e.push('trailer-order'); break; }
  if(own&&b!=='marina'&&b){ if(!atBoat(p)&&out.length){ if(!tr(out[out.length-1])) e.push('trailer-missing'); if(b==='parking'&&s!=='parking'&&tr(out[0])) e.push('to-boat-missing'); if(b==='trailer'&&!out.every(tr)) e.push('trailer-missing'); } if(hm.length&&!tr(hm[0])) e.push('trailer-back'); }
  return e; }
function legs(list,key){ return arr(list).map(function(x,i){ return {id:key+i,k:x.k,what:x.what,min:dur(x.min),hi:dur(x.hi),trailer:!!x.trailer,carOnly:!!x.carOnly,est:!!x.est}; }); }
function road(p,key){ var L=legs(p[key],key), need=key==='home'||!atBoat(p); if(!p.start||!p.start.k||(need&&!drives(p[key]).length)) return [{id:key,k:'drive',min:null}].concat(key==='out'&&p.start&&p.start.k?L:[]);
  /* ζεύξιμο που δεν δηλώθηκε = άγνωστο, όχι 0 */ if(key==='out'&&!atBoat(p)&&p.boat.at==='parking'&&p.boat.tow!=='other'&&!L.some(function(x){ return x.what==='hitch'; })) L.splice(Math.max(0,L.map(function(x){ return x.trailer; }).indexOf(true)),0,{id:'hitch?',k:'stop',what:'hitch',min:null}); return L; }
function line(n){ return n&&n.k==='route'&&Array.isArray(n.pts)&&n.pts.length>1&&n.pts.length<=2000&&n.pts.every(pos)?n.pts.map(pos):null; }
function navOf(n,a,b){ var L=line(n); return L&&a&&b&&km(L[0],a)<=NEARKM&&km(L[L.length-1],b)<=NEARKM?L:null; }
function timeline(p){ var err=check(p); if(err.length) return {ok:false,err:err};
  var S=road(p,'out'), at0=atBoat(p), idx={}, n, i, bp=p.back||{}, last=p.stages[p.stages.length-1]; S.push({id:'prep',k:'prep',min:dur(p.prep)}); var exit=S.length;
  function sea(id,q,a,b){ var same=!!(a&&b&&q.min===0&&km(a,b)<=SAME); return {id:id,k:'sea',min:dur(q.min),hi:dur(q.hi),a:a,b:b,same:same,nav:navOf(q.nav,a,b),haz:!!(q.nav&&q.nav.hazards==='checked')}; }
  p.stages.forEach(function(x,j){ S.push(sea('sea:'+x.id,x.sea||{},prevPos(p,j),pos(x.spot))); idx[x.id]=S.length; S.push({id:'stay:'+x.id,k:'stay',min:dur(x.stay),stage:x.id,way:x.way||null,p:pos(x.spot),area:areaOf(x)}); });
  S.push(sea('back',bp,endPos(last),pos(bp.port)||pos(p.port))); var ret=S.length; S.push({id:'land',k:'land',min:dur(p.land)}); var landed=S.length; S=S.concat(road(p,'home')); n=S.length;
  var ai=p.anchor.k==='exit'?exit:p.anchor.k==='return'?ret:idx[p.anchor.stage||p.stages[0].id], t=[], lo=[], hi=[], fw=[];
  for(i=0;i<=n;i++) t[i]=lo[i]=hi[i]=fw[i]=null; t[ai]=lo[ai]=hi[ai]=p.anchor.ms;
  /* άγνωστη διάρκεια κόβει την αλυσίδα: ό,τι είναι πέρα από αυτήν μένει null */
  for(i=ai;i<n&&S[i].min!=null;i++){ t[i+1]=t[i]+S[i].min*M; lo[i+1]=lo[i]+S[i].min*M; hi[i+1]=hi[i]+hiOf(S[i])*M; }
  for(i=ai-1;i>=0&&S[i].min!=null;i--){ t[i]=t[i+1]-S[i].min*M; hi[i]=hi[i+1]-S[i].min*M; lo[i]=lo[i+1]-hiOf(S[i])*M; }
  /* ο ψαράς φεύγει την ώρα που του δείχνουμε και αργεί παντού, και στον δρόμο: και αυτή η εκδοχή μπαίνει στο διάστημα που κρίνεται */
  var i0=t[0]!=null?0:exit, exitBy=lo[exit], leaveBy=lo[0]; fw[i0]=t[i0]; if(t[i0]!=null) for(i=i0;i<n&&S[i].min!=null;i++) fw[i+1]=fw[i]+hiOf(S[i])*M; for(i=0;i<=n;i++) if(fw[i]!=null&&(hi[i]==null||fw[i]>hi[i])) hi[i]=fw[i];
  /* ο καθρέφτης: φεύγει με το «το αργότερο» και το ταξίδι πάει κανονικά, άρα φτάνει παντού νωρίτερα */
  var ea=lo[i0]; if(ea!=null) for(i=i0;i<n&&S[i].min!=null;i++){ ea+=S[i].min*M; if(lo[i+1]==null||ea<lo[i+1]) lo[i+1]=ea; }
  S.forEach(function(x,j){ x.from=t[j]; x.to=t[j+1]; x.lo=lo[j]; x.hiTo=hi[j+1]; });
  var most=0; for(i=exit;i<ret;i++) most=most==null||S[i].min==null?null:most+hiOf(S[i]); /* λεπτά από την έξοδο ως την επιστροφή, με τον χειρότερο χρόνο */
  var leave=at0||!p.start||!p.start.k?null:t[0], rm=dur(p.remind), R={at:null,why:null}; if(rm==null) R.why='off'; else if(leave==null) R.why=at0?'atboat':'noleave'; else R={at:leave-rm*M,why:null};
  return {ok:true,segs:S,begin:t[0],leave:leave,leaveBy:leave==null?null:leaveBy /* με τον χειρότερο χρόνο */,atPort:t[exit-1],exit:t[exit],exitBy:exitBy,exitLo:lo[exit],exitHi:hi[exit],arrive:t[exit+1],ret:t[ret],retLo:lo[ret],retBy:hi[ret],seaMax:most,landed:t[landed],landedBy:hi[landed],end:t[n],remind:R,portPos:pos(p.port),retPos:pos(bp.port)||pos(p.port),guess:S.some(function(x){ return x.min!=null&&x.min>0&&(dur(x.hi)==null||x.hi<x.min)&&hiOf(x)>x.min; }),key:JSON.stringify([p.anchor.ms,p.anchor.k,S.map(function(x){ return [x.id,x.from,x.lo,x.hiTo,x.p||null,x.a||null,x.b||null,x.area||null,x.nav||null,x.way||null]; })]),otherRet:!!pos(bp.port),carOnly:S.some(function(x){ return x.carOnly; })}; }

/* ---------- κρίση θάλασσας ----------
   Τρεις καταστάσεις: 'within' | 'over' | 'unknown'. Το «κοντά στο όριο» είναι σημείωμα (near) πάνω στο 'within'. */
function rank(r){ return r&&r.st==='over'?3:r&&r.st==='within'?(r.near?1:0):2; } /* ό,τι δεν είναι ρητά 'within' δεν είναι ποτέ καλό */
function make(D){ ['limMiss','limNear','nearWv','stormScan','stormNear','nightLims'].forEach(function(k){ if(typeof (D||{})[k]!=='function') throw new Error('planner: λείπει '+k); });
  function msOf(q){ return q.ms; }
  function pv(v){ return ok(v)&&v>=0?v:null; } /* −999 = λείπει */
  function clean(ser){ return arr(ser&&ser.hours).filter(function(q){ return q&&ok(q.ms); }).map(function(q){ return {ms:q.ms,wind:pv(q.wind),gust:pv(q.gust),wave:pv(q.wave),waveOff:pv(q.waveOff),code:pv(q.code)}; }).sort(function(a,b){ return a.ms-b.ms; }); }
  function floor(a,t){ return t-((t-a[0].ms)%H+H)%H; }
  function limsOk(L){ return !!L&&ok(L.wind)&&L.wind>0&&ok(L.gust)&&L.gust>0&&ok(L.wave)&&L.wave>0; }
  function cfgOk(c){ return !!c&&ok(c.now)&&typeof c.boat==='boolean'&&c.lake!==true&&(!c.nightStrict||typeof c.night==='function'); }
  function wv(q,c){ return D.nearWv(q.wave,q.waveOff,c.boat); }
  function limAt(q,c){ return c.nightStrict&&!(c.night(q.ms)===false&&c.night(q.ms+H-1)===false)/* άγνωστο αν είναι νύχτα → τα αυστηρότερα */?D.nightLims(c.lims):c.lims; }
  function no(why,from,to){ return {st:'unknown',near:null,why:[why],over:null,worst:{},storm:null,from:from,to:to}; }
  /* ένα σημείο, ένα διάστημα. ser = {hours:[{ms,wind,gust,wave,waveOff,code}], at: η ΠΑΛΙΟΤΕΡΗ από τις λήψεις ανέμου και κύματος} · c = {now, lims, boat, nightStrict, night(ms), fresh} · open = σκέλος θάλασσας: θέλει και το κύμα ανοιχτά */
  function span(ser,from,to,c,open){ if(!cfgOk(c)) return no(c&&c.lake?'lake':'cfg',from,to); if(!ok(from)||!ok(to)||to<from) return no('time',from,to); if(!limsOk(c.lims)) return no('limits',from,to);
    var all=clean(ser); if(!all.length) return no('nofc',from,to);
    var o=no('x',from,to), h0=floor(all,from), end=Math.max(to,from+1), hs=all.filter(function(q){ return q.ms>=h0&&q.ms<end; }); o.why=[]; if(!hs.length) return no('hrs',from,to);
    hs.forEach(function(q){ var L=limAt(q,c); [['wind',q.wind,L.wind],['gust',q.gust,L.gust],['wave',wv(q,c).v,L.wave]].forEach(function(x){ if(!ok(x[1])) return; var b=o.worst[x[0]]; if(!b||x[1]>b.v) o.worst[x[0]]={v:x[1],ms:q.ms,lim:x[2]}; if(x[1]>x[2]&&!o.over) o.over={k:x[0],v:x[1],lim:x[2],ms:q.ms}; }); });
    var ST=D.stormScan(hs,msOf,h0,end); if(ST.storm){ o.storm=ST.storm.ms; if(!o.over) o.over={k:'storm',ms:o.storm}; }
    var ms=D.limMiss(hs,false,function(q){ return wv(q,c).v; },{ms:msOf,from:h0,to:end}); if(ms) Object.keys(ms).forEach(function(k){ if(ms[k]) o.why.push(k); });
    if(hs.some(function(q){ return !ok(q.wind); })) o.why.push('wind'); if(ST.gap) o.why.push('code'); if(open&&c.boat&&hs.some(function(q){ return !ok(q.waveOff); })) o.why.push('waveoff');
    if(!ok(ser.at)||ser.at>c.now+5*M||c.now-ser.at>(ok(c.fresh)?Math.min(c.fresh,FRESH):FRESH)) o.why.push('old');
    o.st=o.over?'over':o.why.length?'unknown':'within'; if(o.st==='within'){ var n=D.limNear(hs,function(q){ return limAt(q,c); },false,function(q){ return wv(q,c); }); if(n) o.near={k:n.k,v:n.v,lim:n.lim,ms:n.q.ms}; }
    return o; }
  /* καταιγίδα δίπλα στο διάστημα: η ώρα πριν, και από το τέλος του ως 3 ώρες μετά την επιστροφή → «κοντά». Λείπουν κωδικοί εκεί → δεν ξέρουμε (όπως η Έναρξη) */
  function around(ser,r,due){ var a=clean(ser); if(!a.length||!ok(r.from)||!ok(r.to)||!ok(due)) return r; var h0=floor(a,r.from), b=D.stormNear(a,msOf,h0,h0+H,h0), e=Math.max(r.to,r.from+1), n=D.stormNear(a,msOf,floor(a,e),e,due);
    if(b.before) r.stormBefore=b.before.ms; if(n.after) r.stormAfter=n.after.ms; if((b.before||n.after)&&r.st==='within') r.near={k:'storm',ms:(n.after||b.before).ms}; if(b.gapB||n.gap){ if(r.why.indexOf('codenear')<0) r.why.push('codenear'); if(r.st!=='over') r.st='unknown'; } return r; }
  function join(a){ var o=no('x'), top=-1; o.why=[]; o.by=null; o.st='within'; if(!a.length) return no('empty');
    a.forEach(function(r){ var k=rank(r); if(k>top){ top=k; o.st=r.st; o.near=r.near; o.over=r.over; o.by=r.id; } r.why.forEach(function(w){ if(o.why.indexOf(w)<0) o.why.push(w); }); ['storm','stormBefore','stormAfter'].forEach(function(x){ if(ok(r[x])&&(!ok(o[x])||r[x]<o[x])) o[x]=r[x]; }); Object.keys(r.worst).forEach(function(x){ if(!o.worst[x]||r.worst[x].v>o.worst[x].v) o.worst[x]=Object.assign({id:r.id},r.worst[x]); }); });
    if(o.st!=='within') o.near=null; return o; }
  /* δείγματα καιρού [{lat,lon,hours,at}]: ΚΑΘΕ σημείο της γραμμής, όχι της ευθείας, έχει δείγμα ως STEP km. Έτσι ο κάβος δεν μένει απέξω */
  function covered(s,L){ if(!Array.isArray(L)||!L.length) return false; for(var i=0;i<L.length;i++) if(!pos(L[i])) return false; var Q=L.map(pos), G=s.nav, near=function(p){ return Q.some(function(q){ return km(p,q)<=STEP-0.5; }); }; /* −0,5: οι έλεγχοι απέχουν ως 1 km, άρα ανάμεσά τους δεν χάνεται κενό */
    for(i=0;i<G.length;i++){ if(!near(G[i])) return false; if(!i) continue; var a=G[i-1], b=G[i], n=Math.ceil(km(a,b)); for(var k=1;k<n;k++) if(!near({lat:a.lat+(b.lat-a.lat)*k/n,lon:a.lon+(b.lon-a.lon)*k/n})) return false; } return true; }
  /* από πού είναι η πρόγνωση: ser = {lat,lon: εκεί που ζητήθηκε, src:{wind:{lat,lon,at}, sea:{lat,lon,at}}: κελί και λήψη κάθε πηγής, hours}. Ζητήθηκε για άλλο σημείο → πετιέται ολόκληρη (ούτε το «εκτός» της ισχύει εδώ). Λάθος κελί μόνο στη μία πηγή → σβήνουν μόνο οι δικές της τιμές.
     Λείπει προέλευση ή ώρα λήψης → άγνωστο, αλλά γνωστή υπέρβαση μένει */
  function bind(ser,p){ var o={ser:ser||null,at:null,why:[]}, bad={}, S=ser&&ser.src, q=pos(ser); if(!ser) return o; if(!p) o.why.push('nopos');
    if(!q) o.why.push('where'); else if(p&&km(p,q)>STEP) return {ser:null,at:null,why:['where']};
    var t=[]; for(var k in {wind:1,sea:1}){ var c=S&&S[k], g=pos(c); if(!g) o.why.push('src-'+k); else if(p&&km(p,g)>CELL){ if(o.why.indexOf('where')<0) o.why.push('where'); bad[k]=1; } t.push(c&&ok(c.at)?c.at:null); }
    if(bad.wind||bad.sea) o.ser={hours:arr(ser.hours).map(function(h){ h=Object.assign({},h); if(bad.wind) h.wind=h.gust=h.code=null; if(bad.sea) h.wave=h.waveOff=null; return h; })};
    if(t.every(ok)) o.at=Math.min(t[0],t[1]); o.newest=t.every(ok)?Math.max(t[0],t[1]):null; return o; }
  function judge(ser,p,from,to,c,open){ var b=bind(ser,p), r=span(b.ser?{hours:b.ser.hours,at:b.at}:null,from,to,c,open); if(b.newest!=null&&c&&ok(c.now)&&b.newest>c.now+5*M) b.why.push('old'); b.why.forEach(function(w){ if(r.why.indexOf(w)<0) r.why.push(w); }); if(b.why.length&&r.st!=='over'){ r.st='unknown'; r.near=null; } r.at=b.at; r.use=b.ser?{hours:b.ser.hours}:null; return r; }
  /* ως STEP km από τη ΓΡΑΜΜΗ (όχι από τις κορυφές της: το route.js αφήνει δύο κορυφές σε σκέλος πολλών km) */
  function onLine(q,G){ for(var i=0;i<G.length;i++){ if(km(q,G[i])<=STEP) return true; if(!i) continue; var a=G[i-1], b=G[i], n=Math.ceil(km(a,b)*2); for(var k=1;k<n;k++) if(km(q,{lat:a.lat+(b.lat-a.lat)*k/n,lon:a.lon+(b.lon-a.lon)*k/n})<=STEP) return true; } return false; }
  /* δείγματα που ανήκουν στη γραμμή. Ό,τι δεν ανήκει δεν κρίνεται, άρα ΔΕΝ μετρά ούτε ως κάλυψη */
  function mine(L,G){ return arr(L).length?Array.from(L).filter(function(x){ var q=pos(x); return !q||onLine(q,G); }):[]; }
  /* wx = {port:ser, ret:ser (μόνο με άλλο λιμάνι επιστροφής), spots:{<stage>: ser ή [ser,…]}, sea:{<seg id>:[δείγματα]}}. Δύο απαντήσεις:
     points = λιμάνι (έξοδος, επιστροφή) και σημεία ψαρέματος · trip = μαζί και η διαδρομή. Χωρίς αποδεδειγμένη διαδρομή με καιρό σε όλο το μήκος, η trip μένει 'unknown'.
     hazards: 'unchecked' ώσπου όλα τα σκέλη να έχουν έλεγχο κινδύνων. onePoint: σημεία όπου η βάρκα κινείται αλλά ο καιρός κρίθηκε σε ένα σημείο. */
  /* say = η μία λέξη για την οθόνη: 'over' | 'within' (ΟΛΗ η έξοδος) | 'partial' (μόνο τα σημεία μέσα, η υπόλοιπη άγνωστη· ποτέ ✓) | 'unknown'. stamp: με τι κρίθηκε, το ελέγχει η current(). */
  function trip(T,wx,c){ var bad={points:no('plan'),trip:no('plan'),parts:[],route:'none',hazards:'unchecked',onePoint:[],say:'unknown',stamp:null}; if(!T||!T.ok) return bad; wx=wx||{}; if(c) c=Object.assign({},c,{boat:true}); /* ο planner είναι πάντα έξοδος με σκάφος, ό,τι κι αν λέει το Προφίλ */
    var P=[], R=[], one=[], due=T.retBy, olds=[], add=function(L,id,r){ r.id=id; around(r.use,r,due); delete r.use; olds.push([L===P,r.at]); L.push(r); return r; };
    add(P,'exit',judge(wx.port,T.portPos,T.exitLo,T.exitHi==null?null:T.exitHi+AFTER,c));
    T.segs.forEach(function(s){ if(s.k!=='stay') return; var w=(wx.spots||{})[s.stage], L=Array.isArray(w)?w:[w], mv=s.way!=='still'; if(!L.length) L=[null];
      /* βάρκα που κινείται: ολόκληρη κρίση μόνο με δηλωμένη γραμμή και δείγματα σε όλο το μήκος της· δύο ίδια δείγματα δεν είναι κάλυψη */
      var full=!mv; if(mv&&s.area){ var A=mine(L,s.area); full=covered({nav:s.area},A); if(A.length) L=A; } if(!full) one.push(s.stage);
      for(var i=0;i<L.length;i++){ var y=pos(L[i]), q=mv&&s.area&&y&&onLine(y,s.area)?y:s.p; add(P,s.id,judge(L[i],q,s.lo,s.hiTo,c)); } });
    var rs=T.otherRet?wx.ret:wx.port; add(P,'return',judge(rs,T.retPos,T.retLo,due==null?null:Math.max(due+AFTER,T.landedBy||0),c));
    var nOk=0, nSea=0, hz=true; T.segs.forEach(function(s){ if(s.k!=='sea'||s.same) return; nSea++; var L=(wx.sea||{})[s.id]; if(s.nav) L=mine(L,s.nav); var cov=!!s.nav&&covered(s,L), full=cov; if(!cov||!s.haz) hz=false; if(!cov){ var u=no('route'); u.id=s.id; R.push(u); }
      arr(L).forEach(function(x){ var q=pos(x); if(!q) return; if(add(R,s.id,judge(x,q,s.lo,s.hiTo,c,true)).why.length) full=false; }); if(full) nOk++; }); /* 'all' μόνο όταν σε όλη τη γραμμή υπάρχει και ο ίδιος ο καιρός· μισή διαδρομή μένει άγνωστη, αλλά γνωστή υπέρβαση δεν χάνεται */
    one.forEach(function(k){ var u=no('onepoint'); u.id='stay:'+k; R.push(u); });
    var o={points:join(P),trip:join(P.concat(R)),parts:P.concat(R),route:!nSea||nOk===nSea?'all':nOk?'part':'none',hazards:hz&&nSea?'checked':'unchecked',onePoint:one,
      guess:{margin:T.guess,stepKm:STEP,cellKm:CELL,exposure:'unknown'},stamp:c&&ok(c.now)?{now:c.now,oldPts:oldest(olds.filter(function(x){ return x[0]; })),old:oldest(olds),lims:copy(c.lims||null),night:!!c.nightStrict,key:T.key}:null};
    return said(past(o,T,c)); }
  function oldest(L){ var a=L.map(function(x){ return x[1]; }); return a.length&&a.every(ok)?Math.min.apply(null,a):null; }
  function worse(o,why,drop,tripOnly){ (tripOnly?[o.trip]:[o.points,o.trip]).forEach(function(r){ if(r.why.indexOf(why)<0) r.why.push(why); if(drop&&r.st==='over'){ r.was='over'; r.over=null; } if(drop||r.st!=='over'){ r.st='unknown'; r.near=null; } }); return o; }
  function past(o,T,c){ return ok(T.exit)&&c&&ok(c.now)&&T.exit<c.now-AFTER?worse(o,'past'):o; }
  function said(o){ var t=o.trip.st; o.say=t==='over'?'over':t==='within'?'within':o.points.st==='within'?'partial':'unknown'; return o; }
  /* κρίση που έγινε νωρίτερα: ισχύει ακόμη; Πέρασε η ώρα της πρόγνωσης ή η έξοδος → άγνωστο, η γνωστή υπέρβαση μένει. Άλλαξαν όρια ή σχέδιο → άγνωστο, θέλει νέα κρίση (was = τι έλεγε) */
  function current(o,T,c){ var b=trip(null); if(!o||!o.stamp||!o.points||!o.trip||!T||!T.ok||!c||!ok(c.now)) return b; var r=copy(o), S=r.stamp, L=c.lims||{}, A=S.lims||{};
    if(S.key!==T.key) worse(r,'plan',true); if(['wind','gust','wave'].some(function(k){ return !ok(L[k])||L[k]!==A[k]; })||S.night!==!!c.nightStrict) worse(r,'limits',true); var fr=ok(c.fresh)?Math.min(c.fresh,FRESH):FRESH, ex=function(t){ return !ok(t)||c.now-t>fr; }; if(ex(S.oldPts)||c.now<S.now-5*M) worse(r,'old'); else if(ex(S.old)) worse(r,'old',false,true); return said(past(r,T,c)); }
  /* πιο νωρίς επιστροφή: ακέραιες ώρες προς τα πίσω, ως έξοδος + 2 ώρες· η πιο αργή που δίνει 'within'. again(ms) ξανακρίνει ΟΛΟ το σχέδιο */
  function earlier(exit,ret,again){ if(!ok(exit)||!ok(ret)) return null; for(var t=ret-H;t>=exit+2*H;t-=H){ var r=again(t); if(r&&r.st==='within') return {ret:t,r:r}; } return null; }
  /* «Πρότεινέ μου»: κατάσταση → οδήγηση → Δείκτης. Χωρίς Σπίτι: κατάσταση → Δείκτης.
     cand = {id, T, r: ΟΛΟΚΛΗΡΗ η απάντηση της trip(), drive: λεπτά ή null, idx: αριθμός ή null, banned}. Κάθε κρίση ξαναελέγχεται με τα τωρινά c (ώρα, όρια).
     pick = μόνο όταν ΟΛΗ η έξοδος είναι μέσα. partial = «μερική σύγκριση: μόνο λιμάνι και σημεία», ποτέ ✓ και ποτέ στη θέση του pick. Γνωστή υπέρβαση ή «κοντά» οπουδήποτε μετρά. */
  function grade(r){ var n=r.trip.near||r.points.near||r.parts.some(function(x){ return x.near; }); return r.say==='over'?4:r.say==='within'?(n?2:0):r.say==='partial'?(n?2:1):3; }
  function suggest(L,home,c){ var big=Infinity, a=arr(L).filter(function(x){ return x&&!x.banned; }).map(function(x,i){ var r=current(x.r,x.T,c); return {x:Object.assign({},x,{r:r,say:r.say}),i:i,g:grade(r)}; });
    a.sort(function(p,q){ var A=p.x, B=q.x, d=p.g-q.g; if(d) return d; if(home){ var m=dur(A.drive), n=dur(B.drive); m=m==null?big:m; n=n==null?big:n; if(m!==n) return m<n?-1:1; } var u=ok(A.idx)?A.idx:-big, v=ok(B.idx)?B.idx:-big; if(u!==v) return u>v?-1:1; return p.i-q.i; });
    var w=a.filter(function(p){ return p.g===0; }), h=a.filter(function(p){ return p.g===1; }); return {list:a.map(function(p){ return p.x; }),pick:w.length?w[0].x.id:null,first:w.length>1,partial:!w.length&&h.length?h[0].x.id:null}; }
  return {span:span,trip:trip,join:join,earlier:earlier,current:current,suggest:suggest}; }

/* ---------- Δείκτης: μέσος όρος του καλύτερου συνεχόμενου δίωρου, ποτέ από μισά στοιχεία ---------- */
function best2(hours,from,to){ var a=(hours||[]).filter(function(q){ return q&&ok(q.ms)&&q.ms>=from&&q.ms+H<=to; }).sort(function(x,y){ return x.ms-y.ms; }), b=null; for(var i=0;i+1<a.length;i++){ if(a[i+1].ms-a[i].ms!==H||!ok(a[i].score)||!ok(a[i+1].score)) continue; var v=(a[i].score+a[i+1].score)/2; if(!b||v>b.v) b={v:v,from:a[i].ms,to:a[i].ms+2*H}; } return b; }

/* ίδια ώρα τοίχου, άλλες μέρες: again(ms) κρίνει την κάθε μία. Μέρα με άκυρη ώρα μένει στη λίστα ως άγνωστη */
function days(dates,hm,zone,again){ return dates.map(function(d){ var c=clock(d,hm,zone); return {date:d,ms:c&&c.kind!=='skipped'?c.ms:null,kind:c?c.kind:'bad',r:c&&c.kind!=='skipped'?again(c.ms):{st:'unknown',near:null,why:['time']}}; }); }

/* ---------- λιμάνια: πάτημα βάζει / βγάζει, κύκλος, σχέδιο, αναίρεση. Το ⓘ δεν περνά από εδώ, άρα δεν αλλάζει επιλογή ---------- */
function inside(p,G){ var c=false; for(var i=0,j=G.length-1;i<G.length;j=i++){ if((G[i].lat>p.lat)!==(G[j].lat>p.lat)&&p.lon<(G[j].lon-G[i].lon)*(p.lat-G[i].lat)/(G[j].lat-G[i].lat)+G[i].lon) c=!c; } return c; }
function ports0(ids){ return {ids:(ids||[]).slice(),undo:[]}; }
function step(s,ids){ return ids.join('|')===s.ids.join('|')?s:{ids:ids,undo:s.undo.concat([s.ids]).slice(-20)}; }
function tap(s,p){ if(!p) return s; var i=s.ids.indexOf(p.id); if(i<0&&p.blocked) return s; return step(s,i<0?s.ids.concat([p.id]):s.ids.filter(function(x){ return x!==p.id; })); }
function many(s,list){ var ids=s.ids.slice(); list.forEach(function(p){ if(!p.blocked&&p.verified&&ids.indexOf(p.id)<0) ids.push(p.id); }); return step(s,ids); } /* μαζική επιλογή: μόνο ελεγμένες ράμπες· οι ανεπιβεβαίωτες μόνο με πάτημα */
function circle(s,c,r,all){ return pos(c)&&ok(r)&&r>0?many(s,all.filter(function(p){ return km(c,p)<=r; })):s; }
function draw(s,G,all){ return Array.isArray(G)&&G.length>=3&&G.every(pos)?many(s,all.filter(function(p){ return inside(p,G); })):s; }
function undo(s){ return s.undo.length?{ids:s.undo[s.undo.length-1],undo:s.undo.slice(0,-1)}:s; }
/* πληροφορία ράμπας: χωρίς πηγή ΚΑΙ ημερομηνία = δεν ξέρουμε. Αναφορά ψαρά γράφεται ως αναφορά (report)· «δεν πλήρωσα» ή «δεν ζήτησαν άδεια» δεν γίνεται ποτέ «δωρεάν» ή «επιτρέπεται» */
var SURE=['official','press','checked'];
function ramp(f){ var o={}; ['fee','access','hours','trailer','warn'].forEach(function(k){ var x=f&&f[k], sure=!!x&&SURE.indexOf(x.src)>=0, g=!!x&&x.v!=null&&x.v!==''&&!!x.src&&!!x.date; if(k==='fee') g=g&&ok(x.v)&&x.v>=0&&(x.v>0||x.src==='official'||x.src==='checked'); if(k==='access') g=g&&sure; o[k]=g?{v:x.v,src:x.src,date:x.date,report:!sure}:null; }); return o; }
/* ερωτηματολόγιο ράμπας: κλειστό ώσπου να περάσει το απόρρητο των port_notes (SQL με χωριστό «ναι») */
function surveyOpen(g){ return !!g&&g.privacy===true&&g.signedIn===true&&g.tripOn===false&&g.mob===false; }

/* ---------- κόστος: ένα άγνωστο κάνει άγνωστο το σύνολο ---------- */
function mul(){ var v=1; for(var i=0;i<arguments.length;i++){ if(!ok(arguments[i])||arguments[i]<0) return null; v*=arguments[i]; } return v; }
function roadCost(kms,l100,price){ return mul(kms,l100,0.01,price); }
/* o = {burn: L/ώρα στην πλεύση, idle: στο ρελαντί, troll: στη συρτή, price}. Στάδιο χωρίς way = δεν ξέρουμε πόσο καίει */
function boatCost(T,o){ if(!T||!T.ok) return null; o=o||{}; var v=0; T.segs.forEach(function(s){ if(s.k!=='sea'&&s.k!=='stay') return; var r=s.k==='sea'?o.burn:s.way==='troll'?o.troll:s.way==='still'||s.way==='drift'?o.idle:null, x=s.min===0?0:s.min==null?null:mul(s.min/60,r,o.price); v=v==null||x==null?null:v+x; }); return v; }
function cost(x){ var o={known:0,unknown:[],total:null}; ['road','boat','ramp','bait'].forEach(function(k){ var v=x&&x[k]; if(ok(v)&&v>=0) o.known+=v; else o.unknown.push(k); }); o.known=Math.round(o.known*100)/100; if(!o.unknown.length) o.total=o.known; return o; }

/* ---------- λίστα εξοπλισμού από όλες τις τεχνικές. Αναλώσιμο: αθροίζεται· εργαλείο: το μεγαλύτερο. have(id): αριθμός ή null (δεν ξέρουμε) ---------- */
function gearList(stages,have){ var m=Object.create(null), o=[]; (stages||[]).forEach(function(s){ (s.gear||[]).forEach(function(g){ if(!g||!g.id) return; var n=ok(g.n)&&g.n>0?g.n:1, x=m[g.id]; if(!x){ x=m[g.id]={id:g.id,name:g.name||'',n:0,for:[]}; o.push(x); } x.n=g.use==='once'?x.n+n:Math.max(x.n,n); if(x.for.indexOf(s.id)<0) x.for.push(s.id); }); }); o.forEach(function(x){ var h=have?have(x.id):null; x.st=ok(h)?(h>=x.n?'have':'short'):'unknown'; if(x.st==='short') x.miss=x.n-h; }); return o; }

/* ---------- σχέδιο: αποθήκευση, Σχέδιο Β, έναρξη ----------
   Οι συναρτήσεις γυρίζουν νέο doc και μια λίστα fx. Τα μόνα fx που υπάρχουν είναι 'remind-cancel' και 'remind-set'. Καμία δεν ξεκινά έξοδο, δεν οπλίζει και δεν ειδοποιεί επαφή. */
function rid(id){ return 'planner:'+id+':leave'; }
function fxOf(id,T,now){ var at=T.remind.at, f=[{k:'remind-cancel',id:rid(id)}], st=at==null?T.remind.why:ok(now)&&at>now?'set':'past'; if(st==='set') f.push({k:'remind-set',id:rid(id),at:at}); return {fx:f,remind:st}; } /* remind 'past': η ώρα της πέρασε, δεν μπήκε, και η οθόνη το λέει */
function fail(why,doc,err){ var r={ok:false,why:why,doc:doc||null,fx:[]}; if(err) r.err=err; return r; }
/* Ό,τι αποθηκεύεται περνά από τη ρητή λίστα πεδίων: συντεταγμένες στο start δεν μπαίνουν ποτέ στο σχέδιο */
function tidy(p){ return Object.assign(pack(p,true),road1(p)); }
function save(doc,plan,now){ if(doc&&doc.st!=='ready') return fail(doc.st,doc); var T=timeline(plan); if(!T.ok) return fail('plan',doc,T.err); if(!plan.id||typeof plan.id!=='string'||plan.id.length>60||(doc&&doc.plan.id!==plan.id)) return fail('id',doc); if(!ok(now)) return fail('now',doc); if(T.exit!=null&&T.exit<now) return fail('past',doc);
  var R=fxOf(plan.id,T,now); return {ok:true,doc:{plan:tidy(plan),rev:(doc?doc.rev:0)+1,st:'ready'},fx:R.fx,remind:R.remind,late:T.leave!=null&&T.leave<now}; }
function mark(doc){ return doc.rev+'|'+JSON.stringify(doc.plan); }
/* Σχέδιο Β: μόνο προεπισκόπηση, δεν αλλάζει τίποτα ώσπου να πατηθεί «Δέχομαι» */
function preview(doc,plan,now){ if(!doc||doc.st!=='ready') return {ok:false,why:doc?doc.st:'nodoc'}; var a=timeline(doc.plan), b=timeline(plan); if(!b.ok) return {ok:false,why:'plan',err:b.err}; if(plan.id!==doc.plan.id) return {ok:false,why:'id'}; var d={}; ['leave','exit','arrive','ret'].forEach(function(k){ d[k]=a[k]!=null&&b[k]!=null?Math.round((b[k]-a[k])/M):null; });
  return {ok:true,base:mark(doc),plan:tidy(plan),T:b,diff:d,late:b.leave!=null&&b.leave<now}; }
function accept(doc,pv,now){ if(!pv||!pv.ok) return fail('preview',doc); if(!doc||pv.base!==mark(doc)) return fail('changed',doc); return save(doc,pv.plan,now); }
/* κλείσιμο του σχεδίου: αφού ξεκίνησε ΠΡΑΓΜΑΤΙΚΑ η έξοδος από την Έναρξη, ή αφού ακυρώθηκε. Μετά το σχέδιο δεν αλλάζει: προθεσμία εξόδου που τρέχει αλλάζει μόνο από την υπάρχουσα ροή ασφαλείας */
function close(doc,st){ if(!doc||doc.st!=='ready'||(st!=='started'&&st!=='cancelled')) return fail('state',doc); return {ok:true,doc:Object.assign(copy(doc),{st:st,rev:doc.rev+1}),fx:[{k:'remind-cancel',id:rid(doc.plan.id)}]}; }
/* προς τη φόρμα της Έναρξης: μόνο προτάσεις για να τη γεμίσει. Επαφή, όρια και προθεσμία τα διαβάζει φρέσκα η ίδια η Έναρξη. durMax = με τον χειρότερο χρόνο: από αυτόν προτείνεται η ώρα επιστροφής */
function startDraft(doc){ if(!doc||doc.st!=='ready') return null; var T=timeline(doc.plan), g=function(v){ return T.exit!=null&&v!=null?Math.round((v-T.exit)/M):null; }; return {plan:doc.plan.id,port:copy(doc.plan.port||null),stages:doc.plan.stages.map(function(s){ return {lat:s.spot.lat,lon:s.spot.lon,name:s.spot.name,private:s.spot.open!==true,tech:s.tech,gear:copy(s.gear)}; }),durMin:g(T.ret),durMax:T.seaMax}; }
/* μετά την έξοδο: πραγματικό απέναντι στο σχέδιο, σε λεπτά */
function versus(T,real){ var o={}; ['leave','exit','arrive','ret','end'].forEach(function(k){ o[k]=T&&T.ok&&T[k]!=null&&real&&ok(real[k])?Math.round((real[k]-T[k])/M):null; }); return o; }

/* ---------- απόρρητο ----------
   Το Σπίτι μένει μόνο σε αυτό το κινητό, σε δικό του κλειδί, δεμένο με τον λογαριασμό. ΠΟΤΕ στο S.home (= λιμάνι: επιστροφή, καύσιμα), στο SETS (store.js) ή στο SETK (tackle-core.js). */
var HOMEK='alkyon-planner-home', ROADK='alkyon-planner-road';
function homeSet(ls,uid,h){ var p=pos(h); if(!p) return false; return ls.set(HOMEK,{uid:uid||'',lat:p.lat,lon:p.lon,name:str(h.name)})!==false; }
function homeGet(ls,uid){ var h=ls.get(HOMEK,null); return h&&h.uid===(uid||'')&&pos(h)?h:null; }
/* διαγραφή: σβήνει Σπίτι και δρόμους, καθαρίζει τα σχέδια που δίνονται και ακυρώνει τις υπενθυμίσεις τους. ok μόνο αφού ξαναδιαβαστεί ότι έφυγαν */
function homeDel(ls,docs){ ls.set(HOMEK,null); ls.set(ROADK,null); var fx=[], D=arr(docs).map(function(d){ if(!d) return d; fx.push({k:'remind-cancel',id:rid(d.plan.id)}); return {plan:Object.assign(copy(d.plan),{start:null,out:null,home:null,remind:null}),rev:d.rev+1,st:d.st}; }); return {ok:ls.get(HOMEK,null)==null&&ls.get(ROADK,null)==null,docs:D,fx:fx}; }
function roadPut(ls,uid,p){ if(!p||!p.id) return false; var a=ls.get(ROADK,null), m=a&&a.uid===(uid||'')?a.m:{}; m=copy(m); m[p.id]=forPhone(p); return ls.set(ROADK,{uid:uid||'',m:m})!==false; }
function roadDel(ls,uid,id){ var a=ls.get(ROADK,null); if(!a||a.uid!==(uid||'')||!a.m) return true; var m=copy(a.m); delete m[id]; return ls.set(ROADK,{uid:a.uid,m:m})!==false; } /* όταν το σχέδιο ακυρωθεί, λήξει ή ξεκινήσει */
function roadGet(ls,uid,id){ var a=ls.get(ROADK,null); return a&&a.uid===(uid||'')&&a.m&&Object.prototype.hasOwnProperty.call(a.m,id)?a.m[id]:null; }
/* Ρητή λίστα πεδίων, με τύπο. Πεδίο που δεν είναι εδώ ΔΕΝ περνά */
function oPos(p,name){ var q=pos(p); if(q&&name){ q.name=str(p.name); if(typeof p.id==='string') q.id=str(p.id); } return q; }
function oNav(n){ var L=line(n); return L?{k:'route',pts:L,hazards:n.hazards==='checked'?'checked':null}:null; }
function oSea(q,keep){ return q?{min:dur(q.min),hi:dur(q.hi),nav:keep?oNav(q.nav):null}:null; }
function oGear(a){ return arr(a).filter(function(g){ return g&&g.id; }).map(function(g){ return {id:str(String(g.id)),n:ok(g.n)&&g.n>0?g.n:1,use:g.use==='once'?'once':null,name:str(g.name)}; }); }
function oLegs(a){ return a==null?null:arr(a).map(function(x){ return x.k==='drive'?{k:'drive',min:dur(x.min),hi:dur(x.hi),trailer:!!x.trailer,carOnly:!!x.carOnly,est:!!x.est}:{k:'stop',what:str(x.what,20),min:dur(x.min)}; }); }
function one(v,L){ return L.indexOf(v)>=0?v:null; }
/* ό,τι επιτρέπεται να αποθηκευτεί εκεί που συγχρονίζεται: χωρίς αφετηρία, δρόμο, υπενθύμιση ή ώρα αναχώρησης (από αυτά βγαίνει πού μένει). Ούτε η γραμμή της διαδρομής ανεβαίνει: κάθε κινητό την υπολογίζει ξανά (μένει μόνο στο τοπικό σχέδιο, tidy) */
function forSync(p){ return pack(p,false); }
function pack(p,keep){ var A=p.anchor||{}, b=p.back; return {id:str(p.id),port:oPos(p.port,true),boat:p.boat?{at:one(p.boat.at,BOATS),tow:p.boat.tow==='other'?'other':null}:null,prep:dur(p.prep),land:dur(p.land),anchor:{k:one(A.k,['arrive','exit','return']),ms:ok(A.ms)?A.ms:null,stage:typeof A.stage==='string'?str(A.stage):null},back:b?Object.assign(oSea(b,keep),{port:oPos(b.port,true)}):null,
  stages:arr(p.stages).map(function(s){ return {id:str(s.id),spot:Object.assign(oPos(s.spot,true)||{},{open:!!s.spot&&s.spot.open===true}),tech:str(s.tech,40),way:one(s.way,['still','drift','troll']),area:keep?line({k:'route',pts:s.area}):null,gear:oGear(s.gear),stay:dur(s.stay),sea:oSea(s.sea,keep)}; })}; }
function road1(p){ var k=one(p.start&&p.start.k,STARTS); return {start:k?{k:k}:null,out:oLegs(p.out),home:oLegs(p.home),remind:dur(p.remind)}; }
/* αποτύπωμα: ο δρόμος ισχύει μόνο για το ίδιο λιμάνι και την ίδια θέση βάρκας */
function print(p){ var q=pos(p.port), r=p.back&&pos(p.back.port), f=function(x){ return x?x.lat.toFixed(4)+','+x.lon.toFixed(4):''; }; return f(q)+'|'+f(r)+'|'+((p.boat&&one(p.boat.at,BOATS))||'')+'|'+(p.boat&&p.boat.tow==='other'?'other':''); }
function forPhone(p){ return Object.assign({id:str(p.id),fp:print(p)},road1(p)); }
function merge(sync,phone){ var ph=sync&&sync.id&&phone&&phone.id===sync.id&&phone.fp===print(sync)?phone:{}; return Object.assign(copy(sync),road1(ph)); }
/* κοινοποίηση: κάθε σημείο είναι ιδιωτικό εκτός αν ο ίδιος το άνοιξε. Χωρίς id, εξοπλισμό, θέση βάρκας ή διάρκειες· η ώρα μόνο αν το ζητήσει (withTime) */
function forShare(p,withTime){ var o={stages:arr(p.stages).map(function(s,i){ var q=s.spot&&s.spot.open===true?oPos(s.spot):null; if(q) q.name=str(s.spot.name); return {n:i+1,spot:q,tech:/^[a-z0-9-]{1,24}$/.test(s.tech||'')?s.tech:''}; })}; if(withTime===true&&p.anchor&&ok(p.anchor.ms)) o.time={k:one(p.anchor.k,['arrive','exit','return']),ms:p.anchor.ms}; return o; }
/* αγαπημένο: χωρίς μέρα, ώρα, καιρό ή απόδειξη διαδρομής. Από αγαπημένο βγαίνει ΝΕΟ σχέδιο, που θέλει νέα πρόγνωση και νέα διαδρομή */
function toFav(p){ var s=forSync(p); delete s.id; delete s.anchor; return s; }
function fromFav(f,id,anchor,phone){ var p=forSync(Object.assign(copy(f),{id:id,anchor:anchor})); return merge(p,phone&&pos(p.port)?Object.assign(copy(phone),{id:p.id}):null); }

root.AlkyonPlanner={clock:clock,driveOf:driveOf,coarse:coarse,seaTime:seaTime,check:check,timeline:timeline,make:make,rank:rank,best2:best2,STEP:STEP,days:days,ports0:ports0,tap:tap,circle:circle,draw:draw,undo:undo,ramp:ramp,surveyOpen:surveyOpen,roadCost:roadCost,boatCost:boatCost,cost:cost,gearList:gearList,save:save,preview:preview,accept:accept,close:close,startDraft:startDraft,versus:versus,homeSet:homeSet,homeGet:homeGet,homeDel:homeDel,roadPut:roadPut,roadGet:roadGet,roadDel:roadDel,forSync:forSync,forPhone:forPhone,merge:merge,forShare:forShare,toFav:toFav,fromFav:fromFav,HOMEK:HOMEK,ROADK:ROADK};
})(typeof window!=='undefined'?window:globalThis);

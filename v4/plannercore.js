/* m-planner-core (31/12/2026): ο υπολογισμός του Trip Planner, ΧΩΡΙΣ οθόνη. Δεν το φορτώνει κανένα αρχείο ακόμη: η οθόνη έρχεται μετά το νέο στυλ.
   Καθαρές συναρτήσεις: ούτε DOM, ούτε δίκτυο, ούτε Date.now(), ούτε ειδοποιήσεις. Ό,τι χρειάζεται μπαίνει ως όρισμα.
   Η κρίση ορίων και καταιγίδας ΔΕΝ ξαναγράφεται εδώ: δίνεται στο make() από τα waveat.js / trip.js / extras.js (limMiss, limNear, nearWv, stormScan, stormNear, nightLims).
   Κανόνας παντού: άγνωστο = null, ποτέ 0. Όλες οι ώρες είναι ms UTC, οι διάρκειες λεπτά. */
(function(root){
'use strict';
var M=60000, H=3600000, AFTER=15*M /* όπως η Έναρξη: επιστροφή + 15′ */, FRESH=3*H, SEA_MARGIN=0.2 /* πρόταση: +20 % όταν δεν δόθηκε χειρότερος χρόνος */;
function ok(v){ return typeof v==='number'&&isFinite(v); }
function dur(v){ return ok(v)&&v>=0?v:null; }
function copy(o){ return o===undefined?undefined:JSON.parse(JSON.stringify(o)); }
function pos(p){ return p&&ok(p.lat)&&ok(p.lon)&&Math.abs(p.lat)<=90&&Math.abs(p.lon)<=180?{lat:p.lat,lon:p.lon}:null; }

/* ---------- ώρα τόπου → ms. zone(ms) = διαφορά από UTC σε λεπτά. Αλλαγή ώρας: ώρα που δεν υπάρχει ή υπάρχει δύο φορές το λέει, δεν διαλέγει σιωπηλά ---------- */
function clock(date,hm,zone){ var a=/^(\d{4})-(\d\d)-(\d\d)$/.exec(date||''), b=/^(\d\d):(\d\d)$/.exec(hm||''); if(!a||!b||+b[1]>23||+b[2]>59) return null;
  var w=Date.UTC(+a[1],+a[2]-1,+a[3],+b[1],+b[2]); if(new Date(w).toISOString().slice(0,10)!==date) return null;
  var c=[zone(w-24*H),zone(w+24*H)], r=[]; c.forEach(function(z){ var t=w-z*M; if(zone(t)===z&&r.indexOf(t)<0) r.push(t); }); r.sort(function(x,y){ return x-y; });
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
function hiOf(s){ if(s.min==null) return null; if(s.k!=='sea') return s.min; return dur(s.hi)!=null&&s.hi>=s.min?s.hi:Math.ceil(s.min*(1+SEA_MARGIN)); }

/* ---------- χρονολόγιο ----------
   plan = {id, start:{k:'home'|'town'|'parking'|'marina'|'port'|null}, boat:{at:'trailer'|'parking'|'marina'}, out:[σκέλη δρόμου], prep, stages:[{id,spot,tech,gear,sea:{min,hi,src,nav},stay}], back:{min,hi,nav}, land, home:[σκέλη δρόμου], anchor:{k:'arrive'|'exit'|'return',ms}, remind}
   σκέλος δρόμου = {k:'drive',min,trailer} ή {k:'stop',what:'fuel'|'kiosk'|'hitch'|…,min}
   start χωρίς τιμή = δεν ξέρουμε από πού ξεκινά: καμία ώρα δρόμου ή αναχώρησης από το σπίτι. start 'marina' / 'port' = είναι ήδη στη βάρκα, δρόμος δεν χρειάζεται. */
function atBoat(p){ var s=p.start&&p.start.k, b=p.boat&&p.boat.at; return s==='port'||(s==='marina'&&b==='marina'); }
function check(p){ var e=[], b=p.boat&&p.boat.at, s=p.start&&p.start.k, out=p.out||[], dr=out.filter(function(x){ return x.k==='drive'; }), seen=false;
  if(!p.anchor||!ok(p.anchor.ms)||['arrive','exit','return'].indexOf(p.anchor.k)<0) e.push('anchor');
  if(!(p.stages||[]).length) e.push('stages'); (p.stages||[]).forEach(function(x,i){ if(!pos(x.spot)) e.push('spot:'+i); }); var ids={}; (p.stages||[]).forEach(function(x){ if(!x.id||ids[x.id]) e.push('stageid'); ids[x.id]=1; });
  if(b==='marina'&&dr.some(function(x){ return x.trailer; })) e.push('trailer-marina');
  dr.forEach(function(x){ if(x.trailer) seen=true; else if(seen) e.push('trailer-order'); });
  if(b==='parking'&&s&&!atBoat(p)&&dr.length){ if(!dr[dr.length-1].trailer) e.push('trailer-missing'); if(s!=='parking'&&dr[0].trailer) e.push('to-boat-missing'); }
  if(b==='trailer'&&s&&!atBoat(p)&&dr.some(function(x){ return !x.trailer; })) e.push('trailer-missing');
  return e; }
function road(p,list,key){ if(atBoat(p)) return []; if(!p.start||!p.start.k||!(list||[]).some(function(x){ return x.k==='drive'; })) return [{id:key,k:'drive',min:null}];
  return list.map(function(x,i){ return {id:key+i,k:x.k,what:x.what,min:dur(x.min),trailer:!!x.trailer,carOnly:!!x.carOnly}; }); }
function timeline(p){ var err=check(p); if(err.length) return {ok:false,err:err};
  var S=road(p,p.out,'out'); var leaveAt=0; S.push({id:'prep',k:'prep',min:dur(p.prep)}); var exit=S.length, first=exit+1;
  p.stages.forEach(function(x){ var q=x.sea||{}; S.push({id:'sea:'+x.id,k:'sea',min:dur(q.min),hi:q.hi,nav:q.nav||null,to:x.id}); S.push({id:'stay:'+x.id,k:'stay',min:dur(x.stay),stage:x.id}); });
  var bk=p.back||{}; S.push({id:'back',k:'sea',min:dur(bk.min),hi:bk.hi,nav:bk.nav||null,to:'port'}); var ret=S.length; S.push({id:'land',k:'land',min:dur(p.land)}); road(p,p.home,'home').forEach(function(x){ S.push(x); });
  var ai={exit:exit,arrive:first,'return':ret}[p.anchor.k], n=S.length, t=[], lo=[], hi=[], i;
  for(i=0;i<=n;i++) t[i]=lo[i]=hi[i]=null; t[ai]=lo[ai]=hi[ai]=p.anchor.ms;
  /* άγνωστη διάρκεια κόβει την αλυσίδα: ό,τι είναι πέρα από αυτήν μένει null */
  for(i=ai;i<n&&S[i].min!=null;i++){ t[i+1]=t[i]+S[i].min*M; lo[i+1]=lo[i]+S[i].min*M; hi[i+1]=hi[i]+hiOf(S[i])*M; }
  for(i=ai-1;i>=0&&S[i].min!=null;i--){ t[i]=t[i+1]-S[i].min*M; hi[i]=hi[i+1]-S[i].min*M; lo[i]=lo[i+1]-hiOf(S[i])*M; }
  S.forEach(function(s,j){ s.from=t[j]; s.to=t[j+1]; s.lo=lo[j]; s.hiTo=hi[j+1]; if(s.k==='sea') s.hiMin=hiOf(s); });
  var leave=atBoat(p)?null:t[leaveAt], rm=dur(p.remind), R={at:null,why:null};
  if(rm==null) R.why='off'; else if(leave==null) R.why=atBoat(p)?'atboat':'noleave'; else R={at:leave-rm*M,why:null};
  return {ok:true,segs:S,leave:leave,leaveBy:leave==null?null:lo[leaveAt] /* με τον χειρότερο χρόνο θάλασσας */,atPort:t[exit-1],exit:t[exit],exitBy:lo[exit],arrive:t[first],ret:t[ret],retBy:hi[ret],end:t[n],remind:R,carOnly:S.some(function(s){ return s.carOnly; })}; }

/* ---------- κρίση θάλασσας ----------
   Τρεις καταστάσεις: 'within' | 'over' | 'unknown'. Το «κοντά στο όριο» είναι σημείωμα (near) πάνω στο 'within'. */
function rank(r){ return r.st==='over'?3:r.st==='unknown'?2:r.near?1:0; }
function make(D){ ['limMiss','limNear','nearWv','stormScan','stormNear'].forEach(function(k){ if(typeof (D||{})[k]!=='function') throw new Error('planner: λείπει '+k); });
  function msOf(q){ return q.ms; }
  function limsOk(L,lake){ return !!L&&ok(L.wind)&&L.wind>0&&ok(L.gust)&&L.gust>0&&(lake||(ok(L.wave)&&L.wave>0)); }
  function wv(q,c){ return D.nearWv(q.wave,q.waveOff,!!c.boat); }
  function limAt(q,c){ var L=c.lims; if(c.nightStrict&&D.nightLims&&c.night&&c.night(q.ms)) L=D.nightLims(L); return L; }
  /* ένα σημείο, ένα διάστημα. ser = {hours:[{ms,wind,gust,wave,waveOff,code}], at: πότε λήφθηκε} · c = {lims,boat,lake,now,night,nightStrict} */
  function span(ser,from,to,c){ var o={st:'unknown',near:null,why:[],over:null,worst:{},from:from,to:to}; if(from==null||to==null){ o.why.push('time'); return o; }
    if(!limsOk(c.lims,c.lake)){ o.why.push('limits'); return o; }
    var all=ser&&Array.isArray(ser.hours)?ser.hours.filter(function(q){ return q&&ok(q.ms); }).sort(function(a,b){ return a.ms-b.ms; }):[]; if(!all.length){ o.why.push('nofc'); return o; }
    var off=((from-all[0].ms)%H+H)%H, h0=from-off, end=Math.max(to,from+1), hs=all.filter(function(q){ return q.ms>=h0&&q.ms<end; });
    hs.forEach(function(q){ var L=limAt(q,c), w=wv(q,c); [['wind',q.wind,L.wind],['gust',q.gust,L.gust],['wave',c.lake?null:w.v,L.wave]].forEach(function(x){ if(!ok(x[1])) return; var b=o.worst[x[0]]; if(!b||x[1]>b.v) o.worst[x[0]]={v:x[1],ms:q.ms,lim:x[2]}; if(x[1]>x[2]&&!o.over) o.over={k:x[0],v:x[1],lim:x[2],ms:q.ms}; }); });
    var ST=D.stormScan(hs,msOf,h0,end); if(ST.storm&&!o.over) o.over={k:'storm',ms:ST.storm.ms}; if(ST.storm) o.storm=ST.storm.ms;
    var ms=D.limMiss(hs,!!c.lake,function(q){ return wv(q,c).v; },{ms:msOf,from:h0,to:end}); if(ms) Object.keys(ms).forEach(function(k){ if(ms[k]) o.why.push(k); });
    if(hs.some(function(q){ return !ok(q.wind); })) o.why.push('wind'); if(ST.gap) o.why.push('code');
    if(!ok(ser.at)||ser.at>c.now+5*M||c.now-ser.at>(c.fresh||FRESH)) o.why.push('old');
    o.st=o.over?'over':o.why.length?'unknown':'within'; if(o.st==='within'){ var n=D.limNear(hs,function(q){ return limAt(q,c); },!!c.lake,function(q){ return wv(q,c); }); if(n) o.near={k:n.k,v:n.v,lim:n.lim,ms:n.q.ms}; }
    return o; }
  /* καταιγίδα ως 3 ώρες μετά την επιστροφή: «κοντά»· αν λείπουν κωδικοί εκεί, δεν ξέρουμε */
  function after(ser,due,r){ if(due==null||!ser||!ser.hours||!ser.hours.length||r.st==='over') return r; var a=ser.hours.filter(function(q){ return q&&ok(q.ms); }), off=((due-a[0].ms)%H+H)%H, N=D.stormNear(a,msOf,due-off,due+AFTER,due); if(N.after){ r.stormAfter=N.after.ms; if(r.st==='within') r.near={k:'storm',ms:N.after.ms}; } if(N.gap){ r.why.push('codeafter'); r.st='unknown'; } return r; }
  function join(a){ var o={st:'within',near:null,why:[],over:null,worst:{},by:null}, top=-1; if(!a.length){ o.st='unknown'; o.why.push('empty'); return o; }
    a.forEach(function(r){ var k=rank(r); if(k>top){ top=k; o.st=r.st; o.near=r.near; o.over=r.over; o.by=r.id; } r.why.forEach(function(w){ if(o.why.indexOf(w)<0) o.why.push(w); }); Object.keys(r.worst).forEach(function(x){ if(!o.worst[x]||r.worst[x].v>o.worst[x].v) o.worst[x]=Object.assign({id:r.id},r.worst[x]); }); });
    if(o.st==='over') o.near=null; return o; }
  /* wx = {port:ser, spots:{<stage>:ser}, sea:{<seg id>:[ser,…]}}. Δύο απαντήσεις:
     points = λιμάνι (έξοδος, επιστροφή) και σημεία ψαρέματος · trip = μαζί και η διαδρομή. Χωρίς υπολογισμένη διαδρομή με στοιχεία καιρού, η trip μένει 'unknown'. */
  function trip(T,wx,c){ if(!T||!T.ok) return {points:join([]),trip:join([]),parts:[],route:'none'}; wx=wx||{}; var P=[], R=[], add=function(L,id,r){ r.id=id; L.push(r); return r; };
    add(P,'exit',span(wx.port,T.exitBy,T.exit==null?null:T.exit+AFTER,c));
    T.segs.forEach(function(s){ if(s.k==='stay') add(P,s.id,span((wx.spots||{})[s.stage],s.lo,s.hiTo,c)); });
    var due=T.retBy, pr=add(P,'return',span(wx.port,T.ret,due==null?null:due+AFTER,c)); after(wx.port,due,pr);
    P.forEach(function(r){ var m=/^stay:(.*)$/.exec(r.id); if(m) after((wx.spots||{})[m[1]],due,r); });
    var nOk=0, nSea=0; T.segs.forEach(function(s){ if(s.k!=='sea') return; nSea++; var L=(wx.sea||{})[s.id], good=s.nav==='route'&&Array.isArray(L)&&L.length; if(good) nOk++; if(!good){ add(R,s.id,{st:'unknown',near:null,why:['route'],over:null,worst:{}}); return; } L.forEach(function(x){ add(R,s.id,span(x,s.lo,s.hiTo,c)); }); });
    return {points:join(P),trip:join(P.concat(R)),parts:P.concat(R),route:!nOk?'none':nOk<nSea?'part':'all'}; }
  /* πιο νωρίς επιστροφή: ακέραιες ώρες προς τα πίσω, ως έξοδος + 2 ώρες· η πιο αργή που δίνει 'within'. again(ms) ξανακρίνει ΟΛΟ το σχέδιο */
  function earlier(exit,ret,again){ for(var t=ret-H;t>=exit+2*H;t-=H){ var r=again(t); if(r&&r.st==='within') return {ret:t,r:r}; } return null; }
  return {span:span,trip:trip,join:join,earlier:earlier}; }

/* ---------- Δείκτης: μέσος όρος του καλύτερου συνεχόμενου δίωρου, ποτέ από μισά στοιχεία ---------- */
function best2(hours,from,to){ var a=(hours||[]).filter(function(q){ return q&&ok(q.ms)&&q.ms>=from&&q.ms+H<=to; }).sort(function(x,y){ return x.ms-y.ms; }), b=null; for(var i=0;i+1<a.length;i++){ if(a[i+1].ms-a[i].ms!==H||!ok(a[i].score)||!ok(a[i+1].score)) continue; var v=(a[i].score+a[i+1].score)/2; if(!b||v>b.v) b={v:v,from:a[i].ms,to:a[i].ms+2*H}; } return b; }

/* ---------- «Πρότεινέ μου»: κατάσταση → οδήγηση → Δείκτης. Χωρίς Σπίτι: κατάσταση → Δείκτης ----------
   cand = {id, r:{st,near}, drive: λεπτά ή null, idx: αριθμός ή null, banned} */
function suggest(L,home){ var big=Infinity, a=(L||[]).filter(function(x){ return !x.banned; }).map(function(x,i){ return {x:x,i:i}; });
  a.sort(function(p,q){ var A=p.x, B=q.x, d=rank(A.r)-rank(B.r); if(d) return d; if(home){ var m=dur(A.drive), n=dur(B.drive); m=m==null?big:m; n=n==null?big:n; if(m!==n) return m<n?-1:1; } var u=ok(A.idx)?A.idx:-big, v=ok(B.idx)?B.idx:-big; if(u!==v) return u>v?-1:1; return p.i-q.i; });
  var o=a.map(function(p){ return p.x; }), w=o.filter(function(x){ return rank(x.r)===0; }); return {list:o,pick:w.length?w[0].id:null,first:w.length>1}; }
/* ίδια ώρα τοίχου, άλλες μέρες: again(ms) κρίνει την κάθε μία. Μέρα με άκυρη ώρα μένει στη λίστα ως άγνωστη */
function days(dates,hm,zone,again){ return dates.map(function(d){ var c=clock(d,hm,zone); return {date:d,ms:c&&c.kind!=='skipped'?c.ms:null,kind:c?c.kind:'bad',r:c&&c.kind!=='skipped'?again(c.ms):{st:'unknown',near:null,why:['time']}}; }); }

/* ---------- λιμάνια: πάτημα βάζει / βγάζει, κύκλος, σχέδιο, αναίρεση. Το ⓘ δεν περνά από εδώ, άρα δεν αλλάζει επιλογή ---------- */
function km(a,b){ var r=Math.PI/180, x=Math.pow(Math.sin((b.lat-a.lat)*r/2),2)+Math.cos(a.lat*r)*Math.cos(b.lat*r)*Math.pow(Math.sin((b.lon-a.lon)*r/2),2); return 12742*Math.asin(Math.min(1,Math.sqrt(x))); }
function inside(p,G){ var c=false; for(var i=0,j=G.length-1;i<G.length;j=i++){ if((G[i].lat>p.lat)!==(G[j].lat>p.lat)&&p.lon<(G[j].lon-G[i].lon)*(p.lat-G[i].lat)/(G[j].lat-G[i].lat)+G[i].lon) c=!c; } return c; }
function ports0(ids){ return {ids:(ids||[]).slice(),undo:[]}; }
function step(s,ids){ return ids.join('|')===s.ids.join('|')?s:{ids:ids,undo:s.undo.concat([s.ids]).slice(-20)}; }
function tap(s,p){ if(!p||p.blocked) return s; var i=s.ids.indexOf(p.id); return step(s,i<0?s.ids.concat([p.id]):s.ids.filter(function(x){ return x!==p.id; })); }
function many(s,list){ var ids=s.ids.slice(); list.forEach(function(p){ if(!p.blocked&&p.verified&&ids.indexOf(p.id)<0) ids.push(p.id); }); return step(s,ids); } /* μαζική επιλογή: μόνο ελεγμένες ράμπες· οι ανεπιβεβαίωτες μόνο με πάτημα */
function circle(s,c,r,all){ return pos(c)&&ok(r)&&r>0?many(s,all.filter(function(p){ return km(c,p)<=r; })):s; }
function draw(s,G,all){ return Array.isArray(G)&&G.length>=3&&G.every(pos)?many(s,all.filter(function(p){ return inside(p,G); })):s; }
function undo(s){ return s.undo.length?{ids:s.undo[s.undo.length-1],undo:s.undo.slice(0,-1)}:s; }
/* πληροφορία ράμπας: χωρίς πηγή ΚΑΙ ημερομηνία = δεν ξέρουμε. «Δεν πλήρωσα» από ψαρά δεν γίνεται «δωρεάν» */
function ramp(f){ var o={}; ['fee','access','hours','trailer','warn'].forEach(function(k){ var x=f&&f[k], g=x&&x.v!=null&&x.v!==''&&x.src&&x.date&&!(k==='fee'&&(!ok(x.v)||x.v<0||(x.v===0&&x.src==='user'))); o[k]=g?{v:x.v,src:x.src,date:x.date}:null; }); return o; }
/* ερωτηματολόγιο ράμπας: κλειστό ώσπου να περάσει το απόρρητο των port_notes (SQL με χωριστό «ναι») */
function surveyOpen(g){ return !!g&&g.privacy===true&&g.signedIn===true&&g.tripOn===false&&g.mob===false; }

/* ---------- κόστος: ένα άγνωστο κάνει άγνωστο το σύνολο ---------- */
function mul(){ var v=1; for(var i=0;i<arguments.length;i++){ if(!ok(arguments[i])||arguments[i]<0) return null; v*=arguments[i]; } return v; }
function roadCost(kms,l100,price){ return mul(kms,l100,0.01,price); }
function boatCost(T,o){ if(!T||!T.ok) return null; o=o||{}; var sea=0, stay=0, bad=false; T.segs.forEach(function(s){ if(s.k==='sea'){ if(s.min==null) bad=true; sea+=s.min; } if(s.k==='stay'){ if(s.min==null) bad=true; stay+=s.min; } }); if(bad) return null; var a=mul(sea/60,o.burn,o.price), b=stay?mul(stay/60,o.idle,o.price):0; return a==null||b==null?null:a+b; }
function cost(x){ var o={known:0,unknown:[],total:null}; ['road','boat','ramp','bait'].forEach(function(k){ var v=x&&x[k]; if(ok(v)&&v>=0) o.known+=v; else o.unknown.push(k); }); o.known=Math.round(o.known*100)/100; if(!o.unknown.length) o.total=o.known; return o; }

/* ---------- λίστα εξοπλισμού από όλες τις τεχνικές. Αναλώσιμο: αθροίζεται· εργαλείο: το μεγαλύτερο. have(id): αριθμός ή null (δεν ξέρουμε) ---------- */
function gearList(stages,have){ var m={}, o=[]; (stages||[]).forEach(function(s){ (s.gear||[]).forEach(function(g){ if(!g||!g.id) return; var n=ok(g.n)&&g.n>0?g.n:1, x=m[g.id]; if(!x){ x=m[g.id]={id:g.id,name:g.name||'',n:0,for:[]}; o.push(x); } x.n=g.use==='once'?x.n+n:Math.max(x.n,n); if(x.for.indexOf(s.id)<0) x.for.push(s.id); }); }); o.forEach(function(x){ var h=have?have(x.id):null; x.st=ok(h)?(h>=x.n?'have':'short'):'unknown'; if(x.st==='short') x.miss=x.n-h; }); return o; }

/* ---------- σχέδιο: αποθήκευση, Σχέδιο Β, έναρξη ----------
   Οι συναρτήσεις γυρίζουν νέο doc και μια λίστα fx. Τα μόνα fx που υπάρχουν είναι 'remind-cancel' και 'remind-set'. Καμία δεν ξεκινά έξοδο, δεν οπλίζει και δεν ειδοποιεί επαφή. */
function rid(id){ return 'planner:'+id+':leave'; }
function fxOf(id,T,now){ var f=[{k:'remind-cancel',id:rid(id)}]; if(T.ok&&T.remind.at!=null&&T.remind.at>now) f.push({k:'remind-set',id:rid(id),at:T.remind.at}); return f; }
function save(doc,plan,now){ if(doc&&doc.st!=='ready') return {ok:false,why:doc.st,doc:doc,fx:[]}; var T=timeline(plan); if(!T.ok) return {ok:false,why:'plan',err:T.err,doc:doc||null,fx:[]}; if(!plan.id) return {ok:false,why:'id',doc:doc||null,fx:[]}; if(doc&&doc.plan.id!==plan.id) return {ok:false,why:'id',doc:doc,fx:[]};
  return {ok:true,doc:{plan:copy(plan),rev:(doc?doc.rev:0)+1,st:'ready'},fx:fxOf(plan.id,T,now)}; }
/* Σχέδιο Β: μόνο προεπισκόπηση, δεν αλλάζει τίποτα ώσπου να πατηθεί «Δέχομαι» */
function preview(doc,plan,now){ if(!doc||doc.st!=='ready') return {ok:false,why:doc?doc.st:'nodoc'}; var a=timeline(doc.plan), b=timeline(plan); if(!b.ok) return {ok:false,why:'plan',err:b.err}; if(plan.id!==doc.plan.id) return {ok:false,why:'id'}; var d={}; ['leave','exit','arrive','ret'].forEach(function(k){ d[k]=a[k]!=null&&b[k]!=null?Math.round((b[k]-a[k])/M):null; });
  return {ok:true,base:doc.rev,plan:copy(plan),T:b,diff:d,late:b.leave!=null&&b.leave<now}; }
function accept(doc,pv,now){ if(!pv||!pv.ok) return {ok:false,why:'preview',doc:doc,fx:[]}; if(!doc||pv.base!==doc.rev) return {ok:false,why:'changed',doc:doc,fx:[]}; return save(doc,pv.plan,now); }
/* κλείσιμο του σχεδίου: αφού ξεκίνησε ΠΡΑΓΜΑΤΙΚΑ η έξοδος από την Έναρξη, ή αφού ακυρώθηκε. Μετά το σχέδιο δεν αλλάζει: προθεσμία εξόδου που τρέχει αλλάζει μόνο από την υπάρχουσα ροή ασφαλείας */
function close(doc,st){ if(!doc||doc.st!=='ready'||(st!=='started'&&st!=='cancelled')) return {ok:false,why:'state',doc:doc||null,fx:[]}; return {ok:true,doc:Object.assign(copy(doc),{st:st,rev:doc.rev+1}),fx:[{k:'remind-cancel',id:rid(doc.plan.id)}]}; }
/* προς τη φόρμα της Έναρξης: μόνο προτάσεις για να τη γεμίσει. Επαφή, όρια και προθεσμία τα διαβάζει φρέσκα η ίδια η Έναρξη */
function startDraft(doc){ if(!doc||doc.st!=='ready') return null; var T=timeline(doc.plan), s=doc.plan.stages[0]; return {plan:doc.plan.id,lat:s.spot.lat,lon:s.spot.lon,name:s.spot.name||'',tech:s.tech||'',gear:copy(s.gear||[]),durMin:T.exit!=null&&T.ret!=null?Math.round((T.ret-T.exit)/M):null}; }
/* μετά την έξοδο: πραγματικό απέναντι στο σχέδιο, σε λεπτά */
function versus(T,real){ var o={}; ['exit','arrive','ret'].forEach(function(k){ o[k]=T&&T.ok&&T[k]!=null&&real&&ok(real[k])?Math.round((real[k]-T[k])/M):null; }); return o; }

/* ---------- απόρρητο ----------
   Το Σπίτι μένει μόνο σε αυτό το κινητό, σε δικό του κλειδί, δεμένο με τον λογαριασμό. ΠΟΤΕ στο S.home (= λιμάνι: επιστροφή, καύσιμα), στο SETS (store.js) ή στο SETK (tackle-core.js). */
var HOMEK='alkyon-planner-home', ROADK='alkyon-planner-road';
function homeSet(ls,uid,h){ var p=pos(h); if(!p) return false; return ls.set(HOMEK,{uid:uid||'',lat:p.lat,lon:p.lon,name:String(h.name||'').slice(0,60)})!==false; }
function homeGet(ls,uid){ var h=ls.get(HOMEK,null); return h&&h.uid===(uid||'')&&pos(h)?h:null; }
function homeDel(ls){ ls.set(HOMEK,null); ls.set(ROADK,null); return true; }
/* ό,τι επιτρέπεται να αποθηκευτεί εκεί που συγχρονίζεται: χωρίς αφετηρία, δρόμο, υπενθύμιση ή ώρα αναχώρησης (από αυτά βγαίνει πού μένει) */
function forSync(p){ return {id:p.id,boat:p.boat?{at:p.boat.at}:null,prep:dur(p.prep),land:dur(p.land),anchor:copy(p.anchor),back:copy(p.back||null),stages:(p.stages||[]).map(function(s){ return {id:s.id,spot:copy(s.spot),tech:s.tech||'',gear:copy(s.gear||[]),stay:dur(s.stay),sea:copy(s.sea||null)}; })}; }
function forPhone(p){ return {id:p.id,start:copy(p.start||null),out:copy(p.out||null),home:copy(p.home||null),remind:dur(p.remind)}; }
function merge(sync,phone){ var ph=phone&&phone.id===sync.id?phone:{}; return Object.assign(copy(sync),{start:copy(ph.start||null),out:copy(ph.out||null),home:copy(ph.home||null),remind:dur(ph.remind)}); }
/* κοινοποίηση: κάθε σημείο είναι ιδιωτικό εκτός αν ο ίδιος το άνοιξε */
function forShare(p){ var s=forSync(p); delete s.back; s.stages.forEach(function(x,i){ var open=x.spot&&x.spot.open===true; x.spot=open?{lat:x.spot.lat,lon:x.spot.lon,name:x.spot.name||''}:{n:i+1}; delete x.sea; }); return s; }
/* αγαπημένο: χωρίς μέρα, ώρα ή καιρό. Από αγαπημένο βγαίνει ΝΕΟ σχέδιο, που θέλει νέα πρόγνωση */
function toFav(p){ var s=forSync(p); delete s.id; delete s.anchor; return s; }
function fromFav(f,id,anchor,phone){ var p=Object.assign(copy(f),{id:id,anchor:copy(anchor)}); return merge(p,phone?Object.assign(copy(phone),{id:id}):null); }

root.AlkyonPlanner={clock:clock,driveOf:driveOf,coarse:coarse,seaTime:seaTime,check:check,timeline:timeline,make:make,rank:rank,best2:best2,suggest:suggest,days:days,ports0:ports0,tap:tap,circle:circle,draw:draw,undo:undo,ramp:ramp,surveyOpen:surveyOpen,roadCost:roadCost,boatCost:boatCost,cost:cost,gearList:gearList,save:save,preview:preview,accept:accept,close:close,startDraft:startDraft,versus:versus,homeSet:homeSet,homeGet:homeGet,homeDel:homeDel,forSync:forSync,forPhone:forPhone,merge:merge,forShare:forShare,toFav:toFav,fromFav:fromFav,HOMEK:HOMEK,ROADK:ROADK};
})(typeof window!=='undefined'?window:globalThis);

/* m-planner-core, Στάδιο 1 (31/12/2026): από τα στοιχεία της εφαρμογής στη μορφή που θέλει το plannercore.js. ΧΩΡΙΣ οθόνη, δίκτυο ή ρολόι· δεν το φορτώνει κανένα αρχείο ακόμη.
   Δεν μαντεύει ποτέ: ό,τι δεν δίνει η πηγή μένει null και το core το κρίνει «άγνωστο».
   ⚠ Σήμερα η PF.getForecast ΔΕΝ επιστρέφει από ποιο κελί ήρθε ο άνεμος και το κύμα, ούτε πότε κατέβηκε το κύμα. Ώσπου να τα δώσει, κάθε πραγματική κρίση βγαίνει σωστά «άγνωστη». */
(function(root){
'use strict';
var BOX=[34.45,32.15,35.8,34.75] /* η μόνη περιοχή με αρχείο κυματοθραυστών στο route.js (BW) και με ξέρες στο shoals.js· test ότι συμφωνεί */;
var M=60000, SPACE=8 /* km ανάμεσα στα σημεία που ζητάμε καιρό πάνω στη διαδρομή: προσωρινή εκτίμηση, κάτω από 2 × (STEP − 0,5) */;
function ok(v){ return typeof v==='number'&&isFinite(v); }
function pos(p){ var lat=p&&(Array.isArray(p)?p[0]:p.lat), lon=p&&(Array.isArray(p)?p[1]:p.lon); return ok(lat)&&ok(lon)&&Math.abs(lat)<=90&&Math.abs(lon)<=180?{lat:lat,lon:lon}:null; }
function km(a,b){ var r=Math.PI/180, x=Math.pow(Math.sin((b.lat-a.lat)*r/2),2)+Math.cos(a.lat*r)*Math.cos(b.lat*r)*Math.pow(Math.sin((b.lon-a.lon)*r/2),2); return 12742*Math.asin(Math.min(1,Math.sqrt(x))); }

/* ---------- πρόγνωση → σειρά ----------
   env = {req:{lat,lon} όπως ζητήθηκε, wind:{lat,lon,at}, sea:{lat,lon,at} κελί και ΠΡΑΓΜΑΤΙΚΗ λήψη κάθε πηγής, fc: η απάντηση της PF.getForecast, zone}.
   zone(ms) = διαφορά του τόπου από UTC σε λεπτά, από τη ζώνη ώρας του. Υποχρεωτικό: το fc.tz είναι ΜΙΑ διαφορά για όλες τις μέρες, άρα μετά από αλλαγή ώρας δεν ξέρουμε τι σημαίνει η ώρα, και εκείνες οι ώρες βγαίνουν άγνωστες.
   q.t = ώρα τόπου «YYYY-MM-DDTHH:MM», fc.tz = λεπτά από UTC. Χωρίς έγκυρο tz καμία ώρα. waveOff null στην PF σημαίνει ότι το wave ΕΙΝΑΙ το κύμα ανοιχτά (δεν υπάρχει τοπική εκτίμηση). */
function cell(c){ var p=pos(c); return {lat:p?p.lat:null,lon:p?p.lon:null,at:c&&ok(c.at)?c.at:null}; }
function fits(fc,zone,ms){ return typeof zone==='function'&&zone(ms)===fc.tz; }
function hoursOf(d){ return d&&Array.isArray(d.hours)?d.hours:[]; }
function daysOf(fc){ return (Array.isArray(fc.past)?fc.past:[]).concat(Array.isArray(fc.days)?fc.days:[]); }
function series(env){ var q=pos(env&&env.req), fc=env&&env.fc, o={lat:q?q.lat:null,lon:q?q.lon:null,src:{wind:cell(env&&env.wind),sea:cell(env&&env.sea)},hours:[]}; if(!fc||!ok(fc.tz)||Math.abs(fc.tz)>14*60) return o;
  daysOf(fc).forEach(function(d){ hoursOf(d).forEach(function(h){ if(!h||!/^\d{4}-\d\d-\d\dT\d\d:\d\d/.test(h.t||'')) return; var ms=Date.parse(h.t.slice(0,16)+':00Z')-fc.tz*M; if(!ok(ms)||!fits(fc,env.zone,ms)) return;
    o.hours.push({ms:ms,wind:h.wind,gust:h.gust,wave:h.wave,waveOff:h.waveOff!=null?h.waveOff:h.wave,code:h.code,score:ok(h.score)?h.score:null}); }); }); return o; }
/* νύχτα από την ίδια πρόγνωση: true / false, ή null όταν λείπει η μέρα ή η δύση (το core τότε βάζει τα αυστηρότερα όρια) */
function nightOf(fc,zone){ var D={}; if(fc&&ok(fc.tz)) daysOf(fc).forEach(function(d){ if(d&&d.date&&ok(d.rise)&&ok(d.set)) D[d.date]=d; }); return function(ms){ if(!ok(ms)||Math.abs(ms)>8e15||!fc||!ok(fc.tz)||!fits(fc,zone,ms)) return null; var s=new Date(ms+fc.tz*M).toISOString(), d=D[s.slice(0,10)], m=+s.slice(11,13)*60+ +s.slice(14,16); return d?m>=d.set||m<d.rise:null; }; }
/* τωρινά όρια, από το σκάφος που διάλεξε. Τίποτα δεν συμπληρώνεται με προεπιλογή */
function ctx(o){ var L=o&&o.lims; return {now:o&&ok(o.now)?o.now:null,boat:true,lims:L&&['wind','gust','wave'].every(function(k){ return ok(L[k])&&L[k]>0; })?{wind:L.wind,gust:L.gust,wave:L.wave}:null,nightStrict:!!(o&&o.nightStrict),night:nightOf(o&&o.fc,o&&o.zone)}; }

/* ---------- AlkyonRoute.plan → σκέλος ----------
   res = ό,τι έδωσε η plan(), opt = ΤΟ ΙΔΙΟ αντικείμενο που της δόθηκε {minDepth, shoals} και shoalsLoaded:true μόνο όταν η λίστα ξερών φορτώθηκε στ' αλήθεια (η shoalsP() δίνει [] και σε αποτυχία). Δεκτή ΜΟΝΟ ολόκληρη γραμμή με ακριβή ακτή (OSM), φορτωμένα τεχνητά εμπόδια, ελάχιστο βάθος και λίστα ξερών.
   Ευθεία, unsafe, μόνο πλέγμα, κομμένη, μισή ακτή ή άγνωστα εμπόδια: ούτε γραμμή ούτε χρόνος. Και η δεκτή είναι εκτίμηση: hazards μένει ΠΑΝΤΑ null, γιατί το route.js δεν ξέρει ό,τι δεν είναι στον χάρτη. */
function route(res,from,to,opt){ var why=[], a=pos(from), b=pos(to), L=res&&Array.isArray(res.pts)?res.pts.map(pos):null, no=function(w){ why.push(w); };
  if(!a||!b) no('ends'); if(!res) no('none'); else { if(res.err) no('err-'+res.err); if(res.straight) no('straight'); if(!L||L.length<2||!L.every(Boolean)) no('line'); if(res.unsafe) no('unsafe'); if(res.coast!=='osm') no(res.coast==='partial'?'coast-part':res.coast==='grid'?'coast-grid':'coast-none'); if(res.bw!=='ok') no(res.bw==='fail'?'obstacles-fail':'obstacles-none'); /* 'ok' βγαίνει και όταν το κουτί αναζήτησης απλώς ακουμπά την περιοχή */ else if(L&&L.every(Boolean)&&!L.every(function(p){ return p.lat>=BOX[0]&&p.lat<=BOX[2]&&p.lon>=BOX[1]&&p.lon<=BOX[3]; })) no('obstacles-none'); if(res.harbour) no('harbour'); if(res.startGap) no('startgap'); if(res.cut) no('cut');
    if(!res.safety||!opt||!(opt.minDepth>0)) no('depth'); if(!opt||!Array.isArray(opt.shoals)||opt.shoalsLoaded!==true) no('shoals'); if(!(ok(res.len)&&res.len>0)) no('length'); }
  if(!why.length&&(km(L[0],a)>0.3||km(L[L.length-1],b)>0.3)) no('ends');
  if(!why.length){ for(var i=1,d=0;i<L.length;i++) d+=km(L[i-1],L[i]); if(Math.abs(d-res.len/1000)>Math.max(0.1,d*0.05)) no('length'); }
  if(why.length) return {ok:false,why:why,nav:null,nm:null,notes:[]};
  var n=['uncharted']; if(res.nearBw) n.push('near-breakwater'); if(res.nearCoast) n.push('near-coast'); if(res.endHaz&&res.endHaz.length) n.push('rocks-at-end'); return {ok:true,why:[],nav:{k:'route',pts:L,hazards:null},nm:res.len/1852,notes:n}; }
/* σκέλος για το σχέδιο: χρόνος που έγραψε ο χρήστης, αλλιώς μόνο από δεκτή διαδρομή και ταχύτητα */
function sea(r,o){ var P=root.AlkyonPlanner, u=o&&ok(o.user)&&o.user>=0, t=P.seaTime(u?{user:o.user,userHi:o.userHi}:r&&r.ok?{kind:'route',nm:r.nm,kn:o&&o.kn}:{kind:'none'}); return {min:t.min,hi:t.hi,nav:r&&r.ok?r.nav:null}; }
/* σημεία όπου πρέπει να ζητηθεί καιρός: αρχή, τέλος και ανά SPACE km ΠΑΝΩ στη γραμμή */
function points(nav){ var L=nav&&Array.isArray(nav.pts)?nav.pts.map(pos):[]; if(L.length<2||!L.every(Boolean)) return []; var o=[L[0]], left=SPACE; for(var i=1;i<L.length;i++){ var a=L[i-1], b=L[i], d=km(a,b), x=left; while(x<d){ o.push({lat:a.lat+(b.lat-a.lat)*x/d,lon:a.lon+(b.lon-a.lon)*x/d}); x+=SPACE; } left=x-d; } o.push(L[L.length-1]); return o; }

root.AlkyonPlannerAdapt={series:series,nightOf:nightOf,ctx:ctx,route:route,sea:sea,points:points,BOX:BOX};
})(typeof window!=='undefined'?window:globalThis);

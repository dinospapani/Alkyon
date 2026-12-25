/* Alkyon · m-sect-drift-a (25/12/2026, Dinos 24/12 16:48 «Ναι σε όλα» σημείο 4 · 25/12 06:06 «συνέχισε χωρίς το ναι μου»):
   πλέγμα βάθους που ΑΚΟΛΟΥΘΕΙ τη βάρκα, για τη νέα Τομή βυθού από σκάφος. Καθαρή λογική: χωρίς DOM, δίκτυο ή ρολόι.
   ΔΕΝ φορτώνεται ακόμη από την εφαρμογή· η σύνδεση με τον πραγματικό φορτωτή (section.js) γίνεται στον κλάδο της οθόνης.
   make({load, …αριθμοί}) → {update, prefetch, at, state, clear}.
     load(b) → Promise<grid | null>. b = {w, e, s, n, lat, lon, halfM}. grid = {w, h, x0, y0, dx, dy, data, nodata?, land?} (όπως του section.js:
       κέντρο κελιού i στο x0 + (i + 0,5)·dx· το dy μπορεί να είναι αρνητικό· θετική τιμή = βάθος σε m). null = «δεν υπάρχει κάλυψη εδώ».
     update({lat, lon, kn, now}) σε κάθε χτύπο. now = ΜΟΝΟΤΟΝΟ ms του καλούντος (ίδια κλίμακα σε κάθε κλήση).
   Κανόνες (έλεγχος κανόνα 5, 25/12):
   - Ένα αίτημα γύρω από τη βάρκα τη φορά (και, χωριστά, ένα προφόρτωσης). Αίτημα που δεν γύρισε σε loadTimeoutMs μετρά ως αποτυχία και ελευθερώνει τη θέση· αν γυρίσει αργότερα, κρίνεται όπως κάθε απάντηση.
   - Απάντηση γίνεται δεκτή μόνο αν η βάρκα είναι ΜΕΣΑ της και πιο μακριά από την άκρη της απ' ό,τι στο τωρινό πλέγμα. Τα όρια βγαίνουν από το ίδιο το πλέγμα
     (ο φορτωτής μπορεί να γυρίσει πλέγμα με άλλο κέντρο), ποτέ από το αίτημα.
   - Αποτυχία: το παλιό πλέγμα μένει όσο η βάρκα είναι μέσα του· ξαναδοκιμή μετά από retryMs ×2 ως retryMaxMs. Η αναμονή μηδενίζεται όταν τελειώσει η πορεία
     ή όταν η βάρκα βγει από κάθε πλέγμα.
   - Σε πορεία (πάνω από maxKn, ώσπου να πέσει κάτω από resumeKn) δεν φορτώνει γύρω από τη βάρκα· το prefetch (γύρω από στόχο) φορτώνει και σε πορεία.
   - at(): ΠΟΤΕ 0 αντί για «άγνωστο», ποτέ τιμή έξω από το πλέγμα, ποτέ παρεμβολή με κελί χωρίς δεδομένα. Στεριά ('land') μόνο από τη μάσκα του πλέγματος ή όταν και τα 4 γύρω κελιά είναι αρνητικά (υψόμετρο)· έστω ένα κελί ≤ 0 αλλιώς = 'no-data' (το 0 μπορεί να είναι «άγνωστο»· δίπλα στην ακτή δεν δίνεται αριθμός).
     resM = μέγεθος κελιού σε μέτρα: με κελί 100 m μια ξέρα 50 m δεν φαίνεται, η οθόνη το λέει («περίπου»).
   Όρια: κανένα πραγματικό δίκτυο ή συσκευή δεν δοκιμάστηκε· οι αριθμοί (sectcfg.grid) είναι υπόθεση. */
(function(root,factory){ var node=(typeof module==='object'&&module.exports), A=root&&root.AK||{},
    geo=node?require('./sectgeo.js'):(root.AKSectGeo||A.sectGeo), cfg=node?require('./sectcfg.js'):(root.AKSectCfg||A.sectCfg);
  if(!geo||!cfg) throw new Error('sectgrid: λείπουν sectgeo.js / sectcfg.js (φορτώνονται πρώτα)'); var X=factory(geo,cfg);
  if(node) module.exports=X; else { root.AKSectGrid=X; if(root.AK) root.AK.sectGrid=X; } })(this,function(G,CFG){
'use strict';
var M=G.R*Math.PI/180;   /* μέτρα ανά μοίρα πλάτους */
function ll(p){ return !!p&&G.num(p.lat)&&G.num(p.lon)&&Math.abs(p.lat)<=90&&Math.abs(p.lon)<=180; }
/* όρια ενός πλέγματος από τα δικά του στοιχεία· null αν δεν έχει το σχήμα */
function bounds(g){ if(!g||!(g.w>=2)||!(g.h>=2)||!G.num(g.x0)||!G.num(g.y0)||!G.num(g.dx)||!G.num(g.dy)||!g.dx||!g.dy||!g.data||!(g.data.length>=g.w*g.h)) return null;
  var xa=g.x0+0.5*g.dx, xb=g.x0+(g.w-0.5)*g.dx, ya=g.y0+0.5*g.dy, yb=g.y0+(g.h-0.5)*g.dy;   /* κέντρα των ακραίων κελιών: μέσα σε αυτά γίνεται παρεμβολή */
  return {w:Math.min(xa,xb),e:Math.max(xa,xb),s:Math.min(ya,yb),n:Math.max(ya,yb)}; }
/* πόσα μέτρα ΜΕΣΑ από την πιο κοντινή άκρη είναι το σημείο (αρνητικό = έξω) */
function edgeM(b,lat,lon){ var k=Math.max(1e-6,Math.cos(lat*Math.PI/180)); return Math.min((lon-b.w)*M*k,(b.e-lon)*M*k,(lat-b.s)*M,(b.n-lat)*M); }
function resM(g){ var la=g.y0+g.h*g.dy/2; return Math.round(Math.max(Math.abs(g.dx)*M*Math.max(1e-6,Math.cos(la*Math.PI/180)),Math.abs(g.dy)*M)); }
/* βάθος με διγραμμική παρεμβολή, αυστηρά: {z} ή {why}. maxAbs: τιμή πάνω από αυτό = χωρίς δεδομένα */
function depth(g,lat,lon,maxAbs){ var x=(lon-g.x0)/g.dx-0.5, y=(lat-g.y0)/g.dy-0.5, i=Math.floor(x), j=Math.floor(y), fx=x-i, fy=y-j;
  var EPS=1e-6; if(x<0&&x>-EPS) x=0; if(y<0&&y>-EPS) y=0; if(x>g.w-1&&x<g.w-1+EPS) x=g.w-1; if(y>g.h-1&&y<g.h-1+EPS) y=g.h-1;   /* ακριβώς πάνω στα όρια (στρογγύλεμα): μέσα */
  i=Math.floor(x); j=Math.floor(y); if(i>=g.w-1&&x<=g.w-1) i=g.w-2; if(j>=g.h-1&&y<=g.h-1) j=g.h-2; fx=x-i; fy=y-j;
  if(!(i>=0&&j>=0&&i+1<=g.w-1&&j+1<=g.h-1)) return {why:'outside'};
  if(g.land){ var cx=Math.floor((lon-g.x0)/g.dx), cy=Math.floor((lat-g.y0)/g.dy); if(cx>=0&&cy>=0&&cx<g.w&&cy<g.h&&g.land[cy*g.w+cx]===1) return {why:'land'}; }
  function v(a,b){ var q=g.data[b*g.w+a]; return (g.nodata!=null&&q===g.nodata)||!G.num(q)||Math.abs(q)>maxAbs?null:q; }
  var a=v(i,j), b=v(i+1,j), c=v(i,j+1), d=v(i+1,j+1); if(a==null||b==null||c==null||d==null) return {why:'no-data'};
  if(a<0&&b<0&&c<0&&d<0) return {why:'land'};   /* υψόμετρο και στα 4: στεριά */
  if(a<=0||b<=0||c<=0||d<=0) return {why:'no-data'};   /* 0 μπορεί να είναι «άγνωστο» (ο παλιός κώδικας το γράφει έτσι): ούτε στεριά ούτε αριθμός από παρεμβολή με αυτό */
  return {z:a*(1-fx)*(1-fy)+b*fx*(1-fy)+c*(1-fx)*fy+d*fx*fy}; }

function make(opt){ opt=opt||{}; var c={}, k; for(k in CFG.grid) c[k]=CFG.grid[k]; for(k in opt) if(Object.prototype.hasOwnProperty.call(c,k)&&G.num(opt[k])) c[k]=opt[k];
  var load=typeof opt.load==='function'?opt.load:null;
  var grids=[], pre=null, req=null, preReq=null, seq=0, epoch=0, fail={n:0,until:0,err:null}, transit=false, boat=null, lastNow=null, had=false;
  function bbox(lat,lon){ var R=c.halfM/M, kk=Math.max(1e-6,Math.cos(lat*Math.PI/180)); return {w:+(lon-R/kk).toFixed(5),e:+(lon+R/kk).toFixed(5),s:+(lat-R).toFixed(5),n:+(lat+R).toFixed(5),lat:lat,lon:lon,halfM:c.halfM}; }
  function best(lat,lon){ var o=null, i, e; for(i=0;i<grids.length;i++){ e=edgeM(grids[i].b,lat,lon); if(e>=0&&(!o||e>o.e)) o={g:grids[i],e:e}; } return o; }
  function failed(err){ fail.n++; fail.err=err; fail.until=(lastNow==null?0:lastNow)+Math.min(c.retryMaxMs,c.retryMs*Math.pow(2,fail.n-1)); }
  /* απάντηση (και αργοπορημένη): μπαίνει μόνο αν ωφελεί */
  function accept(g){ var b=bounds(g); if(!b) return false; var it={g:g,b:b,res:resM(g)};
    if(boat){ var e=edgeM(b,boat.lat,boat.lon), cur=best(boat.lat,boat.lon); if(e<0||(cur&&e<=cur.e)) return false; }
    grids.push(it);
    if(boat) grids.sort(function(p,q){ return edgeM(q.b,boat.lat,boat.lon)-edgeM(p.b,boat.lat,boat.lon); });
    while(grids.length>c.keep) grids.pop(); return true; }
  function call(b){ var p; try{ p=Promise.resolve(load(b)); }catch(e){ p=Promise.reject(e); } return p; }
  function start(lat,lon,now){ var id=++seq, ep=epoch; req={id:id,t0:now};
    call(bbox(lat,lon)).then(function(g){ if(ep!==epoch) return;   /* clear() στο μεταξύ: η απάντηση πετιέται */
      var mine=req&&req.id===id; if(mine) req=null;
      if(g==null){ if(mine) failed('no-cover'); return; }
      if(accept(g)){ fail.n=0; fail.until=0; fail.err=null; } else if(mine) failed('useless');   /* πλέγμα που δεν περιέχει τη βάρκα ή δεν έχει το σχήμα */
    },function(){ if(ep===epoch&&req&&req.id===id){ req=null; failed('net'); } }); }
  /* η προφόρτωση έχει ΔΙΚΗ της θέση αιτήματος: δεν μπλοκάρει ούτε τιμωρεί το πλέγμα της βάρκας. Μπαίνει μόνο η απάντηση του ΤΕΛΕΥΤΑΙΟΥ αιτήματος προφόρτωσης */
  function startPre(lat,lon,now){ var id=++seq, ep=epoch; preReq={id:id,t0:now};
    call(bbox(lat,lon)).then(function(g){ if(ep!==epoch||!preReq||preReq.id!==id) return; preReq=null; var b=bounds(g); if(b) pre={g:g,b:b,res:resM(g)}; },function(){ if(ep===epoch&&preReq&&preReq.id===id) preReq=null; }); }
  function out(state,why,cur,need){ return {state:state,why:why||[],loading:!!req,preLoading:!!preReq,edgeM:cur?Math.round(cur.e):null,resM:cur?cur.g.res:null,retryInMs:!req&&need&&lastNow!=null&&fail.until>lastNow?fail.until-lastNow:0,err:fail.err,fails:fail.n,n:grids.length,pre:!!pre}; }
  function update(o){ if(!o||!ll(o)||!G.num(o.now)) return out('none',['bad-input'],null,false);
    if(lastNow!=null&&o.now<lastNow){ fail.until=o.now+Math.max(0,Math.min(fail.until-lastNow,c.retryMaxMs)); if(req) req.t0=o.now; if(preReq) preReq.t0=o.now; }   /* το ρολόι του καλούντος ξανάρχισε: η αναμονή που έμενε κρατιέται */
    boat={lat:o.lat,lon:o.lon}; lastNow=o.now;
    if(G.num(o.kn)){ if(o.kn>c.maxKn) transit=true; else if(transit&&o.kn<c.resumeKn){ transit=false; fail.until=0; } }   /* χωρίς ταχύτητα: ό,τι ίσχυε */
    if(req&&o.now-req.t0>c.loadTimeoutMs){ req=null; failed('timeout'); }
    if(preReq&&o.now-preReq.t0>c.loadTimeoutMs) preReq=null;
    if(!load) return out('none',['no-loader'],null,false);
    var cur=best(o.lat,o.lon);
    if(!cur&&pre&&edgeM(pre.b,o.lat,o.lon)>=0){ grids.unshift(pre); pre=null; while(grids.length>c.keep) grids.pop(); cur=best(o.lat,o.lon); }   /* έφτασες στο προφορτωμένο */
    if(!cur&&had){ fail.until=Math.min(fail.until,o.now); }   /* μόλις βγήκες από κάθε πλέγμα: δοκιμή αμέσως */
    had=!!cur;
    var v=G.num(o.kn)?G.ms(Math.max(0,o.kn)):0, margin=Math.min(c.marginMaxM,Math.max(c.marginM,v*c.leadSec)), need=!cur||cur.e<margin;
    if(need&&!req&&!transit&&o.now>=fail.until) start(o.lat,o.lon,o.now);
    if(cur) return out(need?'edge':'ok',need&&!req&&fail.n?[fail.err]:[],cur,need);
    if(transit) return out('transit',[],null,need);
    if(req) return out('loading',[],null,need);
    return out('failed',[fail.err||'net'],null,need); }
  /* προφόρτωση γύρω από στόχο (και σε πορεία, πριν χαθεί το σήμα). false αν τρέχει ήδη αίτημα ή ο στόχος είναι ήδη καλυμμένος */
  function prefetch(o){ if(!load||!o||!ll(o)||!G.num(o.now)) return false; lastNow=lastNow==null?o.now:Math.max(lastNow,o.now); if(preReq&&o.now-preReq.t0<=c.loadTimeoutMs) return false;
    var i; for(i=0;i<grids.length;i++) if(edgeM(grids[i].b,o.lat,o.lon)>=c.marginM) return false; if(pre&&edgeM(pre.b,o.lat,o.lon)>=c.marginM) return false;
    startPre(o.lat,o.lon,o.now); return true; }
  function at(lat,lon){ if(!ll({lat:lat,lon:lon})) return {ok:false,z:null,why:['bad-input'],resM:null};
    var all=pre?grids.concat([pre]):grids, o=null, i, e, why='no-grid'; if(!all.length) return {ok:false,z:null,why:['no-grid'],resM:null};
    all=all.map(function(it){ return {it:it,e:edgeM(it.b,lat,lon)}; }).filter(function(q){ return q.e>=0; }).sort(function(p,q){ return q.e-p.e; });
    if(!all.length) return {ok:false,z:null,why:['outside'],resM:null};
    for(i=0;i<all.length;i++){ e=depth(all[i].it.g,lat,lon,c.maxAbsZ); if(e.z!=null) return {ok:true,z:e.z,why:[],resM:all[i].it.res}; if(!o) o=e.why; if(e.why==='land') break; }   /* η στεριά του καλύτερου πλέγματος είναι τελική· σε άλλο πλέγμα συνεχίζει μόνο για κενό */
    return {ok:false,z:null,why:[o||why],resM:null}; }
  function clear(){ epoch++; grids=[]; pre=null; req=null; preReq=null; fail={n:0,until:0,err:null}; transit=false; boat=null; lastNow=null; had=false; }
  return {update:update,prefetch:prefetch,at:at,clear:clear,cfg:c,_n:function(){ return {grids:grids.length,pre:!!pre,req:!!req,transit:transit,fails:fail.n}; }}; }
return {make:make,bounds:bounds,edgeM:edgeM,depth:depth,resM:resM};
});

/* Alkyon 4 · nav-safety (§19, 3/12/2026): βοηθήματα για το «Πήγαινε εκεί».
   - xte: πόσο απέχεις από τη γραμμή της διαδρομής (m) και ποιο είναι το επόμενο σημείο της
   - cue: «Στρίψε 15° δεξιά» / «Στην πορεία» από την πορεία του GPS (COG) προς το επόμενο σημείο
   - status: τι λέει η μπάρα για την ασφάλεια της διαδρομής (ρηχά/ξέρες, χωρίς δεδομένα, ευθεία)
   Ρυθμίσεις (Βάρκα): alkyon-route-md = ελάχιστο βάθος (m, 0 = όχι, προεπιλογή 3) · alkyon-route-dev = όριο απόκλισης (m, 0 = όχι, προεπιλογή 100).
   Ενδεικτικό: δεν αντικαθιστά ναυτικούς χάρτες. */
(function(){
'use strict';
var B=window.AK, T=B.T;
var MD_DEF=3, DEV_DEF=100, ON_COURSE=10, ARRIVE_WP=30, MIN_SPD=0.8; /* m/s ≈ 1,5 kn: κάτω από αυτό η πορεία του GPS δεν είναι αξιόπιστη */
function cfg(){ var ls=B.ls, md=+ls.get('alkyon-route-md',MD_DEF), dv=+ls.get('alkyon-route-dev',DEV_DEF); return {md:isFinite(md)&&md>=0?md:MD_DEF,dev:isFinite(dv)&&dv>=0?dv:DEV_DEF}; }
/* τοπική προβολή σε μέτρα γύρω από το f */
function xy(f,p){ var r=Math.PI/180, k=6371000; return [(p[1]-f.lon)*r*k*Math.cos(f.lat*r),(p[0]-f.lat)*r*k]; }
/* pts = [[lat,lon],…] (≥ 2) · f = {lat,lon} → {d: απόσταση από τη γραμμή (m), seg: δείκτης τμήματος, next: [lat,lon] επόμενο σημείο} */
function xte(pts,f){ if(!pts||pts.length<2||!f) return null; var best=null;
  for(var i=0;i<pts.length-1;i++){ var a=xy(f,pts[i]), b=xy(f,pts[i+1]), vx=b[0]-a[0], vy=b[1]-a[1], L2=vx*vx+vy*vy, t=L2?Math.max(0,Math.min(1,-(a[0]*vx+a[1]*vy)/L2)):0,
    px=a[0]+vx*t, py=a[1]+vy*t, d=Math.hypot(px,py); if(!best||d<best.d-0.01) best={d:d,seg:i,t:t}; }
  var n=best.seg+1; /* αν είσαι σχεδόν πάνω στο επόμενο σημείο, στόχος το μεθεπόμενο */
  if(n<pts.length-1){ var q=xy(f,pts[n]); if(Math.hypot(q[0],q[1])<ARRIVE_WP) n++; }
  best.next=pts[n]; return best; }
function brg(f,p){ var r=Math.PI/180, y=Math.sin((p[1]-f.lon)*r)*Math.cos(p[0]*r), x=Math.cos(f.lat*r)*Math.sin(p[0]*r)-Math.sin(f.lat*r)*Math.cos(p[0]*r)*Math.cos((p[1]-f.lon)*r); return (Math.atan2(y,x)/r+360)%360; }
/* cog: πορεία GPS (°) · spd: m/s → {turn: μοίρες (+ δεξιά, − αριστερά, στρογγυλεμένες στις 5), txt} ή null όταν η πορεία δεν είναι αξιόπιστη */
function cue(pts,f,cog,spd){ if(cog==null||!isFinite(cog)||!(spd>=MIN_SPD)) return null; var x=xte(pts,f); if(!x) return null;
  var want=brg(f,x.next), diff=((want-cog+540)%360)-180, a=Math.abs(diff);
  if(a<=ON_COURSE) return {turn:0,want:Math.round(want),txt:T('Στην πορεία · ενδεικτική οδηγία','On course · indicative cue')}; /* routefix 8 */
  var deg=Math.min(180,Math.round(a/5)*5);
  return {turn:diff>0?deg:-deg,want:Math.round(want),txt:T('Στρίψε ','Turn ')+deg+'° '+(diff>0?T('δεξιά','right'):T('αριστερά','left'))+T(' · ενδεικτική οδηγία',' · indicative cue')}; }
/* res: αποτέλεσμα του AlkyonRoute.plan (ή {err:'fetch'} όταν δεν φορτώθηκε το πλέγμα) · clr: απόσταση από στεριά (0 = ευθεία χωρίς έλεγχο) */
/* m-breakwater (Dinos 26/12/2026): το πιο σοβαρό μήνυμα (ως δύο) και τα υπόλοιπα στο more, που ανοίγουν με άγγιγμα.
   Σειρά: ευθεία πάνω σε κυματοθραύστη → χωρίς τα όρια (unsafe) → σταματά πριν → λείπει το αρχείο → ξεκινά πιο πέρα → τα παλιά → κοντά στο σημείο / μπορεί να λείπουν.
   bwLn = η ευθεία (όταν δεν υπάρχει διαδρομή) περνά από γνωστό κυματοθραύστη · end = είσαι στο τέλος κομμένης διαδρομής */
function status(res,clr,md,bwLn,end){ var o=bwLn?null:status0(res,clr,md), a=[], w=false, n=0, r=res||{};
  function add(el,en,warn){ a.push(T(el,en)); if(warn){ w=true; n=a.length; } }
  if(bwLn&&!clr) add('⚠ Η ευθεία προς το σημείο περνά από κυματοθραύστη και δεν σχεδιάζεται. Μην πας ευθεία. Χωρίς έλεγχο στεριάς και βάθους.','⚠ The straight line to the point passes a breakwater and is not drawn. Do not go straight. No land or depth check.',true);
  else if(bwLn&&!res) add('⚠ Υπολογίζω διαδρομή. Μην πας ευθεία: υπάρχει κυματοθραύστης.','⚠ Working out a route. Do not go straight: there is a breakwater.',true);
  else if(bwLn) add('⚠ Δεν βρέθηκε διαδρομή. Η ευθεία προς το σημείο περνά από κυματοθραύστη και δεν σχεδιάζεται. Μην πας ευθεία.','⚠ No route found. The straight line to the point passes a breakwater and is not drawn. Do not go straight.',true);
  if(end&&r.cut) cutMsg(); if(o&&r.unsafe){ a.push(o.txt); w=true; o=null; }
  if(r.cut&&!end) cutMsg();
  function cutMsg(){ var m=mTxt(r.cut.d); if(end) add('⚠ Τέλος διαδρομής, '+m+' πριν από το σημείο'+(r.cut.bw?': κυματοθραύστης. Μη συνεχίσεις ευθεία.':'. Από εδώ δεν βρέθηκε καθαρός δρόμος.'),'⚠ End of route, '+m+' short of the point'+(r.cut.bw?': breakwater. Do not go straight on.':'. No clear way found from here.'),true);
    else if(r.cut.bw) add('⚠ Η διαδρομή σταματά '+m+' πριν: κυματοθραύστης. Ρηχά, ίσως λουόμενοι.','⚠ Route stops '+m+' short: breakwater. Shallow, possible swimmers.',true);
    else add('⚠ Η διαδρομή σταματά '+m+' πριν: δεν βρέθηκε καθαρός δρόμος ως το σημείο.','⚠ Route stops '+m+' short: no clear way found to the point.',true); }
  if(r.bw==='fail') add('⚠ Δεν φορτώθηκαν οι κυματοθραύστες: η διαδρομή μπορεί να περνά από πάνω τους. Μην την ακολουθήσεις κοντά στην ακτή.','⚠ Breakwaters did not load: the route may pass over them. Do not follow it close to shore.',true);
  if(r.startGap) add('⚠ Η διαδρομή ξεκινά '+mTxt(r.startGap)+' από εσένα. Το κομμάτι ως εκεί δεν ελέγχθηκε.','⚠ The route starts '+mTxt(r.startGap)+' from you. The part up to there was not checked.',true);
  if(o){ if(o.lvl==='warn') w=true; a.push(o.txt); }
  if(r.nearBw&&!(r.cut&&r.cut.bw)) add('Κοντά στο σημείο υπάρχει κυματοθραύστης: ρηχά, ίσως λουόμενοι.','There is a breakwater near the point: shallow, possible swimmers.');
  if(r.nearCoast||r.nearBw||bwLn||r.cut||r.startGap) add('Κάποιοι κυματοθραύστες μπορεί να λείπουν. Κοντά στην ακτή πήγαινε σιγά και με το μάτι.','Some breakwaters may be missing. Close to shore, go slowly and keep a lookout.');
  n=Math.max(1,Math.min(2,n)); /* δύο σοβαρά φαίνονται και τα δύο, ποτέ κρυμμένα πίσω από το «+N» */
  return a.length?{lvl:w?'warn':'info',txt:a.slice(0,n).join('\n'),more:a.slice(n)}:null; }
/* μικρές αποστάσεις πάντα σε μέτρα (ή πόδια/γιάρδες): ποτέ «0,0 nm πριν» */
function mTxt(m){ var U=window.AlkyonUnits, k=U&&U.cfg&&U.cfg.dist, r=m<100?Math.max(5,Math.round(m/5)*5):Math.round(m/10)*10; if(m>=1000){ if(k&&k!=='km'&&U.dist) try{ return U.dist(m/1000); }catch(e){} return T((m/1000).toFixed(1).replace('.',','),(m/1000).toFixed(1))+' km'; } return k==='mi'?Math.max(5,Math.round(m*1.09361/5)*5)+' yd':r+' m'; }
function status0(res,clr,md){
  if(!clr) return {lvl:'warn',txt:T('⚠ Ευθεία γραμμή χωρίς έλεγχο στεριάς και βάθους','⚠ Straight line, no land or depth check')};
  if(!res) return null;
  if(res.err==='nopath') return {lvl:'warn',txt:T('⚠ Δεν βρέθηκε διαδρομή στη θάλασσα: ευθεία γραμμή, πρόσεχε','⚠ No sea route found: straight line, take care')};
  if(res.err) return {lvl:'warn',txt:T('⚠ Χωρίς δεδομένα βάθους εδώ: ευθεία γραμμή, πρόσεχε ρηχά και ξέρες','⚠ No depth data here: straight line, watch for shallows and rocks')};
  if(res.unsafe&&!(res.pts&&res.pts.length>1)) return {lvl:'warn',txt:T('⚠ Δεν βρέθηκε διαδρομή μακριά από ρηχά ή ξέρες: ευθεία γραμμή, πρόσεχε','⚠ No route away from shallows or rocks found: straight line, take care')}; /* review R2 */
  if(res.unsafe){ var nb=res.bad||[], sh=nb.some(function(x){ return x[1]===1; }), ob=nb.some(function(x){ return x[1]===2; });
    return {lvl:'warn',txt:T('⚠ Δεν βρέθηκε διαδρομή που να μένει μακριά από ','⚠ No route found that stays away from ')+(sh&&ob?T('ρηχά και εμπόδια','shallows and hazards'):ob?T('εμπόδια (ξέρες, βράχια, ναυάγια)','hazards (rocks, wrecks)'):T('ρηχά','shallows'))+T('. Η κόκκινη διακεκομμένη περνά από τα σημάδια ⚠.','. The red dashed line passes the ⚠ marks.')}; } /* routefix 5: λέει τι λείπει */
  /* route-safe (3/12/2026): χωρίς ακτογραμμή OSM (χωρίς σύνδεση) ή χωρίς δρόμο μέσα/έξω από το λιμάνι */
  if(res.coast==='grid') return {lvl:'warn',txt:T('⚠ Χωρίς ακριβή ακτογραμμή (χωρίς σύνδεση): κράτα απόσταση από ακτές, λιμάνια και κυματοθραύστες','⚠ No exact coastline (offline): keep clear of coasts, harbours and breakwaters')};
  if(res.coast==='partial') return {lvl:'warn',txt:T('⚠ Λείπει ακτογραμμή σε μέρος της περιοχής: κράτα απόσταση από ακτές, λιμάνια και κυματοθραύστες','⚠ Coastline missing in part of the area: keep clear of coasts, harbours and breakwaters')}; /* routefix 3 */
  if(res.harbour==='fail') return {lvl:'warn',txt:T('⚠ Δεν βρέθηκε δρόμος μέσα/έξω από το λιμάνι: πρόσεχε κυματοθραύστες','⚠ No way in/out of the harbour found: watch for breakwaters')};
  if(md>0&&res.safety&&(res.safety.shallow||res.safety.shoals)) return {lvl:'info',txt:T('Σχεδιάστηκε μακριά από τα χαρτογραφημένα ρηχά (κάτω από ','Planned away from the charted shallows (under ')+depthTxt(md)+T(') και βράχια που γνωρίζει· πολλά δεν είναι χαρτογραφημένα',') and rocks it knows of; many are not charted')}; /* routefix 8: ουδέτερο, χωρίς πράσινο */
  return null; }
function depthTxt(m){ try{ return window.AlkyonUnits&&AlkyonUnits.depth?AlkyonUnits.depth(m):m+' m'; }catch(e){ return m+' m'; } }
var NOTE=T('Ενδεικτικό · δεν αντικαθιστά ναυτικούς χάρτες','Indicative · not a substitute for nautical charts');
B.navSafe={cfg:cfg,xte:xte,cue:cue,status:status,NOTE:NOTE,MD_DEF:MD_DEF,DEV_DEF:DEV_DEF};
})();

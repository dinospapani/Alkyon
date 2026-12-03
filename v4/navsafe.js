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
  if(a<=ON_COURSE) return {turn:0,want:Math.round(want),txt:T('Στην πορεία ✓','On course ✓')};
  var deg=Math.min(180,Math.round(a/5)*5);
  return {turn:diff>0?deg:-deg,want:Math.round(want),txt:T('Στρίψε ','Turn ')+deg+'° '+(diff>0?T('δεξιά','right'):T('αριστερά','left'))}; }
/* res: αποτέλεσμα του AlkyonRoute.plan (ή {err:'fetch'} όταν δεν φορτώθηκε το πλέγμα) · clr: απόσταση από στεριά (0 = ευθεία χωρίς έλεγχο) */
function status(res,clr,md){
  if(!clr) return {lvl:'warn',txt:T('⚠ Ευθεία γραμμή χωρίς έλεγχο στεριάς και βάθους','⚠ Straight line, no land or depth check')};
  if(!res) return null;
  if(res.err==='nopath') return {lvl:'warn',txt:T('⚠ Δεν βρέθηκε διαδρομή στη θάλασσα: ευθεία γραμμή, πρόσεχε','⚠ No sea route found: straight line, take care')};
  if(res.err) return {lvl:'warn',txt:T('⚠ Χωρίς δεδομένα βάθους εδώ: ευθεία γραμμή, πρόσεχε ρηχά και ξέρες','⚠ No depth data here: straight line, watch for shallows and rocks')};
  if(res.unsafe) return {lvl:'warn',txt:T('⚠ Δεν βρέθηκε διαδρομή χωρίς ρηχά ή ξέρες: πρόσεχε','⚠ No route clear of shallows or rocks: take care')};
  /* route-safe (3/12/2026): χωρίς ακτογραμμή OSM (χωρίς σύνδεση) ή χωρίς δρόμο μέσα/έξω από το λιμάνι */
  if(res.coast==='grid') return {lvl:'warn',txt:T('⚠ Χωρίς ακριβή ακτογραμμή (χωρίς σύνδεση): κράτα απόσταση από ακτές, λιμάνια και κυματοθραύστες','⚠ No exact coastline (offline): keep clear of coasts, harbours and breakwaters')};
  if(res.harbour==='fail') return {lvl:'warn',txt:T('⚠ Δεν βρέθηκε δρόμος μέσα/έξω από το λιμάνι: πρόσεχε κυματοθραύστες','⚠ No way in/out of the harbour found: watch for breakwaters')};
  if(md>0&&res.safety&&(res.safety.shallow||res.safety.shoals)) return {lvl:'ok',txt:T('Αποφεύγει ρηχά κάτω από ','Avoids shallows under ')+depthTxt(md)+T(' και ξέρες',' and rocks')};
  return null; }
function depthTxt(m){ try{ return window.AlkyonUnits&&AlkyonUnits.depth?AlkyonUnits.depth(m):m+' m'; }catch(e){ return m+' m'; } }
var NOTE=T('Ενδεικτικό · δεν αντικαθιστά ναυτικούς χάρτες','Indicative · not a substitute for nautical charts');
B.navSafe={cfg:cfg,xte:xte,cue:cue,status:status,NOTE:NOTE,MD_DEF:MD_DEF,DEV_DEF:DEV_DEF};
})();

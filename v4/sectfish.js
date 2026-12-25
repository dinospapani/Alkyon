/* Alkyon · Τομή βυθού v3 · sectfish (m-sect-fish, 25/12/2026, brief v3 Μέρος ΣΤ + Η1–Η4, Dinos 23/12): «Ψάρι από κάτω». Καθαρή λογική, χωρίς DOM, GPS ή ρολόι.
   Ο ψαράς κρατιέται πάνω από ψάρι κοντά στον βυθό. Το ρεύμα παίρνει το δόλωμα όσο βυθίζεται, άρα πρέπει να ρίξει από λίγο πιο πάνω στο ρεύμα. Πόσο: μόνο από δοκιμές, ποτέ από πρόγνωση.
   Θέσεις ως διάνυσμα off = {x ανατολικά, y βόρεια} σε μέτρα από το σημάδι, ΔΗΛΩΜΕΝΟ (το GPS δεν βλέπει 3 m). Πετονιά που φεύγει προς D → η βάρκα πάει προς −D.
   Βήμα 3 m ως 40 m βάθος, 5 m βαθύτερα (Dinos 23/12 12:09)· Λίγο = 1, Πολύ = 2 βήματα· |off| ως 0,6 × βάθος. Ίδια απάντηση ξανά = ίδιο βήμα, αλλαγή πλευράς = μισό, ποτέ κάτω από 3 m.
   Φάσεις: drop (ρίξε) → wait (έριξα, περιμένω «Πάτωσε») → line (πού φεύγει η πετονιά: ΑΠΟΛΥΤΟ από το σημάδι), ask (θέλει διόρθωση;)· fell (έπεσε λοξά, πού ως προς το ψάρι: ΣΧΕΤΙΚΟ, από εκεί που είσαι) μόνο αν το ζητήσει, γιατί το απλό βυθόμετρο δεν δείχνει πλευρά → go (πήγαινε) → … → done (μένει εκεί σε κάθε επόμενη ρίψη, ως το «Διόρθωσε»). Όλα τα κατώφλια είναι υποθέσεις. */
(function(root,factory){ var X=factory(); if(typeof module==='object'&&module.exports) module.exports=X; else { root.AKSectFish=X; if(root.AK) root.AK.sectFish=X; } })(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
var CFG={shallow:40,s0:3,s1:5,min:3,cap:0.6,zTol:0.2,oldMs:1800000,maxFix:5,maxSkip:3,awayMin:25,awayK:2.5,awayMs:10000,
  mdSkip:30,mdSec:120,mdMore:180,mdMin:16,mdK:2.5,mdGapMs:10000,mdKn:3,mdFar:80,mdNear:15,mdFarOut:20}, D=Math.PI/180;
function step(z){ return z>CFG.shallow?CFG.s1:CFG.s0; }
function vec(b,m){ return {x:Math.sin(b*D)*m,y:Math.cos(b*D)*m}; }
function len(v){ return Math.sqrt(v.x*v.x+v.y*v.y); }
function brg(v){ return ((Math.atan2(v.x,v.y)/D)%360+360)%360; }
function sub(a,b){ return {x:a.x-b.x,y:a.y-b.y}; }
function capV(v,z){ var l=len(v), c=CFG.cap*z; return l>c?{x:v.x*c/l,y:v.y*c/l}:v; }
function clone(o){ return JSON.parse(JSON.stringify(o)); }
/* o: {t, z, rig, rod, lat, lon, acc} */
function start(o){ return {t:o.t,z:o.z,rig:o.rig||'',rod:o.rod||0,lat:o.lat!=null?o.lat:null,lon:o.lon!=null?o.lon:null,acc:o.acc||null,ph:'drop',off:{x:0,y:0},to:null,prev:null,line:null,tilt:null,src:'',last:0,st:step(o.z),n:0,fix:0,skip:0,ans:'',capped:false,okT:null,hist:[],ev:{}}; }
/* στόχος θέσης T· αν δεν αλλάζει τίποτα (όριο, κάθετα) μένεις εκεί */
function aim(s,T){ var c=capV(T,s.z), m=len(sub(c,s.off)); s.capped=len(T)-len(c)>0.5; if(m<1.5){ s.to=null; s.ph='drop'; if(s.capped) s.fix++; return s; } s.to=c; s.ph='go'; s.fix++; return s; }
/* εκεί που φεύγει η πετονιά: dir 0–359 ή null = κάθετα· tilt 1 λίγο, 2 πολύ */
function line(s,dir,tilt,src){ if(s.ph!=='line') return s; push(s); s.ans='line'; s.src=src||''; if(dir==null){ s.line=null; s.tilt=0; if(len(s.off)<1){ s.ph='done'; s.straight=true; return s; } s.to={x:0,y:0}; s.fix++; s.ph='go'; return s; }
  s.straight=false; var m=Math.max((tilt===2?2:1)*step(s.z),len(s.off)); s.line=((dir%360)+360)%360; s.tilt=tilt===2?2:1; s.last=0; s.st=step(s.z); return aim(s,vec(s.line+180,m)); }
/* πού έπεσε το δόλωμα ως προς το ψάρι: η βάρκα πάει ένα βήμα ανάποδα, από εκεί που είναι. Άλλη πηγή κατεύθυνσης (πυξίδα ↔ γράμματα) από την πρώτη φορά: δεν ανακατεύονται, ξαναρωτάμε την πετονιά */
function fell(s,dir,src){ if(s.ph!=='fell') return s; if(s.src&&src&&src!==s.src){ push(s); s.ph='line'; return s; } push(s); s.ans='fell'; s.last=0; var u=vec(dir+180,s.st); return aim(s,{x:s.off.x+u.x,y:s.off.y+u.y}); }
/* more | back | ok | skip | turn (η πετονιά φεύγει αλλού) | nogo (δεν είχα πάει εκεί) */
function answer(s,a){ if(s.ph!=='ask'&&s.ph!=='fell'&&s.ph!=='line'&&!(s.ph==='hit'&&a==='ok')||a==='side'&&s.ph!=='ask') return s; if(a==='nogo'&&!s.prev) return s; push(s); s.ans=a; if(a==='turn'){ s.ph='line'; return s; } if(a==='nogo'){ s.to=s.off; s.off=s.prev; s.prev=null; s.ph='go'; s.skip++; return s; } if(a==='ok'){ s.ph='done'; s.to=null; s.skip=0; s.fix=0; return s; } if(a==='side'){ s.ph='fell'; return s; } if(a==='skip'){ s.skip++; s.ph='drop'; s.to=null; return s; }
  if(s.line==null){ s.ph='line'; return s; } var sg=a==='back'?-1:1; if(s.last&&s.last!==sg) s.st=Math.max(CFG.min,s.st/2); s.last=sg; var u=vec(s.line+180,sg*s.st); return aim(s,{x:s.off.x+u.x,y:s.off.y+u.y}); }
function push(s,id){ var c=clone(s); delete c.hist; c.ev={}; s.hist.push({id:id||'',s:c}); if(s.hist.length>40) s.hist.shift(); }
function pop(s,i){ var h=s.hist[i], o=clone(h.s); o.hist=s.hist.slice(0,i); return o; }
/* ένα βήμα πίσω, μόνο για απαντήσεις: τα συμβάντα γυρίζουν με την Αναίρεση */
function back(s){ var h=s.hist[s.hist.length-1]; return h&&!h.id?pop(s,s.hist.length-1):s; }
function canBack(s){ var h=s.hist[s.hist.length-1]; return !!h&&!h.id; }
/* ---- «Μέτρησε ντριφτ» (m-sect-mdrift, brief ΣΤ7): πριν από την πρώτη ρίψη, βάρκα λυμένη 2–3 λεπτά. Δίνει ΜΟΝΟ το ντριφτ της βάρκας («ΒΑ ~0,3 kn»), ούτε θέση ούτε πρόβλεψη για την πετονιά (θα επηρέαζε την απάντηση του ψαρά, που συγκρίνεται με αυτό): το «αυτόματο σημείο χωρίς ρίψη» μένει κλειστό ως τη θάλασσα (brief Ζ).
   Φάσεις: drop → meas → back (η βάρκα είναι λυμένη, γύρνα και κλείδωσε) → drop. Συμβάντα στη μέση γράφονται κανονικά αλλά δεν αλλάζουν φάση, άρα και η Αναίρεση δεν ξαναζωντανεύει μέτρηση. */
function canMeas(s){ return !!s&&s.ph==='drop'&&!s.n&&!s.md&&!s.mdNone&&s.lat!=null; }
function measure(s,t0){ if(!canMeas(s)) return s; s.ph='meas'; s.m={t0:t0,look:0}; s.res=null; s.hist=[]; return s; }   /* παλιά βήματα (ρίψη που χάθηκε) δεν γυρίζουν με Αναίρεση όσο η βάρκα είναι λυμένη */
function stopMeas(s,why){ if(s.ph!=='meas') return s; s.ph='back'; s.m=null; s.res={st:'stop',why:why||'user'}; return s; }
function planar(s,f){ var k=111320; return {x:(f.lon-s.lon)*k*Math.cos(s.lat*D),y:(f.lat-s.lat)*k}; }
function med(a){ a=a.slice().sort(function(x,y){ return x-y; }); return a.length?a[Math.floor(a.length/2)]:null; }
/* ευθεία ελαχίστων τετραγώνων: ταχύτητα σε m/s */
function slope(p){ var n=p.length, i, st=0,sx=0,sy=0,a=0,b=0,c=0; for(i=0;i<n;i++){ st+=p[i].s; sx+=p[i].x; sy+=p[i].y; } st/=n; sx/=n; sy/=n; for(i=0;i<n;i++){ var d=p[i].s-st; a+=d*d; b+=d*(p[i].x-sx); c+=d*(p[i].y-sy); } return a>0?{x:b/a,y:c/a}:null; }
/* μία φορά το δευτερόλεπτο. fx: στίγματα {t,lat,lon,acc} σε χρόνο GPS, now στην ίδια κλίμακα. Γυρίζει {left (s), more} όσο μετρά· αλλιώς αλλάζει φάση. Δύο ματιές μόνο (2:00, 3:00), για να μη μεγαλώνει το ψεύτικο */
function tick(s,fx,now){ if(s.ph!=='meas') return null; var t0=s.m.t0, w=fx.filter(function(f){ return f.t>=t0&&f.t<=now; }), n=w.length, i, prev=t0, el=(now-t0)/1000;
  if(now-(n?w[n-1].t:t0)>CFG.mdGapMs){ stopMeas(s,'gps'); return null; } for(i=0;i<n;i++){ if(w[i].t-prev>CFG.mdGapMs){ stopMeas(s,'gps'); return null; } prev=w[i].t; }
  var p=w.map(function(f){ var q=planar(s,f); q.s=(f.t-t0)/1000; return q; }), tail=p.slice(-3), avg=function(a){ return {x:a.reduce(function(u,q){ return u+q.x; },0)/a.length,y:a.reduce(function(u,q){ return u+q.y; },0)/a.length,s:a.reduce(function(u,q){ return u+q.s; },0)/a.length}; };
  var far=n&&len(avg(tail))>CFG.mdFar; if(far&&el<CFG.mdSkip+45){ stopMeas(s,'far'); return null; }
  var r=p.filter(function(q){ return q.s>=p[n-1].s-20; }); if(r.length>=6){ var a=avg(r.slice(0,3)), b=avg(r.slice(-3)); if(b.s-a.s>=12&&len(sub(b,a))/(b.s-a.s)>CFG.mdKn*0.5144){ stopMeas(s,'fast'); return null; } }
  var end=s.m.look?CFG.mdMore:CFG.mdSec; if(el<end&&!far) return {left:Math.ceil(end-el),more:!!s.m.look};
  var u=p.filter(function(q){ return q.s>=CFG.mdSkip; }), v=u.length>=20?slope(u):null, ms=v?len(v):0, thr=Math.max(CFG.mdMin,CFG.mdK*(med(w.map(function(f){ return f.acc||0; }))||0)), mv=ms*(u.length?u[u.length-1].s-u[0].s:0);
  if(v&&mv>=thr){ s.md={d:Math.round(brg(v))%360,k:Math.round(ms/0.5144*10)/10}; s.res={st:'ok'}; s.ph='back'; s.m=null; return null; }
  if(far){ stopMeas(s,'far'); return null; }
  if(!s.m.look){ s.m.look=1; return {left:Math.ceil(CFG.mdMore-el),more:true}; }
  s.mdNone=true; s.res={st:'none'}; s.ph='back'; s.m=null; return null; }
/* πού είναι το σημάδι από τη βάρκα, στη μέτρηση και στον γυρισμό· near με υστέρηση, για να μη χορεύει το κουμπί */
function toMark(s,p){ if(s.lat==null||!p) return null; var q=planar(s,p), d=len(q), e=Math.sqrt((s.acc||10)*(s.acc||10)+(p.acc||10)*(p.acc||10)), a=Math.max(CFG.mdNear,e); s.nr=d<=(s.nr?a+CFG.mdFarOut-CFG.mdNear:a); return {m:Math.round(d/5)*5,brg:brg({x:-q.x,y:-q.y}),near:s.nr,x:q.x,y:q.y}; }
/* ξαναβρήκε το ψάρι και κλείδωσε: το σημάδι είναι πια ΕΔΩ, αλλιώς κάθε διόρθωση θα μετρούσε από λάθος σημείο */
function found(s,p,t){ if(s.ph!=='back') return s; if(p){ s.lat=p.lat; s.lon=p.lon; s.acc=p.acc||null; } s.t=t; s.ph='drop'; s.res=null; s.nr=false; return s; }
/* συμβάν του ψαρά στην Άγκυρα GPS. Άλλο καλάμι δεν αγγίζει τη ροή. id = για την Αναίρεση */
function event(s,kind,o){ if((o.rod||0)!==s.rod||s.ph==='meas'||s.ph==='back') return s; if(kind==='drop'){ if(s.ph==='done'){ push(s,o.id); s.n++; return s; } if(s.ph==='line'||s.ph==='wait') { push(s,o.id); s.ph='wait'; s.t1=o.t; return s; } push(s,o.id); s.prev=null; if(s.ph==='go'&&s.to){ s.prev=s.off; s.off=s.to; s.to=null; } s.ph='wait'; s.t1=o.t; s.n++; return s; }
  if(kind==='bottom'){ if(s.ph!=='wait') return s; push(s,o.id); s.sink=o.t-s.t1; s.ph=s.line==null?'line':'ask'; return s; }
  if(kind==='bite'||kind==='fish'){ if(s.ph==='drop'&&!s.n||s.ph==='go'||s.ph==='done') return s; push(s,o.id); s.ph='hit'; return s; }
  if(s.ph==='wait'){ push(s,o.id); s.ph='drop'; s.n=Math.max(0,s.n-1); } return s; }
/* βρήκες το σημείο και ξαναρωτάς: ό,τι ήξερε μένει */
function fix(s){ if(s.ph!=='done') return s; push(s); s.ans='fix'; s.prev=null; s.fix=0; s.skip=0; s.ph=s.line==null?'line':'ask'; return s; }
/* «Δεν πήγα»: η θέση μένει, η οδηγία φεύγει */
function stay(s){ if(s.ph!=='go') return s; push(s); s.to=null; s.ph='drop'; s.ans='stay'; s.skip++; s.fix=Math.max(0,s.fix-1); return s; }
function undo(s,id){ for(var i=s.hist.length-1;i>=0;i--) if(s.hist[i].id===id) return pop(s,i); return s; }
/* όσα κόβουν την οδηγία: other-rig, other-z, old, stuck */
function flags(s,o){ var f=[]; if(s.ph==='meas'||s.ph==='back') return f; if(o.rig!=null&&s.rig!==o.rig) f.push('rig'); if(o.z!=null&&Math.abs(o.z-s.z)>CFG.zTol*s.z) f.push('z'); if(o.t!=null&&o.t-Math.max(s.t,s.seen||0)>CFG.oldMs) f.push('old'); if(s.ph!=='done'&&(s.fix>CFG.maxFix||s.skip>=CFG.maxSkip)) f.push('stuck'); return f; }
/* το βήμα του μοτέρ δεν ταιριάζει (m-sect-jog): ζητάμε και δηλώνουμε ό,τι κάνουν τα πατήματα, ίδια κατεύθυνση. real(μέτρα) → αληθινά μέτρα ή null. Ξαναϋπολογίζεται από την αρχική οδηγία (want) όταν αλλάζει μοτέρ· πάνω από το όριο 0,6 × βάθος δεν αλλάζει */
function fit(s,real){ if(s.ph!=='go'||!s.to) return s; if(s.want&&len(sub(s.to,s.want.b))<0.01) s.to=s.want.a; s.want=null; var d=sub(s.to,s.off), m=len(d), g=real(Math.max(1,Math.round(m))); if(!g||m<0.5) return s; var b={x:s.off.x+d.x*g/m,y:s.off.y+d.y*g/m}; if(len(b)>CFG.cap*s.z) return s; s.want={a:s.to,b:b}; s.to={x:b.x,y:b.y}; return s; }
/* μετακίνηση που ζητείται ΤΩΡΑ */
function move(s){ if(s.ph!=='go'||!s.to) return null; var d=sub(s.to,s.off), m=Math.max(1,Math.round(len(d))); return {m:m,brg:brg(d),total:Math.round(len(s.to))}; }
/* πόσο μακριά είναι η βάρκα από εκεί που πρέπει (σημάδι + δηλωμένη θέση, ή τη νέα θέση αν ήδη πάει)· lim = πότε λέμε «έφυγες» */
function away(s,p){ if(s.lat==null||!p) return null; var k=111320, x=(p.lon-s.lon)*k*Math.cos(s.lat*D), y=(p.lat-s.lat)*k, d=len(sub({x:x,y:y},s.off)); if(s.to) d=Math.min(d,len(sub({x:x,y:y},s.to))); var e=Math.sqrt((s.acc||10)*(s.acc||10)+(p.acc||10)*(p.acc||10)); return {m:d,lim:Math.max(CFG.awayMin,CFG.awayK*e),x:x,y:y}; }
/* ό,τι γράφεται στο «Έριξα»: δηλώσεις, ποτέ θέση */
function log(s){ if(s.ph==='meas'||s.ph==='back') return null; var o={n:s.n+1,m:Math.round(len(s.ph==='go'&&s.to?s.to:s.off))}; if(o.m) o.b=Math.round(brg(s.ph==='go'&&s.to?s.to:s.off))%360; if(s.line!=null) o.l=Math.round(s.line)%360; if(s.tilt!=null) o.k=s.tilt; if(s.ans) o.a=s.ans; if(s.md){ o.w=s.md.d; o.v=Math.round(s.md.k*10); } return o; }
/* η κίνηση ως προς την πετονιά: 'off' αντίθετα, 'to' προς αυτήν, '' λοξά */
function rel(s){ var v=move(s); if(!v||s.line==null) return ''; var d=Math.abs(((v.brg-s.line+540)%360+360)%360-180); return d>=150?'off':d<=30?'to':''; }
return {CFG:CFG,canMeas:canMeas,measure:measure,stopMeas:stopMeas,tick:tick,toMark:toMark,found:found,start:start,line:line,fell:fell,rel:rel,answer:answer,event:event,stay:stay,fix:fix,back:back,canBack:canBack,undo:undo,flags:flags,move:move,fit:fit,away:away,log:log,step:step,vec:vec,len:len,brg:brg};
});

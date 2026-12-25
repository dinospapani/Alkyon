/* Alkyon · Τομή βυθού v3 · sectfish (m-sect-fish, 25/12/2026, brief v3 Μέρος ΣΤ + Η1–Η4, Dinos 23/12): «Ψάρι από κάτω». Καθαρή λογική, χωρίς DOM, GPS ή ρολόι.
   Ο ψαράς κρατιέται πάνω από ψάρι κοντά στον βυθό. Το ρεύμα παίρνει το δόλωμα όσο βυθίζεται, άρα πρέπει να ρίξει από λίγο πιο πάνω στο ρεύμα. Πόσο: μόνο από δοκιμές, ποτέ από πρόγνωση.
   Θέσεις ως διάνυσμα off = {x ανατολικά, y βόρεια} σε μέτρα από το σημάδι, ΔΗΛΩΜΕΝΟ (το GPS δεν βλέπει 3 m). Πετονιά που φεύγει προς D → η βάρκα πάει προς −D.
   Βήμα 3 m ως 40 m βάθος, 5 m βαθύτερα (Dinos 23/12 12:09)· Λίγο = 1, Πολύ = 2 βήματα· |off| ως 0,6 × βάθος. Ίδια απάντηση ξανά = ίδιο βήμα, αλλαγή πλευράς = μισό, ποτέ κάτω από 3 m.
   Φάσεις: drop (ρίξε) → wait (έριξα, περιμένω «Πάτωσε») → line (πού φεύγει η πετονιά: ΑΠΟΛΥΤΟ από το σημάδι), ask (θέλει διόρθωση;)· fell (έπεσε λοξά, πού ως προς το ψάρι: ΣΧΕΤΙΚΟ, από εκεί που είσαι) μόνο αν το ζητήσει, γιατί το απλό βυθόμετρο δεν δείχνει πλευρά → go (πήγαινε) → … → done (μένει εκεί σε κάθε επόμενη ρίψη, ως το «Διόρθωσε»). Όλα τα κατώφλια είναι υποθέσεις. */
(function(root,factory){ var X=factory(); if(typeof module==='object'&&module.exports) module.exports=X; else { root.AKSectFish=X; if(root.AK) root.AK.sectFish=X; } })(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
var CFG={shallow:40,s0:3,s1:5,min:3,cap:0.6,zTol:0.2,oldMs:1800000,maxFix:5,maxSkip:3,awayMin:25,awayK:2.5,awayMs:10000}, D=Math.PI/180;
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
/* συμβάν του ψαρά στην Άγκυρα GPS. Άλλο καλάμι δεν αγγίζει τη ροή. id = για την Αναίρεση */
function event(s,kind,o){ if((o.rod||0)!==s.rod) return s; if(kind==='drop'){ if(s.ph==='done'){ push(s,o.id); s.n++; return s; } if(s.ph==='line'||s.ph==='wait') { push(s,o.id); s.ph='wait'; s.t1=o.t; return s; } push(s,o.id); s.prev=null; if(s.ph==='go'&&s.to){ s.prev=s.off; s.off=s.to; s.to=null; } s.ph='wait'; s.t1=o.t; s.n++; return s; }
  if(kind==='bottom'){ if(s.ph!=='wait') return s; push(s,o.id); s.sink=o.t-s.t1; s.ph=s.line==null?'line':'ask'; return s; }
  if(kind==='bite'||kind==='fish'){ if(s.ph==='drop'&&!s.n||s.ph==='go'||s.ph==='done') return s; push(s,o.id); s.ph='hit'; return s; }
  if(s.ph==='wait'){ push(s,o.id); s.ph='drop'; s.n=Math.max(0,s.n-1); } return s; }
/* βρήκες το σημείο και ξαναρωτάς: ό,τι ήξερε μένει */
function fix(s){ if(s.ph!=='done') return s; push(s); s.ans='fix'; s.prev=null; s.fix=0; s.skip=0; s.ph=s.line==null?'line':'ask'; return s; }
/* «Δεν πήγα»: η θέση μένει, η οδηγία φεύγει */
function stay(s){ if(s.ph!=='go') return s; push(s); s.to=null; s.ph='drop'; s.ans='stay'; s.skip++; s.fix=Math.max(0,s.fix-1); return s; }
function undo(s,id){ for(var i=s.hist.length-1;i>=0;i--) if(s.hist[i].id===id) return pop(s,i); return s; }
/* όσα κόβουν την οδηγία: other-rig, other-z, old, stuck */
function flags(s,o){ var f=[]; if(o.rig!=null&&s.rig!==o.rig) f.push('rig'); if(o.z!=null&&Math.abs(o.z-s.z)>CFG.zTol*s.z) f.push('z'); if(o.t!=null&&o.t-Math.max(s.t,s.seen||0)>CFG.oldMs) f.push('old'); if(s.ph!=='done'&&(s.fix>CFG.maxFix||s.skip>=CFG.maxSkip)) f.push('stuck'); return f; }
/* μετακίνηση που ζητείται ΤΩΡΑ */
function move(s){ if(s.ph!=='go'||!s.to) return null; var d=sub(s.to,s.off), m=Math.max(1,Math.round(len(d))); return {m:m,brg:brg(d),total:Math.round(len(s.to))}; }
/* πόσο μακριά είναι η βάρκα από εκεί που πρέπει (σημάδι + δηλωμένη θέση, ή τη νέα θέση αν ήδη πάει)· lim = πότε λέμε «έφυγες» */
function away(s,p){ if(s.lat==null||!p) return null; var k=111320, x=(p.lon-s.lon)*k*Math.cos(s.lat*D), y=(p.lat-s.lat)*k, d=len(sub({x:x,y:y},s.off)); if(s.to) d=Math.min(d,len(sub({x:x,y:y},s.to))); var e=Math.sqrt((s.acc||10)*(s.acc||10)+(p.acc||10)*(p.acc||10)); return {m:d,lim:Math.max(CFG.awayMin,CFG.awayK*e),x:x,y:y}; }
/* ό,τι γράφεται στο «Έριξα»: δηλώσεις, ποτέ θέση */
function log(s){ var o={n:s.n+1,m:Math.round(len(s.ph==='go'&&s.to?s.to:s.off))}; if(o.m) o.b=Math.round(brg(s.ph==='go'&&s.to?s.to:s.off))%360; if(s.line!=null) o.l=Math.round(s.line)%360; if(s.tilt!=null) o.k=s.tilt; if(s.ans) o.a=s.ans; return o; }
/* η κίνηση ως προς την πετονιά: 'off' αντίθετα, 'to' προς αυτήν, '' λοξά */
function rel(s){ var v=move(s); if(!v||s.line==null) return ''; var d=Math.abs(((v.brg-s.line+540)%360+360)%360-180); return d>=150?'off':d<=30?'to':''; }
return {CFG:CFG,start:start,line:line,fell:fell,rel:rel,answer:answer,event:event,stay:stay,fix:fix,back:back,canBack:canBack,undo:undo,flags:flags,move:move,away:away,log:log,step:step,vec:vec,len:len,brg:brg};
});

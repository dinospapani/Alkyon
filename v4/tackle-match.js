/* Alkyon · Ταίριασμα εξοπλισμού (tackle-match, 30/11/2026, έγκριση Dinos).
   Έλεγχος σετ (καλάμι, μουλινέ, νήμα, παράμαλλο) με τα στοιχεία του κατασκευαστή και τα «παράθυρα» ανά τεχνική.
   Τα παράθυρα είναι «συνήθης πρακτική» με πηγή (Project doc claude/alkyon-tackle-match-windows-2026-11-30.md), όχι κανόνας κατασκευαστή.
   Όπου λείπουν αριθμοί, ο έλεγχος γράφει «δεν υπάρχουν στοιχεία»· ποτέ εικασία.
   B.tackleMatch.check({rod,reel,line,leader,tech},fmt) → {tech,name,src,rows:[{k,st,txt}],w:[…],ok}
   st: 'ok' (ταιριάζει) · 'warn' (πρόβλημα) · 'info' (συμβουλή) · 'na' (δεν υπάρχουν στοιχεία). */
(function(){
'use strict';
var B=window.AK, T=B.T;
/* παράθυρα ανά τεχνική: pe = κύρια πετονιά PE, lw = βάρος δολώματος καλαμιού (g), shore = από ακτή (μέτρα στη μπομπίνα ≥ 150) */
var WIN={
  egi:{n:T('Eging','Eging'),pe:[0.4,1.0],lw:null,shore:true,src:'Daiwa Emeraldas MX · Shimano Vanquish 2500'},
  lrf:{n:'LRF',pe:[0.2,0.6],lw:[0.5,8],shore:true,src:'Sea Angler · Britannic Trade'},
  shoreL:{n:T('Spinning / ελαφρύ shore jigging','Spinning / light shore jigging'),pe:[1,1.5],lw:[8,35],shore:true,src:'Shimano Hardrocker BB'},
  shoreH:{n:T('Βαρύ shore jigging','Heavy shore jigging'),pe:[2,3],lw:[40,150],shore:true,src:'Shimano Bassterra XT+ Shore Jigging'},
  slj:{n:T('Light jigging από σκάφος','Light jigging from a boat'),pe:[0.6,1.0],lw:[20,60],src:'Sunline SLJ · Daiwa Outrage LJ'},
  slow:{n:'Slow pitch jigging',pe:[1.5,3],lw:null,lead:10,src:'JYG · Saltwater Sportsman · Mustad · AFTCO'},
  tai:{n:'Tai rubber / inchiku',pe:[0.6,1.0],lw:[60,120],src:'Tailwalk Tai Game · Asian Portal'},
  troll:{n:T('Συρτή','Trolling'),pe:null,lw:null,src:''}
};
var ORDER=['egi','lrf','shoreL','shoreH','slj','slow','tai','troll'];
var SHORE_M=150, MARGIN_M=90, SPJ_IDEAL=600, G_PER_M=3.3;
function n(x,d){ var s=(+x).toFixed(d==null?1:d); if(d==null||d>0) s=s.replace(/\.?0+$/,''); return B.EN?s:s.replace('.',','); }
function rs(r){ return r?(r[0]===r[1]?n(r[0]):n(r[0])+'–'+n(r[1])):''; }
function txt(it){ return ((it&&it.spec)||'')+' '+((it&&it.name)||'')+' '+((it&&it.brand)||''); }
function pe(it){ var m=txt(it).match(/PE\s*#?\s*(\d+(?:[.,]\d+)?)/i); return m?+m[1].replace(',','.'):null; }
function lb(it){ var s=txt(it), m=s.match(/(\d+(?:[.,]\d+)?)\s*lbs?\b/i); if(m) return +m[1].replace(',','.');
  m=s.match(/(\d+(?:[.,]\d+)?)\s*kg\b/i); return m?Math.round(+m[1].replace(',','.')*2.20462*10)/10:null; }
function braid(it){ return pe(it)!=null||/πλεκτ|braid|\bPE\b|dyneema/i.test(txt(it)); }
/* τεχνική του σετ: ό,τι διάλεξε ο χρήστης, αλλιώς από την «τεχνική καλαμιού» και το βάρος δολώματος */
function techOf(rod,tech){ if(tech&&WIN[tech]) return tech; if(!rod) return null; var t=rod.tech, lwx=rod.lw?rod.lw[1]:null;
  if(t==='egi') return 'egi'; if(t==='slow') return 'slow'; if(t==='troll') return 'troll';
  if(t==='bottom') return /tai|tenya|inchiku|kabura/i.test(txt(rod))?'tai':null;
  if(t==='jig') return lwx!=null&&lwx<=80?'slj':null;
  if(t==='pop') return null;
  if(lwx==null) return null; return lwx<=10?'lrf':lwx<=40?'shoreL':'shoreH'; }
/* μέτρα που χωράνε από αυτό το PE: τιμή του κατασκευαστή, αλλιώς εκτίμηση από την πλησιέστερη (τα μέτρα αντιστρόφως ανάλογα του PE) */
function capFor(reel,p){ if(!reel||!reel.cap||!reel.cap.length||p==null) return null; var hit=reel.cap.filter(function(c){ return Math.abs(c[0]-p)<0.01; })[0];
  if(hit) return {m:hit[1],est:false}; var c=reel.cap.slice().sort(function(a,b){ return Math.abs(a[0]-p)-Math.abs(b[0]-p); })[0]; return {m:Math.round(c[1]*c[0]/p),est:true}; }
/* drag ως ποσοστό της αντοχής (The Fisherman, «Fight Time: Dragging It Out») */
function dragPct(l,isBraid){ if(isBraid) return l<=20?0.15:l<=65?0.20:0.25; return l<=20?0.20:l<=50?0.25:0.30; }
function check(o,f){ o=o||{}; f=f||{}; var rod=o.rod, reel=o.reel, line=o.line, leader=o.leader;
  var Lm=f.Lm||function(m){ return Math.round(m); }, Lu=f.Lu||'m', D=f.D||function(k){ return n(k); }, Du=f.Du||'kg', Wg=f.W||function(g){ return n(g); }, Wu=f.Wu||'g';
  var key=techOf(rod,o.tech), w=key?WIN[key]:null, rows=[], p=line?pe(line):null, add=function(k,st,s,sh){ var r={k:k,st:st,txt:s}; if(sh) r.sh=sh; rows.push(r); }; /* sh: σύντομη μορφή για τη γραμμή λίστας (m-tk-main, ChatGPT P1) */
  /* 1. νήμα ↔ καλάμι (κατασκευαστής) */
  if(rod&&line){ if(rod.pe&&p!=null){ if(p<rod.pe[0]-0.001||p>rod.pe[1]+0.001) add('rodpe','warn',T('Το νήμα PE ','Line PE ')+n(p)+T(' είναι εκτός ορίων του καλαμιού (PE ',' is outside the rod range (PE ')+rs(rod.pe)+')'); else add('rodpe','ok',T('Νήμα PE ','Line PE ')+n(p)+T(' μέσα στα όρια του καλαμιού (PE ',' within the rod range (PE ')+rs(rod.pe)+')'); }
    else add('rodpe','na',T('PE καλαμιού ή νήματος: δεν υπάρχουν στοιχεία','Rod or line PE: no data')); }
  /* 2. τεχνική: PE νήματος και βάρος δολώματος καλαμιού σε σχέση με το παράθυρο */
  if(w&&w.pe&&p!=null){ if(p<w.pe[0]-0.001||p>w.pe[1]+0.001) add('winpe','warn',T('Για ','For ')+w.n+T(' συνήθως PE ',' usually PE ')+rs(w.pe)+T(' (το νήμα είναι PE ',' (the line is PE ')+n(p)+')','PE '+n(p)+T(' · προτείνεται ',' · suggested ')+rs(w.pe)); else add('winpe','ok',T('PE ','PE ')+n(p)+T(' ταιριάζει για ',' suits ')+w.n); }
  if(w&&w.lw&&rod&&rod.lw){ if(rod.lw[1]<w.lw[0]||rod.lw[0]>w.lw[1]) add('winlw','warn',T('Το καλάμι (','The rod (')+rs(rod.lw.map(Wg))+' '+Wu+T(') δεν είναι για ',') is not for ')+w.n+T(' (συνήθως ',' (usually ')+rs(w.lw.map(Wg))+' '+Wu+')'); else add('winlw','ok',T('Βάρος δολώματος καλαμιού ','Rod lure weight ')+rs(rod.lw.map(Wg))+' '+Wu+T(' ταιριάζει',' suits')); }
  /* 3. μπομπίνα ↔ νήμα */
  if(reel&&line){ var c=capFor(reel,p);
    if(!c) add('cap','na',T('Χωρητικότητα μουλινέ για αυτό το νήμα: δεν υπάρχουν στοιχεία','Reel capacity for this line: no data'));
    else { var pre=c.est?'~':'', on=line.qty>0?Math.min(line.qty,c.m):c.m;
      if(line.qty>c.m*1.05) add('cap','warn',T('Στο μουλινέ χωράνε ','The reel holds ')+pre+Lm(c.m)+' '+Lu+' PE '+n(p)+T(', το νήμα έχει ',', the line has ')+Lm(line.qty)+' '+Lu);
      else if(w&&w.shore) add('cap',on>=SHORE_M?'ok':'warn',(on>=SHORE_M?T('Αρκετό νήμα: ','Enough line: '):T('Λίγο νήμα: ','Little line: '))+pre+Lm(on)+' '+Lu+T(' (από ακτή συνήθως ≥ ',' (from shore usually ≥ ')+Lm(SHORE_M)+' '+Lu+')');
      else if(w&&key!=='troll'){ var dmax=on-MARGIN_M; add('cap',dmax>=30?'ok':'warn',pre+Lm(on)+' '+Lu+T(' νήμα: φτάνει για βάθος έως ~',' of line: enough for depth up to ~')+Lm(Math.max(0,dmax))+' '+Lu+T(' (βάθος + 90 m περιθώριο)',' (depth + 90 m spare)')+(key==='slow'&&on<SPJ_IDEAL?T(' · για slow jig ιδανικά ~600 m',' · for slow jig ideally ~600 m'):'')); }
      else add('cap','ok',T('Χωράνε ','Holds ')+pre+Lm(c.m)+' '+Lu+' PE '+n(p)); } }
  /* 4. drag: συμβουλή ρύθμισης και έλεγχος ότι το μουλινέ φτάνει */
  if(line){ var L=lb(line), br=braid(line);
    if(L==null) add('drag','na',T('Αντοχή νήματος: δεν υπάρχουν στοιχεία για το drag','Line strength: no data for the drag'));
    else { var pc=dragPct(L,br), rec=L*pc/2.20462;
      if(reel&&reel.drag&&reel.drag<rec*0.95) add('drag','warn',T('Το μουλινέ δίνει έως ','The reel gives up to ')+D(reel.drag)+' '+Du+T(' drag, η πετονιά (',' drag, the line (')+n(L,0)+T(' lb) θέλει ~',' lb) wants ~')+D(rec)+' '+Du);
      else add('drag','info',T('Ρύθμισε το drag ~','Set the drag to ~')+D(rec)+' '+Du+' ('+Math.round(pc*100)+T('% της αντοχής ','% of the ')+n(L,0)+T(' lb',' lb strength')+')'); } }
  /* 5. παράμαλλο ↔ κύρια */
  if(leader&&line){ var a=lb(leader), m=lb(line);
    if(a==null||m==null) add('lead','na',T('Αντοχή παράμαλλου ή κύριας: δεν υπάρχουν στοιχεία','Leader or main line strength: no data'));
    else if(w&&w.lead&&a<m+w.lead-0.5) add('lead','warn',T('Παράμαλλο ','Leader ')+n(a,0)+T(' lb: για slow jig συνήθως ~',' lb: for slow jig usually ~')+n(m+w.lead,0)+T(' lb (10 lb πάνω από την κύρια)',' lb (10 lb over the main line)'));
    else add('lead','ok',T('Παράμαλλο ','Leader ')+n(a,0)+T(' lb · κύρια ',' lb · main ')+n(m,0)+' lb'); }
  /* 6. slow jig: βάρος jig ≈ 1 g ανά πόδι βάθους (~3,3 g/m) */
  if(key==='slow'&&rod&&rod.lw){ add('depth','info',T('Jig ','Jig ')+rs(rod.lw.map(Wg))+' '+Wu+T(' ≈ βάθος ~',' ≈ depth ~')+Math.round(rod.lw[0]/G_PER_M)+'–'+Math.round(rod.lw[1]/G_PER_M)+T(' m χωρίς ρεύμα (1 g ανά πόδι)',' m without current (1 g per foot)')); }
  var wr=rows.filter(function(r){ return r.st==='warn'; }), warn=wr.map(function(r){ return r.txt; }), wsh=wr.map(function(r){ return r.sh||r.txt; });
  return {tech:key,name:w?w.n:'',src:w?w.src:'',rows:rows,w:warn,ws:wsh,ok:rows.filter(function(r){ return r.st==='ok'; }).length}; }
B.tackleMatch={check:check,techOf:techOf,WIN:WIN,ORDER:ORDER,pe:pe,lb:lb,capFor:capFor,dragPct:dragPct};
})();

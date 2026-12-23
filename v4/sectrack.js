/* Alkyon · m-sect-rec (24/12/2026): στίγματα της νέας Τομής βυθού και καταγραφή πραγματικού ντριφτ (brief m-sect-core, Βήμα 1).
   Καθαρή λογική, χωρίς DOM, GPS ή αποθήκευση: τα δέχεται ο καλών (πραγματικό GPS ή αναπαραγωγή αρχείου). ΔΕΝ φορτώνεται ακόμη από την εφαρμογή.
   Κανόνες (έλεγχος κανόνα 18, 23/12): ο χρόνος κάθε στίγματος είναι ο χρόνος του GPS, όχι το ρολόι του κινητού· τα διαστήματα ΔΕΝ υποτίθενται 1″·
   στίγμα εκτός σειράς ή με ακρίβεια χειρότερη από το όριο απορρίπτεται και μετριέται· τα κενά σημαδεύονται· η μνήμη κρατά 420″ (300″ + περιθώριο).
   Εξαγωγή: ΜΟΝΟ μέτρα από το πρώτο στίγμα και χρόνοι από την αρχή. Καμία συντεταγμένη, καμία ημερομηνία, κανένα όνομα. */
(function(root,factory){ var geo=(typeof module==='object'&&module.exports)?require('./sectgeo.js'):(root.AKSectGeo||(root.AK&&root.AK.sectGeo)); if(!geo) throw new Error('sectrack: λείπει το sectgeo.js (φορτώνεται πρώτο)'); var T=factory(geo);
  if(typeof module==='object'&&module.exports) module.exports=T; else { root.AKSectTrack=T; if(root.AK) root.AK.sectTrack=T; } })(this,function(G){
'use strict';
var DEF={keepMs:420000,maxAcc:10,gapMs:5000,jumpN:5,maxRows:60000};   /* 60.000 στίγματα ≈ 16 ώρες στο 1 Hz */
/* τιμές αισθητήρα: αρνητική ακρίβεια / ταχύτητα και πορεία εκτός 0–360 σημαίνουν «άκυρο» (iOS δίνει −1) → null, όχι αριθμός */
function clean(f){ return {acc:G.num(f.acc)&&f.acc>=0?f.acc:null,spd:G.num(f.spd)&&f.spd>=0?f.spd:null,hdg:G.num(f.hdg)&&f.hdg>=0&&f.hdg<360?f.hdg:null}; }
var MARKS={off:1,drop:1,bottom:1,motor:1,note:1};   /* το «jump» (άλμα ρολογιού) το γράφει μόνο η καταγραφή */   /* «Έσβησα», «Έριξα», «Πάτωσε», «Με το μοτέρ», ελεύθερο σημάδι */
function fixOk(f){ return !!f&&G.num(f.t)&&G.num(f.lat)&&G.num(f.lon)&&Math.abs(f.lat)<=90&&Math.abs(f.lon)<=180; }
/* tracker: κυκλική μνήμη στιγμάτων κατά ΧΡΟΝΟ. push(fix) → 'ok' | 'bad' | 'order' | 'acc' */
function tracker(opt){ opt=opt||{}; var keep=opt.keepMs||DEF.keepMs, maxAcc=opt.maxAcc==null?DEF.maxAcc:opt.maxAcc, gapMs=opt.gapMs||DEF.gapMs, jumpN=opt.jumpN||DEF.jumpN, reqAcc=!!opt.requireAcc;
  var buf=[], bad=0, n={ok:0,bad:0,order:0,acc:0,noacc:0,gaps:0,reset:0};
  function push(f){
    if(!fixOk(f)){ n.bad++; return 'bad'; }
    var c=clean(f), last=buf.length?buf[buf.length-1]:null, jump=false;
    if(last&&f.t<=last.t){ n.order++;
      /* άλμα ρολογιού (ένα στίγμα στο μέλλον, ή το ρολόι GPS πήγε πίσω): μετά από jumpN συνεχόμενα «εκτός σειράς» η μνήμη αδειάζει
         και η ροή ξαναρχίζει από εδώ, αλλιώς θα κλείδωνε για πάντα */
      if(++bad<jumpN) return 'order';
      buf.length=0; last=null; jump=true; n.reset++; }
    bad=0;
    if(c.acc==null){ n.noacc++; if(reqAcc) return 'acc'; }
    else if(c.acc>maxAcc){ n.acc++; return 'acc'; }
    var gap=jump||!!(last&&f.t-last.t>gapMs); if(gap) n.gaps++;
    buf.push({t:f.t,lat:f.lat,lon:f.lon,acc:c.acc,spd:c.spd,hdg:c.hdg,gap:gap});
    while(buf.length&&f.t-buf[0].t>keep) buf.shift();
    n.ok++; return 'ok';
  }
  /* στίγματα των τελευταίων sec δευτερολέπτων, ως προς το νεότερο στίγμα ή ως προς το now αν δοθεί.
     ΠΡΟΣΟΧΗ: το now πρέπει να είναι στην ΙΔΙΑ κλίμακα με το t των στιγμάτων (χρόνος GPS), όχι Date.now() του κινητού. */
  function win(sec,now){ if(!buf.length) return []; var t1=G.num(now)?now:buf[buf.length-1].t, t0=t1-sec*1000; return buf.filter(function(f){ return f.t>=t0&&f.t<=t1; }); }
  /* πόσο παλιό είναι το νεότερο στίγμα (ms)· null χωρίς στίγμα. Ο καλών ΠΡΕΠΕΙ να το κοιτά πριν δείξει οτιδήποτε από το παράθυρο. */
  function age(now){ return buf.length&&G.num(now)?now-buf[buf.length-1].t:null; }
  /* πραγματική κάλυψη του παραθύρου: πλήθος στιγμάτων, χρόνος από το πρώτο ως το τελευταίο, πλήθος κενών μέσα του */
  function span(sec,now){ var w=win(sec,now), g=0, i; for(i=1;i<w.length;i++) if(w[i].gap) g++; return {n:w.length,coverMs:w.length?w[w.length-1].t-w[0].t:0,gaps:g}; }
  /* μεσαίο διάστημα ανάμεσα σε διαδοχικά στίγματα (ms) στο παράθυρο: ο πραγματικός ρυθμός της συσκευής */
  function rate(sec){ var w=win(sec||60), d=[], i; for(i=1;i<w.length;i++) if(!w[i].gap) d.push(w[i].t-w[i-1].t); if(!d.length) return null; d.sort(function(a,b){ return a-b; }); return d[Math.floor(d.length/2)]; }
  return {push:push,window:win,age:age,span:span,rate:rate,all:function(){ return buf.slice(); },last:function(){ return buf.length?buf[buf.length-1]:null; },stats:function(){ return {ok:n.ok,bad:n.bad,order:n.order,acc:n.acc,noacc:n.noacc,gaps:n.gaps,reset:n.reset,held:buf.length}; },clear:function(){ buf.length=0; bad=0; }};
}
/* recorder: μία καταγραφή για εξαγωγή. Κρατά ΟΛΑ τα δεκτά στίγματα (και τα ανακριβή, με την ακρίβειά τους: θέλουμε να δούμε τον θόρυβο)
   ως μέτρα από το πρώτο στίγμα. Οι συντεταγμένες του πρώτου στίγματος μένουν μόνο στη μνήμη και δεν εξάγονται ποτέ. */
function recorder(opt){ opt=opt||{}; var maxRows=opt.maxRows||DEF.maxRows, jumpN=opt.jumpN||DEF.jumpN;
  var pl=null, t0=null, rows=[], marks=[], lastT=-Infinity, bad=0, n={ok:0,bad:0,order:0,jump:0,dropped:0};
  function r1(x){ return Math.round(x*10)/10; }
  function rel(){ return rows.length?rows[rows.length-1][0]:0; }
  function push(f){
    if(!fixOk(f)){ n.bad++; return 'bad'; }
    if(f.t<=lastT){ n.order++; if(++bad<jumpN) return 'order';
      /* άλμα ρολογιού: η καταγραφή συνεχίζει 1″ μετά το τελευταίο στίγμα, με σημάδι «jump» (ο πραγματικός χρόνος του κενού είναι άγνωστος) */
      t0=f.t-(rel()+1000); n.jump++; marks.push([rel()+1000,'jump']); }
    bad=0;
    if(!pl){ pl=G.plane(f.lat,f.lon); t0=f.t; }
    lastT=f.t;
    if(rows.length>=maxRows){ n.dropped++; return 'full'; }
    var p=pl.toXY(f.lat,f.lon), c=clean(f);
    rows.push([f.t-t0,r1(p.x),r1(p.y),c.acc==null?null:r1(c.acc),c.spd==null?null:Math.round(c.spd*100)/100,c.hdg==null?null:Math.round(c.hdg)%360]);
    n.ok++; return 'ok';
  }
  /* σημάδι του χρήστη στον χρόνο του τελευταίου στίγματος (ή στον χρόνο t σε χρόνο GPS)· πάντα μέσα στα όρια της καταγραφής,
     ώστε λάθος κλίμακα χρόνου (π.χ. Date.now()) να μη γράψει ποτέ απόλυτο χρόνο στο αρχείο */
  function mark(kind,t){ if(!MARKS[kind]||t0==null) return false; var at=G.num(t)?t:lastT; marks.push([Math.min(rel(),Math.max(0,at-t0)),kind]); return true; }
  function txt(s,k){ return String(s==null?'':s).replace(/[^A-Za-z0-9 .\-]/g,'').slice(0,k); }   /* μόνο λατινικά, ψηφία, τελεία, παύλα: ούτε όνομα ούτε συντεταγμένες με μοίρες */
  function dump(meta){ meta=meta||{}; return {alkyon:'sect-track',v:1,units:{t:'ms από το πρώτο στίγμα',xy:'μέτρα από το πρώτο στίγμα (x ανατολικά, y βόρεια)',acc:'m',spd:'m/s συσκευής',hdg:'μοίρες συσκευής'},
    app:txt(meta.app,20),device:txt(meta.device,40),cols:['t','x','y','acc','spd','hdg'],fixes:rows.map(function(r){ return r.slice(); }),marks:marks.map(function(m){ return m.slice(); }),counts:{ok:n.ok,bad:n.bad,order:n.order,jump:n.jump,dropped:n.dropped}}; }
  return {push:push,mark:mark,dump:dump,count:function(){ return rows.length; },durationMs:rel};
}
/* αναπαραγωγή: ένα αρχείο εξαγωγής ξαναγίνεται στίγματα γύρω από μια ΨΕΥΤΙΚΗ αρχή (προεπιλογή 0,0), με τους ίδιους χρόνους.
   Έτσι ό,τι τρέχει σε ζωντανή ροή τρέχει ίδιο και σε αρχείο, χωρίς να χρειάζεται ποτέ η πραγματική θέση. Χαλασμένη γραμμή → σφάλμα, όχι NaN. */
function check(file){ if(!file||file.alkyon!=='sect-track'||file.v!==1||!Array.isArray(file.fixes)) throw new Error('sect-track: άκυρο αρχείο');
  file.fixes.forEach(function(r,i){ if(!Array.isArray(r)||!G.num(r[0])||!G.num(r[1])||!G.num(r[2])) throw new Error('sect-track: άκυρο αρχείο (γραμμή '+i+')'); }); }
function replay(file,origin){ check(file); var o=origin||{lat:0,lon:0,t:0}, pl=G.plane(o.lat,o.lon);
  return file.fixes.map(function(r){ var ll=pl.toLL(r[1],r[2]); return {t:(o.t||0)+r[0],lat:ll.lat,lon:ll.lon,acc:G.num(r[3])?r[3]:null,spd:G.num(r[4])?r[4]:null,hdg:G.num(r[5])?r[5]:null}; }); }
/* τα σημάδια του αρχείου («Έσβησα», «Έριξα», …) στην ίδια κλίμακα χρόνου με το replay */
function replayMarks(file,origin){ check(file); var b=(origin&&origin.t)||0; return (file.marks||[]).filter(function(m){ return Array.isArray(m)&&G.num(m[0]); }).map(function(m){ return {t:b+m[0],kind:String(m[1])}; }); }
return {DEF:DEF,MARKS:Object.keys(MARKS),fixOk:fixOk,clean:clean,tracker:tracker,recorder:recorder,replay:replay,replayMarks:replayMarks};
});

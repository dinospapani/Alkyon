/* Alkyon · m-sect-rec (24/12/2026): στίγματα της νέας Τομής βυθού και καταγραφή πραγματικού ντριφτ (brief m-sect-core, Βήμα 1).
   Καθαρή λογική, χωρίς DOM, GPS ή αποθήκευση: τα δέχεται ο καλών (πραγματικό GPS ή αναπαραγωγή αρχείου). ΔΕΝ φορτώνεται ακόμη από την εφαρμογή.
   Κανόνες (έλεγχος κανόνα 18, 23/12): ο χρόνος κάθε στίγματος είναι ο χρόνος του GPS, όχι το ρολόι του κινητού· τα διαστήματα ΔΕΝ υποτίθενται 1″·
   στίγμα εκτός σειράς ή με ακρίβεια χειρότερη από το όριο απορρίπτεται και μετριέται· τα κενά σημαδεύονται· η μνήμη κρατά 420″ (300″ + περιθώριο).
   Εξαγωγή: ΜΟΝΟ μέτρα από το πρώτο στίγμα και χρόνοι από την αρχή. Καμία συντεταγμένη, καμία ημερομηνία, κανένα όνομα. */
(function(root,factory){ var geo=(typeof module==='object'&&module.exports)?require('./sectgeo.js'):(root.AKSectGeo||(root.AK&&root.AK.sectGeo)); var T=factory(geo);
  if(typeof module==='object'&&module.exports) module.exports=T; else { root.AKSectTrack=T; if(root.AK) root.AK.sectTrack=T; } })(this,function(G){
'use strict';
var DEF={keepMs:420000,maxAcc:10,gapMs:5000};
var MARKS={off:1,drop:1,bottom:1,motor:1,note:1};   /* «Έσβησα», «Έριξα», «Πάτωσε», «Με το μοτέρ», ελεύθερο σημάδι */
function fixOk(f){ return !!f&&G.num(f.t)&&G.num(f.lat)&&G.num(f.lon)&&Math.abs(f.lat)<=90&&Math.abs(f.lon)<=180; }
/* tracker: κυκλική μνήμη στιγμάτων κατά ΧΡΟΝΟ. push(fix) → 'ok' | 'bad' | 'order' | 'acc' */
function tracker(opt){ opt=opt||{}; var keep=opt.keepMs||DEF.keepMs, maxAcc=opt.maxAcc==null?DEF.maxAcc:opt.maxAcc, gapMs=opt.gapMs||DEF.gapMs;
  var buf=[], n={ok:0,bad:0,order:0,acc:0,gaps:0};
  function push(f){
    if(!fixOk(f)){ n.bad++; return 'bad'; }
    var last=buf.length?buf[buf.length-1]:null;
    if(last&&f.t<=last.t){ n.order++; return 'order'; }
    if(G.num(f.acc)&&f.acc>maxAcc){ n.acc++; return 'acc'; }
    var gap=!!(last&&f.t-last.t>gapMs); if(gap) n.gaps++;
    buf.push({t:f.t,lat:f.lat,lon:f.lon,acc:G.num(f.acc)?f.acc:null,spd:G.num(f.spd)?f.spd:null,hdg:G.num(f.hdg)?f.hdg:null,gap:gap});
    while(buf.length&&f.t-buf[0].t>keep) buf.shift();
    n.ok++; return 'ok';
  }
  /* στίγματα των τελευταίων sec δευτερολέπτων (ως προς το νεότερο στίγμα ή ως προς το now αν δοθεί) */
  function win(sec,now){ if(!buf.length) return []; var t1=G.num(now)?now:buf[buf.length-1].t, t0=t1-sec*1000; return buf.filter(function(f){ return f.t>=t0&&f.t<=t1; }); }
  /* μεσαίο διάστημα ανάμεσα σε διαδοχικά στίγματα (ms) στο παράθυρο: ο πραγματικός ρυθμός της συσκευής */
  function rate(sec){ var w=win(sec||60), d=[], i; for(i=1;i<w.length;i++) if(!w[i].gap) d.push(w[i].t-w[i-1].t); if(!d.length) return null; d.sort(function(a,b){ return a-b; }); return d[Math.floor(d.length/2)]; }
  return {push:push,window:win,rate:rate,all:function(){ return buf.slice(); },last:function(){ return buf.length?buf[buf.length-1]:null; },stats:function(){ return {ok:n.ok,bad:n.bad,order:n.order,acc:n.acc,gaps:n.gaps,held:buf.length}; },clear:function(){ buf.length=0; }};
}
/* recorder: μία καταγραφή για εξαγωγή. Κρατά ΟΛΑ τα δεκτά στίγματα (και τα ανακριβή, με την ακρίβειά τους: θέλουμε να δούμε τον θόρυβο)
   ως μέτρα από το πρώτο στίγμα. Οι συντεταγμένες του πρώτου στίγματος μένουν μόνο στη μνήμη και δεν εξάγονται ποτέ. */
function recorder(opt){ opt=opt||{}; var pl=null, t0=null, rows=[], marks=[], lastT=-Infinity, n={ok:0,bad:0,order:0};
  function r1(x){ return Math.round(x*10)/10; }
  function push(f){
    if(!fixOk(f)){ n.bad++; return 'bad'; }
    if(f.t<=lastT){ n.order++; return 'order'; }
    if(!pl){ pl=G.plane(f.lat,f.lon); t0=f.t; }
    var p=pl.toXY(f.lat,f.lon); lastT=f.t;
    rows.push([f.t-t0,r1(p.x),r1(p.y),G.num(f.acc)?r1(f.acc):null,G.num(f.spd)?Math.round(f.spd*100)/100:null,G.num(f.hdg)?Math.round(f.hdg):null]);
    n.ok++; return 'ok';
  }
  /* σημάδι του χρήστη στον χρόνο του τελευταίου στίγματος (ή στον χρόνο t αν δοθεί, σε χρόνο GPS) */
  function mark(kind,t){ if(!MARKS[kind]||t0==null) return false; var at=G.num(t)?t:lastT; marks.push([Math.max(0,at-t0),kind]); return true; }
  function dump(meta){ meta=meta||{}; return {alkyon:'sect-track',v:1,units:{t:'ms από το πρώτο στίγμα',xy:'μέτρα από το πρώτο στίγμα (x ανατολικά, y βόρεια)',acc:'m',spd:'m/s συσκευής',hdg:'μοίρες συσκευής'},
    app:String(meta.app||''),device:String(meta.device||'').slice(0,80),cols:['t','x','y','acc','spd','hdg'],fixes:rows.slice(),marks:marks.slice(),counts:{ok:n.ok,bad:n.bad,order:n.order}}; }
  return {push:push,mark:mark,dump:dump,count:function(){ return rows.length; },durationMs:function(){ return rows.length?rows[rows.length-1][0]:0; }};
}
/* αναπαραγωγή: ένα αρχείο εξαγωγής ξαναγίνεται στίγματα γύρω από μια ΨΕΥΤΙΚΗ αρχή (προεπιλογή 0,0), με τους ίδιους χρόνους.
   Έτσι ό,τι τρέχει σε ζωντανή ροή τρέχει ίδιο και σε αρχείο, χωρίς να χρειάζεται ποτέ η πραγματική θέση. */
function replay(file,origin){ if(!file||file.alkyon!=='sect-track'||!Array.isArray(file.fixes)) throw new Error('sect-track: άκυρο αρχείο');
  var o=origin||{lat:0,lon:0,t:0}, pl=G.plane(o.lat,o.lon);
  return file.fixes.map(function(r){ var ll=pl.toLL(r[1],r[2]); return {t:(o.t||0)+r[0],lat:ll.lat,lon:ll.lon,acc:r[3],spd:r[4],hdg:r[5]}; }); }
return {DEF:DEF,MARKS:Object.keys(MARKS),fixOk:fixOk,tracker:tracker,recorder:recorder,replay:replay};
});

/* Alkyon 4 · sect-b 1.14.227 (Πακέτο 4, Dinos 9/12 12:26–12:37 / 14:16): απλό φυσικό μοντέλο ρίψης για την Τομή βυθού.
   ΕΝΔΕΙΚΤΙΚΟ (±15%). Σημειακή μάζα με τετραγωνική αντίσταση αέρα F = ½·ρ·Cd·A·v² (σχετική ταχύτητα με τον άνεμο), χωρίς την αντίσταση του νήματος.
   - Γωνία ρίψης 35°, ύψος απελευθέρωσης 2,5 m πάνω από τη θάλασσα (ακτή).
   - Ταχύτητα εκτόξευσης από τη βαθμονόμηση του χρήστη («χωρίς αέρα ρίχνω ~X m με Y g»): λύση με διχοτόμηση· για άλλο βάρος v0·(w/Y)^0,1 όταν
     είναι ελαφρύτερο (το καλάμι «φορτώνει» λιγότερο) και v0·(w/Y)^−0,15 όταν είναι βαρύτερο.
   - Άνεμος στο ύψος της τροχιάς: νόμος δύναμης v(z) = v10·(z/10)^(1/7) (ουδέτερη ατμόσφαιρα πάνω από θάλασσα), με ελάχιστο z = 1 m.
   - Εμβαδό από ισοδύναμη σφαίρα με «φαινόμενη πυκνότητα» ανά είδος (μολύβι 11,3 g/cm³ … καλαμαριέρα ~1,3) και Cd ανά είδος.
   - Βύθιση: σταθερή ταχύτητα ανά είδος (m/s), εκτίμηση (καλαμαριέρα ~3 s/m όπως γράφουν οι κατασκευαστές).
   Δεν αγγίζει κανέναν βαθμό. */
(function(){
'use strict';
var KIND={ /* [φαινόμενη πυκνότητα kg/m³, Cd, βύθιση m/s] */
  sinker:[11300,0.47,1.0], jig:[8000,0.6,1.2], micro:[8000,0.6,1.1], slow:[8000,0.7,0.9], spoon:[7800,0.9,0.7], inch:[8000,0.7,1.1], tai:[8000,0.8,0.9], vib:[7000,0.8,0.8],
  head:[6000,0.8,0.6], soft:[2500,0.9,0.5], spin:[5000,1.0,0.6], minnow:[1300,0.9,0], crank:[1300,1.0,0], jerk:[1300,0.9,0.1], pencil:[1300,0.8,0], popper:[1200,1.1,0],
  egi:[1500,1.1,0.33], octo:[1500,1.2,0.3], other:[3000,0.9,0.5] };
function kind(k){ return KIND[k]||KIND.other; }
var G=9.81, RHO=1.2, TH=35*Math.PI/180, H0=2.5;
/* w: γραμμάρια · v0: m/s · wind: {along (m/s, + = ούριος), cross (m/s, + = από αριστερά προς δεξιά)} → {x, y (πλευρικά), t} */
function fly(w,k,v0,wind){ var m=w/1000, K=kind(k), r=Math.pow(3*m/(4*Math.PI*K[0]),1/3), A=Math.PI*r*r, c=0.5*RHO*K[1]*A/m;
  var x=0, y=0, z=H0, vx=v0*Math.cos(TH), vy=0, vz=v0*Math.sin(TH), t=0, dt=0.005, wa=wind&&wind.along||0, wc=wind&&wind.cross||0;
  for(var i=0;i<20000&&z>0;i++){ var f=Math.pow(Math.max(1,z)/10,1/7), ux=vx-wa*f, uy=vy-wc*f, uz=vz, u=Math.sqrt(ux*ux+uy*uy+uz*uz);
    vx-=c*u*ux*dt; vy-=c*u*uy*dt; vz-=(G+c*u*uz)*dt; x+=vx*dt; y+=vy*dt; z+=vz*dt; t+=dt; }
  return {x:x,y:y,t:t}; }
/* βαθμονόμηση: ποια ταχύτητα δίνει X m με Y g χωρίς αέρα */
function v0From(cal,k){ var lo=3, hi=120; for(var i=0;i<40;i++){ var mid=(lo+hi)/2; if(fly(cal.w,k||'sinker',mid,null).x<cal.d) lo=mid; else hi=mid; } return (lo+hi)/2; }
function v0For(cal,w,kc){ var q=w/cal.w; return v0From(cal,kc)*Math.pow(q,q<1?0.1:-0.15); }
/* άνεμος (από dirFrom°, kn) σε συνιστώσες ως προς την κατεύθυνση ρίψης brg */
function windRel(kn,dirFrom,brg){ var v=(+kn||0)*0.5144, to=(dirFrom+180)*Math.PI/180, b=brg*Math.PI/180, d=to-b; return {along:v*Math.cos(d),cross:v*Math.sin(d)}; }
function windWord(dirFrom,brg){ var d=((dirFrom-brg)%360+360)%360; /* από πού έρχεται ως προς την κατεύθυνση ρίψης */
  return d<=45||d>=315?'head':d>=135&&d<=225?'tail':d<180?'right':'left'; }
function sinkTime(k,z){ var s=kind(k)[2]; return s>0&&z>0?z/s:null; }
window.AlkyonCast={fly:fly,v0From:v0From,v0For:v0For,windRel:windRel,windWord:windWord,sinkTime:sinkTime,KIND:KIND};
if(window.AK) window.AK.cast=window.AlkyonCast;
})();

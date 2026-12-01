/* Alkyon 1.14.118 · B7 · Η θάλασσα «για σένα»: βαθμονόμηση από τις δικές σου αναφορές θάλασσας.
   Κάθε φορά που στέλνεις «Πώς είναι η θάλασσα εδώ;» κρατιέται ΣΤΟ ΚΙΝΗΤΟ (alkyon-seacal, δεν συγχρονίζεται, δεν ανεβαίνει):
   τι είπες (ήρεμη / κυματάκι / ταραγμένη / επικίνδυνη) και τι έλεγε εκείνη την ώρα το μοντέλο (κύμα Open-Meteo Marine, άνεμος Open-Meteo).
   Με αρκετά δείγματα (≥ 8, σε ≥ 2 καταστάσεις με ≥ 2 η καθεμία) δείχνει πώς διαβάζεις εσύ το κύμα του μοντέλου.
   Κανόνας ειλικρίνειας: πάντα με πλήθος δειγμάτων· λιγότερα → μόνο «χρειάζονται ακόμα Ν». ΔΕΝ αλλάζει όρια ασφαλείας, «Επικίνδυνο» ή βαθμό. */
(function(){
'use strict';
var B=window.AK, T=B.T, ls=B.ls, KEY='alkyon-seacal', MAX=200, MIN_N=8, MIN_PER=2;
var NAMES=[T('ήρεμη','calm'),T('κυματάκι','light chop'),T('ταραγμένη','rough'),T('επικίνδυνη','dangerous')];
function all(){ var a=ls.get(KEY,[]); return Array.isArray(a)?a:[]; }
function save(a){ ls.set(KEY,a.slice(-MAX)); }
function to(ms){ try{ return AbortSignal.timeout(ms); }catch(e){ return undefined; } }
function record(at,state,F){ if(!at||at.lat==null||!(state>=0&&state<=3)) return Promise.resolve(null); F=F||fetch;
  var r={t:Date.now(),la:+(+at.lat).toFixed(3),lo:+(+at.lon).toFixed(3),s:state,w:null,k:null}, a=all(); a.push(r); save(a);
  var q='latitude='+r.la+'&longitude='+r.lo;
  return Promise.all([F('https://marine-api.open-meteo.com/v1/marine?'+q+'&current=wave_height',{signal:to(9000)}).then(function(x){ return x.ok?x.json():null; }).catch(function(){ return null; }),
    F('https://api.open-meteo.com/v1/forecast?'+q+'&current=wind_speed_10m&wind_speed_unit=kn',{signal:to(9000)}).then(function(x){ return x.ok?x.json():null; }).catch(function(){ return null; })])
    .then(function(j){ var w=j[0]&&j[0].current&&j[0].current.wave_height, k=j[1]&&j[1].current&&j[1].current.wind_speed_10m;
      var b=all(), i=b.map(function(x){ return x.t; }).lastIndexOf(r.t); if(i<0) return null;
      if(typeof w==='number') b[i].w=Math.round(w*100)/100; if(typeof k==='number') b[i].k=Math.round(k); save(b); return b[i]; }); }
function med(v){ var s=v.slice().sort(function(a,b){ return a-b; }), n=s.length; return n?(n%2?s[(n-1)/2]:(s[n/2-1]+s[n/2])/2):null; }
function summary(list){ var a=(list||all()).filter(function(x){ return typeof x.w==='number'; }), by=[[],[],[],[]], kb=[[],[],[],[]];
  a.forEach(function(x){ by[x.s].push(x.w); if(typeof x.k==='number') kb[x.s].push(x.k); });
  var ok=by.filter(function(v){ return v.length>=MIN_PER; }).length, ready=a.length>=MIN_N&&ok>=2;
  return {n:a.length,ready:ready,need:Math.max(0,MIN_N-a.length),states:by.map(function(v,i){ return {s:i,name:NAMES[i],n:v.length,wave:med(v),wind:med(kb[i])}; })}; }
function text(sm){ sm=sm||summary(); var U=window.AlkyonUnits, wv=function(m){ return U&&U.wave?U.wave(m,1):(Math.round(m*10)/10)+' m'; };
  if(!sm.ready) return T('Η θάλασσα για σένα: ','The sea for you: ')+sm.n+T(' αναφορές με μοντέλο. Χρειάζονται τουλάχιστον 8, σε 2 διαφορετικές καταστάσεις, για να δούμε πώς τη διαβάζεις εσύ.',' reports with the model. At least 8, in 2 different states, are needed to see how you read it.');
  var parts=sm.states.filter(function(x){ return x.n>=MIN_PER&&x.wave!=null; }).map(function(x){ return '«'+x.name+'» ~'+wv(x.wave)+' ('+x.n+')'; });
  return T('Η θάλασσα για σένα (από ','The sea for you (from ')+sm.n+T(' αναφορές σου): το μοντέλο έδειχνε ',' of your reports): the model showed ')+parts.join(' · ')+T('. Δεν αλλάζει τα όρια ασφαλείας σου.','. It does not change your safety limits.'); }
B.seaCal={record:record,summary:summary,text:text,all:all,MIN_N:MIN_N};
})();

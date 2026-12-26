/* Alkyon 4 · wx-app-trim (6/12/2026, 1.14.162, Dinos 16:19 «Ναι, κάν' τα όλα»): ΜΙΑ πύλη για όλες τις κλήσεις καιρού (Open-Meteo).
   Τυλίγει το window.fetch ΜΟΝΟ για διευθύνσεις *.open-meteo.com (όλα τα άλλα περνούν όπως πριν). Κανένα αρχείο καιρού δεν αλλάζει.
   1. Καμία διπλή κλήση: ίδιο αίτημα (ίδιες παράμετροι, οποιαδήποτε σειρά) που τρέχει ήδη → περιμένει την ίδια απάντηση.
   2. Μνήμη στο κινητό: ίδια απάντηση ξαναδίνεται για λίγο (πρόγνωση 10′, θάλασσα 20′, ιστορικό 12 ώρες, αναζήτηση τόπου 1 ώρα)· έως 40 απαντήσεις.
   3. Worker «wx» (cloudflare/wx): ΟΤΑΝ υπάρχει διεύθυνση (WX_BASE), η κλήση πάει πρώτα εκεί (κοινή μνήμη για όλους τους χρήστες, κλειδί Open-Meteo
      μόνο στον server)· αν ο Worker δεν απαντά → η ίδια κλήση απευθείας στο Open-Meteo. Σήμερα WX_BASE = '' (ο Worker δεν έχει ανέβει: εντολή Dinos).
      Τα πλέγματα (πολλά σημεία) ζητιούνται σε μικρή μορφή (fmt=c) και ξαναγίνονται εδώ ακριβώς όπως τα δίνει το Open-Meteo.
   4. Μετρητής ανά μέρα (απευθείας / Worker / από μνήμη) → Προφίλ › Διάγνωση, για τη μέτρηση της Φάσης 4.
   Ο Δείκτης, τα Best Spots, οι τιμές: ΔΕΝ αλλάζουν (ίδια απάντηση, απλώς λιγότερες κλήσεις). */
(function(G){
'use strict';
var WX_BASE='https://alkyonfishing.com/wx';   /* wx-on (1.14.167, Dinos 17:26 «Ενεργοποίηση στους testers»): ο Worker ανέβηκε 6/12 18:05 (run 47670822418, /wx/health ✓). Για απενεργοποίηση: '' */
/* wx-proxy-app (1.14.190, Κ5.1 + Κ1.40, Dinos 7/12 16:41 «ναι», τρόπος Β): το Open-Meteo επιτρέπει μία συνδρομή για όλους ΜΟΝΟ αν όλα τα αιτήματα
   περνούν από δικό μας server (απάντηση 7/12 15:23). Άρα: και η αναζήτηση τόπου (geocoding) πάει στον Worker, και η απευθείας εφεδρεία
   (όταν ο Worker δεν απαντά) ελέγχεται από ΜΙΑ σημαία. Σήμερα true (δωρεάν API ως την κυκλοφορία)· ΠΡΙΝ την κυκλοφορία → false.
   Με false: αν ο Worker δεν απαντά → η τελευταία απάντηση από τη μνήμη του κινητού (κεφαλίδα x-alkyon-wx: stale), αλλιώς σφάλμα όπως
   χωρίς σήμα — ΚΑΜΙΑ κλήση στο *.open-meteo.com. Ο Δείκτης και τα Best Spots δουλεύουν όπως χωρίς σήμα. */
var OM_DIRECT_FALLBACK=true;
var HOST=/^https:\/\/(api|archive-api|marine-api|geocoding-api|customer-api)\.open-meteo\.com\/v1\/([a-z_]+)\?/;
var TTL={api:10*60000,'marine-api':20*60000,'archive-api':12*3600000,'geocoding-api':3600000};
var MAXN=40, mem=new Map(), fly=new Map(), KS='alkyon-v4-wxstat';
var nativeFetch=G.fetch?G.fetch.bind(G):null;
function norm(u){ var m=HOST.exec(u); if(!m) return null; var i=u.indexOf('?'), ps=u.slice(i+1).split('&').filter(Boolean).sort(); return {host:m[1],path:m[2],key:m[1]+'/'+m[2]+'?'+ps.join('&'),qs:ps.join('&')}; }
function multi(n){ return /(^|&)latitude=[^&]*(,|%2C)/i.test(n.qs); }
function stat(k){ try{ var d=new Date().toISOString().slice(0,10), s=JSON.parse(localStorage.getItem(KS)||'null'); if(!s||s.d!==d) s={d:d,direct:0,worker:0,mem:0,fail:0}; s[k]=(s[k]||0)+1; localStorage.setItem(KS,JSON.stringify(s)); }catch(e){} }
function resp(text,src){ return new Response(text,{status:200,headers:{'Content-Type':'application/json','x-alkyon-wx':src}}); }
/* μικρή μορφή του Worker → ακριβώς η μορφή του Open-Meteo (πίνακας θέσεων ή μία θέση) */
function expand(c){ if(!c||c.c!==1) return c; var out=c.loc.map(function(L,i){ var o=Object.assign({},L); ['hourly','daily'].forEach(function(sec){ var S=c[sec]; if(!S) return; var h={time:S.time.slice()}; Object.keys(S.v).forEach(function(k){ h[k]=S.v[k][i]; }); o[sec]=h; if(c[sec+'_units']) o[sec+'_units']=c[sec+'_units']; }); return o; }); return c.one?out[0]:out; }
/* Στους αυτόματους ελέγχους (navigator.webdriver) ο Worker ΔΕΝ χρησιμοποιείται, εκτός αν το test τον ζητήσει (alkyon-wx-test = 1):
   αλλιώς τα tests θα έπαιρναν πραγματικό καιρό από το alkyonfishing.com αντί για τις ψεύτικες τιμές τους. */
function liveBase(){ try{ if(G.navigator&&G.navigator.webdriver&&G.localStorage&&G.localStorage.getItem('alkyon-wx-test')!=='1') return ''; }catch(e){} return WX_BASE; }
function wxUrl(n,base){ base=base==null?liveBase():base; if(!base||n.host==='customer-api') return null; if(n.host==='geocoding-api'&&n.path!=='search') return null; return base.replace(/\/$/,'')+'/om/'+n.host+'/v1/'+n.path+'?'+n.qs+(multi(n)?'&fmt=c':''); }
/* στους αυτόματους ελέγχους η σημαία αλλάζει με alkyon-om-direct = 0/1 (ποτέ στους χρήστες) */
function directOk(){ try{ if(G.navigator&&G.navigator.webdriver&&G.localStorage){ var v=G.localStorage.getItem('alkyon-om-direct'); if(v==='0') return false; if(v==='1') return true; } }catch(e){} return OM_DIRECT_FALLBACK; }
/* m-storm-trip: ώρα λήψης κάθε απάντησης. Από το δίκτυο = τώρα· από αποθήκη του service worker (x-alk-cached) = το x-alk-at της, αλλιώς άγνωστη (null). */
function atOf(r){ try{ if(r.headers&&r.headers.get('x-wx-stale')) return null; /* ο Worker έδωσε παλιά απάντηση (ως ~12 ώρες) */ if(!r.headers||!r.headers.get('x-alk-cached')) return Date.now(); var a=+r.headers.get('x-alk-at'); return a>0?a:null; }catch(e){ return Date.now(); } }
var LOG=[]; function note(n,at){ try{ var la=/(?:^|&)latitude=([-\d.]+)(?:&|$)/.exec(n.qs), lo=/(?:^|&)longitude=([-\d.]+)(?:&|$)/.exec(n.qs); if(!la||!lo||n.host!=='api'||n.qs.indexOf('weather_code')<0) return; /* μόνο αιτήματα με κωδικό καιρού */ LOG.push({la:+la[1],lo:+lo[1],at:at,t:Date.now()}); if(LOG.length>40) LOG.shift(); }catch(e){} }
function ftOf(la,lo,t0){ for(var i=LOG.length-1;i>=0;i--){ var x=LOG[i]; if(x.t>=t0&&Math.abs(x.la-la)<0.001&&Math.abs(x.lo-lo)<0.001) return x.at; } return null; }
function mark(t,at){ var s=new String(t); s.at=at; return s; }
function getText(u,n){ return nativeFetch(u).then(function(r){ var at=atOf(r); return r.text().then(function(t){ if(!r.ok){ var e=new Error('HTTP '+r.status); e.status=r.status; e.body=t; throw e; } return mark(t,at); }); }); }
function load(u,n){ var w=wxUrl(n);
  if(w) return getText(w,n).then(function(t){ var j=JSON.parse(String(t)); if(j&&j.c===1) t=mark(JSON.stringify(expand(j)),t.at); stat('worker'); return t; })
    .catch(function(e){ if(directOk()) return getText(u,n).then(function(t){ stat('direct'); return t; });
      var old=mem.get(n.key); if(old){ stat('stale'); var s=new String(old.text); s.stale=1; s.at=old.ft===undefined?null:old.ft; return s; } throw e; });
  /* χωρίς Worker (π.χ. αυτόματοι έλεγχοι με WX_BASE κλειστό): όπως πριν· με τη σημαία κλειστή και Worker ενεργό δεν φτάνουμε εδώ */
  return getText(u,n).then(function(t){ stat('direct'); return t; }); }
function wxFetch(input,init){
  var u=typeof input==='string'?input:(input&&input.url)||'', m=(init&&init.method)||(input&&input.method)||'GET', n=norm(u);
  if(!n||String(m).toUpperCase()!=='GET'||(init&&init.body)) return nativeFetch(input,init);
  var sig=init&&init.signal, now=Date.now(), c=(init&&init.cache==='no-store')?null:mem.get(n.key);   /* «no-store» (π.χ. Έλεγχος συστήματος): όχι από τη μνήμη */
  if(c&&now-c.at<(TTL[n.host]||600000)){ stat('mem'); note(n,c.ft===undefined?c.at:c.ft); mem.delete(n.key); mem.set(n.key,c); return Promise.resolve(resp(c.text,'mem')); }
  var p=fly.get(n.key);
  if(!p){ p=load(u,n).then(function(t){ if(t&&t.stale) return t; mem.set(n.key,{at:Date.now(),ft:t.at,text:String(t)}); while(mem.size>MAXN) mem.delete(mem.keys().next().value); return t; });
    fly.set(n.key,p); p.then(function(){ fly.delete(n.key); },function(){ fly.delete(n.key); }); }
  var out=p.then(function(t){ note(n,t.at===undefined?null:t.at); return resp(String(t),t&&t.stale?'stale':'net'); },function(e){ stat('fail'); if(e&&e.status) return new Response(e.body||'',{status:e.status,headers:{'Content-Type':'application/json'}}); throw e; });
  if(!sig) return out;
  if(sig.aborted) return Promise.reject(new DOMException('Aborted','AbortError'));
  return new Promise(function(res,rej){ var ab=function(){ rej(new DOMException('Aborted','AbortError')); }; sig.addEventListener('abort',ab,{once:true}); out.then(function(r){ sig.removeEventListener('abort',ab); res(r); },function(e){ sig.removeEventListener('abort',ab); rej(e); }); }); }
var API={norm:norm,expand:expand,wxUrl:wxUrl,direct:directOk,base:function(){ return liveBase(); },stats:function(){ try{ return JSON.parse(localStorage.getItem(KS)||'null'); }catch(e){ return null; } },
  ftOf:ftOf,clear:function(){ mem.clear(); },_fetch:wxFetch};
G.AlkyonWx=API;
if(nativeFetch&&G.document&&!G.__alkyonWxOff){ G.fetch=wxFetch; }
})(typeof window!=='undefined'?window:globalThis);

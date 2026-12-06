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
function wxUrl(n,base){ base=base==null?liveBase():base; if(!base||n.host==='geocoding-api'||n.host==='customer-api') return null; return base.replace(/\/$/,'')+'/om/'+n.host+'/v1/'+n.path+'?'+n.qs+(multi(n)?'&fmt=c':''); }
function getText(u,n){ return nativeFetch(u).then(function(r){ return r.text().then(function(t){ if(!r.ok){ var e=new Error('HTTP '+r.status); e.status=r.status; e.body=t; throw e; } return t; }); }); }
function load(u,n){ var w=wxUrl(n);
  if(w) return getText(w,n).then(function(t){ var j=JSON.parse(t); if(j&&j.c===1) t=JSON.stringify(expand(j)); stat('worker'); return t; })
    .catch(function(){ return getText(u,n).then(function(t){ stat('direct'); return t; }); });
  return getText(u,n).then(function(t){ stat('direct'); return t; }); }
function wxFetch(input,init){
  var u=typeof input==='string'?input:(input&&input.url)||'', m=(init&&init.method)||(input&&input.method)||'GET', n=norm(u);
  if(!n||String(m).toUpperCase()!=='GET'||(init&&init.body)) return nativeFetch(input,init);
  var sig=init&&init.signal, now=Date.now(), c=(init&&init.cache==='no-store')?null:mem.get(n.key);   /* «no-store» (π.χ. Έλεγχος συστήματος): όχι από τη μνήμη */
  if(c&&now-c.at<(TTL[n.host]||600000)){ stat('mem'); mem.delete(n.key); mem.set(n.key,c); return Promise.resolve(resp(c.text,'mem')); }
  var p=fly.get(n.key);
  if(!p){ p=load(u,n).then(function(t){ mem.set(n.key,{at:Date.now(),text:t}); while(mem.size>MAXN) mem.delete(mem.keys().next().value); return t; });
    fly.set(n.key,p); p.then(function(){ fly.delete(n.key); },function(){ fly.delete(n.key); }); }
  var out=p.then(function(t){ return resp(t,'net'); },function(e){ stat('fail'); if(e&&e.status) return new Response(e.body||'',{status:e.status,headers:{'Content-Type':'application/json'}}); throw e; });
  if(!sig) return out;
  if(sig.aborted) return Promise.reject(new DOMException('Aborted','AbortError'));
  return new Promise(function(res,rej){ var ab=function(){ rej(new DOMException('Aborted','AbortError')); }; sig.addEventListener('abort',ab,{once:true}); out.then(function(r){ sig.removeEventListener('abort',ab); res(r); },function(e){ sig.removeEventListener('abort',ab); rej(e); }); }); }
var API={norm:norm,expand:expand,wxUrl:wxUrl,base:function(){ return liveBase(); },stats:function(){ try{ return JSON.parse(localStorage.getItem(KS)||'null'); }catch(e){ return null; } },
  clear:function(){ mem.clear(); },_fetch:wxFetch};
G.AlkyonWx=API;
if(nativeFetch&&G.document&&!G.__alkyonWxOff){ G.fetch=wxFetch; }
})(typeof window!=='undefined'?window:globalThis);

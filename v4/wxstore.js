/* Alkyon 4 · m-map-offwx (Ε3–Ε9, Dinos 30/12/2026 18:03 και 18:19 «Ναι»): ο τελευταίος καιρός του Χάρτη στο κινητό, για να φαίνεται και χωρίς σήμα.
   IndexedDB «alkyon-wx», δύο θέσεις: last = ό,τι είδες τελευταία στον Χάρτη · plan = το κοντινότερο σχέδιο, σήμερα ή αύριο (ο Χάρτης δεν τη σβήνει).
   Κάθε θέση έχει χωριστά κομμάτια με τη δική τους πραγματική ώρα: wind (πλέγμα ανέμου), sea (μοντέλα κύματος), pt (ριπές και κωδικός καταιγίδας σε ένα κελί).
   ⚠ Η κρίση των ορίων μετά την αποθήκη δεν βγαίνει ποτέ πιο χαλαρή:
     - ένταση, ριπές, ύψος κύματος στρογγυλεύονται προς τα ΠΑΝΩ (0,01), περίοδος προς τα κάτω·
     - ο άνεμος φυλάγεται ως ένταση και διεύθυνση· το pad είναι το μεγαλύτερο σφάλμα διανύσματος που άφησε το στρογγύλεμα και το windmap.js το ΠΡΟΣΘΕΤΕΙ σε κάθε τιμή,
       άρα και ανάμεσα σε κελιά και στον μέσο όρο μοντέλων η ένταση είναι ≥ της αρχικής (|Σ aᵢ(wᵢ+eᵢ)| ≥ |Σ aᵢwᵢ| − max|eᵢ|)·
     - τιμή που λείπει = −32768, διαβάζεται null, ποτέ 0.
   Διάρκεια 24 ώρες για όλα. Κάθε εγγραφή ανήκει σε έναν λογαριασμό· άλλος δεν τη διαβάζει ποτέ. Χωρίς IndexedDB η εφαρμογή δουλεύει όπως πριν. Κανένας server. */
(function(G){
'use strict';
var B=G.AK; if(!B) return; var ls=B.ls;
var DB='alkyon-wx', ST='p', V=1, HR=3600000, DAY=24*HR, NUL=-32768, MX=32767, OWNK='alkyon-wxown', GENK='alkyon-wxgen', WIPEK='alkyon-wxwipe';
/* ---------- αριθμοί ↔ Int16 ---------- */
function up(v,k){ if(v==null||!isFinite(v)||v<0) return NUL; var x=Math.round(v*k); if(x/k<v) x++; return Math.min(x,MX); }
function dn(v,k){ if(v==null||!isFinite(v)||v<0) return NUL; var x=Math.round(v*k); if(x/k>v) x--; if(v>0&&x<1) x=1; return Math.min(x,MX); } /* περίοδος πάνω από 0 δεν γίνεται 0: το «κοντό κύμα» θέλει tp>0 */
function an(v){ if(v==null||!isFinite(v)) return NUL; var x=Math.round((((v%360)+360)%360)*50); return x>=18000?0:x; } /* μοίρες, βήμα 0,02 */
function de(x,k){ return x===NUL?null:x/k; }
/* ---------- άνεμος: πλέγμα του windmap.js ---------- */
function uv(sp,d){ var a=d*Math.PI/180; return [Math.fround(-sp*Math.sin(a)),Math.fround(-sp*Math.cos(a))]; }
function packWind(g){ var NN=g.N*g.N, H=g.hours.length, pad=0, ms=g.m.map(function(m){ var S=new Int16Array(H*NN), D=new Int16Array(H*NN);
    for(var h=0;h<H;h++) for(var q=0;q<NN;q++){ var i=h*NN+q, u=m.u[h][q], v=m.v[h][q]; if(!(u===u&&v===v)){ S[i]=D[i]=NUL; continue; } var s=Math.sqrt(u*u+v*v); S[i]=up(s,100); D[i]=s>0?an(Math.atan2(-u,-v)*180/Math.PI):0;
      var w=uv(S[i]/100,D[i]/50), e=Math.sqrt((w[0]-u)*(w[0]-u)+(w[1]-v)*(w[1]-v)); if(e>pad) pad=e; }
    return {name:m.name,s:S,d:D}; });
  return {lat:Array.from(g.lat),lon:Array.from(g.lon),N:g.N,st:!!g.st,hours:g.hours.slice(),m:ms,pad:pad+1e-4}; }
function unpackWind(d,at){ var NN=d.N*d.N, H=d.hours.length, ms=d.m.map(function(m){ var U=[], V2=[]; for(var h=0;h<H;h++){ var a=new Float32Array(NN), b=new Float32Array(NN); for(var q=0;q<NN;q++){ var i=h*NN+q; if(m.s[i]===NUL||m.d[i]===NUL){ a[q]=b[q]=NaN; continue; } var w=uv(m.s[i]/100,m.d[i]/50); a[q]=w[0]; b[q]=w[1]; } U.push(a); V2.push(b); } return {name:m.name,u:U,v:V2}; }), MU=[], MV=[];
  for(var h2=0;h2<H;h2++){ var mu=new Float32Array(NN), mv=new Float32Array(NN); for(var q2=0;q2<NN;q2++){ var su=0, sv=0, c=0; ms.forEach(function(m){ var x=m.u[h2][q2]; if(x===x){ su+=x; sv+=m.v[h2][q2]; c++; } }); mu[q2]=c?su/c:NaN; mv[q2]=c?sv/c:NaN; } MU.push(mu); MV.push(mv); } /* ίδιος μέσος όρος με το build() του windmap.js: μόνο όσα μοντέλα έχουν τιμή */
  return {lat:d.lat,lon:d.lon,N:d.N,st:d.st,m:ms,mean:{name:B.T('Μέσος όρος','Average'),u:MU,v:MV},hours:d.hours,src:'saved',at:at,seen:Date.now(),pad:d.pad}; }
/* ---------- κύμα: περιοχή του seastate.js (πίνακες ανά σημείο και ώρα, με null) ---------- */
var SF=[['h','u'],['tp','n'],['wd','a'],['sh','u'],['sd','a'],['st','n'],['vh','u'],['vd','a'],['vt','n']];
function grid2(a,P,T,k){ var o=new Int16Array(P*T); for(var p=0;p<P;p++) for(var t=0;t<T;t++){ var v=a&&a[p]?a[p][t]:null; if(v===undefined) v=null; o[p*T+t]=k==='u'?up(v,100):k==='n'?dn(v,100):an(v); } return o; }
function cells2(o,P,T,k){ var a=[]; for(var p=0;p<P;p++){ var r=new Array(T); for(var t=0;t<T;t++) r[t]=de(o[p*T+t],k==='a'?50:100); a.push(r); } return a; }
function pts(L){ return L.nla*L.nlo; }
function packSea(R){ var W=R.wind; return {b:R.b,fail:Object.assign({},R.fail||{}),wind:W?{L:W.L,t:W.t.slice(),s:grid2(W.sp,pts(W.L),W.t.length,'u'),d:grid2(W.dir,pts(W.L),W.t.length,'a')}:null,
  waves:R.waves.map(function(m){ var o={id:m.id,name:m.name,L:m.L,t:m.t.slice(),f:{}}; SF.forEach(function(q){ if(m[q[0]]) o.f[q[0]]=grid2(m[q[0]],pts(m.L),m.t.length,q[1]); }); return o; })}; }
/* done, p έτοιμο και at=0: μόλις έρθει σήμα το seastate.js τη θεωρεί ληγμένη και ζητά νέα */
function unpackSea(d,at){ var W=d.wind, R={b:d.b,at:0,t0:Date.now(),dataAt:at,done:true,saved:true,err:{},fail:Object.assign({},d.fail||{}),wind:W?{L:W.L,t:W.t,sp:cells2(W.s,pts(W.L),W.t.length,'u'),dir:cells2(W.d,pts(W.L),W.t.length,'a')}:null,
  waves:d.waves.map(function(m){ var o={id:m.id,name:m.name,L:m.L,t:m.t}; SF.forEach(function(q){ if(m.f[q[0]]) o[q[0]]=cells2(m.f[q[0]],pts(m.L),m.t.length,q[1]); }); return o; })}; R.p=Promise.resolve(R); return R; }
/* ---------- ριπές και κωδικός: εγγραφή του B.crossFc (wxfx.js) ---------- */
function ex(v,f,k){ var x=f(v,k); return x===NUL?null:x/k; }
function rowOf(r){ return [r[0],ex(r[1],up,100),ex(r[2],up,100),r[3]==null?null:r[3],ex(r[4],up,100),ex(r[5],dn,100),r[6]==null?null:r[6]]; } /* [ms, άνεμος, ριπές, διεύθυνση, κύμα ανοιχτά, περίοδος, κωδικός] */
function packPt(e){ return {k:e.k,lat:e.lat,lng:e.lng,ft:e.ft||0,h:e.h.map(rowOf)}; }
function unpackPt(d,at){ return {k:d.k,lat:d.lat,lng:d.lng,at:at,ft:d.ft,used:Date.now(),h:d.h,v:8,sv:1}; }
/* ---------- έλεγχοι ---------- */
function num(v){ return typeof v==='number'&&isFinite(v); }
function i16(a,n){ return Object.prototype.toString.call(a)==='[object Int16Array]'&&a.length===n; }
function okL(L){ return !!L&&[L.la0,L.la1,L.lo0,L.lo1].every(num)&&L.nla>=2&&L.nlo>=2&&L.nla*L.nlo<=400; }
function okT(t){ return Array.isArray(t)&&t.length>=24&&t.length<=400&&typeof t[0]==='string'&&isFinite(Date.parse(t[0].slice(0,16)+'Z')); }
function valid(part,d){ try{
  if(part==='wind'){ var n=d.N*d.N*d.hours.length; return d.N>=2&&d.N<=40&&d.lat.length===d.N&&d.lon.length===d.N&&d.lat.every(num)&&d.lon.every(num)&&okT(d.hours)&&num(d.pad)&&d.pad>=0&&d.pad<0.5&&d.m.length>0&&d.m.every(function(m){ return i16(m.s,n)&&i16(m.d,n); }); }
  if(part==='sea') return ['s','n','w','e'].every(function(k){ return num(d.b[k]); })&&d.waves.length>0&&d.waves.every(function(m){ return okL(m.L)&&okT(m.t)&&m.f.h&&Object.keys(m.f).every(function(k){ return i16(m.f[k],pts(m.L)*m.t.length); }); })&&(!d.wind||(okL(d.wind.L)&&i16(d.wind.s,pts(d.wind.L)*d.wind.t.length)&&i16(d.wind.d,pts(d.wind.L)*d.wind.t.length)));
  return part==='pt'&&typeof d.k==='string'&&num(d.lat)&&num(d.lng)&&Array.isArray(d.h)&&d.h.length>=24&&d.h.every(function(r){ return Array.isArray(r)&&num(r[0]); }); }catch(e){ return false; } }
function okAt(at){ var n=Date.now(); return num(at)&&at>0&&at<=n+300000&&n-at<=DAY; } /* ως 24 ώρες, όχι στο μέλλον πάνω από 5′ */
function has(b,c){ return !!(b&&c&&c.lat>=b.s&&c.lat<=b.n&&c.lng>=b.w&&c.lng<=b.e); }
function boxOf(part,d){ return part==='wind'?{s:d.lat[0],n:d.lat[d.N-1],w:d.lon[0],e:d.lon[d.N-1]}:part==='sea'?d.b:{s:d.lat-0.05,n:d.lat+0.05,w:d.lng-0.06,e:d.lng+0.06}; }
/* ---------- λογαριασμός ---------- */
function uidNow(){ try{ var s=B.cloud&&B.cloud.session&&B.cloud.session(); return s&&s.uid||''; }catch(e){ return ''; } }
/* σύνδεση που έληξε μόνη της (στη θάλασσα) δεν κρύβει τον καιρό: μένει ο τελευταίος λογαριασμός ώσπου να πατηθεί Αποσύνδεση ή να μπει άλλος */
function who(){ var u=uidNow(); if(u){ if(ls.get(OWNK,'')!==u) ls.set(OWNK,u); return u; } return String(ls.get(OWNK,'')||''); }
function gen(){ return +ls.get(GENK,0)||0; }
function rm(k){ try{ G.localStorage.removeItem(k); }catch(e){} }
function tripOn(){ try{ if(B.trip&&B.trip.active) return !!B.trip.active(); }catch(e){} var s=ls.get('alkyon-safe',null); return !!(s&&s.active); }
/* ---------- βάση ---------- */
var dbp=null;
function open1(){ return new Promise(function(res,rej){ var late=false, r, t=setTimeout(function(){ late=true; rej(new Error('idb-timeout')); },3000); /* iOS: το άνοιγμα μερικές φορές δεν απαντά ποτέ */
  try{ r=G.indexedDB.open(DB,1); }catch(e){ clearTimeout(t); rej(e); return; }
  r.onupgradeneeded=function(){ if(!r.result.objectStoreNames.contains(ST)) r.result.createObjectStore(ST,{keyPath:'id'}); };
  r.onerror=function(){ clearTimeout(t); rej(r.error||new Error('idb')); };
  r.onsuccess=function(){ clearTimeout(t); var d=r.result; if(late){ try{ d.close(); }catch(e){} return; } d.onversionchange=function(){ try{ d.close(); }catch(e){} dbp=null; }; d.onclose=function(){ dbp=null; }; res(d); }; }); }
function db(){ if(!G.indexedDB) return Promise.reject(new Error('noidb')); if(!dbp){ var p=dbp=open1().catch(function(){ return open1(); }); p.catch(function(){ if(dbp===p) dbp=null; }); } return dbp; }
function tx(mode,fn,again){ return db().then(function(d){ return new Promise(function(res,rej){ var o={}, t, tm=setTimeout(function(){ try{ t.abort(); }catch(e){} rej(new Error('idb-timeout')); },6000);
    try{ t=d.transaction(ST,mode); }catch(e){ clearTimeout(tm); rej(e); return; }
    t.oncomplete=function(){ clearTimeout(tm); res(o.v); }; t.onerror=t.onabort=function(){ clearTimeout(tm); rej(t.error||new Error('idb-abort')); }; try{ fn(t.objectStore(ST),o); }catch(e){ clearTimeout(tm); try{ t.abort(); }catch(x){} rej(e); } }); })
  .catch(function(e){ var lost=e&&(/^(InvalidStateError|UnknownError)$/.test(e.name)||e.message==='idb-timeout'); if(lost&&dbp){ var p=dbp; dbp=null; p.then(function(d){ try{ d.close(); }catch(x){} },function(){}); } if(lost&&!again) return tx(mode,fn,true); throw e; }); } /* η σύνδεση έκλεισε ή κρέμασε (iOS, μετά από παγωμένη εφαρμογή): ένα ξανάνοιγμα */
/* μπαίνει η νέα εγγραφή στη θέση της παλιάς; Παλιότερη ποτέ πάνω σε νεότερη που καλύπτει το ίδιο μέρος· μισή ποτέ πάνω σε ολόκληρη */
function takes(old,r){ if(!old||old.v!==V||old.uid!==r.uid||!okAt(old.at)||(r.slot==='plan'&&old.key!==r.key)) return true; if(!old.none&&!has(old.box,r.c)&&r.slot!=='plan') return true; /* άλλη περιοχή: «last» = εκεί που κοιτάς τώρα */ if(old.full!==false&&r.full===false&&Date.now()-old.at<=3*HR) return false; /* μισό κύμα δεν σκεπάζει ολόκληρο όσο εκείνο μετρά ακόμη ως φρέσκο· μετά προηγείται το νεότερο */ if(old.full===false&&r.full!==false) return r.at>=old.at; return r.at>old.at; }
/* ανάγνωση, σύγκριση και εγγραφή στην ΙΔΙΑ συναλλαγή (δύο καρτέλες). Σβήσιμο που έγινε στο μεταξύ (gen) ή άλλος λογαριασμός → δεν γράφεται τίποτα */
function put(r0){ return tx('readwrite',function(s,o){ o.v=false; var q=s.get(r0.id); q.onsuccess=function(){ var r=Object.assign({},r0); if(r.gen!==gen()||r.uid!==who()||(r.seq!==undefined&&r.seq!==pseq)) return; delete r.seq; if(!takes(q.result,r)){ var h=q.result; if(r.part==='sea'&&r.full===false&&r.at>h.at&&has(r.box,h.c)){ var q2=s.get(r.slot+':half'); q2.onsuccess=function(){ var z=q2.result; if(sameH(z,r)&&z.at>=r.at) return; /* ούτε παλιότερο μισό πάνω σε νεότερο μισό */ r.id=r.slot+':half'; s.put(r); }; } return; } /* νεότερο μισό κύμα που δεν σκεπάζει το ολόκληρο κρατιέται ΔΙΠΛΑ του: μετά από επανεκκίνηση η υπέρβαση που έδειξε να μη χαθεί */
    s.put(r); o.v=true; if(r.part==='sea'){ var q3=s.get(r.slot+':half'); q3.onsuccess=function(){ var z=q3.result; if(z&&!(sameH(z,r)&&z.at>r.at)) s.delete(z.id); }; } }; }); }
/* μισό που ισχύει ακόμη δίπλα στο r: ίδιος λογαριασμός, σχέδιο και μέρος, ως 24 ωρών */
function sameH(z,r){ return !!(z&&z.v===V&&z.uid===r.uid&&(z.key||'')===(r.key||'')&&okAt(z.at)&&has(z.box,r.c)); }
/* λήψη σχεδίου που άργησε δεν γράφεται πάνω στο επόμενο σχέδιο, ούτε αφού ακυρωθεί */
var pseq=0, pkey='';
var PK={wind:packWind,sea:packSea,pt:packPt}, UN={wind:unpackWind,sea:unpackSea,pt:unpackPt};
/* o = {c: το σημείο που κοιτάς, gen, key (σχέδιο), full} → γράφτηκε; */
function save(slot,part,x,o){ o=o||{}; return Promise.resolve().then(function(){ var at=part==='sea'?x.dataAt:part==='pt'?(x.ft>0?Math.min(x.ft,x.at||x.ft):NaN):x.at; if(!okAt(at)||x.src==='saved'||x.saved||x.sv) return false; /* ό,τι βγήκε από την αποθήκη δεν ξαναγράφεται (θα στρογγυλευόταν δεύτερη φορά) */
    var d=PK[part](x); if(!valid(part,d)) return false; var b=boxOf(part,d), c=o.c&&has(b,o.c)?{lat:o.c.lat,lng:o.c.lng}:{lat:(b.s+b.n)/2,lng:(b.w+b.e)/2};
    return put({id:slot+':'+part,slot:slot,part:part,v:V,uid:o.uid===undefined?who():o.uid,gen:o.gen===undefined?gen():o.gen,key:o.key||'',at:at,box:b,c:c,full:o.full!==false,seq:o.seq,d:d}); }).catch(function(){ return false; }); }
/* «last»: γράφεται λίγο αργότερα, όλες οι λήψεις με τη σειρά που ήρθαν· ποια μένει το κρίνει η συναλλαγή (put), όχι η σειρά: αργοπορημένη παλιά δεν διώχνει νεότερη που περίμενε */
var pend={}, pT={}, pQ=Promise.resolve();
function flush(part){ clearTimeout(pT[part]); var p=pend[part]||[]; delete pend[part]; p.forEach(function(q){ pQ=pQ.then(function(){ return save('last',part,q[0],q[1]); }); }); }
function last(part,x,c,g,full){ (pend[part]=pend[part]||[]).push([x,{c:c?{lat:c.lat,lng:c.lng}:null,gen:g===undefined?gen():g,uid:who(),full:full}]); if(pend[part].length>=4){ flush(part); return; } /* καμία δεν πετιέται: στις 4 γράφονται αμέσως */ clearTimeout(pT[part]); pT[part]=setTimeout(function(){ flush(part); },2500); }
function okRec(r,part,u){ return !!(r&&r.v===V&&r.part===part&&r.uid===u&&okAt(r.at)&&!r.none&&valid(part,r.d)); }
function two(part){ return tx('readonly',function(s,o){ o.v=[]; ['plan','last'].forEach(function(k){ var q=s.get(k+':'+part); q.onsuccess=function(){ if(q.result) o.v.push(q.result); }; }); }); }
/* πρώτα η θέση που καλύπτει τον σταυρό, μετά η νεότερη. Χαλασμένη, παλιά, άλλου λογαριασμού → σαν να μην υπάρχει */
function pick(part,c){ var u=who(); return two(part).then(function(a){ if(u!==who()) return null; a=a.filter(function(r){ return okRec(r,part,u); }).sort(function(x,y){ return (has(y.box,c)?1:0)-(has(x.box,c)?1:0)||y.at-x.at; }); return a[0]?UN[part](a[0].d,a[0].at):null; }).catch(function(){ return null; }); }
/* τα μισά που κρατιούνται δίπλα στα ολόκληρα και καλύπτουν τον σταυρό (seastate.js newPart) */
function halves(c){ var u=who(); return two('half').then(function(a){ return u!==who()?[]:a.filter(function(r){ return okRec(r,'sea',u)&&has(r.box,c); }).map(function(r){ return unpackSea(r.d,r.at); }); }).catch(function(){ return []; }); }
function points(){ var u=who(); return two('pt').then(function(a){ return u!==who()?[]:a.filter(function(r){ return okRec(r,'pt',u); }).map(function(r){ return unpackPt(r.d,r.at); }); }).catch(function(){ return []; }); }
/* ---------- σβήσιμο (Ε9) ---------- */
function wipe(){ ls.set(GENK,gen()+1); pend={}; if(!G.indexedDB){ rm(WIPEK); return Promise.resolve(true); } return tx('readwrite',function(s){ s.clear(); }).then(function(){ rm(WIPEK); return true; },function(){ return false; }); } /* απέτυχε → μένει γραμμένο και ξαναδοκιμάζει στο επόμενο άνοιγμα· στο μεταξύ δεν διαβάζεται */
/* ρητή Αποσύνδεση ή διαγραφή λογαριασμού (store.js). Σε ενεργή έξοδο μένει ως το τέλος της, γραμμένο ως εκκρεμές */
function out(u){ if(tripOn()){ if(u) ls.set(OWNK,u); ls.set(WIPEK,{t:Date.now(),u:u||who()}); return Promise.resolve(false); } ls.set(WIPEK,{t:Date.now(),u:u||who()}); rm(OWNK); return wipe(); }
function pending(){ var w=ls.get(WIPEK,null), n=uidNow(); if(tripOn()) return; /* σε έξοδο δεν σβήνεται τίποτα· άλλος λογαριασμός δεν το διαβάζει έτσι κι αλλιώς */
  if(w&&!n&&String(ls.get(OWNK,'')||'')===String(w.u||'')){ rm(OWNK); wipe(); return; } if(w) ls.set(GENK,gen()+1);
  /* εκκρεμές σβήσιμο: μόνο οι εγγραφές εκείνου του λογαριασμού, όχι όποιου μπήκε μετά. Και καθάρισμα: πάνω από 24 ώρες, ή άλλου λογαριασμού από αυτόν που συνδέθηκε στ’ αλήθεια */
  tx('readwrite',function(s){ ['last','plan'].forEach(function(a){ ['wind','sea','half','pt'].forEach(function(p){ var q=s.get(a+':'+p); q.onsuccess=function(){ var r=q.result; if(r&&((w&&r.uid===String(w.u||''))||Date.now()-r.at>DAY||(n&&r.uid!==n))) s.delete(r.id); }; }); }); }).then(function(){ if(w) rm(WIPEK); },function(){}); }
function free(key){ if(!key||key===pkey) pseq++; /* μόνο η λήψη αυτού του σχεδίου */ return tx('readwrite',function(s){ ['wind','sea','half','pt'].forEach(function(p){ var q=s.get('plan:'+p); q.onsuccess=function(){ if(q.result&&(!key||q.result.key===key)) s.delete('plan:'+p); }; }); }).catch(function(){}); }
/* ---------- «Θα βγω» (Ε8): χωριστή λήψη για το σχέδιο, χωρίς να αγγίζει τον Χάρτη ---------- */
var STU=G.ALKYON_WIND_STATIC?[G.ALKYON_WIND_STATIC]:['https://alkyonfishing.com/live/wind/cy-wind.json','https://raw.githubusercontent.com/dinospapani/alkyon/wind-data/cy-wind.json'], CY={s:33.0,n:36.4,w:31.0,e:35.8};
function j(u,ms){ var ac=new AbortController(), t=setTimeout(function(){ ac.abort(); },ms||25000); return fetch(u,{signal:ac.signal}).then(function(r){ if(!r.ok) throw new Error('HTTP '+r.status); return r.json(); }).then(function(x){ clearTimeout(t); return x; },function(e){ clearTimeout(t); throw e; }); }
/* πραγματική ώρα: το παλιότερο από την ώρα λήψης και το «πρώτη ώρα + όσες περασμένες ζητήσαμε» (ίδιος κανόνας με dataAt / partAt)· NaN = άκυρη */
function realAt(f,t,h){ var n=Date.now(), a=f==null?n:Date.parse(f), x=t&&t[0]?Date.parse(String(t[0]).slice(0,16)+'Z')+h*HR:NaN; return a<=n+300000&&x<=n+300000?Math.min(a,x):NaN; }
function gridOf(a,lat,lon,N,at,st){ var NN=N*N, T0=a.length===NN&&a[0].hourly&&a[0].hourly.time; if(!T0) throw new Error('short'); var H=T0.length;
  if(a.some(function(p){ var t=p&&p.hourly&&p.hourly.time; return t&&t!==T0&&(t.length!==H||t.some(function(x,i){ return x!==T0[i]; })); })) throw new Error('hours');
  var ids=Object.keys(a[0].hourly).map(function(k){ return (/^wind_speed_10m(_.+)?$/.exec(k)||[])[0]; }).filter(Boolean).map(function(k){ return k.slice(14); }).filter(function(s){ return a.every(function(p){ var h=p&&p.hourly, x=h&&h['wind_speed_10m'+s], y=h&&h['wind_direction_10m'+s]; return x&&y&&x.length===H&&y.length===H&&x.some(num); }); }); if(!ids.length) throw new Error('nodata');
  return {lat:lat,lon:lon,N:N,st:!!st,hours:T0,at:at,m:ids.map(function(s){ var U=[], V2=[]; for(var h=0;h<H;h++){ var u=new Float32Array(NN), v=new Float32Array(NN); for(var q=0;q<NN;q++){ var x=a[q].hourly['wind_speed_10m'+s][h], y=a[q].hourly['wind_direction_10m'+s][h]; if(x===0&&y==null) y=0; if(x==null||y==null){ u[q]=v[q]=NaN; continue; } var w=uv(x,y); u[q]=w[0]; v[q]=w[1]; } U.push(u); V2.push(v); } return {name:s.slice(1)||'auto',u:U,v:V2}; })}; }
function lin(a,b,n){ var o=[]; for(var i=0;i<n;i++) o.push(a+(b-a)*i/(n-1)); return o; }
function around(p,d){ var k=d/Math.max(0.3,Math.cos(p.lat*Math.PI/180)); return {s:p.lat-d,n:p.lat+d,w:p.lon-k,e:p.lon+k}; }
function qOf(la,lo){ var a=[], b=[]; la.forEach(function(y){ lo.forEach(function(x){ a.push(y.toFixed(3)); b.push(x.toFixed(3)); }); }); return [a,b]; }
function getWind(p){ var b=around(p,0.6), cy=b.s>=CY.s&&b.n<=CY.n&&b.w>=CY.w&&b.e<=CY.e;
  var st=function(i){ return i>=STU.length?Promise.resolve(null):j(STU[i]+'?h='+new Date().toISOString().slice(0,13),15000).then(function(x){ if(!x||x.v!==1||!Array.isArray(x.data)) throw new Error('badstatic'); var g=gridOf(x.data,x.lat,x.lon,x.N,realAt(x.fetched_at,x.data[0].hourly.time,18),true); if(!okAt(g.at)) throw new Error('old'); return g; }).catch(function(){ return st(i+1); }); };
  return (cy?st(0):Promise.resolve(null)).then(function(g){ if(g&&Date.now()-g.at<=4.5*HR) return g; /* λείπει ή αργεί: απευθείας, μέσω του wxsrc.js (κοινός Worker) */
    var N=7, la=lin(b.s,b.n,N), lo=lin(b.w,b.e,N), q=qOf(la,lo); return j('https://api.open-meteo.com/v1/forecast?latitude='+q[0].join(',')+'&longitude='+q[1].join(',')+'&hourly=wind_speed_10m,wind_direction_10m&wind_speed_unit=kn&models=ecmwf_ifs,icon_eu,icon_global,gfs_global&past_hours=18&forecast_hours=168&timezone=UTC')
      .then(function(x){ var h=gridOf(x,la,lo,N,realAt(null,x[0]&&x[0].hourly&&x[0].hourly.time,18)); return g&&!(h.at>g.at)?g:h; }).catch(function(e){ if(g) return g; throw e; }); }); }
var WM=[['ecmwf_wam025','ECMWF WAM'],['meteofrance_wave','MF MFWAM'],['ewam','DWD EWAM']], WN={h:'wave_height',tp:'wave_period',wd:'wave_direction',sh:'swell_wave_height',sd:'swell_wave_direction',st:'swell_wave_period',vh:'wind_wave_height',vd:'wind_wave_direction',vt:'wind_wave_period'};
function pic(p,k,T){ var H=p&&p.hourly||{}, v=H[k]; if(!v) for(var n in H) if(n.indexOf(k+'_')===0){ v=H[n]; break; } return v&&v.length===T?v:null; }
/* ίδια μοντέλα και σειρά με το seastate.js: δύο, και το τρίτο μόνο αν δεν απάντησαν και τα δύο. → περιοχή, ή {none:1} όταν κανένα μοντέλο δεν έχει θάλασσα εκεί (λίμνη) */
function getSea(p){ var b=around(p,0.6), L={la0:b.s,la1:b.n,lo0:b.w,lo1:b.e,nla:7,nlo:7}, q=qOf(lin(b.s,b.n,7),lin(b.w,b.e,7)), R={b:b,dataAt:Infinity,fail:{},wind:null,waves:[]}, CH=25, bad=0;
  function part(m,i){ return j('https://marine-api.open-meteo.com/v1/marine?latitude='+q[0].slice(i,i+CH).join(',')+'&longitude='+q[1].slice(i,i+CH).join(',')+'&hourly='+Object.keys(WN).map(function(k){ return WN[k]; }).join(',')+'&models='+m+'&past_hours=24&forecast_hours=169&timezone=UTC').then(function(x){ return Array.isArray(x)?x:[x]; }); }
  return WM.reduce(function(pr,m,n){ return pr.then(function(){ if(n>=2&&!bad) return; return part(m[0],0).then(function(a){ return part(m[0],CH).then(function(c){ return a.concat(c); }); }).then(function(a){ var t=a[0]&&a[0].hourly&&a[0].hourly.time; if(!t||a.length!==49||a.some(function(x){ var y=x&&x.hourly&&x.hourly.time; return !y||y.length!==t.length||y.some(function(z,i){ return z!==t[i]; }); })) throw new Error('hours');
      R.dataAt=Math.min(R.dataAt,realAt(null,t,24)); var o={id:m[0],name:m[1],L:L,t:t}; Object.keys(WN).forEach(function(k){ o[k]=a.map(function(x){ return pic(x,WN[k],t.length)||[]; }); }); if(o.h.some(function(x){ return x.some(function(v){ return v!=null; }); })) R.waves.push(o); }).catch(function(){ bad++; R.fail[m[1]]=1; }); }); },Promise.resolve())
    .then(function(){ if(R.waves.length) return R; if(bad) throw new Error('nosea'); return {none:1}; }); }
function rowsOf(fc){ var tz=Number.isFinite(+fc.tz)?+fc.tz:0, o=[]; (fc.days||[]).forEach(function(d){ (d.hours||[]).forEach(function(q){ if(q&&q.t) o.push([Date.parse(String(q.t).slice(0,13)+':00:00Z')-tz*60000,q.wind,q.gust,q.dir==null?null:q.dir,q.waveOff!=null?q.waveOff:q.wave,q.period,q.code==null?null:q.code]); }); }); return o; }
function ptOf(p,fc,ft){ var a=Math.round(p.lat*20)/20, b=Math.round(p.lon*20)/20; return {k:a.toFixed(2)+','+b.toFixed(2),lat:+a.toFixed(2),lng:+b.toFixed(2),at:ft,ft:ft,h:rowsOf(fc)}; } /* ίδιο κελί 0,05° με το B.crossFc */
/* κατεβάζει, γράφει και ΞΑΝΑΔΙΑΒΑΖΕΙ. pl = {lat,lon}, key = μέρα|σημείο, o = {fc: πρόγνωση σημείου που ήρθε ήδη, ft: πότε, lake} → B.wxStore.check(key) */
function plan(pl,key,o){ o=o||{}; pkey=key; var sq=++pseq, g=o.gen===undefined?gen():o.gen, u=o.uid===undefined?who():o.uid, /* ο λογαριασμός και η γενιά της ΑΡΧΗΣ της λήψης, και της πρόγνωσης που προηγήθηκε */ p={lat:+pl.lat,lon:+pl.lon}, z={lat:Math.round(p.lat*10)/10,lon:Math.round(p.lon*10)/10}, c={lat:p.lat,lng:p.lon}, S=function(part,x,f){ return save('plan',part,x,{c:c,gen:g,uid:u,key:key,full:f,seq:sq}); }, no=function(){ return false; }, sea0=function(){ return put({seq:sq,id:'plan:sea',slot:'plan',part:'sea',v:V,uid:u,gen:g,key:key,at:Date.now(),none:1,box:around(z,0.6),c:c,d:null}).catch(no); }; /* z: το πλέγμα κουμπωμένο στο 0,1°, ώστε κοντινά σχέδια να μοιράζονται την ίδια απάντηση και οι διευθύνσεις να μη γράφουν το ακριβές σημείο */
  return Promise.all([getWind(z).then(function(x){ return S('wind',x); }).catch(no),(o.lake?sea0():getSea(z).then(function(R){ return R.none?false:S('sea',R,seaFull(R)); /* κανένα μοντέλο δεν έδωσε κύμα εδώ: λείπει, δεν «αποθηκεύτηκε». Χωρίς κύμα πλήρες μόνο σε λίμνη */ })).catch(no),
    Promise.resolve(o.fc?[o.fc,o.ft]:null).then(function(a){ if(!a||!(a[1]>0)) return false; var e=ptOf(p,a[0],a[1]); try{ if(B.crossFc&&B.crossFc.put&&g===gen()&&u===who()&&sq===pseq) /* και η μνήμη: όχι πρόγνωση άλλου λογαριασμού ή σχεδίου που ακυρώθηκε */ B.crossFc.put(unpackPt(packPt(e),e.at)); }catch(x){} return S('pt',e); }).catch(no)]).then(function(){ try{ G.dispatchEvent(new CustomEvent('alkyon-wxplan')); }catch(x){} return check(key,o.end); }); }
/* ίδιος κανόνας με το regFull του seastate.js: δύο μοντέλα που απάντησαν ολόκληρα, ή κανένα που να απέτυχε */
function seaFull(R){ var F=R.fail||{}; return R.waves.filter(function(m){ return !F[m.name]; }).length>=2||!Object.keys(F).length; }
/* κοινή κρίση για το μήνυμα και για κάθε έλεγχο: διαβάζει ό,τι υπάρχει ΤΩΡΑ στη βάση. → {k:'full'|'partial'|'none'|'err', miss:['wind','wave','gust','code'], at: το παλιότερο κομμάτι} */
function check(key,end){ var u=who(), H1=Math.max(24*HR,Math.min(48*HR,(+end||0)-Date.now())); /* ριπές και κωδικός χωρίς κενό ως το τέλος του σχεδίου */ return tx('readonly',function(s,o){ o.v={}; ['wind','sea','pt'].forEach(function(p){ var q=s.get('plan:'+p); q.onsuccess=function(){ o.v[p]=q.result; }; }); }).then(function(a){ var at=Infinity, m=[], n=0, now=Math.floor(Date.now()/HR)*HR, good=function(p){ var r=a[p]; return !!(r&&r.key===key&&r.uid===u&&r.v===V&&okAt(r.at)&&(r.none||valid(p,r.d))); };
    if(good('wind')){ n++; at=Math.min(at,a.wind.at); if(Date.now()-a.wind.at>8*HR) m.push('wind'); /* δεν δίνει ποτέ «✓»: δεν λέμε «αποθηκεύτηκε» */ } else m.push('wind'); if(good('sea')){ n++; if(!a.sea.none){ at=Math.min(at,a.sea.at); if(a.sea.full===false) m.push('wave'); } } else m.push('wave');
    if(good('pt')){ n++; at=Math.min(at,a.pt.at); var hs=a.pt.d.h.filter(function(r){ return r[0]>=now&&r[0]<now+H1; }), H0=Math.floor(H1/HR); if(hs.length<H0||hs.some(function(r){ return r[2]==null; })) m.push('gust'); if(hs.length<H0||hs.some(function(r){ return r[6]==null; })) m.push('code'); } else m.push('gust','code');
    return {k:!m.length?'full':n?'partial':'none',miss:m,at:isFinite(at)?at:0}; }).catch(function(){ return {k:'err',miss:['wind','wave','gust','code'],at:0}; }); }
B.wxStore={last:last,save:save,pick:pick,halves:halves,points:points,gen:gen,who:who,out:out,wipe:wipe,free:free,plan:plan,check:check,takes:takes,
  _:{packWind:packWind,unpackWind:unpackWind,packSea:packSea,unpackSea:unpackSea,packPt:packPt,unpackPt:unpackPt,valid:valid,up:up,dn:dn,an:an,NUL:NUL,put:put,tx:tx,gridOf:gridOf,realAt:realAt,getWind:getWind,getSea:getSea,DB:DB}};
try{ if(B.on){ B.on('tripend',function(){ setTimeout(pending,1500); }); B.on('trip',function(){ if(ls.get(WIPEK,null)) setTimeout(pending,1500); }); } }catch(e){}
setTimeout(function(){ who(); pending(); },3000); /* σβήσιμο που δεν πρόλαβε (έκλεισε η εφαρμογή, ή τελείωσε η έξοδος) */
})(typeof window!=='undefined'?window:globalThis);

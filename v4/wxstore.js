/* Alkyon 4 · m-map-offwx (Dinos 30/12/2026 18:19 «Ναι»): ο καιρός του Χάρτη χωρίς σήμα, ως 24 ώρες.
   Βάση κινητού «alkyon-wx» με δύο θέσεις: «last» (η τελευταία περιοχή που φόρτωσε ο Χάρτης) και «plan» (το κοντινότερο «Θα βγω», σήμερα ή αύριο· ο Χάρτης δεν τη σβήνει).
   Κάθε θέση έχει χωριστά κομμάτια, το καθένα με τη δική του πραγματική ώρα: w άνεμος, h κύμα, g ριπές και κωδικός καταιγίδας (της «last» μένουν στο alkyon-crossfc, όπως πριν).
   - Στρογγύλεμα ΜΟΝΟ προς το αυστηρότερο: ένταση, ριπές, ύψος προς τα πάνω, περίοδος προς τα κάτω. Κενή τιμή = −32768 → null, ποτέ 0.
   - Παλιότερο δεν γράφεται ποτέ πάνω σε νεότερο της ίδιας θέσης (ανάγνωση, σύγκριση και εγγραφή στην ίδια συναλλαγή).
   - Κάθε εγγραφή έχει τον λογαριασμό της· άλλος λογαριασμός δεν τη διαβάζει ποτέ. Μετρητής γενιάς: λήψη που τρέχει όσο σβήνεται δεν ξαναγράφει.
   - Χωρίς βάση (παλιό WebView, γεμάτη αποθήκη) η εφαρμογή δουλεύει όπως πριν. */
(function(){
'use strict';
var B=window.AK; if(!B||B.wxStore) return; var ls=B.ls;
var DB='alkyon-wx', VER=1, HR=3600e3, MAX=24*HR, NO=-32768, DEL='alkyon-wx-del', WHO='alkyon-wx-who', GEN='alkyon-wx-gen', KS=['w','h','g'], DS=90 /* διεύθυνση σε 1/90 της μοίρας */;
/* ---------- ποιος ---------- */
function sess(){ try{ var s=B.cloud&&B.cloud.session?B.cloud.session():ls.get('alkyon-sess',null); return s&&s.uid?s.uid:''; }catch(e){ return ''; } }
function pend(){ var a=ls.get(DEL,[]); return Array.isArray(a)?a:[]; }
function tripOn(){ try{ return !!(B.trip&&B.trip.active&&B.trip.active()); }catch(e){ return false; } }
/* συνεδρία που έληξε στη θάλασσα δεν αλλάζει τον λογαριασμό· μετά από «Αποσύνδεση» ισχύει ακόμη μόνο ώσπου να τελειώσει η έξοδος που τρέχει */
function who(){ var u=sess(); if(u) return u; var w=ls.get(WHO,'')||''; return w&&pend().indexOf(w)>=0&&!tripOn()?'':w; }
function gen(){ return +ls.get(GEN,0)||0; }
function tok(){ var u=sess(); if(u&&ls.get(WHO,'')!==u) ls.set(WHO,u); return {w:who(),g:gen()}; }
function live(t){ return !!t&&t.g===gen()&&t.w===who(); }
/* ---------- βάση ---------- */
var dbp=null;
function open(){ if(dbp) return dbp; var p=new Promise(function(res,rej){ var late=false, r=null, t=setTimeout(function(){ late=true; rej(new Error('idb-timeout')); },3000), bad=function(){ clearTimeout(t); rej((r&&r.error)||new Error('idb')); };
    try{ r=window.indexedDB.open(DB,1); }catch(e){ clearTimeout(t); rej(e); return; }
    r.onupgradeneeded=function(){ if(!r.result.objectStoreNames.contains('s')) r.result.createObjectStore('s'); };
    r.onsuccess=function(){ clearTimeout(t); var db=r.result; if(late){ db.close(); return; } db.onversionchange=function(){ db.close(); if(dbp===p) dbp=null; }; db.onclose=function(){ if(dbp===p) dbp=null; }; res(db); }; r.onerror=bad; r.onblocked=bad; });
  dbp=p; p.catch(function(){ if(dbp===p) dbp=null; }); return p; }
function once(mode,fn){ return open().then(function(db){ return new Promise(function(res,rej){ var out, x=null, t=setTimeout(function(){ rej(new Error('idb-timeout')); try{ x.abort(); }catch(e){} },5000), no=function(){ clearTimeout(t); rej((x&&x.error)||new Error('idb')); };
    try{ x=db.transaction('s',mode); x.oncomplete=function(){ clearTimeout(t); res(out); }; x.onerror=no; x.onabort=no; fn(x.objectStore('s'),function(v){ out=v; }); }catch(e){ clearTimeout(t); rej(e); } }); }); }
/* ένα ξανάνοιγμα: το iOS κλείνει μόνο του τη σύνδεση όταν η εφαρμογή μείνει στο παρασκήνιο */
function tx(mode,fn){ return once(mode,fn).catch(function(e){ if(e&&e.name==='QuotaExceededError') throw e; var o=dbp; dbp=null; if(o) o.then(function(d){ try{ d.close(); }catch(x){} },function(){}); return once(mode,fn); }); }
function emit(n,d){ try{ window.dispatchEvent(new CustomEvent(n,{detail:d||{}})); }catch(e){} }
/* ---------- συμπίεση ---------- */
function q(v,s,m){ if(v==null||typeof v!=='number'||!isFinite(v)) return NO; var x=v*s; x=m>0?Math.ceil(x-1e-6):m<0?Math.floor(x+1e-6):Math.round(x); return Math.max(-32767,Math.min(32767,x)); }
function u(x,s){ return x===NO||x===undefined?null:x/s; }
function msT(t){ return Date.parse(String(t).slice(0,16)+'Z'); }
function i16(a,n){ return a instanceof Int16Array&&a.length===n; }
/* η πραγματική ώρα: το παλιότερο από την ώρα λήψης και το «πρώτη ώρα + όσες περασμένες ζητήσαμε»· άκυρη ή στο μέλλον → NaN */
function age(f,t0,past){ var n=Date.now(), h=t0?msT(t0)+past*HR:NaN, a=f==null?n:Date.parse(f); return h<=n+3e5&&a<=n+3e5?Math.min(a,h,n):NaN; }
/* άνεμος: ένταση και διεύθυνση (όχι u / v). up = όσο μπορεί να χάσει το διάνυσμα από το στρογγύλεμα ανάμεσα σε κόμβους· προστίθεται σε κάθε ένταση που διαβάζεται → ποτέ χαμηλότερη από την αρχική */
function windD(lat,lon,N,t,names,get,st){ var H=t.length, P=N*N, mx=0, m=names.map(function(nm,k){ var s=new Int16Array(H*P), d=new Int16Array(H*P); for(var h=0;h<H;h++) for(var p=0;p<P;p++){ var v=get(k,h,p), i=h*P+p; if(!v||v[0]==null||!(v[0]>=0)||v[1]==null||!isFinite(v[1])){ s[i]=d[i]=NO; continue; } if(v[0]>mx) mx=v[0]; s[i]=q(v[0],100,1); d[i]=q(((v[1]%360)+360)%360,DS,0); } return {name:nm,s:s,d:d}; });
  return {lat:lat.slice(),lon:lon.slice(),N:N,st:!!st,t:t.slice(),m:m,up:0.012+mx*1.1e-4}; }
function packWind(g){ return {at:g.at,b:{s:g.lat[0],n:g.lat[g.N-1],w:g.lon[0],e:g.lon[g.N-1]},d:windD(g.lat,g.lon,g.N,g.hours,g.m.map(function(x){ return x.name; }),function(k,h,p){ var a=g.m[k].u[h][p], b=g.m[k].v[h][p], s=Math.sqrt(a*a+b*b); return s===s?[s,Math.atan2(-a,-b)*180/Math.PI]:null; },g.st)}; }
function unwind(d){ var P=d.N*d.N, H=d.t.length, R=Math.PI/180, m=d.m.map(function(x){ var U=[], V=[]; for(var h=0;h<H;h++){ var a=new Float32Array(P), b=new Float32Array(P); for(var p=0;p<P;p++){ var i=h*P+p, s=x.s[i]; if(s===NO){ a[p]=b[p]=NaN; continue; } var r=x.d[i]/DS*R; a[p]=-s/100*Math.sin(r); b[p]=-s/100*Math.cos(r); } U.push(a); V.push(b); } return {name:x.name,u:U,v:V}; }), MU=[], MV=[];
  for(var h=0;h<H;h++){ var mu=new Float32Array(P), mv=new Float32Array(P); for(var p=0;p<P;p++){ var su=0, sv=0, c=0; m.forEach(function(x){ var y=x.u[h][p]; if(y===y){ su+=y; sv+=x.v[h][p]; c++; } }); mu[p]=c?su/c:NaN; mv[p]=c?sv/c:NaN; } MU.push(mu); MV.push(mv); }
  return {lat:d.lat,lon:d.lon,N:d.N,st:d.st,m:m,mean:{name:B.T('Μέσος όρος','Average'),u:MU,v:MV},hours:d.t,up:d.up}; }
/* κύμα: [πεδίο, κλίμακα, στρογγύλεμα] */
var WF=[['h',100,1],['tp',100,-1],['wd',DS,0],['sh',100,1],['sd',DS,0],['st',100,-1],['vh',100,1],['vd',DS,0],['vt',100,-1]];
function grid2(a,H,s,m){ var o=new Int16Array(a.length*H); a.forEach(function(r,p){ for(var i=0;i<H;i++) o[p*H+i]=q(r?r[i]:null,s,m); }); return o; }
function back2(o,P,H,s){ var a=[]; for(var p=0;p<P;p++){ var r=new Array(H); for(var i=0;i<H;i++) r[i]=u(o[p*H+i],s); a.push(r); } return a; }
function packWave(R){ var W=R.wind; return {at:R.dataAt,b:{s:R.b.s,n:R.b.n,w:R.b.w,e:R.b.e},d:{fail:Object.assign({},R.fail||{}),wind:W?{L:W.L,t:W.t.slice(),sp:grid2(W.sp,W.t.length,100,1),dir:grid2(W.dir,W.t.length,DS,0)}:null,m:R.waves.map(function(x){ var o={id:x.id,name:x.name,L:x.L,t:x.t.slice()}; WF.forEach(function(f){ o[f[0]]=grid2(x[f[0]],x.t.length,f[1],f[2]); }); return o; })}}; }
function unwave(r){ var d=r.d, W=d.wind; return {b:{s:r.b.s,n:r.b.n,w:r.b.w,e:r.b.e,key:'sv'+r.slot+r.at},at:0,t0:r.at,dataAt:r.at,done:true,retry:false,err:{},fail:Object.assign({},d.fail),wind:W?{L:W.L,t:W.t,sp:back2(W.sp,W.L.nla*W.L.nlo,W.t.length,100),dir:back2(W.dir,W.L.nla*W.L.nlo,W.t.length,DS)}:null,
  waves:d.m.map(function(x){ var o={id:x.id,name:x.name,L:x.L,t:x.t}; WF.forEach(function(f){ o[f[0]]=back2(x[f[0]],x.L.nla*x.L.nlo,x.t.length,f[1]); }); return o; })}; }
/* ριπές / κωδικός: πλέγμα n × n γύρω από το σημείο του σχεδίου. Για ένα κελί μετρά ο χειρότερος από τους κόμβους γύρω του· λείπει ένας → άγνωστο, εκτός αν άλλος δίνει καταιγίδα */
function gustCell(r,lat,lng){ var d=r.d, y=(lat-d.la0)/d.dy, x=(lng-d.lo0)/d.dx, H=d.t.length; if(!(y>=-0.01&&x>=-0.01&&y<=d.n-0.99&&x<=d.n-0.99)) return null;
  var j0=Math.max(0,Math.floor(y+1e-6)), j1=Math.min(d.n-1,Math.ceil(y-1e-6)), i0=Math.max(0,Math.floor(x+1e-6)), i1=Math.min(d.n-1,Math.ceil(x-1e-6)), near=Math.min(d.n-1,Math.max(0,Math.round(y)))*d.n+Math.min(d.n-1,Math.max(0,Math.round(x))), P=[j0*d.n+i0,j0*d.n+i1,j1*d.n+i0,j1*d.n+i1], out=[];
  for(var h=0;h<H;h++){ var g=-1, gn=false, st=0, cn=false; P.forEach(function(p){ var a=d.g[p*H+h], c=d.c[p*H+h]; if(a===NO) gn=true; else if(a>g) g=a; if(c===NO) cn=true; else if(c>=95&&c>st) st=c; });
    out.push([msT(d.t[h]),u(d.w[near*H+h],10),gn&&g<0?null:gn?null:g/10,u(d.d[near*H+h],1),null,null,st||(cn?null:u(d.c[near*H+h],1))]); }
  return out; }
/* ---------- εγκυρότητα ---------- */
function okB(b){ return !!b&&[b.s,b.n,b.w,b.e].every(function(v){ return typeof v==='number'&&isFinite(v); })&&b.n>b.s&&b.e>b.w; }
function okL(L){ return !!L&&L.nla>1&&L.nlo>1; }
function valid(r){ try{ if(!r||r.v!==VER||KS.indexOf(r.k)<0||typeof r.own!=='string'||typeof r.at!=='number'||!isFinite(r.at)||!okB(r.b)||!r.d) return false; var d=r.d;
  if(r.k==='w') return d.N>1&&d.lat.length===d.N&&d.lon.length===d.N&&d.t.length>0&&d.up>0&&d.m.length>0&&d.m.every(function(m){ var n=d.t.length*d.N*d.N; return i16(m.s,n)&&i16(m.d,n); });
  if(r.k==='h') return d.m.length>0&&d.m.every(function(m){ return okL(m.L)&&m.t.length>0&&WF.every(function(f){ return i16(m[f[0]],m.L.nla*m.L.nlo*m.t.length); }); })&&(!d.wind||okL(d.wind.L)&&i16(d.wind.sp,d.wind.L.nla*d.wind.L.nlo*d.wind.t.length)&&i16(d.wind.dir,d.wind.L.nla*d.wind.L.nlo*d.wind.t.length));
  return d.n>1&&d.t.length>0&&['w','d','g','c'].every(function(k){ return i16(d[k],d.n*d.n*d.t.length); }); }catch(e){ return false; } }
function fresh(r){ var a=Date.now()-r.at; return a>=-3e5&&a<=MAX; }
function mine(r){ return !!r&&r.own===who()&&fresh(r); }
function covers(r,p){ var x=p&&(p.lng!=null?p.lng:p.lon); return !!p&&p.lat>=r.b.s&&p.lat<=r.b.n&&x>=r.b.w&&x<=r.b.e; }
/* ---------- εγγραφή, ανάγνωση, σβήσιμο ---------- */
/* t = tok() από ΠΡΙΝ ξεκινήσει η λήψη · ok() ελέγχεται μέσα στη συναλλαγή (π.χ. το σχέδιο ισχύει ακόμη) */
var noRoom=0;
function put(slot,k,rec,t,ok){ var id=slot+':'+k, r=Object.assign({},rec,{v:VER,slot:slot,k:k,own:t?t.w:'',sv:Date.now()}); if(!live(t)||!valid(r)||!fresh(r)) return Promise.resolve(false);
  return tx('readwrite',function(s,set){ var g=s.get(id); g.onsuccess=function(){ var o=g.result; if(!live(t)||(ok&&!ok())){ set(false); return; } if(valid(o)&&fresh(o)&&o.own===r.own&&(o.key||'')===(r.key||'')&&o.at>r.at){ set(false); return; } s.put(r,id); set(true); }; }).then(function(v){ if(v) emit('alkyon-wxsaved',{slot:slot,k:k}); return !!v; },function(e){ if(e&&e.name==='QuotaExceededError') noRoom=Date.now(); return false; }); }
/* όλες οι έγκυρες εγγραφές ενός είδους, για τον τωρινό λογαριασμό, ως 24 ωρών. Πρώτα όσες καλύπτουν το σημείο, μετά οι νεότερες */
function get(k,p){ return tx('readonly',function(s,set){ var a=[]; set(a); ['last','plan'].forEach(function(z){ var g=s.get(z+':'+k); g.onsuccess=function(){ if(g.result) a.push(g.result); }; }); }).then(function(a){ return a.filter(function(r){ return valid(r)&&mine(r); }).sort(function(x,y){ return p&&covers(x,p)!==covers(y,p)?(covers(x,p)?-1:1):y.at-x.at; }); },function(){ return []; }); }
/* ελευθερώνει τη θέση του σχεδίου, εκτός αν είναι του key */
function free(key){ return tx('readwrite',function(s){ KS.forEach(function(k){ var g=s.get('plan:'+k); g.onsuccess=function(){ var r=g.result; if(r&&(!key||r.key!==key||r.own!==who())) s.delete('plan:'+k); }; }); }).then(function(){ emit('alkyon-wxsaved',{slot:'plan',k:'g'}); return true; },function(){ return false; }); }
/* εκκρεμή σβησίματα (Αποσύνδεση, διαγραφή λογαριασμού). Σε ενεργή έξοδο περιμένει το τέλος της· ο ίδιος λογαριασμός ξαναμπήκε → δεν σβήνεται τίποτα */
function sweep(x0){ var P=pend(), now=sess(); if(x0&&P.indexOf(x0)<0) P=P.concat([x0]); if(now&&P.indexOf(now)>=0){ P=P.filter(function(x){ return x!==now; }); ls.set(DEL,P); } if(!P.length) return Promise.resolve(true); if(tripOn()) return Promise.resolve(false);
  ls.set(GEN,gen()+1); if(P.indexOf(ls.get(WHO,''))>=0) ls.set(WHO,''); emit('alkyon-wxgone');
  return tx('readwrite',function(s){ var c=s.openCursor(); c.onsuccess=function(){ var x=c.result; if(!x) return; var r=x.value; if(!r||P.indexOf(r.own)>=0||typeof r.own!=='string') x.delete(); x.continue(); }; }).then(function(){ ls.set(DEL,pend().filter(function(x){ return P.indexOf(x)<0; })); emit('alkyon-wxgone'); return true; },function(){ return false; }); }
/* ό,τι δεν διαβάζεται πια (πάνω από 24 ώρες, άλλου λογαριασμού, χαλασμένο) δεν μένει ούτε στον δίσκο. Όχι μέσα σε έξοδο */
function purge(){ if(tripOn()) return Promise.resolve(false); return tx('readwrite',function(s){ var c=s.openCursor(); c.onsuccess=function(){ var x=c.result; if(!x) return; if(!mine(x.value)) x.delete(); x.continue(); }; }).then(function(){ return true; },function(){ return false; }); }
setTimeout(purge,20000);
/* δύο παράθυρα: το σβήσιμο στο ένα φαίνεται και στο άλλο */
window.addEventListener('storage',function(e){ if(e&&e.key===GEN) emit('alkyon-wxgone'); });
/* ---------- λήψη για το «Θα βγω»: δεν αγγίζει την περιοχή του Χάρτη ---------- */
function getJ(url,ms,dl){ ms=ms||25000; if(dl){ var lf=dl-Date.now(); if(lf<500) return Promise.reject(new Error('timeout')); ms=Math.min(ms,lf); } var ac=new AbortController(), t=setTimeout(function(){ ac.abort(); },ms); return fetch(url,{signal:ac.signal}).then(function(r){ if(!r.ok) throw new Error('HTTP '+r.status); return r.json(); }).then(function(j){ clearTimeout(t); return j; },function(e){ clearTimeout(t); throw e; }); }
function lin(a,b,n){ var o=[]; for(var i=0;i<n;i++) o.push(+(a+(b-a)*i/(n-1)).toFixed(3)); return o; }
function qs(lat,lon){ var a=[], b=[]; lat.forEach(function(y){ lon.forEach(function(x){ a.push(y.toFixed(3)); b.push(x.toFixed(3)); }); }); return 'latitude='+a.join(',')+'&longitude='+b.join(','); }
function sameT(arr,n,inh){ if(!Array.isArray(arr)||arr.length!==n||!arr[0]||!arr[0].hourly||!Array.isArray(arr[0].hourly.time)||!arr[0].hourly.time.length) throw new Error('short'); var T0=arr[0].hourly.time; arr.forEach(function(p){ var t=p&&p.hourly&&p.hourly.time; if(!p||!p.hourly||(!t&&!inh)||(t&&t!==T0&&(t.length!==T0.length||t.some(function(x,i){ return x!==T0[i]; })))) throw new Error('short'); }); return T0; }
var SETS=['ecmwf_ifs,icon_eu,icon_global,gfs_global','ecmwf_ifs025,icon_global,gfs_global',''], LABEL={ecmwf_ifs:'ECMWF 9 km',ecmwf_ifs025:'ECMWF 25 km',icon_eu:'ICON-EU 7 km',icon_global:'ICON 11 km',gfs_global:'GFS 25 km'}; /* ίδια μοντέλα με το windmap.js */
function windRec(arr,lat,lon,N,at,st){ var t=sameT(arr,N*N,st), H=arr[0].hourly, ids=[]; if(!isFinite(at)) throw new Error('age'); Object.keys(H).forEach(function(k){ var m=/^wind_speed_10m(_.+)?$/.exec(k), x=m&&(m[1]||''); if(!m||!H['wind_direction_10m'+x]) return; if(arr.every(function(p){ var a=p.hourly[k], b=p.hourly['wind_direction_10m'+x]; return a&&b&&a.length===t.length&&b.length===t.length&&a.some(function(v){ return typeof v==='number'; }); })) ids.push(x); }); if(!ids.length) throw new Error('nodata');
  return {at:at,b:{s:lat[0],n:lat[N-1],w:lon[0],e:lon[N-1]},d:windD(lat,lon,N,t,ids.map(function(x){ return LABEL[x.slice(1)]||x.slice(1)||'Open-Meteo'; }),function(k,h,p){ var o=arr[p].hourly, s=o['wind_speed_10m'+ids[k]][h], d=o['wind_direction_10m'+ids[k]][h]; return s==null?null:[s,d==null?(s===0?0:null):d]; },st)}; }
function loadWind(p){ var y=+p.lat, x=+p.lon, cy=y-0.3>=33&&y+0.3<=36.4&&x-0.3>=31&&x+0.3<=35.8, om=function(i){ if(i>=SETS.length) return Promise.reject(new Error('nowind')); var c=Math.cos(y*Math.PI/180)||1, la=lin(y-0.6,y+0.6,7), lo=lin(x-0.6/c,x+0.6/c,7); return getJ('https://api.open-meteo.com/v1/forecast?'+qs(la,lo)+'&hourly=wind_speed_10m,wind_direction_10m&wind_speed_unit=kn&past_hours=18&forecast_hours=168&timezone=UTC'+(SETS[i]?'&models='+SETS[i]:''),0,p.dl).then(function(a){ return windRec(a,la,lo,7,age(null,a[0].hourly.time[0],18),false); }).catch(function(e){ if(/429|abort|fetch|network/i.test(String(e&&e.message))) throw e; return om(i+1); }); };
  if(!cy) return om(0); return getJ((window.ALKYON_WIND_STATIC||'https://alkyonfishing.com/live/wind/cy-wind.json')+'?h='+new Date().toISOString().slice(0,13),12000,p.dl).then(function(j){ var r=windRec(j.data,j.lat,j.lon,j.N,age(j.fetched_at,j.data[0].hourly.time[0],18),true); if(Date.now()-r.at>4.5*HR) throw new Error('old'); return r; }).catch(function(){ return om(0); }); }
var WMOD=[['ecmwf_wam025','ECMWF WAM'],['meteofrance_wave','MF MFWAM'],['ewam','DWD EWAM']], WVN=['wave_height','wave_period','wave_direction','swell_wave_height','swell_wave_direction','swell_wave_period','wind_wave_height','wind_wave_direction','wind_wave_period'];
/* ίδια μοντέλα, πεδία και κανόνες με το loadRegion του seastate.js, σε δικό της αντικείμενο */
function loadWave(p){ var b={s:Math.floor((p.lat-0.75)*4)/4,n:Math.ceil((+p.lat+0.75)*4)/4,w:Math.floor((p.lon-0.9)*4)/4,e:Math.ceil((+p.lon+0.9)*4)/4}, L=function(n){ return {la0:b.s,la1:b.n,lo0:b.w,lo1:b.e,nla:n,nlo:n}; }, WP=L(7), NP=L(5), la=lin(b.s,b.n,7), lo=lin(b.w,b.e,7), pts=[], R={b:b,dataAt:Infinity,wind:null,waves:[],fail:{}}; la.forEach(function(y){ lo.forEach(function(x){ pts.push([y.toFixed(3),x.toFixed(3)]); }); });
  function seen(t){ var a=age(null,t&&t[0],24); R.dataAt=Math.min(R.dataAt,isFinite(a)?a:0); }
  function col(o,k){ var H=o&&o.hourly||{}; if(H[k]) return H[k]; for(var z in H) if(z.indexOf(k+'_')===0) return H[z]; return null; }
  function model(m){ var all=[], bad=false, one=function(i){ if(i>=pts.length) return Promise.resolve(); var ch=pts.slice(i,i+25); return getJ('https://marine-api.open-meteo.com/v1/marine?latitude='+ch.map(function(z){ return z[0]; }).join(',')+'&longitude='+ch.map(function(z){ return z[1]; }).join(',')+'&hourly='+WVN.join(',')+(m[0]?'&models='+m[0]:'')+'&past_hours=24&forecast_hours=169&timezone=UTC',0,p.dl).then(function(j){ var a=Array.isArray(j)?j:[j]; if(a.length!==ch.length) throw new Error('short'); a.forEach(function(o,k){ all[i+k]=o; if(o&&o.hourly&&o.hourly.time) seen(o.hourly.time); }); }).catch(function(){ bad=true; }).then(function(){ return one(i+25); }); };
    return one(0).then(function(){ if(bad) R.fail[m[1]]=1; var f=all.filter(function(o){ return o&&o.hourly&&o.hourly.time; })[0]; if(!f||!all.some(function(o){ return (col(o,'wave_height')||[]).some(function(v){ return v!=null; }); })) return; var t=f.hourly.time, w={id:m[0]||'best',name:m[1],L:WP,t:t}; WF.forEach(function(z,k){ w[z[0]]=pts.map(function(_,i){ var o=all[i], v=o?col(o,WVN[k]):null, ot=o&&o.hourly&&o.hourly.time; return !v?null:!ot||ot===t?v:t.map(function(y){ var n=ot.indexOf(y); return n<0?null:v[n]; }); }); }); R.waves.push(w); }); }
  var hist=getJ('https://api.open-meteo.com/v1/forecast?'+qs(lin(b.s,b.n,5),lin(b.w,b.e,5))+'&hourly=wind_speed_10m,wind_direction_10m&wind_speed_unit=kn&past_hours=24&forecast_hours=169&timezone=UTC',0,p.dl).then(function(a){ var t=sameT(a,25); R.wind={L:NP,t:t,sp:a.map(function(o){ return o.hourly.wind_speed_10m||[]; }),dir:a.map(function(o){ return o.hourly.wind_direction_10m||[]; })}; }).catch(function(){});
  function good(){ return R.waves.filter(function(w){ return !R.fail[w.name]; }).length; }
  return Promise.all([hist,model(WMOD[0]).then(function(){ return model(WMOD[1]); }).then(function(){ return good()<2?model(WMOD[2]):null; }).then(function(){ return R.waves.length?null:model(['','Open-Meteo']); })]).then(function(){ if(!R.waves.length||!(good()>=2||!Object.keys(R.fail).length)||!isFinite(R.dataAt)||!R.dataAt) throw new Error('nowave'); return packWave(R); }); }
function loadGust(p){ var n=5, c=Math.cos(p.lat*Math.PI/180)||1, dy=0.1, dx=0.1/c, a0=+p.lat-2*dy, o0=+p.lon-2*dx, la=[], lo=[]; for(var i=0;i<n;i++){ la.push(a0+dy*i); lo.push(o0+dx*i); }
  return getJ('https://api.open-meteo.com/v1/forecast?'+qs(la,lo)+'&hourly=wind_speed_10m,wind_direction_10m,wind_gusts_10m,weather_code&wind_speed_unit=kn&past_hours=18&forecast_hours=168&timezone=UTC',0,p.dl).then(function(a){ var t=sameT(a,n*n), H=t.length, g=function(k){ return a.map(function(o){ var v=o.hourly[k]; if(!Array.isArray(v)||v.length!==H) throw new Error('short'); return v; }); }, at=age(null,t[0],18); if(!isFinite(at)) throw new Error('age');
    return {at:at,b:{s:la[0],n:la[n-1],w:lo[0],e:lo[n-1]},d:{n:n,la0:la[0],lo0:lo[0],dy:dy,dx:dx,t:t.slice(),w:grid2(g('wind_speed_10m'),H,10,1),d:grid2(g('wind_direction_10m'),H,1,0),g:grid2(g('wind_gusts_10m'),H,10,1),c:grid2(g('weather_code'),H,1,0)}}; }); }
/* ---------- έλεγχος του σχεδίου ΑΠΟ ΤΗ ΒΑΣΗ ---------- */
/* οι ώρες που χρειάζεται: η μέρα του (σήμερα από τώρα), και μετά τα μεσάνυχτα ως την επιστροφή */
function span(pl){ var k=String(pl.date).split('-'), a=new Date(+k[0],k[1]-1,+k[2]).getTime(), b=new Date(+k[0],k[1]-1,+k[2],23).getTime(), e=pl.dep&&pl.dur>0?+pl.dep+pl.dur*HR-1:0; a=Math.max(a,Math.floor(Date.now()/HR)*HR); b=Math.max(b,e); return [Math.ceil(a/HR)*HR,Math.floor(b/HR)*HR]; }
function hasAt(r,pl,ms){ var d=r.d, p={lat:+pl.lat,lng:+pl.lon}, iso=new Date(ms).toISOString().slice(0,13), ix=function(t){ for(var i=0;i<t.length;i++) if(String(t[i]).slice(0,13)===iso) return i; return -1; };
  if(r.k==='g'){ var c=r._c||(r._c=gustCell(r,p.lat,p.lng)||[]), z=c.filter(function(x){ return x[0]===ms; })[0]; return !!z&&z[2]!=null&&z[6]!=null; }
  if(r.k==='w'){ var i=ix(d.t), n=d.N, fy=Math.min(n-2,Math.floor((p.lat-d.lat[0])/(d.lat[n-1]-d.lat[0])*(n-1))), fx=Math.min(n-2,Math.floor((p.lng-d.lon[0])/(d.lon[n-1]-d.lon[0])*(n-1))); return i>=0&&[fy*n+fx,fy*n+fx+1,(fy+1)*n+fx,(fy+1)*n+fx+1].every(function(q0){ return d.m.some(function(m){ return m.s[i*n*n+q0]!==NO; }); }); }
  return d.m.some(function(m){ var i2=ix(m.t), L=m.L, H=m.t.length, y=(p.lat-L.la0)/(L.la1-L.la0)*(L.nla-1), x=(p.lng-L.lo0)/(L.lo1-L.lo0)*(L.nlo-1); if(i2<0) return false; for(var j=Math.max(0,Math.floor(y)-2);j<=Math.min(L.nla-1,Math.floor(y)+3);j++) for(var q1=Math.max(0,Math.floor(x)-2);q1<=Math.min(L.nlo-1,Math.floor(x)+3);q1++) if(m.h[(j*L.nlo+q1)*H+i2]!==NO) return true; return false; }); }
/* → {w,h,g: true / false, at: η παλιότερη ώρα, full} */
function check(pl,key,lake){ var S=span(pl); return tx('readonly',function(s,set){ var o={}; set(o); KS.forEach(function(k){ var g=s.get('plan:'+k); g.onsuccess=function(){ o[k]=g.result; }; }); }).then(function(o){ var R={at:0,full:true,ages:{}}; KS.forEach(function(k){ if(lake&&k==='h'){ R[k]=true; return; } var r=o[k], ok=valid(r)&&mine(r)&&r.key===key&&covers(r,{lat:+pl.lat,lon:+pl.lon}); for(var m=S[0];ok&&m<=S[1];m+=HR) ok=hasAt(r,pl,m); R[k]=!!ok; if(ok){ R.ages[k]=r.at; R.at=R.at?Math.min(R.at,r.at):r.at; } else R.full=false; }); return R; }); }
/* κατεβάζει ό,τι λείπει ή είναι πάνω από max παλιό, και λέει τι ΞΑΝΑΔΙΑΒΑΣΕ από τη βάση. stale = υπάρχει, αλλά η ανανέωση που ζητήσαμε δεν ήρθε · space = δεν χώρεσε. Όλα τα αιτήματα τελειώνουν ως dl */
function plan(pl,o){ var t=tok(), p={lat:+pl.lat,lon:+pl.lon,dl:Date.now()+(o.time||100000)}, ask=[], t0=Date.now(), L={w:loadWind,h:loadWave,g:loadGust}; return check(pl,o.key,o.lake).then(function(c){ return Promise.all(KS.map(function(k){ if((o.lake&&k==='h')||(c[k]&&Date.now()-c.ages[k]<(o.max||HR))) return null; ask.push([k,c[k]?c.ages[k]:0]); return L[k](p).then(function(r){ r.key=o.key; return put('plan',k,r,t,o.still); }).catch(function(){ return false; }); })); }).then(function(){ return check(pl,o.key,o.lake); }).then(function(R){ R.stale=ask.filter(function(a){ return R[a[0]]&&R.ages[a[0]]===a[1]; }).map(function(a){ return a[0]; }); R.space=noRoom>=t0; return R; }); }
/* η συμπίεση περιμένει να ησυχάσει η οθόνη */
function idle(f){ var g=function(){ try{ f(); }catch(e){} }; if(window.requestIdleCallback) window.requestIdleCallback(g,{timeout:4000}); else setTimeout(g,0); }
B.wxStore={idle:idle,put:put,get:get,free:free,sweep:sweep,purge:purge,plan:plan,check:check,tok:tok,who:who,mine:mine,covers:covers,packWind:packWind,unwind:unwind,packWave:packWave,unwave:unwave,gustCell:gustCell,MAX:MAX,_valid:valid,_q:q,_windRec:windRec,_open:open,_tx:tx,_close:function(){ var p=dbp; dbp=null; return p?p.then(function(d){ d.close(); },function(){}):Promise.resolve(); }};
})();

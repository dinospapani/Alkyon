/* Alkyon · Τομή βυθού v3 · sectlock (m-sect-lock, 25/12/2026, Ε6.16, Dinos 25/12 07:16 «Ναι»): προαιρετικός κωδικός στο αρχείο αντιγράφου.
   Χωρίς DOM και χωρίς αποθήκευση· το crypto δίνεται απ' έξω. seal(κείμενο, κωδικός, {crypto}) → {ok, parts} (κομμάτια για Blob, όχι ένα τεράστιο κείμενο)·
   open(φάκελος, κωδικός, {crypto}) → {ok, txt}. PBKDF2-SHA256 → AES-256-GCM, νέο salt και iv σε κάθε αρχείο. Η κεφαλίδα δένεται με σταθερή σειρά (AAD), άρα δεν αλλάζει κρυφά.
   Λάθος κωδικός και χαλασμένο αρχείο ΔΕΝ ξεχωρίζουν. Πριν πει «έτοιμο», το seal ξανανοίγει ό,τι έφτιαξε και το συγκρίνει. Σε κάθε αποτυχία: κανένα αρχείο (ποτέ σιωπηλά χωρίς κωδικό).
   Το αρχείο δοκιμάζεται εκτός σύνδεσης χωρίς όριο προσπαθειών: γι' αυτό ελάχιστο 10 χαρακτήρες. Η JS δεν εγγυάται ότι ο κωδικός σβήνει από τη μνήμη. */
(function(root,factory){ var X=factory(); if(typeof module==='object'&&module.exports) module.exports=X; else { root.AK=root.AK||{}; root.AK.sectLock=X; } })(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
var F='alkyon-sect-locked', KDF='PBKDF2-SHA256', IT=600000, ITMIN=100000, ITMAX=2000000, MIN=10, MAX=256,
    MAXT=60e6, MAXF=Math.ceil(MAXT*4/3)+4096, CH=3*8192;   /* MAXT: bytes κειμένου, ίδιο για αντίγραφο και επαναφορά (10.000 πλήρη συμβάντα ≈ 48 MB)· CH πολλαπλάσιο του 3, ώστε «=» μόνο στο τέλος */
function has(c){ return !!(c&&c.subtle&&typeof c.subtle.deriveKey==='function'&&typeof c.getRandomValues==='function'); }
function len(p){ return Array.from(p).length; }
/* γιατί δεν κάνει ως ΝΕΟΣ κωδικός: '' | short | long | space. Κενό στην άκρη δεν γίνεται δεκτό (το βάζει μόνο του το πληκτρολόγιο και δεν φαίνεται), άρα στο άνοιγμα κόβεται χωρίς να χάνεται τίποτα */
function check(p){ p=String(p==null?'':p); if(p!==p.trim()) return p.trim()?'space':'short'; p=norm(p); return len(p)<MIN?'short':len(p)>MAX?'long':''; }
function norm(p){ return String(p==null?'':p).trim().normalize('NFKC'); }
function b64(u){ var out=[], i, s, j, e; for(i=0;i<u.length;i+=CH){ e=Math.min(u.length,i+CH); s=''; for(j=i;j<e;j+=4096) s+=String.fromCharCode.apply(null,u.subarray(j,Math.min(e,j+4096))); out.push(btoa(s)); } return out; }
/* s: κείμενο, ή τα κομμάτια του b64() όπως είναι (χωρίς ένωση: άλλα ~64 MB μνήμης στη χειρότερη περίπτωση) */
function un64(s,max){ var C=CH/3*4, A=Array.isArray(s)?s:null, n=A?A.reduce(function(m,x){ return m+x.length; },0):typeof s==='string'?s.length:0, end=A?A[A.length-1]||'':s; if(!n||n%4||n>max) return null;
  var pad=end.slice(-2)==='=='?2:end.slice(-1)==='='?1:0, u=new Uint8Array(n/4*3-pad), N=A?A.length:Math.ceil(n/C), i, j, k=0, b;
  try{ for(i=0;i<N;i++){ b=atob(A?A[i]:s.slice(i*C,i*C+C)); if(k+b.length>u.length) return null; for(j=0;j<b.length;j++) u[k++]=b.charCodeAt(j); } }catch(e){ return null; } return k===u.length?u:null; }
function aad(h){ return new TextEncoder().encode([h.format,h.v,h.kdf,h.it,h.salt,h.iv].join('|')); }
function key(c,p,salt,it,use){ return c.subtle.importKey('raw',new TextEncoder().encode(norm(p)),'PBKDF2',false,['deriveKey']).then(function(k){ return c.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt:salt,iterations:it},k,{name:'AES-GCM',length:256},false,[use]); }); }
function no(w){ return {ok:false,why:w,parts:null,txt:null}; }
function same(a,b){ if(a.length!==b.length) return false; for(var i=0;i<a.length;i++) if(a[i]!==b[i]) return false; return true; }
function isLocked(d){ return !!d&&typeof d==='object'&&d.format===F; }
function head(d){ if(!isLocked(d)) return 'bad-file'; if(d.v!==1||d.kdf!==KDF) return typeof d.v==='number'&&d.v>1?'newer':'bad-file'; if(typeof d.it!=='number'||Math.floor(d.it)!==d.it||d.it<ITMIN||d.it>ITMAX) return 'bad-file'; return ''; }

function seal(txt,p,o){ var c=o&&o.crypto; if(!has(c)) return Promise.resolve(no('no-crypto')); if(check(p)) return Promise.resolve(no(check(p)));
  return Promise.resolve().then(function(){ var pt=new TextEncoder().encode(txt); txt=null; if(pt.length>MAXT) return no('too-big');
    var salt=c.getRandomValues(new Uint8Array(16)), iv=c.getRandomValues(new Uint8Array(12)), h={format:F,v:1,kdf:KDF,it:IT,salt:b64(salt)[0],iv:b64(iv)[0]};
    return key(c,p,salt,IT,'encrypt').then(function(k){ return c.subtle.encrypt({name:'AES-GCM',iv:iv,additionalData:aad(h),tagLength:128},k,pt); }).then(function(ct){ var B=b64(new Uint8Array(ct)), H=JSON.stringify(h); ct=null;
      return raw(JSON.parse(H),B,p,c).then(function(bk){ if(!bk||!same(bk,pt)) return no('verify'); return {ok:true,why:'',txt:null,parts:[H.slice(0,-1)+',"data":"'].concat(B,['"}'])}; }); }); }).catch(function(){ return no('failed'); }); }
/* φάκελος → bytes κειμένου ή null */
function raw(h,data,p,c){ var salt=un64(h.salt,64), iv=un64(h.iv,64), ct=un64(data,MAXF); if(!salt||salt.length!==16||!iv||iv.length!==12||!ct||ct.length<17) return Promise.resolve(null);
  return key(c,p,salt,h.it,'decrypt').then(function(k){ return c.subtle.decrypt({name:'AES-GCM',iv:iv,additionalData:aad(h),tagLength:128},k,ct); }).then(function(x){ return new Uint8Array(x); },function(){ return null; }); }
function open(d,p,o){ var c=o&&o.crypto, w=head(d); if(w) return Promise.resolve(no(w)); if(!has(c)) return Promise.resolve(no('no-crypto')); if(!norm(p)||len(norm(p))>MAX) return Promise.resolve(no('wrong'));
  return Promise.resolve().then(function(){ return raw(d,d.data,p,c); }).then(function(u){ if(!u) return no('wrong'); if(u.length>MAXT) return no('too-big'); return {ok:true,why:'',parts:null,txt:new TextDecoder('utf-8',{fatal:true}).decode(u)}; }).catch(function(){ return no('wrong'); }); }
return {F:F,IT:IT,MIN:MIN,MAX:MAX,MAXT:MAXT,MAXF:MAXF,has:has,check:check,isLocked:isLocked,head:head,seal:seal,open:open};
});

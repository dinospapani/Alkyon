/* Alkyon 4 · §25 Ζώνες ώρας σε ιστορικό/στατιστικά (tz-history, 3/12/2026).
   Κάθε νέα έξοδος/ψάρι κρατά τη ζώνη του τόπου: tz = διαφορά από UTC σε λεπτά (ήδη στα ψάρια), tzn = όνομα ζώνης (π.χ. Asia/Nicosia).
   Οι ώρες εξόδου εμφανίζονται στην ώρα του τόπου· ετικέτα μόνο όταν διαφέρει από τη ζώνη του κινητού εκείνη τη στιγμή.
   Παλιές έξοδοι χωρίς tz: από τα ψάρια της ίδιας εξόδου· αλλιώς όπως πριν (ζώνη κινητού), χωρίς μαντεψιές. */
(function(){
'use strict';
var B=window.AK, T=B.T;
function devOff(ms){ return -new Date(ms==null?Date.now():ms).getTimezoneOffset(); }
function zone(ms){ var n=''; try{ n=Intl.DateTimeFormat().resolvedOptions().timeZone||''; }catch(e){} return {tz:devOff(ms),tzn:n}; }
function pad(n){ return (n<10?'0':'')+n; }
/* ζώνη μιας εξόδου (λεπτά) ή null */
function tripTz(t,bites){ if(t&&typeof t.tz==='number') return t.tz; var b=(bites||[]).filter(function(x){ return x&&typeof x.tz==='number'; })[0]; return b?b.tz:null; }
/* ώρα/λεπτά στη ζώνη tz (null = ζώνη κινητού) */
function parts(ms,tz){ if(tz==null){ var d=new Date(ms); return {y:d.getFullYear(),mo:d.getMonth()+1,d:d.getDate(),h:d.getHours(),mi:d.getMinutes()}; } var u=new Date(ms+tz*60000); return {y:u.getUTCFullYear(),mo:u.getUTCMonth()+1,d:u.getUTCDate(),h:u.getUTCHours(),mi:u.getUTCMinutes()}; }
function hm(ms,tz){ var p=parts(ms,tz); return pad(p.h)+':'+pad(p.mi); }
function hour(ms,tz){ return parts(ms,tz).h; }
/* τιμή για <input type=datetime-local> στη ζώνη tz, και πίσω σε ms */
function local(ms,tz){ var p=parts(ms,tz); return p.y+'-'+pad(p.mo)+'-'+pad(p.d)+'T'+pad(p.h)+':'+pad(p.mi); }
function fromLocal(v,tz){ var m=/^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d)/.exec(v||''); if(!m) return NaN; if(tz==null) return new Date(v).getTime(); return Date.UTC(+m[1],+m[2]-1,+m[3],+m[4],+m[5])-tz*60000; }
function utcTxt(tz){ var s=tz<0?'−':'+', a=Math.abs(tz); return 'UTC'+s+Math.floor(a/60)+(a%60?':'+pad(a%60):''); }
/* ετικέτα μόνο όταν η ζώνη του τόπου διαφέρει από τη ζώνη του κινητού εκείνη τη στιγμή */
function label(ms,tz){ if(tz==null||tz===devOff(ms)) return ''; return T(' (ώρα τόπου, ',' (local time, ')+utcTxt(tz)+')'; }
/* m-tz-repair: πεδία που γράφει η διόρθωση (tzfix.js). Φόρμα ψαριού που άνοιξε ΠΡΙΝ από τη διόρθωση (ή την αναίρεσή της, και από άλλο κινητό)
   δεν ξαναγράφει τα παλιά: carry(e,cur) παίρνει αυτά τα πεδία από την τωρινή εγγραφή, όλα τα άλλα μένουν όπως τα έχει η φόρμα. */
var FX=['tz','tzn','wind','wdeg','gust','wave','wavePeriod','press','ptrend','cloud','temp','sst','tide','cond','pdyn','cdyn','wx','wxNA','cloudPct','cloudLo','cloudMid','cloudHi','satCloud','satCloudPct','moonAlt','moonAz','moonIll','moonLight','moonCov','moonRay','sunAlt','lit','winx','hist','condNeed'];
function zst(b){ var z=b&&b.tz0; return z?z.st+'|'+z.at+'|'+(z.kt||''):''; }
function carry(e,cur){ if(!e||!cur||zst(e)===zst(cur)) return e; var o=Object.assign({},e); FX.concat(['tz0']).forEach(function(k){ if(cur[k]===undefined) delete o[k]; else o[k]=cur[k]; }); return o; }
B.tzh={FX:FX,carry:carry,zone:zone,tripTz:tripTz,hm:hm,hour:hour,local:local,fromLocal:fromLocal,label:label,devOff:devOff};
})();

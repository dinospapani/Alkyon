/* Alkyon 4 · effort-zero (6/12/2026, 1.14.153, Dinos 12:48 (α) / 12:51 «Ναι όλα»): προσπάθεια ψαρέματος.
   Οι έξοδοι χωρίς ψάρι μετρούν ως ώρες ψαρέματος (μηδέν ψάρια, όχι «χωρίς δεδομένα»)· τα «Χάθηκε» και τα ψάρια μετρούν ως τσιμπήματα
   (δραστηριότητα)· ο χαμένος εξοπλισμός (κόλλημα, κόψιμο χωρίς τσίμπημα) μετρά χωριστά, όχι ως τσίμπημα.
   Ίδιος κανόνας με τον έλεγχο ακρίβειας (score-core.js session): έξοδος «Έπιασα, αλλά δεν θα τα γράψω» (fish0 'unlogged'), ή «θα τα γράψω»
   χωρίς τελικά ψάρι ('log'), δεν μετρά: το μηδέν της δεν είναι αληθινό. Το «Δεν έπιασα τίποτα» (fish0 'none') είναι αληθινό μηδέν.
   Βάση για το stats-rate (ψάρια ανά ώρα ψαρέματος). Δεν αλλάζει κανέναν βαθμό. */
(function(G){
'use strict';
var H=3600000, MAXH=24;
function bc(b){ return Math.max(1,Math.floor(+b.cnt)||1); }
function isPest(b){ try{ return !!(G.AK&&G.AK.pest&&G.AK.pest(b)); }catch(e){ return false; } }
/* t = έξοδος, bites = όλα τα ψάρια/τσιμπήματα (για το b.trip) */
function info(t,bites){ var a=+t.startMs, e=+t.endMs, h=(a>0&&e>a)?(e-a-(+t.pauseMs||0))/H:null; if(h!=null&&(h<=0||h>MAXH)) h=null;
  var bs=(bites||[]).filter(function(b){ return b&&!b.deleted&&b.trip===t.sid&&!b.gear; }), fish=0, lost=0;
  bs.forEach(function(b){ if(isPest(b)) return; if(b.miss) lost++; else fish+=bc(b); });
  var snag=Array.isArray(t.tkLoss)?t.tkLoss.length:0, logged=fish>0||(+t.count>0);
  var excl=t.fish0==='unlogged'||(t.fish0==='log'&&!logged)||!!t.gear;
  return {sid:t.sid,id:t.id,a:a>0?a:null,e:e>0?e:null,h:h,fish:fish,lost:lost,bites:fish+lost,snag:snag,zero:!logged,ans:t.fish0||null,excl:excl,ok:h!=null&&!excl}; }
function list(trips,bites,inRange){ return (trips||[]).filter(function(t){ return t&&!t.deleted&&(!inRange||inRange(t.date||'')); }).map(function(t){ return info(t,bites); }); }
function sum(L){ var o={trips:0,h:0,fish:0,lost:0,bites:0,snag:0,zero:0,excl:0,noH:0};
  L.forEach(function(x){ if(x.excl){ o.excl++; return; } if(x.h==null){ o.noH++; return; } o.trips++; o.h+=x.h; o.fish+=x.fish; o.lost+=x.lost; o.bites+=x.bites; o.snag+=x.snag; if(x.zero) o.zero++; });
  o.fph=o.h?o.fish/o.h:null; o.bph=o.h?o.bites/o.h:null; return o; }
/* ωριαίες θέσεις μιας εξόδου: [{t: αρχή ώρας (ms), dh: ποσοστό ώρας}], για τον παρονομαστή «ώρες ψαρέματος» */
function slots(x){ var out=[]; if(!x||!x.a||!x.e||x.h==null) return out; var k=Math.floor(x.a/H)*H;
  for(;k<x.e;k+=H){ var s=Math.max(k,x.a), e=Math.min(k+H,x.e); if(e>s) out.push({t:k,dh:(e-s)/H}); } return out; }
var API={info:info,list:list,sum:sum,slots:slots};
G.AlkyonEffort=API; if(G.AK) G.AK.effort=API;
})(typeof window!=='undefined'?window:globalThis);

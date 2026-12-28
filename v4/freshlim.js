/* Alkyon · m-fishctx-start2 (27/12/2026): όρια ΠΡΟΕΙΔΟΠΟΙΗΣΗΣ για λίμνη και ποτάμι, ανά μέσο. Τιμές εγκεκριμένες από τον Dinos 26/12/2026 04:34
   (claude/alkyon-limits-fresh-2026-12-26.md). Ενδεικτικά, όχι επίσημα όρια ασφαλείας. Ανάβουν ΑΠΟ την τιμή (≥). Κύμα δεν κρίνεται ποτέ: δεν υπάρχει πρόγνωση.
   Αποθήκη: μόνο αυτό το κινητό, κλειδί alkyon-fresh-limits, μία τιμή ανά νερό και μέσο. ΔΕΝ είναι σκάφος, δεν γίνεται ποτέ ★. */
(function(root,factory){ var F=factory(); if(typeof module==='object'&&module.exports) module.exports=F; else root.AKFresh=F; })(this,function(){
'use strict';
var KEY='alkyon-fresh-limits', DEF={bank:[18,28],mboat:[12,18],oboat:[10,15],boat:[10,15],kayak:[10,15],wade:[12,18],float:[8,12]}, KIND={bank:'shore',wade:'shore',mboat:'boat',oboat:'boat',boat:'boat',kayak:'kayak',float:'float'};
function wat(w){ return w==='lake'?'lake':'river'; }
function ok(f){ return Object.prototype.hasOwnProperty.call(DEF,f); }
function clamp(a){ var w=Math.max(6,Math.min(30,Math.round(+a[0]))), g=Math.max(10,Math.min(40,Math.round(+a[1]))); return [w,Math.max(g,w)]; }
/* store = αντικείμενο {'lake|kayak':[10,15]}· χαλασμένη τιμή = η προεπιλογή */
function get(store,w,f){ if(!ok(f)) return null; var v=store&&store[wat(w)+'|'+f]; return Array.isArray(v)&&v.length===2&&isFinite(v[0])&&isFinite(v[1])&&v[0]!==null&&v[1]!==null?clamp(v):DEF[f].slice(); }
function put(store,w,f,v){ var o=Object.assign({},store&&typeof store==='object'&&!Array.isArray(store)?store:{}), k=wat(w)+'|'+f; if(!ok(f)) return o; if(!v) delete o[k]; else o[k]=clamp(v); if(o[k]&&o[k][0]===DEF[f][0]&&o[k][1]===DEF[f][1]) delete o[k]; return o; }
/* − / +: η ριπή δεν πέφτει ποτέ κάτω από τον άνεμο */
function step(v,i,d){ var a=v.slice(); a[i]=Math.max(i?10:6,Math.min(i?40:30,a[i]+d)); if(a[1]<a[0]) a[i?0:1]=a[i]; return clamp(a); }
/* στιγμιότυπο για την έξοδο: ίδιο σχήμα με του σκάφους· noWave = το κύμα δεν κρίνεται */
function mark(store,w,f){ var L=get(store,w,f); if(!L) return null; return {id:'v_fresh_'+wat(w)+'_'+f,name:'',kind:KIND[f],fresh:1,noWave:1,limits:{wind:L[0],gust:L[1],wave:0.9}}; }
function over(q,L){ return (q.wind!=null&&q.wind>=L.wind)||(q.gust!=null&&q.gust>=L.gust); }
return {KEY:KEY,DEF:DEF,get:get,put:put,step:step,mark:mark,over:over,wat:wat};
});

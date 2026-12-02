/* Alkyon 4 · Τεχνητά στο ρολόι (branch watch-lure, 29/11/2026). ΘΕΛΕΙ ΕΓΚΡΙΣΗ: αλλάζει τη function «watch» (deploy) και τις εφαρμογές ρολογιού (upload).
   - Το κινητό γράφει στις ρυθμίσεις του λογαριασμού (alkyon-lure-watch) τι είναι στο νερό, την πρόταση και το επόμενο του κουτιού, ώστε να τα δείχνει το ρολόι.
   - «Άλλαξα» από το ρολόι = ιδιωτική εγγραφή kind 'wact'· το κινητό τη βλέπει όσο η έξοδος είναι ενεργή, βάζει στο νερό το επόμενο από την ώρα του πατήματος και τη σβήνει.
   - Τα ψάρια από το ρολόι (src 'watch') παίρνουν μόνα τους το τεχνητό που ήταν στο νερό εκείνη την ώρα.
   Τίποτα από αυτά δεν πάει στα ανώνυμα δεδομένα ή στους φίλους (οι φίλοι βλέπουν μόνο bites/spots με τα πεδία της λίστας). */
(function(){
'use strict';
var B=window.AK, T=B.T, ls=B.ls, KEY='alkyon-lure-watch';
function safe(){ return ls.get('alkyon-safe',{})||{}; }
function tk(id){ try{ return B.store.get('tackle',id); }catch(e){ return null; } }
function lab(t){ if(!t) return ''; var c=B.lure&&B.lure.label?B.lure.label(Object.assign({},t,{name:''})).replace(/^ · /,''):'', k=t.kind&&B.tackleKindShort?B.tackleKindShort(t.kind):''; /* 29/11: με το είδος (π.χ. «Χταποδιέρα κόκκινο/άσπρο»), για να ξέρει στο ρολόι τι είναι */
  return ((k&&t.kind!=='other'?k+(c?' ':''):'')+(c||(!k?t.name||'':''))||t.name||'').slice(0,24); }
function nextOf(s){ return B.lockActions&&B.lockActions.nextOf?B.lockActions.nextOf(s):null; }
/* 1) τι βλέπει το ρολόι */
B.lureWatchSync=function(){ try{ var s=safe(), on=s.active&&s.lure&&(s.lure.box||[]).length&&!(B.prof&&B.prof()==='spear'), cur=ls.get(KEY,null);
  if(!on){ if(cur) ls.set(KEY,null); return null; }
  var a=B.lure?B.lure.active(s):{}, now=a[1]?tk(a[1].tk):null, nx=tk(nextOf(s)), sg=null; try{ var g=B.lureSug&&B.lureSug.suggest({allowTest:false}); if(g&&g.items[0]) sg=lab(g.items[0].t)+' ('+Math.round(g.items[0].o.fish)+')'; }catch(e){}
  var o={t:Date.now(),n:lab(now),x:lab(nx),s:sg||''}; if(!cur||cur.n!==o.n||cur.x!==o.x||cur.s!==o.s) ls.set(KEY,o); return o; }catch(e){ return null; } };
/* 2) «Άλλαξα» από το ρολόι */
var busy=false;
B.lureWatchPoll=function(){ var s=safe(); if(busy||!s.active||!s.lure||!B.cloud||!B.cloud.session||!B.cloud.session()) return Promise.resolve(0); busy=true;
  return B.cloud.rest('records?kind=eq.wact&deleted=eq.false&select=id,data&order=updated_at.asc&limit=20').then(function(r){ return r.json(); }).then(function(rows){ var n=0;
    return (rows||[]).reduce(function(p,row){ return p.then(function(){ var d=row.data||{}; if(+d.t>=(s.start||0)&&B.lockAct){ B.lockAct('change',+d.t,'watch'); n++; }
      return B.cloud.rest('records?kind=eq.wact&id=eq.'+encodeURIComponent(row.id),{method:'PATCH',headers:{'Content-Type':'application/json',Prefer:'return=minimal'},body:JSON.stringify({deleted:true,updated_at:new Date().toISOString()})}).catch(function(){}); }); },Promise.resolve()).then(function(){ return n; }); })
    .catch(function(){ return 0; }).then(function(n){ busy=false; if(n) B.lureWatchSync(); return n; }); };
/* 3) ψάρια από το ρολόι → τεχνητό στο νερό εκείνη την ώρα */
B.lureWatchAssign=function(){ try{ var s=safe(), L=s.active&&s.lure; if(!L||!B.lure||!B.lure.activeAt) return 0; var n=0;
  B.store.raw('bites').forEach(function(b){ if(b.deleted||b.src!=='watch'||b.lure||b.pest||(b.trip&&b.trip!==s.id&&!/^wt/.test(b.trip))) return; var ms=B.biteMs?B.biteMs(b):0; if(!ms||ms<(s.start||0)-60000) return; ms=Math.min(Date.now(),ms+59999); /* η ώρα του ρολογιού έχει ακρίβεια λεπτού */ var a=B.lure.activeAt(L,ms), rods=Object.keys(a); if(rods.length!==1) return;
    var x=a[rods[0]], nb=Object.assign({},b,{lure:{tk:x.tk,r:+rods[0],w:1}}); if(!b.miss) nb.tk=[x.tk].concat((b.tk||[]).filter(function(i){ return i!==x.tk; })); B.store.save('bites',nb); n++; }); return n; }catch(e){ return 0; } };
B.on&&B.on('trip',function(){ setTimeout(B.lureWatchSync,400); });
B.on&&B.on('store',function(k){ if(k==='alkyon-bites') setTimeout(B.lureWatchAssign,200); });
setInterval(function(){ if(safe().active){ B.lureWatchSync(); B.lureWatchPoll(); } },60000);
})();

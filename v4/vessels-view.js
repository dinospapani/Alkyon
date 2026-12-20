/* Alkyon 4 · m-fishctx-boats (20/12/2026): Προφίλ › Τα δικά μου › «Σκάφη (N)».
   Λίστα σκαφών (★ κύριο, είδος, μήκος, όρια) + «+ Σκάφος · + Φουσκωτό (RIB) · + Καγιάκ · + Float tube» + κάρτα «Ακτή / βράχια».
   - Κάρτα ★: ανοίγει το #boat όπως σήμερα (στοιχεία, κινητήρας, λήξεις, μπαταρίες)· το μολύβι της ανοίγει είδος και όρια.
   - Άλλα σκάφη: φύλλο επεξεργασίας (όνομα, είδος, μήκος, βύθισμα + περιθώριο καρίνας, cruise, λιμάνι, όρια), «Κάνε κύριο (★)», «Διαγραφή».
   - Τα δεδομένα και οι κανόνες είναι στο vessels.js (B.vessels): όρια πρώτης φοράς, «μόνο αυστηρότερα σε έξοδο», καθρέφτης ★ → παλιά κλειδιά.
   - ΔΕΝ αγγίζει: Έναρξη εξόδου, payload ασφαλείας, ρολόγια, Σχέδιο διαδρομής (συνεχίζουν να παίρνουν το ★), boat-view.js, server.
   Κείμενα ειδών από το λεξικό του fishctx.js. Όλα τα όρια είναι ενδεικτικά: η απόφαση να βγεις είναι πάντα του χρήστη. */
(function(){
'use strict';
var B=window.AK, h=B.h, T=B.T, EN=B.EN, ls=B.ls, V=B.vessels, F=B.fishCtx;
var ADDK=['boat','rib','kayak','float'];
var IC={boat:'<path d="M3 15h18l-2.5 4.5h-13z"/><path d="M7 15V9h7l3 6"/><path d="M10 9V5"/>',
  rib:'<path d="M2.5 14.5c0-1.4 1.1-2.5 2.5-2.5h13.5c1.6 0 3 1.3 3 3v0c0 1.4-1.1 2.5-2.5 2.5H5c-1.4 0-2.5-1.1-2.5-2.5z"/><path d="M8 12V8.5h4.5L14 12"/><path d="M6 20.5c1.5 0 1.5-1 3-1s1.5 1 3 1 1.5-1 3-1 1.5 1 3 1"/>',
  kayak:'<path d="M2 14c3.5 2.3 6.5 3 10 3s6.5-.7 10-3c-3.5-1.2-6.5-1.8-10-1.800S5.5 12.8 2 14z"/><path d="M6 5l12 15"/><path d="M4.8 3.500l2.4 3M16.8 18.500l2.4 3"/><circle cx="12" cy="9.5" r="1.6"/>',
  float:'<circle cx="12" cy="13" r="7.5"/><circle cx="12" cy="13" r="3"/><path d="M12 3v2.500M6.7 7.700l1.8 1.800M17.3 7.700l-1.8 1.8"/>',
  shore:'<path d="M2 18.500c2.2 0 2.2-1.5 4.4-1.500s2.2 1.5 4.4 1.5 2.2-1.5 4.4-1.5 2.2 1.5 4.4 1.5"/><path d="M3 14l4.5-6 3.5 3.500L15 6l6 8"/>'};
function ico(k){ return h('span',{class:'ic vslic',html:'<svg viewBox="0 0 24 24" aria-hidden="true">'+(IC[k]||IC.boat)+'</svg>'}); }
function kindL(k,short){ if(k==='shore') return T('Ακτή / βράχια','Shore / rocks'); return F?F.label(k,EN,short):k; }
function nm(v){ return (v.name||'').trim()||kindL(v.kind); }
function mTxt(x,d){ return B.num(x,d==null?1:d).replace(/[.,]0$/,'')+' m'; }
/* όπως η κάρτα «Όρια ασφαλείας»: η μονάδα του χρήστη και, αν δεν είναι κόμβοι, οι κόμβοι σε παρένθεση (τα όρια ορίζονται σε kn· 10 και 15 kn είναι άλλο Bft) */
function wTxt(kn){ var U=window.AlkyonUnits; try{ var p=U&&U.windP?U.windP(kn):null; if(p) return p[0]+' '+p[1]+(p[1]!=='kn'?' ('+Math.round(kn)+' kn)':''); }catch(e){} return Math.round(kn)+' kn'; }
function wvTxt(m){ var U=window.AlkyonUnits; try{ if(U&&U.wave) return U.wave(m); }catch(e){} return B.num(m,1)+' m'; }
/* P2 ChatGPT (Dinos 20/12 20:30 «Κάν' τα όλα»): και οι ριπές στην περίληψη· σε κόμβους, όπως ορίζονται τα όρια */
function limLine(v){ var L=V.limOf(v.limits); if(v.kind==='shore') return T('κύμα ≤ ','waves ≤ ')+wvTxt(L.wave); return T('Άνεμος ','Wind ')+Math.round(L.wind)+' · '+T('ριπές ','gusts ')+Math.round(L.gust)+' kn · '+wvTxt(L.wave).replace(' ','\u00a0'); }   /* χωρίς τη λέξη «κύμα»: χωρά σε μία γραμμή στα 360 px */
function limFull(L){ return T('άνεμος ≤ ','wind ≤ ')+wTxt(L.wind)+', '+T('ριπές ≤ ','gusts ≤ ')+wTxt(L.gust)+', '+T('κύμα ≤ ','waves ≤ ')+wvTxt(L.wave); }
function boats(){ return V.list().filter(function(v){ return v.kind!=='shore'; }); }
function shoreRec(){ return V.list().filter(function(v){ return v.kind==='shore'; })[0]||null; }
function count(){ return boats().length; }
/* γραμμή του Προφίλ: «Σκάφη (N)» + το όνομα του ★ */
function rowTitle(){ var n=count(); return F?F.label('boatsN',EN,false,{n:n}):T('Σκάφη (','Boats (')+n+')'; }
function rowSub(){ var m=V.main(), a=boats(); if(!a.length) return T('Σκάφος, φουσκωτό, καγιάκ, float tube · όρια ανά σκάφος','Boat, RIB, kayak, float tube · limits per boat');
  var s=m&&m.kind!=='shore'?'★ '+nm(m):nm(a[0]); return a.length>1?s+' · +'+(a.length-1):s; }
function LATER(){ return T('Ισχύει από την επόμενη έξοδο','Applies from the next trip'); }
function laterWhy(){ return T('Σε έξοδο ισχύουν αμέσως μόνο αυστηρότερα όρια.','During a trip only stricter limits apply right away.'); }

var listBody=null, onChange=null;
function changed(){ try{ if(onChange) onChange(); }catch(e){} if(listBody&&listBody.isConnected) paint(); }

/* ---------- λίστα ---------- */
function card(v){ var star=!!v.main, sub=[]; if(v.kind!=='shore'&&nm(v)!==kindL(v.kind)&&nm(v)!==kindL(v.kind,true)) sub.push(kindL(v.kind)); if(v.kind!=='shore'&&v.len!=null) sub.push(mTxt(v.len));
  var tx=h('span',{class:'tx'},h('b',null,star?h('span',{class:'vslst','aria-hidden':'true',text:'★ '}):null,nm(v),star?h('span',{class:'vslsr',text:' · '+T('κύριο','main')}):null),
    sub.length?h('small',{text:sub.join(' · ')}):null,h('small',{class:'vsllim',text:limLine(v)}));
  var open=function(){ if(star&&v.kind!=='shore'){ B.closeSheet(); location.hash='#boat'; } else edit(v.id); };
  var c=h('div',{class:'vslc'+(star?' main':''),'data-id':v.id,'data-kind':v.kind},
    h('button',{type:'button',class:'vslgo',onclick:open,'aria-label':[nm(v)].concat(sub,[limLine(v)]).join(' · ')+(star&&v.kind!=='shore'?' · '+T('Στοιχεία, κινητήρας, λήξεις','Details, engine, expiries'):'')},ico(v.kind),tx,B.icon('chev')));
  if(star&&v.kind!=='shore') c.append(h('button',{type:'button',class:'vsled',onclick:function(){ edit(v.id); }},h('span',{text:T('Είδος και όρια','Type and limits')}),B.icon('chev')));
  return c; }
function pendNote(){ var p=V.pending(), out=[]; if(p.main){ var m=V.get(p.main); if(m) out.push('★ '+nm(m)); } if(p.lim){ var l=V.get(p.lim.id); if(l) out.push(T('νέα όρια · ','new limits · ')+nm(l)); }
  if(!out.length) return null; return h('div',{class:'vslpend',role:'status'},h('p',null,h('b',{text:LATER()+': '}),out.join(' · ')+'. '+laterWhy()),
    h('button',{type:'button',class:'btn sm vslcancel',text:T('Ακύρωση αλλαγής','Cancel the change'),onclick:function(){ V.cancelPending(); changed(); B.toast(T('Η αλλαγή ακυρώθηκε. Μένουν όσα ισχύουν τώρα.','Change cancelled. What is in force now stays.')); }})); }
function paint(){ var a=boats(), sh=shoreRec(), kids=[];
  kids.push(pendNote());
  if(a.length) kids.push(h('div',{class:'vsll'},a.map(card)));
  else kids.push(h('p',{class:'sub vslnone',text:T('Δεν έχεις σκάφος ακόμα. Πρόσθεσε ένα για να έχει τα δικά του όρια.','No boat yet. Add one so it has its own limits.')}));
  kids.push(h('div',{class:'vsladd',role:'group','aria-label':T('Προσθήκη','Add')},ADDK.map(function(k){ return h('button',{type:'button',class:'btn vslplus','data-kind':k,text:'+ '+kindL(k),onclick:function(){ addNew(k); }}); })));
  kids.push(h('h3',{class:'listh',text:T('Από τη στεριά','From the shore')}));
  if(sh) kids.push(h('div',{class:'vsll'},[card(sh)]));
  else kids.push(h('div',{class:'vsll'},h('div',{class:'vslc','data-kind':'shore'},h('button',{type:'button',class:'vslgo',onclick:function(){ var id=V.add('shore',''); if(id){ changed(); edit(id); } }},ico('shore'),
    h('span',{class:'tx'},h('b',{text:kindL('shore')}),h('small',{class:'vsllim',text:T('κύμα ≤ ','waves ≤ ')+wvTxt(V.firstLimits('shore').wave)})),B.icon('chev')))));
  kids.push(h('p',{class:'sub vslind',text:F?F.label('indicative',EN):T('Ενδεικτικά όρια — η απόφαση να βγεις είναι πάντα δική σου','Indicative limits — the decision to go out is always yours')}));
  kids.push(h('p',{class:'sub vslnote',text:T('Στην Έναρξη εξόδου διαλέγεις με ποιο σκάφος βγαίνεις. Κατά την έξοδο η Πρόγνωση χρησιμοποιεί τα όρια του σκάφους που διάλεξες. Οι ειδοποιήσεις καιρού και το ρολόι χρησιμοποιούν το κύριο σκάφος, αυτό με το ★.','When you start a trip you pick which boat you take. During the trip the Forecast uses the limits of the boat you picked. Weather alerts and the watch use the main boat, the one with the ★.')}));
  listBody.replaceChildren.apply(listBody,kids.filter(Boolean)); }
function open(cb){ try{ V.applyPending(); }catch(e){} onChange=cb||null; listBody=h('div',{class:'bform vsl'}); paint();
  return B.sheet({page:true,title:F?F.label('myBoats',EN):T('Τα σκάφη μου','My boats'),body:listBody,onclose:function(){ var f=onChange; onChange=null; try{ if(f) f(); }catch(e){} }}); }
function addNew(kind){ var n=boats().filter(function(v){ return v.kind===kind; }).length, name=kindL(kind,true)+(n?' '+(n+1):''), id=V.add(kind,name);
  if(!id){ B.toast(T('Δεν αποθηκεύτηκε.','Could not save.')); return; } changed(); var sh=edit(id,true);
  B.toast(T('Προστέθηκε: ','Added: ')+name,7000,{label:T('Αναίρεση','Undo'),fn:function(){ try{ if(V.canDel(id)===true&&V.del(id)){ if(sh&&sh.close) sh.close(false,'back'); changed(); } }catch(e){} }}); }

/* ---------- επεξεργασία ---------- */
function numInp(val,on,ph){ var i=h('input',{type:'number',value:val==null?'':val,placeholder:ph||null}); i.inputMode='decimal'; i.step='any'; i.min='0';
  i.addEventListener('change',function(){ var x=i.value===''?null:+i.value; on(x!=null&&isFinite(x)&&x>=0?x:null); }); return i; }
function fld(label,input,note){ return h('label',{class:'fld'},h('span',{text:label}),input,note?h('small',{class:'wn',text:note}):null); }
function edit(id,fresh){ var v=V.get(id); if(!v) return; var body=h('div',{class:'bform vsl vsle'}), sh=null, shoreK=v.kind==='shore';
  function cur(){ return V.get(id); }
  function save(patch){ var c=cur(); if(!c) return; V.put(Object.assign({},c,patch)); changed(); }
  function limRows(){ var c=cur(), p=V.pending(), L=Object.assign({},V.limOf(c.limits),p.lim&&p.lim.id===id?p.lim.limits:{}), box=h('section',{class:'card limc vsllimc'});
    function row(lab,key,min,max,step,fmt){ var out=h('b',{text:fmt(L[key])}), r=h('input',{type:'range',min:String(min),max:String(max),step:String(step),value:String(L[key]),'aria-label':lab,'data-k':key});
      r.addEventListener('input',function(){ L[key]=+r.value; out.textContent=fmt(L[key]); });
      r.addEventListener('change',function(){ var res=V.setLimits(id,{wind:L.wind,gust:L.gust,wave:L.wave}); changed(); status();
        B.toast(res==='later'||res==='part'?LATER()+'. '+laterWhy():res?T('Τα όρια αποθηκεύτηκαν.','Limits saved.'):T('Δεν αποθηκεύτηκε.','Could not save.')); });
      return h('div',{class:'limr'},h('div',{class:'limh'},h('span',{text:lab}),out),r); }
    var st=h('p',{class:'vslpend',role:'status',hidden:true});
    function status(){ var q=V.pending(), c2=cur(); if(c2&&q.lim&&q.lim.id===id){ st.hidden=false; st.replaceChildren(h('b',{text:LATER()+'. '}),T('Τώρα ισχύουν: ','In force now: ')+limFull(V.limOf(c2.limits))+'.'); } else st.hidden=true; }
    box.append(h('h3',{class:'vslh',text:T('Όρια ασφαλείας','Safety limits')}),st);
    var f1=V.firstLimits(c.kind), isFirst=(c.kind==='kayak'||c.kind==='float')&&['wind','gust','wave'].every(function(k){ return V.limOf(c.limits)[k]===f1[k]; });
    if(isFirst) box.append(h('p',{class:'vslfirst',text:T('Όρια πρώτης φοράς για ','First-time limits for ')+kindL(c.kind,true).toLowerCase()+': '+limFull(f1)+'. '+T('Τα αλλάζεις μόνο εσύ.','Only you can change them.')}));
    if(!shoreK) box.append(row(T('Άνεμος έως','Wind up to'),'wind',6,30,1,wTxt),row(T('Ριπές έως','Gusts up to'),'gust',10,40,1,wTxt));
    box.append(row(shoreK?T('Κύμα στην ακτή έως','Waves at the shore up to'):T('Κύμα έως','Waves up to'),'wave',0.3,2.5,0.1,wvTxt));
    if(shoreK) box.append(row(T('Άνεμος έως','Wind up to'),'wind',6,30,1,wTxt),row(T('Ριπές έως','Gusts up to'),'gust',10,40,1,wTxt));
    box.append(h('p',{class:'sub',text:F?F.label('indicative',EN):''})); status(); return box; }
  /* ChatGPT P1 (20/12): σκάφος που γίνεται καγιάκ / float tube με πιο χαλαρά όρια από τα όρια πρώτης φοράς → ρητή ερώτηση με τα δύο σετ ορίων. Ποτέ αυτόματα. */
  function kindAsk(k){ var c=cur(); if(!c||!V.looserThanFirst(id,k).length||!B.ask) return; var f=V.firstLimits(k);
    B.ask(T('Το «','“')+nm(c)+T('» έγινε ','” is now a ')+kindL(k,true).toLowerCase()+'. '+T('Τα όριά του είναι: ','Its limits are: ')+limFull(V.limOf(c.limits))+'. '+T('Όρια πρώτης φοράς για ','First-time limits for a ')+kindL(k,true).toLowerCase()+': '+limFull(f)+'. '+T('Να μπουν αυτά;','Use these?'),
      [T('Βάλε τα όρια πρώτης φοράς','Use the first-time limits'),T('Κράτα τα δικά μου','Keep mine')],false,true)
      .then(function(y){ if(!y) return; var c2=cur(); if(!c2) return; var L=V.limOf(c2.limits), n={}; ['wind','gust','wave'].forEach(function(q){ n[q]=Math.min(L[q],f[q]); }); V.setLimits(id,n); changed(); draw(); B.toast(T('Τα όρια άλλαξαν.','Limits changed.')); }); }
  function draw(){ var c=cur(); if(!c){ if(sh) sh.close(false,'back'); return; } var kids=[];
    var name=h('input',{type:'text',value:c.name||'',maxlength:'40',placeholder:kindL(c.kind,true),autocomplete:'off'}); name.addEventListener('change',function(){ save({name:name.value.trim()}); if(sh&&sh.el){ var t=sh.el.querySelector('header h2'); if(t) t.textContent=nm(cur()); } });
    kids.push(fld(T('Όνομα','Name'),name));
    if(!shoreK){
      kids.push(h('div',{class:'fld'},h('span',{text:T('Είδος','Type')}),B.seg(ADDK.map(function(k){ return [k,kindL(k,true)]; }),c.kind,function(k){ save({kind:k}); draw(); kindAsk(k); },T('Είδος','Type'))));
      var small=c.kind==='kayak'||c.kind==='float';   /* καγιάκ / float tube: χωρίς βύθισμα, καρίνα και λιμάνι (οι τιμές που υπάρχουν μένουν στην εγγραφή) */
      kids.push(h('div',{class:'vslg2'},fld(T('Μήκος (m)','Length (m)'),numInp(c.len,function(x){ save({len:x}); })),fld(T('Ταχύτητα πλεύσης (kn)','Cruise speed (kn)'),numInp(c.cruise,function(x){ save({cruise:x}); }))));
      if(!small) kids.push(h('div',{class:'vslg2'},fld(T('Βύθισμα (m)','Draft (m)'),numInp(c.draft,function(x){ save({draft:x}); })),fld(T('Περιθώριο καρίνας (m)','Keel clearance (m)'),numInp(c.keel,function(x){ save({keel:x}); }))));
      if(c.main) kids.push(h('p',{class:'sub',text:T('Λιμάνι, κινητήρας, καύσιμο και λήξεις του κύριου σκάφους: στη σελίδα «Σκάφος».','Home port, engine, fuel and expiries of the main boat: on the “Boat” page.')}),
        h('button',{type:'button',class:'btn full vslboat',text:T('Σελίδα «Σκάφος» ›','“Boat” page ›'),onclick:function(){ B.closeSheet(); location.hash='#boat'; }}));
      else if(!small){ var spots=[]; try{ spots=B.store.raw('spots').filter(function(x){ return x&&!x.deleted&&typeof x.lat==='number'; }); }catch(e){}
        var sel=h('select',{class:'select','aria-label':T('Λιμάνι','Home port')}); sel.append(h('option',{value:'',text:c.home&&c.home.name?c.home.name:T('Δεν έχει οριστεί','Not set')}));
        spots.forEach(function(x){ sel.append(h('option',{value:x.id,text:x.name||'?'})); }); if(c.home) sel.append(h('option',{value:'__none',text:T('Καθαρισμός','Clear')}));
        sel.addEventListener('change',function(){ if(sel.value==='__none'){ save({home:null}); draw(); return; } var x=spots.filter(function(q){ return q.id===sel.value; })[0]; if(x){ save({home:{lat:x.lat,lon:x.lon,name:x.name||''}}); draw(); } });
        kids.push(fld(T('Λιμάνι','Home port'),sel,spots.length?null:T('Διάλεξε από τα σημεία σου (Χάρτης › νέο σημείο).','Pick from your spots (Map › new spot).'))); }
    }
    kids.push(limRows());
    var cd=V.canDel(id);
    if(!c.main) kids.push(h('button',{type:'button',class:'btn pri full vslmain',text:T('★ Κάνε κύριο','★ Make main'),onclick:function(){ var r=V.setMain(id); changed(); draw();
      B.toast(r==='later'?LATER()+'. '+laterWhy():r?'★ '+nm(cur())+T(' · κύριο σκάφος',' · main boat'):T('Δεν αποθηκεύτηκε.','Could not save.')); }}));
    else kids.push(h('p',{class:'sub vslismain',text:T('★ Κύριο: προεπιλογή στην Έναρξη εξόδου· το χρησιμοποιούν η Πρόγνωση, οι ειδοποιήσεις καιρού και το ρολόι.','★ Main: the default when you start a trip; used by the Forecast, weather alerts and the watch.')}));
    if(cd==='last') kids.push(h('p',{class:'sub vslnodel',text:T('Το τελευταίο δεν σβήνεται.','The last one cannot be deleted.')}));
    else if(cd==='trip') kids.push(h('p',{class:'sub vslnodel',text:T('Σε έξοδο τώρα με αυτό: σβήνεται μετά την έξοδο.','On a trip with it now: delete it after the trip.')}));
    else kids.push(h('button',{type:'button',class:'btn full del vsldel',text:T('Διαγραφή','Delete'),onclick:function(){ var c2=cur(); if(!c2) return;
      B.ask(T('Διαγραφή «','Delete “')+nm(c2)+T('»;','”?')+(function(){ var nx=V.nextMain(id); return nx?' '+T('Κύριο (★) θα γίνει: ','Main (★) becomes: ')+nm(nx)+' ('+limFull(V.limOf(nx.limits))+').':''; })()+' '+T('Οι έξοδοι και τα ψάρια που έγιναν με αυτό δεν αλλάζουν.','Trips and catches made with it do not change.'),T('Διαγραφή','Delete'),true,true)
        .then(function(y){ if(!y||V.canDel(id)!==true) return; if(V.del(id)){ changed(); B.toast(T('Διαγράφηκε.','Deleted.')); if(sh) sh.close(false,'back'); } }); }}));
    body.replaceChildren.apply(body,kids.filter(Boolean)); }
  draw(); sh=B.sheet({title:nm(v),body:body,onclose:function(){ changed(); }}); return sh; }

B.vesselsView={open:open,edit:edit,rowTitle:rowTitle,rowSub:rowSub,count:count};
})();

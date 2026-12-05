/* Alkyon 4 · 1.14.127 auto-spot: «Προτεινόμενο σημείο»
   Όταν έχεις ≥3 ψάρια σε ≥2 διαφορετικές μέρες μέσα σε ~300 m, χωρίς δικό σου σημείο σε ≤300 m, η εφαρμογή ρωτά αν θέλεις να γίνει σημείο.
   Μετράνε μόνο ψάρια με καλάμι ή ψαροντούφεκο: όχι δίχτυα/παραγάδια/κιούρτοι (b.gear), χαμένα (miss) και λαγοκέφαλοι (pest).
   Τίποτα δεν αποθηκεύεται χωρίς «Ναι». Όσα απορρίπτεις δεν ξαναπροτείνονται (κλειδί στη συσκευή: alkyon-v4-asno). */
(function(){
var B=window.AK, T=B.T, h=B.h, ls=B.ls;
var R_KM=0.3, MIN_FISH=3, MIN_DAYS=2, NO_KEY='alkyon-v4-asno';
function km(a,b,c,d){ var r=Math.PI/180, x=(d-b)*r*Math.cos((a+c)/2*r), y=(c-a)*r; return Math.sqrt(x*x+y*y)*6371; }
function fish(b){ return Math.max(1,Math.floor(+b.cnt)||1); }
function ok(b){ return b&&!b.deleted&&!b.miss&&!b.gear&&!(B.pest&&B.pest(b))&&typeof b.lat==='number'&&typeof b.lon==='number'&&isFinite(b.lat)&&isFinite(b.lon); }
function dismissed(){ var a=ls.get(NO_KEY,[]); return Array.isArray(a)?a:[]; }
/* καθαρή συνάρτηση (και για τα tests): ομάδες ψαριών ≤300 m από το κέντρο τους, με τα όρια του κανόνα */
function clusters(bites,spots,no){
  var cl=[]; (bites||[]).filter(ok).sort(function(a,b){ return String(a.date||'').localeCompare(String(b.date||''))||String(a.time||'').localeCompare(String(b.time||'')); }).forEach(function(b){
    var c=null, cd=1e9; cl.forEach(function(x){ var d=km(x.lat,x.lon,b.lat,b.lon); if(d<=R_KM&&d<cd){ cd=d; c=x; } });
    var w=fish(b); if(!c){ c={lat:b.lat,lon:b.lon,w:0,n:0,days:{},sp:{},ids:[],dep:[]}; cl.push(c); }
    c.w+=w; c.lat+=(b.lat-c.lat)*w/c.w; c.lon+=(b.lon-c.lon)*w/c.w; c.n+=w; c.days[b.date||'?']=1; c.ids.push(b.id);
    var s=String(b.species||'').trim(); if(s) c.sp[s]=(c.sp[s]||0)+w; if(typeof b.depth==='number'&&b.depth>0) c.dep.push(b.depth); });
  var sp=(spots||[]).filter(function(p){ return p&&!p.deleted&&typeof p.lat==='number'&&typeof p.lon==='number'; });
  return cl.map(function(c){ var top=Object.keys(c.sp).sort(function(a,b){ return c.sp[b]-c.sp[a]||a.localeCompare(b); })[0]||null, d=c.dep.slice().sort(function(a,b){ return a-b; });
      return {lat:+c.lat.toFixed(5),lon:+c.lon.toFixed(5),n:c.n,days:Object.keys(c.days).length,sp:top,ids:c.ids,depth:d.length>=2?Math.round(d[Math.floor(d.length/2)]):null}; })
    .filter(function(c){ return c.n>=MIN_FISH&&c.days>=MIN_DAYS; })
    .filter(function(c){ return !sp.some(function(p){ return km(c.lat,c.lon,p.lat,p.lon)<=R_KM; }); })
    .filter(function(c){ return !(no||[]).some(function(q){ return Array.isArray(q)&&km(c.lat,c.lon,+q[0],+q[1])<=R_KM; }); })
    .sort(function(a,b){ return b.n-a.n||b.days-a.days; });
}
function raw(k){ try{ return B.store.raw(k)||[]; }catch(e){ return []; } }
function list(){ return clusters(raw('bites'),raw('spots'),dismissed()); }
/* η πρόταση που περιέχει αυτό το ψάρι (αν ο κανόνας κλείνει τώρα) */
function forBite(id){ if(!id) return null; return list().filter(function(c){ return c.ids.indexOf(id)>=0; })[0]||null; }
function dismiss(c){ var a=dismissed(); a.push([c.lat,c.lon]); if(a.length>300) a=a.slice(-300); ls.set(NO_KEY,a); }
/* όνομα: «συχνότερο είδος · κοντινότερη γνωστή τοποθεσία» (Κύπρος/Ελλάδα ≤15 km), αλλιώς συντεταγμένες */
function place(c){ try{ var nk=B.nearKnown&&B.nearKnown(c.lat,c.lon); if(nk&&nk.name&&nk.km<15) return nk.name; }catch(e){} return null; }
function nameFor(c){ var s=c.sp?(window.dataName?window.dataName(c.sp):c.sp):T('Σημείο','Spot'), p=place(c); return s+' · '+(p||c.lat.toFixed(3)+', '+c.lon.toFixed(3)); }
function save(c,name){ var nm=String(name||'').trim()||nameFor(c);
  var id=B.store.save('spots',{name:nm,type:'',lat:c.lat,lon:c.lon,depth:c.depth,notes:T('Προτεινόμενο σημείο: ','Suggested spot: ')+c.n+T(' ψάρια σε ',' catches on ')+c.days+T(' μέρες',' days')});
  B.emit('store','alkyon-spots'); if(B.cloud&&B.cloud.session&&B.cloud.session()) try{ B.cloud.sync(false); }catch(e){}
  B.toast(T('Το σημείο «','Spot “')+nm+T('» αποθηκεύτηκε.','” saved.')); return id; }
function title(c){ return T('Εδώ έχεις ','You have ')+c.n+T(' ψάρια σε ',' catches on ')+c.days+T(' μέρες. Να γίνει σημείο;',' days here. Make it a spot?'); }
/* το φύλλο: όνομα που αλλάζει, «Ναι» / «Όχι» (από την πρόταση μετά το ψάρι) ή «Αποθήκευση» / «Άκυρο» (από το Ημερολόγιο) */
function sheet(c,fromLog,done){ var auto=nameFor(c), touched=false, inp=h('input',{type:'text',value:auto,maxlength:60,'aria-label':T('Όνομα σημείου','Spot name')}), sh;
  inp.addEventListener('input',function(){ touched=true; });
  /* Ελλάδα: τα ονόματα φορτώνουν όταν χρειαστούν· αν έρθουν μετά, ενημερώνεται το όνομα (αν δεν το άλλαξες) */
  var upd=function(){ if(!touched){ var n=nameFor(c); if(n!==inp.value) inp.value=n; } }; window.addEventListener('alkyon-places',upd,{once:true});
  var body=h('div',{class:'bform aspot'},
    h('p',{class:'sub',text:T('Από τα δικά σου ψάρια (καλάμι ή ψαροντούφεκο) σε ακτίνα ~300 m. Μπορείς να αλλάξεις το όνομα.','From your own catches (rod or spear) within ~300 m. You can change the name.')}),
    h('label',{class:'field'},h('span',{text:T('Όνομα','Name')}),inp),
    c.depth!=null?h('p',{class:'sub',text:T('Βάθος (διάμεσος των ψαριών σου): ','Depth (median of your catches): ')+c.depth+' m'}):null,
    h('button',{class:'btn pri full',type:'button',text:fromLog?T('Αποθήκευση','Save'):T('Ναι','Yes'),onclick:function(){ save(c,inp.value); sh.close(); if(done) done(true); }}),
    h('button',{class:'btn full',type:'button',text:fromLog?T('Άκυρο','Cancel'):T('Όχι','No'),onclick:function(){ if(!fromLog){ dismiss(c); B.emit('store','alkyon-spots'); } sh.close(); if(done) done(false); }}));
  sh=B.sheet({title:'📍 '+title(c),body:body}); return sh; }
/* μετά την αποθήκευση νέου ψαριού (φόρμα): ρωτά μόνο αν το ψάρι κλείνει τον κανόνα. Όχι πάνω σε άλλο φύλλο ή σε ενεργή έξοδο (τότε μένει στο Ημερολόγιο). */
function offer(id,tries){ setTimeout(function(){ var c=forBite(id); if(!c) return; var busy=document.querySelector('.sheet.on'), act=(ls.get('alkyon-safe',{})||{}).active;
    if(act) return; if(busy){ if((tries||0)<3) offer(id,(tries||0)+1); return; } sheet(c,false); },tries?1500:900); }
/* Ημερολόγιο › Σημεία: κάρτα «Προτεινόμενα σημεία (N)» με «Κράτα» / «Απόρριψη» */
function card(){ var a=list(); if(!a.length) return null; var box=h('details',{class:'card aspotc'}), ul=h('div',{class:'list'});
  box.append(h('summary',{text:'📍 '+T('Προτεινόμενα σημεία (','Suggested spots (')+a.length+')'}),h('p',{class:'sub',text:T('Μέρη όπου έχεις ≥3 ψάρια σε ≥2 μέρες, χωρίς δικό σου σημείο. Τίποτα δεν αποθηκεύεται χωρίς να το πεις.','Places with ≥3 catches on ≥2 days and no spot of yours. Nothing is saved unless you say so.')}),ul);
  a.forEach(function(c){ ul.append(h('div',{class:'li aspotr'},h('span',{class:'ic'},B.icon('pin')),
    h('span',{class:'tx'},h('b',{text:nameFor(c)}),h('small',{text:c.n+T(' ψάρια σε ',' catches on ')+c.days+T(' μέρες',' days')+(c.depth!=null?' · '+c.depth+' m':'')})),
    h('span',{class:'acts'},h('button',{class:'btn sm pri',type:'button',text:T('Κράτα','Keep'),onclick:function(){ sheet(c,true); }}),
      h('button',{class:'btn sm',type:'button',text:T('Απόρριψη','Dismiss'),onclick:function(){ dismiss(c); B.emit('store','alkyon-spots'); B.toast(T('Δεν θα ξαναπροταθεί.','It will not be suggested again.')); }})))); });
  if(a.length<=3) box.open=true; return box; }
B.autoSpot={clusters:clusters,list:list,forBite:forBite,offer:offer,dismiss:dismiss,nameFor:nameFor,save:save,card:card,sheet:sheet,R_KM:R_KM};
})();

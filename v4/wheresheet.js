/* Alkyon · m-fishctx-catch2 (27/12/2026): το φύλλο «Πού ψάρεψες;» (Πού · Τι νερό · Πώς · Ποιο δίχτυ · Από πού · Μέθοδος), εικόνες εγκεκριμένες από τον Dinos 26/12.
   Κοινό για το Νέο ψάρι τώρα και για την Έναρξη εξόδου μετά (m-fishctx-start2). Πρώτα καθαρή λογική (unit tests), μετά η οθόνη (B.whereSheet).
   ΚΑΝΟΝΑΣ: τίποτα δεν γράφεται πριν από το «Έτοιμο». ✕ = όπως ήταν.
   Πρόχειρο d = {w:'sea'|'lake'|'river', k:'river'|'stream'|'canal', h:'rod'|'spear'|'net'|'ll'|'trap', f:'v:<id>'|'shore'|'other'|'bank'|'wade'|'boat'|'kayak'|'float'|'', g:'<id ριξιάς>'|'none'|'', m:'<τιμή tech>'|''}
   env = {boats:[{id,name,main}], hauls:[{id,name,type}], cy:true (γλυκό νερό στην Κύπρο), lockHow:true (ψάρι δεμένο με ριξιά)} */
(function(root,factory){ var M=root.AKMethods; if(typeof module==='object'&&module.exports) M=require('./methods.js'); var F=factory(M); if(typeof module==='object'&&module.exports) module.exports=F; else { root.AKWhere=F; if(root.AK) F.ui(root.AK); } })(typeof window!=='undefined'?window:globalThis,function(M){
'use strict';
var GEAR={net:1,ll:1,trap:1}, FLOW={river:1,stream:1,canal:1}, AFL={boat:1,kayak:1,float:1};
function isFlow(w){ return FLOW[w]===1; }
function gear(h){ return GEAR[h]===1; }
function clone(o){ return Object.assign({},o); }
/* κρυφό select της φόρμας: boat | shore | lake | river | spear */
function pfOf(d){ if(d.w==='lake') return 'lake'; if(d.w==='river') return 'river'; if(d.h==='spear') return 'spear'; return d.f==='shore'?'shore':'boat'; }
function profOf(d){ var p=pfOf(d); return p==='river'?'lake':p; }
/* οι 5 πρώτες μέθοδοι· οι υπόλοιπες στο «Άλλη ›». Μόνο τιμές που υπάρχουν ήδη στο methods.js */
var TOP={boat:['Βυθού','Τσαπαρί','Jigging','Συρτή αφρού','Συρτή βυθού'],shore:['Surf casting','Βυθού','Με πλωτήρα','Απίκο','Spinning'],
  bank:['Με πλωτήρα','Βυθού με δόλωμα','Feeder / κυπρίνος','Spinning','Fly fishing'],afloat:['Spinning','Soft plastic (black bass)','Βυθού με δόλωμα','Με πλωτήρα','Fly fishing'],
  river:['Fly fishing','Spinning','Με πλωτήρα','Βυθού με δόλωμα'],canal:['Feeder / κυπρίνος','Με πλωτήρα','Waggler','Spinning']};
function methTop(d){ if(!d.w||(d.w==='sea'&&d.h!=='rod')) return []; if(d.w==='sea') return TOP[d.f==='shore'?'shore':'boat'].slice(); if(d.w==='river') return TOP[d.k==='canal'?'canal':'river'].slice(); return TOP[AFL[d.f]?'afloat':'bank'].slice(); }
function methAll(d){ var t=methTop(d); if(!t.length) return []; return t.concat(M.all(profOf(d)).filter(function(v){ return t.indexOf(v)<0; })); }
function known(v){ return ['boat','shore','lake'].some(function(p){ return M.all(p).indexOf(v)>=0; }); }
/* η μέθοδος ταιριάζει ακόμη; γραμμένη με το χέρι (εκτός λίστας) μένει όσο ψαρεύεις με καλάμι */
function methOk(d,v){ if(!v) return true; if(!methTop(d).length) return false; return methAll(d).indexOf(v)>=0||!known(v); }
function froms(d,env){ env=env||{}; if(d.w==='sea') return (env.boats||[]).map(function(b){ return 'v:'+b.id; }).concat(gear(d.h)?[]:['shore'],['other']);
  if(d.w==='lake') return env.cy?['bank']:['bank','boat','kayak','float','wade'];
  if(d.w==='river') return env.cy?['bank','wade']:['bank','wade','boat','kayak']; return []; }
function haulsOf(h,env){ return ((env&&env.hauls)||[]).filter(function(g){ return g.type===h; }); }
/* στα φράγματα της Κύπρου μόνο από όχθη: κανόνας, όχι επιλογή */
function bankOnly(d,env){ return d.w==='lake'&&!!(env&&env.cy); }
function defFrom(w,env){ if(w==='sea'){ var b=((env&&env.boats)||[]); var m=b.filter(function(x){ return x.main; })[0]||b[0]; return m?'v:'+m.id:''; } return w==='lake'&&env&&env.cy?'bank':''; }
function open(d){ return {d:clone(d),last:{},mem:{},gone:[],why:'',prev:null,more:false}; }
/* πάτημα σε επιλογή. Ίδια επιλογή = αφαιρείται και φαίνονται ξανά όλες. gone = τι αφαιρέθηκε, why='boat' = τα εργαλεία ρίχνονται από σκάφος */
function pick(s,key,val,env){ var o=s.d, r={d:clone(o),last:clone(s.last),mem:clone(s.mem),gone:[],why:'',prev:null,more:false};
  if(o[key]===val&&val!==''){ r.last[key]=val; r.d[key]=''; return r; }
  var b=clone(o); if(!b.w) b.w=s.last.w||''; if(!b.h) b.h=s.last.h||''; 
  var n=clone(b); n[key]=val;
  if(key==='w'&&val!==b.w&&b.w){ r.mem[b.w]=clone(b); n=r.mem[val]?clone(r.mem[val]):{w:val,k:val==='river'?'river':'',h:'rod',f:defFrom(val,env),g:'',m:''};
    if(!n.m&&b.m&&methOk(n,b.m)) n.m=b.m;
    if(b.w==='sea'&&b.h&&b.h!==n.h) r.gone.push('h:'+b.h); if(b.g&&b.g!=='none'&&n.g!==b.g) r.gone.push('g:'+b.g); if(b.m&&n.m!==b.m) r.gone.push('m:'+b.m); }
  if(key==='h'&&val!==b.h){ var hs=haulsOf(val,env); n.g=gear(val)?(hs[0]?hs[0].id:'none'):''; if(b.g&&b.g!=='none'&&n.g!==b.g) r.gone.push('g:'+b.g); if(gear(val)&&n.f==='shore'){ n.f=''; r.why='boat'; } if(gear(val)&&!n.f&&froms(n,env).length===1){ n.f='other'; r.why=''; } /* κανένα καταχωρισμένο σκάφος: μία επιλογή, δεν ρωτάμε */ }
  if(key==='w'&&val==='river'&&!n.k) n.k='river';
  if(n.m&&!methOk(n,n.m)){ if(r.gone.indexOf('m:'+n.m)<0) r.gone.push('m:'+n.m); n.m=''; }
  if(r.gone.length||r.why) r.prev=clone(b);
  /* ό,τι δεν έχει διαλεχτεί ακόμη μένει ανοιχτό */ if(!o.w&&key!=='w') n.w=''; if(!o.h&&key!=='h'&&n.w==='sea'&&n.h===b.h) n.h='';
  r.d=n; return r; }
/* τι λείπει για το «Έτοιμο» ('' = τίποτα) */
function need(d){ if(!d.w) return 'w'; if(d.w==='sea'){ if(!d.h) return 'h'; if(!d.f) return gear(d.h)?'boat':'f'; } if(d.w==='river'&&!d.k) return 'k'; return ''; }
/* στην αποθήκευση: φράγμα Κύπρου χωρίς «από πού» = όχθη από τον κανόνα· ό,τι είχε διαλέξει ο χρήστης πριν αλλάξει η θέση μένει δική του επιλογή */
function norm(d,env,src){ var r=clone(d), s=src; if(bankOnly(r,env)){ if(!r.f) r.f='bank'; if(r.f==='bank') s='rule'; } return {d:r,src:s}; }
function same(a,b){ return ['w','k','h','f','g','m'].every(function(k){ return String((a&&a[k])||'')===String((b&&b[k])||''); }); }
/* εγγραφή ψαριού → πρόχειρο. Παλιό ψάρι: ό,τι δεν ξέρουμε μένει κενό, ποτέ το τωρινό ★ */
function fromRec(rec,ctx,env){ rec=rec||{}; var c=ctx||{}, w=c.env==='fresh'?(isFlow(c.water)?'river':'lake'):'sea', h=c.how||'rod', f='';
  if(w==='sea'){ if(rec.vesselId) f=((env&&env.boats)||[]).some(function(b){ return b.id===rec.vesselId; })?'v:'+rec.vesselId:'other'; else if(c.platform==='shore') f='shore'; else if(rec.platform&&rec.platform!=='unknown') f='other'; }
  else f={bank:1,wade:1,boat:1,kayak:1,float:1}[rec.platform]?rec.platform:'';
  return {w:w,k:w==='river'?c.water:'',h:w==='sea'?h:'rod',f:f,g:gear(h)?(rec.gear&&String(rec.gear).indexOf('none:')!==0?rec.gear:'none'):'',m:h==='rod'?String(rec.tech||''):''}; }
/* πρόχειρο → πεδία εγγραφής, ΟΛΑ μαζί, ώστε να μη μένουν αντιφάσεις. kinds: id σκάφους → kind. Το prof μένει στις 4 παλιές τιμές. */
var TECH={net:'Δίχτυ',ll:'Παραγάδι',trap:'Κλουβί'};
function apply(rec,d,o){ o=o||{}; var fr=d.w!=='sea', v=String(d.f||'').indexOf('v:')===0?d.f.slice(2):''; ['env','water','platform','how','vesselId','ctxSource'].forEach(function(k){ delete rec[k]; });
  rec.prof=profOf(d); rec.env=fr?'fresh':'sea'; rec.water=d.w==='river'?(d.k||'river'):d.w; rec.how=fr?'rod':(d.h||'rod');
  rec.platform=v?((o.kinds||{})[v]||'boat'):d.f==='other'?'boat':(d.f||'unknown'); if(v) rec.vesselId=v;
  rec.ctxSource=o.src||'user';
  var was=String(rec.gear||'').indexOf('none:')===0;
  if(!fr&&gear(d.h)&&(!d.g||d.g==='none')&&(!rec.gear||was)){ /* εργαλείο χωρίς ριξιά: το ίδιο πεδίο gear, ώστε να μη μετρά πουθενά ως ψάρι με καλάμι */ rec.gear='none:'+d.h; rec.gearName=(o.names||{})[d.h]||TECH[d.h]; rec.gt=d.h; rec.tech=TECH[d.h]; }
  else if(was){ delete rec.gear; delete rec.gearName; delete rec.gt; if(rec.tech===TECH.net||rec.tech===TECH.ll||rec.tech===TECH.trap) rec.tech=''; }
  return rec; }

/* φράγματα Κύπρου: ίδια σημεία με το DAMS του map-view.js (φορτώνεται αργά)· το unit test κοκκινίζει αν διαφέρουν. Ως 1,5 km από το σημείο. */
var DAMP=[['Κούρης','Kouris',34.7278,32.9178],['Ασπρόκρεμμος','Asprokremmos',34.7259,32.5543],['Εύρετου','Evretou',34.9757,32.4727],['Κανναβιού','Kannaviou',34.9277,32.5878],['Καλαβασός','Kalavasos',34.803972,33.260517],['Λεύκαρα','Lefkara',34.8944,33.2956],['Διπόταμος','Dipotamos',34.851618,33.359274],['Γερμασόγεια','Germasogeia',34.7439,33.0843],['Άχνα','Achna',35.055321,33.814307],['Κούκλια','Kouklia',35.1207,33.7606],['Αρμίνου','Arminou',34.8752,32.7371],['Πολεμίδια','Polemidia',34.7187,32.9888],['Ταμασός','Tamasos',35.0167,33.2479],['Μαυροκόλυμπος','Mavrokolympos',34.8565,32.4058],['Αργάκα','Argaka',35.0486,32.5022],['Πώμος','Pomos',35.1449,32.5762],['Αγία Μαρίνα','Agia Marina',35.1170,32.5410],['Βυζακιά','Vyzakia',35.0615,33.0272],['Ξυλιάτος','Xyliatos',35.0089,33.0372],['Καλοπαναγιώτης','Kalopanagiotis',35.0061,32.8254],['Λύμπια','Lympia',34.97518,33.41907],['Κλήρου-Μαλούντα','Klirou-Malounta',35.0318,33.1727],['Σολέα','Solea',35.06836,32.90120],['Καφιζής','Kafizes',35.0497,32.7890],['Λεύκα','Lefka',35.0657,32.8374],['Πρόδρομος','Prodromos',34.9488,32.8450],['Αραδίππου','Aradippou',34.9821,33.5369],['Παλαιχώρι','Palaichori',34.9278,33.1290]];
function damNear(lat,lon){ var b=1.5, o=null; DAMP.forEach(function(d){ var y=(lat-d[2])*111.2, x=(lon-d[3])*111.2*Math.cos(35*Math.PI/180), r=Math.sqrt(x*x+y*y); if(r<=b){ b=r; o=d; } }); return o; }

/* ---------- οθόνη ---------- */
function ui(B){ var h=B.h, T=B.T, EN=B.EN;
  var FL=function(k){ return B.fishCtx?B.fishCtx.label(k,EN):k; };
  var KN={river:T('Ποτάμι','River'),stream:T('Ρέμα','Stream'),canal:T('Κανάλι','Canal')};
  var FN={shore:T('Ακτή','Shore'),bank:T('Όχθη','Bank'),wade:T('Μέσα στο νερό','Wading'),boat:T('Βάρκα','Boat'),kayak:T('Καγιάκ','Kayak'),float:'Float tube'};
  function names(env){ env=env||{}; var L=env.boats||[];
    return {w:function(v){ return {sea:T('Θάλασσα','Sea'),lake:T('Λίμνη / φράγμα','Lake / reservoir'),river:T('Ποτάμι / κανάλι','River / canal')}[v]||''; },k:function(v){ return KN[v]||''; },h:function(v){ return v?FL(v):''; },
      f:function(v){ if(!v) return ''; if(v==='other') return L.length?T('Άλλο σκάφος','Other boat'):T('Σκάφος','Boat'); if(v.indexOf('v:')===0){ var b=L.filter(function(x){ return 'v:'+x.id===v; })[0]; return b?(b.main?'★ ':'')+(b.name||T('Το σκάφος μου','My boat')):T('Άλλο σκάφος','Other boat'); } return FN[v]||v; },
      g:function(v){ if(v==='none') return T('Χωρίς ριξιά','No set'); var g=(env.hauls||[]).filter(function(x){ return x.id===v; })[0]; return g?g.name:v; },
      m:function(v,d){ return env.mLabel?env.mLabel(v,d?profOf(d):''):v; }}; }
  /* γραμμή «Ψάρεμα»: δύο σειρές */
  function row(d,env,src){ var N=names(env), J=function(a){ return a.filter(Boolean).join(' · '); }, tool=d.w==='sea'&&gear(d.h), bt=N.f(d.f), wn=d.w==='river'?N.k(d.k||'river'):N.w(d.w);
    var a=tool?J([N.h(d.h),d.g&&d.g!=='none'?N.g(d.g):T('χωρίς ριξιά','no set')]):d.w==='sea'?J([N.h(d.h||'rod'),bt]):(bt||wn);
    var b=J([tool?(bt||T('Σκάφος: –','Boat: –')):'',d.w==='sea'?N.w('sea'):bt?wn:'',d.m&&!tool&&d.h!=='spear'?N.m(d.m,d):'',src==='trip'?T('από την έξοδο','from the trip'):src==='own'?T('μόνο αυτό το ψάρι','this catch only'):'']);
    return {a:a,b:b}; }
  function sheet(o){ var env=o.env||{}, N=names(env), s=open(o.d), sh=null, tap={}, body=h('div',{class:'wsh'}), done=h('button',{type:'button',class:'btn pri full wsdone'}), foc=null;
    function group(key,lab,opt,items,span){ var cur=s.d[key], on=items.filter(function(x){ return x[0]===cur&&cur; })[0], L=on?[on]:items;
      var g=h('div',{class:'wsg'+(on?' on':''),role:'group','aria-label':lab,data:{k:key}}); L.forEach(function(x,i){
        g.append(h('button',{type:'button',class:'wsb'+(on?' on':'')+(x[2]?' lk':''),data:{v:x[0]},style:on?null:{gridColumn:'span '+(typeof span==='function'?span(i):span)},'aria-pressed':x[2]?null:String(!!on),'aria-label':on?x[1].replace('★ ','')+T(', επιλεγμένο. Πάτα για αλλαγή',', selected. Tap to change'):null,
          onclick:function(){ var n=Date.now(); if(tap[key]&&n-tap[key]<300) return; tap[key]=n; if(x[2]){ s=Object.assign({},s,{more:true}); foc=key; draw(); return; } s=pick(s,key,x[0],env); foc=key; draw(); }},
          on?h('i',{'aria-hidden':'true',text:'✓'}):null,h('span',{text:x[1]}),on?h('small',{'aria-hidden':'true',text:T('Αλλαγή','Change')}):null)); });
      return h('div',{class:'wsq'},h('p',{class:'wsl'},h('b',{text:lab}),opt?h('span',{text:' '+opt}):null),g); }
    function draw(){ var d=s.d, sea=d.w==='sea', K=[], opt=T('(προαιρετικό)','(optional)');
      if(o.trip) K.push(h('p',{class:'wsn',text:T('Από την έξοδο. Ό,τι αλλάξεις εδώ αφορά μόνο αυτό το ψάρι.','From the trip. What you change here applies to this catch only.')}));
      if(o.near&&d.w!=='lake') K.push(h('button',{type:'button',class:'wsnear',onclick:function(){ s=pick(s,'w','lake',env); foc='w'; draw(); }},h('span',{text:o.near}),h('b',{text:T('Βάλε λίμνη','Set lake')})));
      if(!env.lockHow) K.push(group('w',T('Πού','Where'),'',['sea','lake','river'].map(function(v){ return [v,N.w(v)]; }),2));
      if(s.gone.length||s.why){ var tx=s.gone.map(function(x){ return N[x.charAt(0)](x.slice(2)); }).filter(Boolean).join(', ');
        K.push(h('div',{class:'wsund',role:'status'},h('span',{text:(tx?T('Αφαιρέθηκε: ','Removed: ')+tx+'. ':'')+(s.why==='boat'?T('Τα εργαλεία ρίχνονται από σκάφος. Διάλεξε με ποιο.','This gear is set from a boat. Choose which one.'):'')}),s.prev?h('button',{type:'button',class:'wslk',text:T('Αναίρεση','Undo'),onclick:function(){ var p=s.prev; s=Object.assign(open(p),{mem:s.mem}); foc='w'; draw(); }}):null)); }
      if(d.w==='river') K.push(group('k',T('Τι νερό','Which water'),'',['river','stream','canal'].map(function(v){ return [v,KN[v]]; }),2));
      if(sea&&!env.lockHow) K.push(group('h',T('Πώς','How'),'',['rod','spear','net','ll','trap'].map(function(v){ return [v,FL(v)]; }),function(i){ return i<2?3:2; }));
      if(sea&&!env.lockHow&&gear(d.h)&&haulsOf(d.h,env).length) K.push(group('g',{net:T('Ποιο δίχτυ','Which net'),ll:T('Ποιο παραγάδι','Which longline'),trap:T('Ποιο κλουβί','Which pot')}[d.h],'',haulsOf(d.h,env).map(function(g){ return [g.id,g.name]; }).concat([['none',T('Χωρίς ριξιά','No set')]]),6));
      if(bankOnly(d,env)) K.push(h('div',{class:'wsbank'},h('b',{text:T('Από όχθη','From the bank')}),h('p',{text:T('Στα φράγματα της Κύπρου επιτρέπεται μόνο έτσι. Έλεγξε τους όρους της άδειας της χρονιάς.','In Cyprus reservoirs only this is allowed. Check the licence terms of the year.')})));
      else if(d.w&&(!sea||d.h)){ var fr=froms(d,env); K.push(group('f',sea&&d.h==='spear'?T('Μπήκες από','You entered from'):sea&&gear(d.h)?T('Με ποιο σκάφος','Which boat'):T('Από πού','From where'),sea?'':opt,fr.map(function(v){ return [v,N.f(v)]; }),function(i){ return fr.length%2&&i===fr.length-1?6:3; })); }
      if(d.w==='river'&&env.cy) K.push(h('p',{class:'wsn',text:T('Έλεγξε αν επιτρέπεται το ψάρεμα εδώ.','Check whether fishing is allowed here.')}));
      else if(env.note&&!sea&&d.w) K.push(h('p',{class:'wsn',text:env.note}));
      var top=methTop(d), all=s.more||(d.m&&top.indexOf(d.m)<0)?methAll(d):top; if(d.m&&all.indexOf(d.m)<0) all=all.concat([d.m]);
      if(top.length){ var it=all.map(function(v){ return [v,N.m(v,d)]; }); if(all===top) it.push(['+',T('Άλλη ›','Other ›'),1]); var n=it.length; K.push(group('m',T('Μέθοδος','Method'),opt,it,function(i){ var r=n%3; return r&&i>=n-r?6/r:2; })); }
      var nd=need(d); done.textContent={w:T('Διάλεξε πού','Choose where'),h:T('Διάλεξε πώς','Choose how'),f:T('Διάλεξε από πού','Choose from where'),boat:T('Διάλεξε σκάφος','Choose a boat'),k:T('Διάλεξε τι νερό','Choose which water')}[nd]||T('Έτοιμο','Done'); done.setAttribute('aria-disabled',String(!!nd)); done.classList.toggle('off',!!nd);
      body.replaceChildren.apply(body,K); if(foc){ var q=body.querySelector('.wsg[data-k="'+foc+'"] button'); foc=null; if(q) try{ q.focus({preventScroll:true}); }catch(e){} } }
    done.onclick=function(){ if(need(s.d)) return; var d=clone(s.d), ch=!same(d,o.d); sh.close(false,'user'); if(ch) o.onDone(d); };
    draw(); sh=B.sheet({title:o.title||T('Πού ψάρεψες;','Where did you fish?'),body:h('div',{class:'wsw'},body,h('div',{class:'wsft'},done)),stack:true,cls:'ncgsheet wssheet',onclose:function(){ if(o.onclose) o.onclose(); }}); return sh; }
  B.whereSheet=sheet; B.whereRow=row; B.damNear=function(lat,lon){ var d=damNear(lat,lon); return d?d[EN?1:0]:''; }; }
return {pfOf:pfOf,profOf:profOf,isFlow:isFlow,gear:gear,froms:froms,methTop:methTop,methAll:methAll,methOk:methOk,haulsOf:haulsOf,bankOnly:bankOnly,defFrom:defFrom,open:open,pick:pick,need:need,norm:norm,same:same,fromRec:fromRec,apply:apply,DAMP:DAMP,damNear:damNear,ui:ui};
});

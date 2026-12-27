/* Alkyon 4 · Σημεία ανά είδος (29/11/2026, πλάνο species-spots §1, §2, 2b, 2c, §3).
   §1  Σημεία ανά είδος από τα δικά σου ψάρια (με άνεμο, φεγγάρι, εποχή) και ετικέτες ειδών στα σημεία σου. Ιδιωτικά, στη συσκευή.
   §2  Η «Ζώνη βάθους» γίνεται «πιθανός βιότοπος»: βάθος (με τις διορθώσεις βυθομέτρου), κλίση/ξέρες από τη βαθυμετρία που ήδη φορτώνεται,
       θερμοκρασία νερού, εποχή, χλωροφύλλη για πελαγικά (από τα «Καλύτερα σημεία», αν έχουν τρέξει), χωρίς τις απαγορευμένες περιοχές,
       πάντα με το «γιατί» και «χαμηλή λεπτομέρεια εδώ» κοντά στην ακτή. Ποτέ «ψάρια εδώ».
   2b  «Ψαρεύεται σήμερα» (άνεμος/ριπές και αλλαγή κατεύθυνσης, κύμα και swell χωριστά με περίοδο, ρεύμα, πήγαινε-έλα, καταιγίδες, φως ημέρας,
       καθαρότητα για ψαροντούφεκο), μόνο σε σύγκριση με τα δικά σου όρια, χωρίς αυτόματο κόφτη. Ζώνες ανά προφίλ, μέτρηση αν τα ψάρια πέφτουν μέσα,
       βάθος με εποχή/μέρα-νύχτα, κανονισμοί με το είδος, πολλά είδη μαζί.
   2c  Μάθηση από άδειες εξόδους (ιδιωτικά) και ανώμαλος βυθός από τα αρχεία του βυθομέτρου σου.
   §3  «Καλύτερα σημεία — για ποιο ψάρι»: σημειώσεις πάνω στα υπάρχοντα Καλύτερα σημεία (ίδιος βαθμός τόπου, ίδια σειρά), όχι νέος αλγόριθμος.
   Καμία νέα εξωτερική πηγή δεδομένων (τύπος βυθού, ποσειδωνία, ναυάγια: μόνο αναφορά, χρειάζονται έγκριση). Ο AlkyonScore και τα Καλύτερα σημεία δεν αλλάζουν. */
(function(){
'use strict';
var B=window.AK, h=B.h, T=B.T, EN=B.EN, ls=B.ls;
function raw(k){ try{ return B.store.raw(k).filter(function(x){ return x&&!x.deleted; }); }catch(e){ return []; } }
function nrm(s){ return String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').trim(); }
function km(a,b,c,d){ var r=Math.PI/180, x=(d-b)*r*Math.cos((a+c)/2*r), y=(c-a)*r; return Math.sqrt(x*x+y*y)*6371; }
function n1(x){ return B.num?B.num(x,1):String(Math.round(x*10)/10); }
var MON=EN?['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']:['Ιαν','Φεβ','Μαρ','Απρ','Μάι','Ιούν','Ιούλ','Αύγ','Σεπ','Οκτ','Νοέ','Δεκ'];
/* ---------- πληροφορίες είδους (SPKB για εποχή/θερμοκρασία, SPDEPTH για βάθος του οδηγού· το SPKB μόνο διαβάζεται) ---------- */
function spInfo(name){ var k=nrm(name), out={n:name}; (window.SPKB||[]).some(function(s){ if(nrm(s.n)===k||nrm(s.en)===k||nrm(s.l)===k){ out.l=s.l; out.en=s.en; out.d=s.d; out.sst=s.sst; out.m=s.m; out.kb=1; return true; } return false; });
  if(!out.d){ var D=window.SPDEPTH||{}; Object.keys(D).some(function(l){ var o=D[l]; if(nrm(o.n)===k||nrm(o.e)===k||l===k){ out.l=out.l||l; out.d=o.u||o.d; out.src='cy'; return true; } return false; }); }
  if(!out.l){ (window.SPECIES_DB||[]).some(function(r){ var el=String(r[0]||'').toLowerCase().split('/').map(function(x){ return nrm(x); }); if(el.indexOf(k)>=0||nrm(r[1])===k){ out.l=r[2]; return true; } return false; }); }
  out.grp=B.lureSug?B.lureSug.groupOf(out.l,name):null; return out; }
function sameSp(b,info){ return (info.l&&String(b.latin||'').toLowerCase()===String(info.l).toLowerCase())||nrm(b.species)===nrm(info.n)||(info.en&&nrm(b.species)===nrm(info.en)); }
/* ---------- §1 σημεία ανά είδος ---------- */
var DIRS=EN?['N','NE','E','SE','S','SW','W','NW']:['Β','ΒΑ','Α','ΝΑ','Ν','ΝΔ','Δ','ΒΔ'];
function moonQ(date){ var SYN=29.530588853, REF=Date.UTC(2000,0,6,18,14), a=((Date.parse(date+'T12:00:00Z')-REF)/86400000)%SYN; if(a<0) a+=SYN; return Math.floor(a/SYN*4+0.5)%4; }
var MOONN=[T('νέα σελήνη','new moon'),T('πρώτο τέταρτο','first quarter'),T('πανσέληνος','full moon'),T('τελευταίο τέταρτο','last quarter')];
B.speciesSpotsOf=function(name){ var info=spInfo(name), cl=[], spots=raw('spots');
  raw('bites').forEach(function(b){ if(b.miss||b.gear||typeof b.lat!=='number'||!sameSp(b,info)) return; var c=null; for(var i=0;i<cl.length;i++) if(km(cl[i].lat,cl[i].lon,b.lat,b.lon)<=0.5){ c=cl[i]; break; }
    if(!c){ c={lat:b.lat,lon:b.lon,k:0,n:0,days:{},mon:{},moon:[0,0,0,0],wd:[0,0,0,0,0,0,0,0]}; cl.push(c); } c.k++; c.lat+=(b.lat-c.lat)/c.k; c.lon+=(b.lon-c.lon)/c.k; var w=Math.max(1,Math.min(20,+b.cnt||1)); c.n+=w; if(b.date){ c.days[b.date]=1; c.mon[+b.date.slice(5,7)]=1; c.moon[moonQ(b.date)]+=w; } if(typeof b.wdeg==='number') c.wd[Math.round(b.wdeg/45)%8]+=w; });
  /* σημεία με ετικέτα του είδους, ακόμα και χωρίς ψάρι */
  spots.forEach(function(p){ if(!(p.sptags||[]).some(function(t){ return nrm(t)===nrm(name); })||typeof p.lat!=='number') return; if(cl.some(function(c){ return km(c.lat,c.lon,p.lat,p.lon)<=0.5; })) return; cl.push({lat:p.lat,lon:p.lon,k:0,n:0,days:{},mon:{},moon:[0,0,0,0],wd:[0,0,0,0,0,0,0,0],tag:1}); });
  var empty=B.emptySpots();
  return cl.map(function(c){ var nm=null, best=1.5; spots.forEach(function(p){ if(typeof p.lat!=='number') return; var d=km(c.lat,c.lon,p.lat,p.lon); if(d<best&&p.name){ best=d; nm=p.name; } });
    var wi=c.wd.indexOf(Math.max.apply(null,c.wd)), mi=c.moon.indexOf(Math.max.apply(null,c.moon)), em=empty.filter(function(e){ return km(e.lat,e.lon,c.lat,c.lon)<=0.5; })[0];
    return {lat:c.lat,lon:c.lon,name:nm,n:c.n,days:Object.keys(c.days).length,months:Object.keys(c.mon).map(Number).sort(function(a,b){ return a-b; }),wind:c.wd[wi]>0?DIRS[wi]:null,moon:c.moon[mi]>0?MOONN[mi]:null,tag:!!c.tag,empty:em||null}; })
    .sort(function(a,b){ return b.n-a.n; }); };
/* design-pass-2 (2/12/2026): «34,600, 32,900» με δεκαδικό κόμμα διαβαζόταν σαν τέσσερις αριθμοί → «34,600° Β · 32,900° Α» */
function llTxt(la,lo){ var n=function(v){ return B.num?B.num(Math.abs(v),3):Math.abs(v).toFixed(3); }; return n(la)+'° '+(la>=0?T('Β','N'):T('Ν','S'))+' · '+n(lo)+'° '+(lo>=0?T('Α','E'):T('Δ','W')); }
B.speciesSpots=function(name){ var list=B.speciesSpotsOf(name), body=h('div',{class:'bform spsp'});
  if(!list.length) body.append(h('p',{class:'sub',text:T('Δεν έχεις ακόμα ψάρια ή σημεία με ετικέτα για αυτό το είδος.','You have no catches or tagged spots for this species yet.')}));
  list.slice(0,12).forEach(function(s){ body.append(h('button',{type:'button',class:'opr',onclick:function(){ B.closeSheet&&B.closeSheet(); if(B.mapGo) B.mapGo(s.lat,s.lon,14,null,{lab:s.name||name}); }},B.icon?B.icon('pin'):null,
    h('span',{class:'opt'},h('b',{text:(s.name||llTxt(s.lat,s.lon))+(s.tag?T(' · ετικέτα',' · tagged'):'')}),
      h('small',{text:[s.n?s.n+T(' ψάρια σε ',' fish on ')+s.days+T(' μέρες',' days'):'',s.months.length?s.months.map(function(m){ return MON[m-1]; }).join(', '):'',s.wind?T('άνεμος ','wind ')+s.wind:'',s.moon||'',s.empty?'⚠ '+s.empty.trips+T(' άδειες έξοδοι εδώ',' empty trips here'):''].filter(Boolean).join(' · ')})))); });
  body.append(h('p',{class:'foot',text:T('Μόνο από τα δικά σου ψάρια και σημεία, στη συσκευή σου. Δεν τα βλέπουν φίλοι ούτε η κοινότητα.','Only from your own catches and spots, on your device. Friends and the community do not see them.')}));
  return B.sheet({title:T('Πού έπιασες: ','Where you caught: ')+name,body:body}); };
/* ετικέτες ειδών στη φόρμα σημείου (Χάρτης › σημείο) */
B.spotTagField=function(e){ var tags=((e&&e.sptags)||[]).slice(), box=h('div',{class:'chips sm sptags'});
  function draw(){ box.replaceChildren(); tags.forEach(function(t){ box.append(h('button',{type:'button',class:'chip sm','aria-pressed':'true',text:'✕ '+t,onclick:function(){ tags=tags.filter(function(x){ return x!==t; }); draw(); }})); });
    box.append(h('button',{type:'button',class:'chip sm',text:'+ '+T('είδος','species'),onclick:function(){ if(B.speciesPick) B.speciesPick(function(nm){ if(nm&&tags.indexOf(nm)<0&&tags.length<8){ tags.push(nm); draw(); } }); }})); }
  draw(); return {el:h('div',{class:'fld'},h('span',{text:T('Είδη εδώ (ετικέτες, προαιρετικό)','Species here (tags, optional)')}),box),apply:function(rec){ if(tags.length) rec.sptags=tags.slice(); else delete rec.sptags; },get:function(){ return tags.slice(); },add:function(t){ if(tags.indexOf(t)<0) tags.push(t); draw(); }}; };
/* ---------- 2c-4 άδειες έξοδοι (ιδιωτικά) ---------- */
B.emptySpots=function(){ var cl=[]; raw('trips').forEach(function(t){ if(t.fish0==='unlogged'||t.fish0==='log'||+t.count>0||!(t.track&&t.track.length>1)) return; var la=0,lo=0,n=0; t.track.forEach(function(p){ if(p&&typeof p[0]==='number'){ la+=p[0]; lo+=p[1]; n++; } }); if(!n) return; la/=n; lo/=n;
    var c=null; for(var i=0;i<cl.length;i++) if(km(cl[i].lat,cl[i].lon,la,lo)<=0.5){ c=cl[i]; break; } if(!c){ c={lat:la,lon:lo,trips:0}; cl.push(c); } c.trips++; });
  var bites=raw('bites').filter(function(b){ return !b.miss&&typeof b.lat==='number'; });
  return cl.filter(function(c){ return c.trips>=3&&!bites.some(function(b){ return km(b.lat,b.lon,c.lat,c.lon)<=0.5; }); }); };
/* ---------- §2 πιθανός βιότοπος ---------- */
var HK='alkyon-v4-hab';
function hcfg(){ return Object.assign({on:true,sp:[],dive:15,radius:20},ls.get(HK,{})||{}); }
function setH(p){ ls.set(HK,Object.assign(hcfg(),p)); if(B.seafloor&&B.seafloor.repaint) B.seafloor.repaint(); }
B.habCfg=hcfg; B.habSet=setH;
function isNightNow(){ try{ var p=B.lastPos?B.lastPos():null, W=window.AlkyonBiteWx; if(!p||!W) return false; var m=W.moonLight(Date.now(),p.lat,p.lon,null); return m.sun<=-6; }catch(e){ return false; } }
/* εύρος βάθους για ένα ή περισσότερα είδη: η τομή τους (ή η ένωση, αν δεν επικαλύπτονται)· τα καλαμάρια/σουπιές τη νύχτα ανεβαίνουν (ως την επιφάνεια) */
B.habRange=function(names,o){ o=o||{}; var R=B.seafloor&&B.seafloor._spRange, rs=[], why=[], night=o.night!=null?o.night:isNightNow();
  names.forEach(function(n){ var info=spInfo(n), r=R?R({n:n,en:info.en,d:info.d}):(info.d?{a:info.d[0],b:info.d[1],mine:0}:null); if(!r) return; var a=r.a, b=r.b;
    if(night&&info.grp==='ceph'){ a=0; why.push(n+': '+T('τη νύχτα ανεβαίνουν, όλη η στήλη ως τα ','at night they rise: the whole column down to ')+b+' m'); }
    rs.push({n:n,a:a,b:b,mine:r.mine}); });
  if(!rs.length) return null; var a=Math.max.apply(null,rs.map(function(x){ return x.a; })), b=Math.min.apply(null,rs.map(function(x){ return x.b; })), overlap=a<b;
  if(!overlap){ a=Math.min.apply(null,rs.map(function(x){ return x.a; })); b=Math.max.apply(null,rs.map(function(x){ return x.b; })); }
  return {a:a,b:b,each:rs,overlap:overlap||rs.length===1,why:why}; };
/* κανόνας περιορισμών όπως στα Καλύτερα σημεία (stage 4): 'ban' για τον τρόπο που ψαρεύεις */
function banAt(la,lo){ var N=window.AlkyonNav; if(!N||!N.hits||!N.data||!N.data()) return null; var sp=(B.prof?B.prof():'boat')==='spear', hs=[]; try{ hs=N.hits(la,lo,true); /* cyzones: όπως τα Καλύτερα σημεία, και τα κρυμμένα της Κύπρου */ }catch(e){ return null; }
  return hs.some(function(f){ var r=sp?f.sp:(f.hl===1||f.rf===1)?1:null; return r===1; }); }
function homeOf(){ try{ var s=B.smart&&B.smart.state&&B.smart.state(); if(s&&s.home) return {lat:+s.home.lat,lon:+s.home.lon,name:s.home.name||''}; }catch(e){} var p=B.lastPos?B.lastPos():null; return p?{lat:p.lat,lon:p.lon,me:1}:null; }
/* διορθώσεις βυθομέτρου (alkyon-dcorr: βυθόμετρο − χάρτης), ίδιος τύπος με το troll.js (corrAt): σβήνει μακριά από τις μετρήσεις */
function dcorrAt(lat,lon){ var a=ls.get('alkyon-dcorr',null); if(!Array.isArray(a)||!a.length) return 0; var sw=0, sv=0; for(var i=0;i<a.length;i++){ var d=km(lat,lon,a[i][0],a[i][1])*1000; if(d>2000) continue; var w=1/Math.pow(Math.max(d,60),2); sw+=w; sv+=w*a[i][2]; } if(!sw) return 0; return sv/sw*Math.min(1,sw*Math.pow(300,2)); }
B.habCorrAt=dcorrAt;
/* συνάρτηση που καλεί το seafloor.js για κάθε πλακίδιο: μάσκα (περιορισμοί, προφίλ), διόρθωση βάθους, κλίση */
B.spHabFn=function(){ var c=hcfg(), BR=B.seafloor&&B.seafloor.range?B.seafloor.range():null; if(!c.on||!BR||!BR.sp) return null; var prof=B.prof?B.prof():'boat', home=prof==='boat'?homeOf():null; if(home&&home.me) home=null; /* ακτίνα μόνο από λιμάνι που έχεις ορίσει */
  return {sig:[prof,c.dive,c.radius,home?home.lat.toFixed(3):'',window.AlkyonNav&&AlkyonNav.data&&AlkyonNav.data()?1:0].join('|'),prof:prof,maxD:prof==='spear'?+c.dive||15:null,
    ban:banAt,corr:(ls.get('alkyon-dcorr',null)||[]).length?dcorrAt:null,
    far:home?function(la,lo){ return km(la,lo,home.lat,home.lon)>(+c.radius||20); }:null,
    shore:prof==='shore'}; };
/* ---------- 2b-6 πόσα από τα ψάρια σου πέφτουν μέσα στη ζώνη ---------- */
B.habHits=function(name,range){ var info=spInfo(name), n=0, inn=0; raw('bites').forEach(function(b){ if(b.miss||!sameSp(b,info)||!(+b.depth>0)) return; var d=+b.depth; n++; if(d>=range.a&&d<=range.b) inn++; });
  return {n:n,in:inn,pct:n?Math.round(inn/n*100):null}; };
/* ---------- 2c-5 ανώμαλος βυθός από τα αρχεία του βυθομέτρου σου ---------- */
B.roughCells=function(s,w,n,e){ if(!B.sounder||!B.sounder.cellsIn) return Promise.resolve([]); return B.sounder.cellsIn(s,w,n,e).then(function(cells){ var out=[];
    cells.forEach(function(c){ var rough=(c.mx!=null&&c.mn!=null&&c.mx-c.mn>=2)||cells.some(function(o){ return o!==c&&Math.abs(o.lat-c.lat)<0.00025&&Math.abs(o.lon-c.lon)<0.0003&&Math.abs(o.d-c.d)>=3; }); if(rough) out.push(c); });
    return out; }).catch(function(){ return []; }); };
/* ---------- 2b-1 «Ψαρεύεται σήμερα»: όλες οι συνθήκες στο παράθυρο της εξόδου, σε σύγκριση με τα δικά σου όρια ---------- */
function J(u){ return fetch(u).then(function(r){ if(!r.ok) throw new Error('HTTP '+r.status); return r.json(); }); }
function hourly(lat,lon){ var q='latitude='+(+lat).toFixed(3)+'&longitude='+(+lon).toFixed(3)+'&timezone=auto&forecast_days=2&wind_speed_unit=kn';
  return Promise.all([J('https://api.open-meteo.com/v1/forecast?'+q+'&hourly=wind_speed_10m,wind_gusts_10m,wind_direction_10m,weather_code,visibility,precipitation'),
    J('https://marine-api.open-meteo.com/v1/marine?'+q+'&hourly=wave_height,wind_wave_height,swell_wave_height,swell_wave_period,wave_period,ocean_current_velocity').catch(function(){ return null; })])
    .then(function(r){ var a=r[0].hourly||{}, m=(r[1]&&r[1].hourly)||{}, off=(r[0].utc_offset_seconds||0)*1000, mi={}; (m.time||[]).forEach(function(t,i){ mi[t]=i; });
      return (a.time||[]).map(function(t,i){ var j=mi[t], g=function(k){ return j!=null&&m[k]?m[k][j]:null; }; return {ms:Date.parse(t+'Z')-off,t:t,wind:a.wind_speed_10m[i],gust:a.wind_gusts_10m?a.wind_gusts_10m[i]:null,dir:a.wind_direction_10m?a.wind_direction_10m[i]:null,code:a.weather_code?a.weather_code[i]:null,vis:a.visibility?a.visibility[i]:null,mm:a.precipitation?a.precipitation[i]:null,
        wave:g('wave_height'),ww:g('wind_wave_height'),sw:g('swell_wave_height'),swp:g('swell_wave_period'),per:g('wave_period'),cur:g('ocean_current_velocity')}; }); }); }
function adiff(a,b){ var d=Math.abs(((a-b)%360+360)%360); return d>180?360-d:d; }
/* επιστρέφει {rows:[{k,ok,t}], over:n}: κάθε γραμμή με τον λόγο της. Ποτέ αυτόματος κόφτης: μόνο «πάνω/κάτω από τα όριά σου». */
B.fishableToday=function(lat,lon,o){ o=o||{}; var L=B.limits?B.limits():{wind:15,wave:1,gust:25}, h0=o.h0!=null?o.h0:new Date().getHours(), h1=o.h1!=null?o.h1:h0+4, prof=B.prof?B.prof():'boat', home=prof==='boat'?homeOf():null;
  var mid=home&&!home.me&&km(home.lat,home.lon,lat,lon)>2?{lat:(home.lat+lat)/2,lon:(home.lon+lon)/2}:null;
  return Promise.all([hourly(lat,lon),mid?hourly(mid.lat,mid.lon).catch(function(){ return null; }):Promise.resolve(null)]).then(function(r){ var d0=new Date(); d0.setHours(0,0,0,0);
    var inWin=function(x){ var hh=(x.ms-d0.getTime())/3600000; return hh>=h0&&hh<=h1; }, W=r[0].filter(inWin), rows=[], over=0; if(!W.length) return {rows:[{k:'na',ok:null,t:T('Δεν υπάρχει πρόγνωση για αυτές τις ώρες.','No forecast for these hours.')}],over:0};
    var mx=function(k){ var v=W.map(function(x){ return x[k]; }).filter(function(v){ return v!=null; }); return v.length?Math.max.apply(null,v):null; }, hm=function(x){ return B.pad(new Date(x.ms).getHours())+':00'; };
    var U=window.AlkyonUnits, wtxt=function(v){ return U&&U.wind?U.wind(v):Math.round(v)+' kn'; };
    function add(k,ok,t){ if(ok===false) over++; rows.push({k:k,ok:ok,t:t}); }
    var wm=mx('wind'), gm=mx('gust'), wx=W.filter(function(x){ return x.wind===wm; })[0];
    add('wind',wm<=L.wind,T('Άνεμος έως ','Wind up to ')+wtxt(wm)+(wx?T(' στις ',' at ')+hm(wx):'')+(wm>L.wind?T(' · πάνω από το όριό σου (',' · above your limit (')+wtxt(L.wind)+')':''));
    if(gm!=null) add('gust',gm<=(L.gust||99),T('Ριπές έως ','Gusts up to ')+wtxt(gm)+(L.gust&&gm>L.gust?T(' · πάνω από το όριό σου',' · above your limit'):''));
    var d1=W[0].dir, d2=W[W.length-1].dir; if(d1!=null&&d2!=null&&adiff(d1,d2)>=60) add('dir',null,T('Ο άνεμος γυρίζει από ','The wind turns from ')+DIRS[Math.round(d1/45)%8]+T(' σε ',' to ')+DIRS[Math.round(d2/45)%8]+T(' μέσα στο παράθυρο: ένα προφυλαγμένο σημείο μπορεί να εκτεθεί.',' during the window: a sheltered spot may become exposed.'));
    var vm=mx('wave'), sm=mx('sw'), smx=W.filter(function(x){ return x.sw===sm; })[0], wwm=mx('ww');
    if(vm!=null) add('wave',vm<=L.wave,T('Κύμα έως ','Waves up to ')+n1(vm)+' m'+(vm>L.wave?T(' · πάνω από το όριό σου (',' · above your limit (')+n1(L.wave)+' m)':''));
    if(sm!=null) add('swell',sm<=L.wave,T('Swell (μακρινό κύμα) έως ','Swell up to ')+n1(sm)+' m'+(smx&&smx.swp?T(', περίοδος ',', period ')+Math.round(smx.swp)+' s':'')+(wwm!=null?T(' · κύμα ανέμου ',' · wind waves ')+n1(wwm)+' m':'')+(smx&&smx.swp&&smx.swp<6&&sm>=0.5?T(' · κοντό και απότομο',' · short and steep'):''));
    var mis=B.limMiss?B.limMiss(W,prof==='lake'):null; if(mis) add('miss',null,B.limMissTxt(mis)); /* m-miss-verdict */
    var nr=!mis&&!over&&B.limNear?B.limNear(W,function(){ return L; },prof==='lake'):null; if(nr) add('near',null,B.limNearTxt(nr)); /* m-near-lim */
    var cm=mx('cur'); if(cm!=null){ var ck=cm/1.852; add('cur',null,T('Ρεύμα έως ','Current up to ')+n1(ck)+' kn'+(ck>=0.8?T(' · δυνατό: δύσκολο για βυθό και ψαροντούφεκο',' · strong: hard for bottom fishing and spearfishing'):'')); }
    var storm=W.filter(function(x){ return x.code>=95; })[0]; add('storm',storm?false:true,storm?T('Καταιγίδα στην πρόγνωση στις ','Thunderstorm forecast at ')+hm(storm):T('Χωρίς καταιγίδα στην πρόγνωση','No thunderstorm in the forecast'));
    var vis=W.map(function(x){ return x.vis; }).filter(function(v){ return v!=null; }); if(vis.length&&Math.min.apply(null,vis)<2000) add('vis',null,T('Χαμηλή ορατότητα (ομίχλη/βροχή)','Low visibility (fog/rain)'));
    try{ var ss=window.PF&&PF.sunMoon?PF.sunMoon(d0.getFullYear()+'-'+B.pad(d0.getMonth()+1)+'-'+B.pad(d0.getDate()),+lat,+lon,-d0.getTimezoneOffset()):null; if(ss&&h1*60>ss.set) add('day',null,T('Νυχτώνει στις ','Dark at ')+B.pad(Math.floor(ss.set/60))+':'+B.pad(Math.round(ss.set%60))+T(' (πληροφορία· ψαρεύεται και τη νύχτα)',' (information; night fishing is fine)')); }catch(e){}
    if(r[1]&&r[1].length){ var back=r[1].filter(function(x){ var hh=(x.ms-d0.getTime())/3600000; return Math.abs(hh-h1)<=0.5; })[0]; if(back){ var okB=(back.wind<=L.wind)&&(back.wave==null||back.wave<=L.wave); add('route',okB,T('Επιστροφή (μέση της διαδρομής, ','Way back (route midpoint, ')+hm(back)+'): '+wtxt(back.wind)+(back.wave!=null?', '+n1(back.wave)+' m':'')+(okB?'':T(' · πάνω από τα όριά σου',' · above your limits'))); } }
    if(prof==='spear'&&B.clarityEst){ var cv=B.clarityEst(lat,lon,new Date().toISOString().slice(0,10),B.pad(h0)+':00'); if(cv) add('clar',null,T('Ορατότητα νερού ~','Water visibility ~')+cv+' m'+T(' (εκτίμηση)',' (estimate)')); }
    if(prof==='shore'&&vm!=null&&vm>=0.8) add('turb',null,T('Κύμα στην ακτή: πιθανή θολούρα','Waves at the shore: likely murky water'));
    return {rows:rows,over:over,miss:mis,near:nr,h0:h0,h1:h1}; }); };
/* ---------- §2 φύλλο «Γιατί αυτή η ζώνη» ---------- */
function sstHere(){ try{ var c=ls.get('alkyon-fc7',null), fc=c&&c.fc, now=Date.now(), best=null, bd=1e15; ((fc&&fc.days)||[]).forEach(function(d){ (d.hours||[]).forEach(function(x){ var t=Date.parse(x.t+'Z')-((fc.tz||0)*60000), v=+x.sst; if(x.sst!=null&&isFinite(v)&&Math.abs(t-now)<bd){ bd=Math.abs(t-now); best=v; } }); }); return bd<=12*3600000?best:null; }catch(e){ return null; } }
B.habWhy=function(names,o){ o=o||{}; var R=B.habRange(names,o); if(!R) return null; var rows=[], c=hcfg(), prof=B.prof?B.prof():'boat', mo=(o.month!=null?o.month:new Date().getMonth()), sst=o.sst!==undefined?o.sst:sstHere();
  rows.push(T('Βάθος ','Depth ')+R.a+'–'+R.b+' m'+(R.each.some(function(x){ return x.mine; })?T(' (από τα δικά σου ψάρια)',' (from your own catches)'):T(' (οδηγός / γενική γνώση)',' (guide / general knowledge)'))+((ls.get('alkyon-dcorr',null)||[]).length?T(' · με τις διορθώσεις του βυθομέτρου σου',' · with your sounder corrections'):''));
  if(!R.overlap) rows.push(T('Τα είδη δεν έχουν κοινό βάθος: δείχνει την ένωση.','The species share no depth: showing the union.')); else if(R.each.length>1) rows.push(T('Κοινό βάθος για ','Shared depth for ')+R.each.map(function(x){ return x.n; }).join(' + '));
  R.why.forEach(function(w){ rows.push(w); });
  rows.push(T('Πιο έντονο: κλίση/ξέρες από τη βαθυμετρία (EMODnet ~115 m).','Stronger colour: slopes/drop-offs from the bathymetry (EMODnet ~115 m).'));
  names.forEach(function(n){ var info=spInfo(n); if(info.sst&&sst!=null) rows.push(n+': '+T('νερό ','water ')+n1(sst)+' °C, '+(sst>=info.sst[0]&&sst<=info.sst[1]?T('μέσα στο εύρος του (',''+'within its range ('):T('έξω από το εύρος του (','outside its range ('))+info.sst[0]+'–'+info.sst[1]+' °C)');
    if(info.m) rows.push(n+': '+(info.m[mo]>=2?T('μέσα στην εποχή του','in season'):info.m[mo]===1?T('αρχή/τέλος εποχής','start/end of season'):T('εκτός εποχής','out of season'))+' ('+MON[mo]+')');
    if(info.grp==='pelagic'){ var bs=B.bestSpots&&B.bestSpots._lastData?B.bestSpots._lastData():null, ch=bs&&bs.pts?bs.pts.filter(function(p){ return p.chl>0; }):[]; rows.push(ch.length?n+': '+T('χλωροφύλλη (τροφή) από τα Καλύτερα σημεία: ','chlorophyll (food) from Best spots: ')+ch.length+T(' σημεία με τιμή, έως ',' points with a value, up to ')+B.num(Math.max.apply(null,ch.map(function(p){ return p.chl; })),2)+' mg/m³':n+': '+T('χλωροφύλλη: άνοιξε τα «Καλύτερα σημεία» για να φανεί (πελαγικό)','chlorophyll: open «Best spots» to see it (pelagic)')); }
    var hh=B.habHits(n,R); rows.push(n+': '+(hh.n?hh.in+T(' από τα ',' of your ')+hh.n+T(' ψάρια σου με βάθος ήταν μέσα στη ζώνη (',' catches with depth were inside the zone (')+hh.pct+'%)'+(hh.n<5?T(' · λίγα δεδομένα',' · little data'):''):T('δεν έχεις ψάρια με βάθος για έλεγχο','no catches with depth to check'))); });
  rows.push(window.AlkyonNav&&AlkyonNav.data&&AlkyonNav.data()?T('Οι περιοχές όπου απαγορεύεται το ψάρεμά σου δεν βάφονται.','Areas where your fishing is prohibited are not painted.'):T('Οι περιορισμοί δεν ελέγχθηκαν (άνοιξε μία φορά τους Περιορισμούς στον χάρτη).','Restrictions were not checked (open Restrictions on the map once).'));
  rows.push(prof==='spear'?T('Ψαροντούφεκο: μόνο ως ','Spearfishing: only down to ')+(+c.dive||15)+T(' m (το βάθος κατάδυσής σου).',' m (your dive depth).'):prof==='shore'?T('Στεριά: μόνο κοντά στην ακτή (απόσταση ρίψης)· εκεί η βαθυμετρία έχει χαμηλή λεπτομέρεια.','Shore: only near the coast (casting distance); there the bathymetry has low detail.'):T('Βάρκα: έως ','Boat: up to ')+(+c.radius||20)+T(' km από το λιμάνι σου.',' km from your harbour.'));
  rows.push(T('Κοντά στην ακτή: χαμηλή λεπτομέρεια εδώ (ένα κελί ~115 m δεν δείχνει μικρές ξέρες).','Near the coast: low detail here (a ~115 m cell does not show small ledges).'));
  return {range:R,rows:rows}; };
B.habSheet=function(){ var c=hcfg(), BR=B.seafloor&&B.seafloor.range?B.seafloor.range():{}, names=(c.sp&&c.sp.length?c.sp:(BR.sp?[BR.sp]:[])).slice(0,3), body=h('div',{class:'bform habsh'});
  if(!names.length){ body.append(h('p',{class:'sub',text:T('Διάλεξε πρώτα ψάρι στη Ζώνη βάθους.','Pick a fish in the Depth band first.')})); return B.sheet({title:T('Πιθανός βιότοπος','Likely habitat'),body:body}); }
  var W=B.habWhy(names), info=spInfo(names[0]);
  body.append(h('p',{class:'sub',text:T('Πιθανός βιότοπος για ','Likely habitat for ')+names.join(' + ')+T('. Δεν σημαίνει «ψάρια εδώ».','. It does not mean “fish here”.')}),h('ul',{class:'hlist'},W.rows.map(function(r){ return h('li',{text:r}); })));
  /* πολλά είδη μαζί (έως 3) */
  var chips=h('div',{class:'chips sm'}); names.forEach(function(n,i){ chips.append(h('button',{type:'button',class:'chip sm','aria-pressed':'true',text:(i?'✕ ':'')+n,onclick:function(){ if(!i) return; var nx=names.filter(function(x){ return x!==n; }); setH({sp:nx}); sh.close(); B.habSheet(); }})); });
  if(names.length<3) chips.append(h('button',{type:'button',class:'chip sm',text:'+ '+T('κι άλλο είδος','another species'),onclick:function(){ if(B.speciesPick) B.speciesPick(function(nm){ if(!nm) return; var nx=names.concat([nm]).slice(0,3); setH({sp:nx}); var R=B.habRange(nx); if(R&&B.seafloor) B.seafloor.setRange(R.a,R.b,nx.join(' + ')); sh.close(); B.habSheet(); }); }}));
  body.append(h('small',{class:'lsl',text:T('Είδη μαζί (επικάλυψη)','Species together (overlap)')}),chips);
  /* ρυθμίσεις ανά προφίλ */
  var prof=B.prof?B.prof():'boat';
  if(prof==='spear'){ var dv=h('input',{type:'number',min:'3',max:'60',step:'1',value:String(c.dive)}); dv.addEventListener('change',function(){ setH({dive:+dv.value||15}); }); body.append(h('label',{class:'fld'},h('span',{text:T('Βάθος κατάδυσής σου (m)','Your dive depth (m)')}),dv)); }
  if(prof==='boat'){ var rd=h('input',{type:'number',min:'2',max:'100',step:'1',value:String(c.radius)}); rd.addEventListener('change',function(){ setH({radius:+rd.value||20}); }); body.append(h('label',{class:'fld'},h('span',{text:T('Ακτίνα από το λιμάνι σου (km)','Radius from your harbour (km)')}),rd)); }
  /* κανονισμοί με το είδος (2b-5) */
  var M=window.MIN_SIZES||{}, ms=info.l?(M[info.l]||M[info.l.split(' ')[0]+' spp.']):null; body.append(h('p',{class:'lsadv',text:'⚖ '+(ms?T('Ελάχιστο μέγεθος ','Minimum size ')+ms+' cm · ':'')+T('Έλεγξε πάντα τους επίσημους κανονισμούς (εποχές, όρια) στον Οδηγό › Νόμοι.','Always check the official regulations (seasons, limits) in Guide › Laws.')}));
  var fbox=h('div',{class:'habfish'}); body.append(h('div',{class:'acts'},
    h('button',{type:'button',class:'btn',text:T('Ψαρεύεται σήμερα εδώ;','Fishable here today?'),onclick:function(){ var m=window.AlkyonCore&&AlkyonCore.map&&AlkyonCore.map(), ce=m?((B.crossNow&&B.crossNow())||m.getCenter()):B.lastPos(); /* 1.14.115: στον σταυρό */ if(!ce) return; fbox.textContent=T('Φόρτωση…','Loading…'); var bw=ls.get('alkyon-v4-bswin',null);
      B.fishableToday(ce.lat,ce.lng!=null?ce.lng:ce.lon,bw&&bw.h0!=null?{h0:bw.h0,h1:bw.h1}:{}).then(function(r){ fbox.replaceChildren(h('small',{class:'lsl',text:T('Ψαρεύεται σήμερα (κέντρο χάρτη) · ','Fishable today (map centre) · ')+B.pad(r.h0||0)+':00–'+B.pad(r.h1||0)+':00'}),h('ul',{class:'hlist'},r.rows.map(function(x){ return h('li',{class:x.ok===false?'warn':'',text:(x.ok===false?'⚠ ':x.ok?'✓ ':'· ')+x.t}); })),h('p',{class:'sub',text:r.over?r.over+T(' πάνω από τα όριά σου. Η απόφαση είναι δική σου.',' above your limits. The decision is yours.'):r.miss?B.limMissTxt(r.miss,true)+'.':r.near?'! '+B.limNearTxt(r.near)+'.':T('Μέσα στα όριά σου.','Within your limits.')})); }).catch(function(){ fbox.textContent=T('Δεν φορτώθηκε η πρόγνωση.','The forecast did not load.'); }); }}),
    h('button',{type:'button',class:'btn',text:T('Πού το έπιασα εγώ','Where I caught it'),onclick:function(){ sh.close(); B.speciesSpots(names[0]); }})),fbox);
  var rc=h('p',{class:'sub'}); body.append(rc); var m=window.AlkyonCore&&AlkyonCore.map&&AlkyonCore.map(); if(m){ var bd=m.getBounds(); B.roughCells(bd.getSouth(),bd.getWest(),bd.getNorth(),bd.getEast()).then(function(rcs){ if(rcs.length) rc.textContent=T('Ανώμαλος βυθός από το βυθόμετρό σου: ','Rough bottom from your sounder: ')+rcs.length+T(' κελιά στην οθόνη (πιο ακριβές εδώ).',' cells on screen (more accurate here).'); }); }
  var em=B.emptySpots(); if(em.length) body.append(h('p',{class:'sub',text:'⚠ '+T('Άδειες έξοδοι: ','Empty trips: ')+em.map(function(e){ return e.trips+T(' έξοδοι, 0 ψάρια',' trips, 0 fish'); }).join(' · ')+T(' (μόνο για σένα)',' (only for you)')}));
  var on=h('input',{type:'checkbox',checked:c.on!==false}); on.addEventListener('change',function(){ setH({on:on.checked}); }); body.append(h('label',{class:'tg'},on,h('span',{text:T('Δείξε βιότοπο (όχι μόνο βάθος)','Show habitat (not only depth)')})));
  var sh=B.sheet({title:T('Πιθανός βιότοπος','Likely habitat'),body:body}); return sh; };
/* ---------- §3 Καλύτερα σημεία — για ποιο ψάρι (σημειώσεις, ίδια σειρά, ίδιος βαθμός) ---------- */
var BSK='alkyon-v4-bssp';
B.bsForWhich=function(){ var cur=ls.get(BSK,'')||'', c={}; raw('bites').forEach(function(b){ if(b.miss||!b.species) return; c[b.species]=(c[b.species]||0)+1; });
  var sps=Object.keys(c).sort(function(a,b){ return c[b]-c[a]; }).slice(0,5); if(cur&&sps.indexOf(cur)<0) sps.unshift(cur);
  var row=h('div',{class:'chips sm bsfor',role:'group','aria-label':T('Για ποιο ψάρι','For which fish')}); [''].concat(sps).forEach(function(s){ row.append(h('button',{type:'button',class:'chip sm','aria-pressed':String(cur===s),text:s||T('Όλα','All'),onclick:function(){ ls.set(BSK,s); B.closeSheet&&B.closeSheet(); setTimeout(function(){ if(B.bestSpots&&B.bestSpots._summary) B.bestSpots._summary(); },150); }})); });
  row.append(h('button',{type:'button',class:'chip sm',text:'🔍',onclick:function(){ if(B.speciesPick) B.speciesPick(function(nm){ if(nm){ ls.set(BSK,nm); B.closeSheet&&B.closeSheet(); setTimeout(function(){ if(B.bestSpots&&B.bestSpots._summary) B.bestSpots._summary(); },150); } }); }}));
  return h('div',null,h('p',{class:'bslab',text:T('Για ποιο ψάρι;','For which fish?')}),row); };
/* σημείωση για ένα σημείο: βάθος στη ζώνη του είδους, νερό, εποχή, δικά σου ψάρια κοντά, καλύτερες ώρες σήμερα από τον υπάρχοντα βαθμό */
B.bsSpNote=function(a){ var sp=ls.get(BSK,''); if(!sp||!a||!a.p) return null; var info=spInfo(sp), R=B.habRange([sp],{night:false}), parts=[], ok=0, n=0, mo=new Date().getMonth();
  var dep=a.bed&&a.bed.depth; if(R&&dep){ n++; var din=dep>=R.a&&dep<=R.b; if(din) ok++; parts.push((din?'✓ ':'✕ ')+T('βάθος ','depth ')+Math.round(dep)+' m ('+R.a+'–'+R.b+')'); }
  if(info.sst&&a.p.sst!=null){ n++; var sin=a.p.sst>=info.sst[0]&&a.p.sst<=info.sst[1]; if(sin) ok++; parts.push((sin?'✓ ':'✕ ')+T('νερό ','water ')+n1(a.p.sst)+' °C'); }
  if(info.m){ n++; if(info.m[mo]>=2) ok++; parts.push((info.m[mo]>=2?'✓ ':'· ')+(info.m[mo]>=2?T('εποχή','season'):T('εκτός/άκρη εποχής','off/edge of season'))); }
  var own=raw('bites').filter(function(b){ return !b.miss&&typeof b.lat==='number'&&sameSp(b,info)&&km(b.lat,b.lon,a.p.la,a.p.lo)<=1; }).length; if(own) parts.push('🐟 '+own+T(' δικά σου εδώ',' of yours here'));
  try{ var c=ls.get('alkyon-fc7',null), td=new Date().toISOString().slice(0,10), d=c&&c.fc&&(!B.damFcOk||B.damFcOk(c,1))&&(c.fc.days||[]).filter(function(x){ return x.date===td; })[0]; if(d&&d.win) parts.push(T('καλύτερα ','best ')+B.pad(d.win.s)+':00–'+B.pad(d.win.e+1)+':00'); }catch(e){}
  return {txt:sp+': '+parts.join(' · '),ok:ok,n:n,good:n>0&&ok===n}; };
B.speciesSpotsApi={spInfo:spInfo,habRange:B.habRange,emptySpots:B.emptySpots};
})();

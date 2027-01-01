/* Alkyon · m-wave-tell (Dinos 26/12/2026 15:54, Μ8.36 / Ε8.43): «Βγήκε σωστό το κύμα;» · αναφορές χρηστών, Βήμα 1, χωρίς SQL.
   Σειρά: εικόνα (B.seaAsk) → ύψος → «Να το στείλουμε στο Alkyon;» → και ΜΟΝΟ τότε η σύγκριση με την πρόγνωση, όποιο κι αν πάτησε.
   ⚠ Η ΑΠΟΣΤΟΛΗ ΕΙΝΑΙ ΚΛΕΙΣΤΗ (OPEN=false) ώσπου ο Dinos να πει «ναι» στο άνοιγμα: θέλει πρώτα το sql/2027-01-01-wave-reports.sql στην παραγωγή και το κείμενο στο privacy.html.
   m-wave-send (Dinos 1/1/2027 06:16, Μ8.41): δικός τους πίνακας wave_reports, διαγραφή με τον κωδικό μέσα από την εφαρμογή. Η διαγραφή δουλεύει ΠΑΝΤΑ, και με κλειστή αποστολή.
   Όσο είναι κλειστή δεν φαίνεται καν η ερώτηση αποστολής: μόνο εικόνα, ύψος, σύγκριση, όλα στο κινητό.
   Ποτέ στο μήνυμα: ακριβές σημείο, απόσταση από ακτή, ακτή / βάρκα, ψάρι, όνομα μέρους, βάθος, λογαριασμός, τύπος κινητού.
   Κάθε αναφορά φεύγει μόνο αν ταιριάζει σε ≥ 10 κελιά του 1 km (tools/wave_tell_kanon.mjs)· αλλιώς βγαίνουν πεδία ή δεν στέλνεται. */
(function(){
'use strict';
var B=window.AK; if(!B||!B.seaAsk) return;
var OPEN=false, T=B.T, h=B.h, ls=B.ls, HOUR=3600000, KMIN=10;
var URL_='https://sgfohmqwdwtkhtrebnix.supabase.co', KEY='sb_publishable_LGuwvrvLnAj1CF22Q6g9vg_4OImZYbA';
var LO=[0,0.5,1,1.5], HI=[0.5,1,1.5,Infinity], UNK=4;
function open(){ return OPEN&&!(B.flag&&!B.flag('wavesend')); }
function fmt(v){ var U=window.AlkyonUnits; return U&&U.wave?U.wave(v):B.num(v,1)+' m'; }
function ok(v){ return typeof v==='number'&&isFinite(v); }
function cls(v){ return v<0.5?0:v<=1?1:2; }
/* Μόνο μεγάλα λάθη: κάτω από το 70 % του κάτω ορίου = «low», πάνω από το 130 % του πάνω = «high». Η κάτω κατηγορία δεν βγαίνει ποτέ low, η πάνω ποτέ high. */
function judge(ht,v){ if(ht==null||ht===UNK||!ok(v)) return null; if(LO[ht]>0&&v<0.7*LO[ht]-1e-9) return 'low'; if(isFinite(HI[ht])&&v>1.3*HI[ht]+1e-9) return 'high'; return 'same'; }
function sec(d){ return ok(d)?Math.round((((d%360)+360)%360)/45)%8:null; }
function box(v){ return Math.floor(v*10+1e-6)/10; }
/* ανοιχτά: το πλακίδιο υπάρχει και ούτε το σημείο ούτε κανένα σημείο ως 3 km γύρω του είναι κελί ακτής. Χωρίς πλακίδιο δεν ξέρουμε → false */
function far(lat,lon){ var S=window.AlkyonSeaCore; if(!S||!S.tileAt||!S.tileAt(lat,lon)||S.cellAt(lat,lon)) return false; var kx=111.2*Math.cos(lat*Math.PI/180);
  for(var r=1;r<=3;r++) for(var a=0;a<8;a++){ var y=lat+r*Math.cos(a*Math.PI/4)/111.2, x=lon+r*Math.sin(a*Math.PI/4)/kx; if(!S.tileAt(y,x)||S.cellAt(y,x)) return false; } return true; }
/* Η πρόγνωση που κρίνεται: κρατημένη ΠΡΙΝ από την ώρα που ρωτάμε (για «τώρα»: πριν από την πρώτη απάντηση), ίδια θέση και ώρα. → {here,…} ή null */
function held(c){ var w=B.waveHeld?B.waveHeld(c.lat,c.lon,c.ms,c.now?c.t0:c.ms):null; if(!w) return null;
  if(c.shore||w.breaking) w.here=null; /* κύμα που έσκαγε στην ακτή: χωρίς κρίση και χωρίς αποστολή */
  else if(w.src==='coast') w.here=w.spot; else if(!w.nolocal&&far(c.lat,c.lon)) w.here=w.open; else w.here=null; return w; }
/* πόσα κελιά της ίδιας περιοχής 0,1° θα έστελναν ΑΚΡΙΒΩΣ το ίδιο. Μετρούν μόνο όσα βρίσκονται στο ίδιο κελί του μοντέλου κύματος (αλλού το «ανοιχτά» θα ήταν άλλο) → {lv,n}
   lv 0 = «εδώ» και κρίση · 1 = μόνο κρίση · 2 = κανένα από τα δύο · null = δεν στέλνεται */
function anon(c,w,ht){ var S=window.AlkyonSeaCore, a=box(c.lat), b=box(c.lon), L=[], me=-1; if(!S||!S.tileAt) return null;
  for(var y=0;y<10;y++) for(var x=0;x<10;x++){ var la=a+(y+0.5)/100, lo=b+(x+0.5)/100, mine=Math.floor((c.lat-a)*100+1e-6)===y&&Math.floor((c.lon-b)*100+1e-6)===x;
    if(!mine&&w.mll&&(Math.abs(la-w.mll[0])>0.042||Math.abs(lo-w.mll[1])>0.042)) continue;
    var cl=S.cellAt(la,lo), v=null; if(cl&&w.inp){ var s=S.spot(cl,w.inp); if(s.breaking) continue; v=Math.round(s.spot*100)/100; } else if(!cl&&far(la,lo)) v=w.open; else continue; if(mine) me=L.length; L.push(v); }
  if(me<0) return null; L[me]=w.here;
  function k0(v){ return cls(v)+'|'+judge(ht,v); } function k1(v){ return String(judge(ht,v)); } function cnt(f){ var o={}; L.forEach(function(v){ var k=f(v); o[k]=(o[k]||0)+1; }); return o; }
  var c0=cnt(k0), c1=cnt(k1), lv=function(v){ return c0[k0(v)]>=KMIN?0:c1[k1(v)]>=KMIN?1:2; }, key=function(v){ var q=lv(v); return q+'|'+(q===0?k0(v):q===1?k1(v):''); }, mk=key(L[me]), n=L.filter(function(v){ return key(v)===mk; }).length;
  return n>=KMIN?{lv:lv(L[me]),n:n}:null; }
function hourIso(ms){ return new Date(ms).toISOString().slice(0,13); }
/* αν άνοιξε Πρόγνωση ή Χάρτη την ίδια μέρα (στο κινητό μόνο η τελευταία μέρα) */
function dkey(ms){ var d=new Date(ms); return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate(); }
function mark(){ if(/^#(forecast|map)/.test(location.hash)) try{ if(ls.get('alkyon-wt-seen','')!==dkey(Date.now())) ls.set('alkyon-wt-seen',dkey(Date.now())); }catch(e){} }
window.addEventListener('hashchange',mark); mark();
/* τυχαίος κωδικός 80 bit, 16 χαρακτήρες (Crockford, χωρίς I L O U)· μία αναφορά ανά έξοδο· χωρίς έξοδο (Χάρτης) μία ανά μέρα. Ο server κρατά μόνο το SHA-256 του. */
var A32='0123456789ABCDEFGHJKMNPQRSTVWXYZ', SENT='alkyon-wt-sent';
function rnd(){ var u=new Uint8Array(16), s=''; crypto.getRandomValues(u); for(var i=0;i<16;i++) s+=(i&&i%4===0?'-':'')+A32[u[i]&31]; return s; }
/* ένας κωδικός ανά λογαριασμό ΚΑΙ έξοδο / ημέρα, όλοι μαζί {κλειδί:{id,sent}} (οι 40 τελευταίοι): Α → Β → Α στο ίδιο κινητό βρίσκει ξανά τον δικό του (ChatGPT P0, P1) */
function ids(){ var o=ls.get('alkyon-wt-id',null); return o&&typeof o==='object'&&!Array.isArray(o)&&!o.id?o:{}; }
function setId(k,v){ var o=ids(), K; delete o[k]; if(v) o[k]=v; K=Object.keys(o); while(K.length>40) delete o[K.shift()]; ls.set('alkyon-wt-id',o); }
function keyOf(id){ var o=ids(); return Object.keys(o).filter(function(k){ return o[k]&&o[k].id===id; })[0]; }
function code(c){ var k=uid()+'|'+(c.trip||'d'+dkey(Date.now())), o=ids()[k]; if(!o){ o={id:rnd(),sent:false}; setId(k,o); } return o; }
/* Κατάλογος όσων στάλθηκαν, μόνο σε αυτό το κινητό (ΟΧΙ στα αντίγραφα ασφαλείας: θα έδενε την αναφορά με τον λογαριασμό). {id,t,at,pic,ht,st,u}· st: try = ίσως έφτασε, ok, fail = δεν διαγράφηκε.
   u = ποιος λογαριασμός ήταν συνδεδεμένος ('' = κανένας), μόνο για να μη βλέπει ο ένας του άλλου σε κοινό κινητό. Ποτέ προς τον server. */
function uid(){ var s=ls.get('alkyon-sess',null); return s&&s.uid?String(s.uid):''; }
function all(){ var a=ls.get(SENT,[]); return Array.isArray(a)?a.filter(function(x){ return x&&x.id&&Date.now()-x.t<730*86400000; }):[]; }
function keep(a){ var j=JSON.stringify(a); ls.set(SENT,a); return JSON.stringify(ls.get(SENT,null))===j; } /* γεμάτο κινητό: το ίδιο πλήθος δεν αρκεί, συγκρίνεται το περιεχόμενο */
function note(id,x){ var a=all(), o=null; a.forEach(function(r){ if(r.id===id) o=r; }); if(!o){ o={id:id,t:Date.now(),u:uid()}; a.push(o); } Object.assign(o,x); return keep(a); }
function forget(id){ keep(all().filter(function(r){ return r.id!==id; })); var k=keyOf(id); if(k!=null) setId(k,null); /* νέα αποστολή = νέος κωδικός */ }
function mine(){ var u=uid(); return all().filter(function(r){ return (r.u||'')===u; }).sort(function(a,b){ return b.t-a.t; }); }
function build(c,w,ht){ if(!w||!ok(w.here)||ht==null||ht===UNK) return null; var an=anon(c,w,ht); if(!an) return null; var i=w.inp||{}, f=B.waveFactor?B.waveFactor(c.lat,c.lon):1;
  var m={v:1,id:code(c).id,pic:c.pic,ht:ht,at:hourIso(c.ms),ans:hourIso(c.t0),area:[box(c.lat),box(c.lon)],open:Math.round(w.open*10)/10,sw:ok(i.swH)?Math.round(i.swH*10)/10:null,per:ok(i.per)?Math.round(i.per):null,wind:ok(i.windKn)?Math.round(i.windKn):null,
    dir:[sec(i.wvDir),sec(i.swDir),sec(i.windDir)],age:Math.max(0,Math.round((c.ms-w.rt)/HOUR)),seen:ls.get('alkyon-wt-seen','')===dkey(c.ms)?1:0,from:c.from,fac:Math.round(f*10)/10,ver:window.ALKYON_VERSION||'',alg:w.alg||''};
  if(an.lv===0) m.here=cls(w.here); if(an.lv<=1) m.res=judge(ht,w.here); return m; }
/* χωρίς token (ποτέ λογαριασμός), χωρίς τύπο κινητού. Ο κωδικός πάει στο σώμα, ποτέ στη διεύθυνση. → {ok,why}· απόρριψη = δεν ξέρουμε αν έφτασε */
function rpc(fn,b){ var ac='AbortController' in window?new AbortController():null, tm=setTimeout(function(){ if(ac) ac.abort(); },15000);
  return fetch(URL_+'/rest/v1/rpc/'+fn,{method:'POST',signal:ac?ac.signal:undefined,credentials:'omit',referrerPolicy:'no-referrer',headers:{apikey:KEY,'Content-Type':'application/json'},body:JSON.stringify(b)}).then(function(r){ if(!r.ok) throw new Error('HTTP '+r.status); return r.json(); }).then(function(j){ clearTimeout(tm); if(!j||typeof j.ok!=='boolean') throw new Error('answer'); return j; },function(e){ clearTimeout(tm); throw e; }); }
function send(m){ if(!open()) return Promise.reject(new Error('closed'));
  /* κόπηκε το σήμα στην πρώτη αποστολή και μετά άλλαξε απάντηση: πρώτα διαγραφή της παλιάς, μετά νέος κωδικός. Αλλιώς ο server θα κρατούσε την πρώτη και το κινητό θα έδειχνε τη δεύτερη */
  var old=all().filter(function(r){ return r.id===m.id&&(r.pic!==m.pic||r.ht!==m.ht||r.at!==m.at); })[0], k=keyOf(m.id);
  if(old) return del(m.id).then(function(){ m.id=rnd(); if(k!=null) setId(k,{id:m.id,sent:false}); return put(m); }); return put(m); }
function put(m){ var had=all().some(function(r){ return r.id===m.id; });
  if(!note(m.id,{at:m.at,pic:m.pic,ht:m.ht,st:'try'})) return Promise.reject(new Error('store')); /* πρώτα ο κωδικός στο κινητό: αν κοπεί το σήμα αφού έφτασε, να μπορεί να διαγραφεί. Χωρίς χώρο στο κινητό δεν στέλνεται */
  return rpc('wave_report_add',{p:m}).then(function(j){ if(j.ok){ note(m.id,{st:'ok'}); return true; } if(!had||j.why==='gone') forget(m.id); /* αν είχε ξαναδοκιμάσει, η πρώτη μπορεί να έφτασε: ο κωδικός μένει */ throw new Error('no:'+j.why); }); }
function del(id){ return rpc('wave_report_delete',{p_code:id}).then(function(j){ if(!j.ok) throw new Error('no:'+j.why); forget(id); return true; }).catch(function(e){ if(all().some(function(r){ return r.id===id; })) note(id,{st:'fail'}); throw e; }); }
/* σκίτσο: άνθρωπος και στάθμη (γόνατο, μέση, ώμοι, πάνω από τους ώμους) */
function sketch(i){ var NS='http://www.w3.org/2000/svg', s=document.createElementNS(NS,'svg'), y=[33,25,16,9][i]; s.setAttribute('viewBox','0 0 48 44'); s.setAttribute('aria-hidden','true'); s.setAttribute('class','wtsk');
  function p(d,c){ var e=document.createElementNS(NS,'path'); e.setAttribute('d',d); e.setAttribute('class',c); s.append(e); }
  p('M24 4a4 4 0 1 1 0 8a4 4 0 1 1 0-8M24 12V28M24 16L17 23M24 16L31 23M24 28L19 42M24 28L29 42','wtm'); p('M1 '+(y+3)+'Q7 '+(y-3)+' 13 '+(y+3)+'T25 '+(y+3)+'T37 '+(y+3)+'T49 '+(y+3)+'V44H1Z','wtw'); return s; }
function hLab(i){ return i===3?[T('πάνω από ','over ')+fmt(1.5),T('πάνω από τους ώμους','above the shoulders')]:i===0?[T('κάτω από ','under ')+fmt(0.5),T('ως το γόνατο','up to the knee')]:[fmt(LO[i]).replace(/\s*[^\d.,]+$/,'')+'–'+fmt(HI[i]),i===1?T('ως τη μέση','up to the waist'):T('ως τους ώμους','up to the shoulders')]; }
var C8=[['Β','N'],['ΒΑ','NE'],['Α','E'],['ΝΑ','SE'],['Ν','S'],['ΝΔ','SW'],['Δ','W'],['ΒΔ','NW']], HERE=function(i){ return i===0?T('κάτω από ','under ')+fmt(0.5):i===1?fmt(0.5).replace(/\s*[^\d.,]+$/,'')+'–'+fmt(1):T('πάνω από ','over ')+fmt(1); };
function rows(m){ var d=function(i){ return m.dir[i]==null?'':' '+T('από ','from ')+T(C8[m.dir[i]][0],C8[m.dir[i]][1]); }, cat=B.seaAsk.cats[m.pic];
  return [[T('Τι είδες','What you saw'),T(cat.el,cat.en)+' · '+hLab(m.ht)[0]],[T('Ώρα','Time'),m.at.replace('T',' ')+':00 UTC'],[T('Πότε απάντησες','When you answered'),m.ans.replace('T',' ')+':00 UTC'],[T('Περιοχή, περίπου 10 km','Area, about 10 km'),m.area.map(function(v){ return v.toFixed(1); }).join(' / ')],
    m.here!=null?[T('Κύμα εκεί, από εμάς','Waves there, from us'),HERE(m.here)]:null,[T('Κύμα ανοιχτά','Open-sea waves'),fmt(m.open)+(m.per?' · '+m.per+' s':'')+d(0)],m.sw!=null?[T('Φουσκοθαλασσιά','Swell'),fmt(m.sw)+d(1)]:null,m.wind!=null?[T('Άνεμος','Wind'),m.wind+' kn'+d(2)]:null,
    m.res?[T('Σύγκριση','Comparison'),{low:T('βγήκαμε χαμηλά','we were too low'),high:T('βγήκαμε ψηλά','we were too high'),same:T('όχι μεγάλη διαφορά (ως 30 %)','no big difference (within 30%)')}[m.res]]:null,[T('Πόσο παλιά ήταν η πρόγνωση','Forecast age'),m.age+' h'],[T('Είχες ανοίξει Πρόγνωση ή Χάρτη εκείνη τη μέρα','You had opened Forecast or Map that day'),m.seen?T('ναι','yes'):T('όχι','no')],
    [T('Διόρθωση από παλιότερες απαντήσεις σου','Correction from your earlier answers'),'×'+B.num(m.fac,1)],[T('Πού ρωτήθηκες','Where you were asked'),{trip:T('τέλος εξόδου','end of trip'),fish:T('μετά από ψάρι','after a catch'),map:T('Χάρτης','Map')}[m.from]],[T('Έκδοση εφαρμογής, υπολογισμού','App, calculation version'),m.ver+' · '+m.alg],[T('Τυχαίος κωδικός','Random code'),m.id]].filter(Boolean); }
/* c = {lat,lon,ms,trip,from:'trip'|'fish'|'map',shore,now,pic?,obT?} · el = πού ζωγραφίζει · end() όταν τελειώσει */
function flow(el,c,end,title){ c=Object.assign({},c); if(c.t0==null) c.t0=Date.now(); var w=null, ht=null, w0;
  if(c.now&&B.waveDay&&navigator.onLine!==false) B.waveDay(c.lat,c.lon).catch(function(){}); /* να υπάρχει πρόγνωση πριν απαντήσει· ποτέ αριθμός στην οθόνη */
  function put(t,k){ el.replaceChildren.apply(el,k.filter(Boolean)); if(title) title(t); var f=el.querySelector('[data-f]'); if(f) try{ f.focus({preventScroll:true}); }catch(e){} }
  function pic(){ put(c.from==='map'?T('Πώς είναι το κύμα εδώ;','How are the waves here?'):T('Πώς ήταν η θάλασσα εκεί που ψάρευες;','How was the sea where you fished?'),[h('p',{class:'sub',text:c.sub||T('Πες τι είδες.','Tell us what you saw.')}),B.seaAsk.row(function(i){ if(i==null) return; c.t0=Date.now(); c.pic=i; try{ w0=held(c); }catch(e){ w0=null; } /* η πρόγνωση όπως ήταν τη στιγμή της πρώτης απάντησης, ΠΡΙΝ γραφτεί η απάντηση (ChatGPT P0) */ B.seaAsk.rec(i,{lat:c.lat,lon:c.lon,trip:c.trip,kind:c.from,hr:new Date(c.ms).getHours(),ms:c.ms}); c.obT=B.seaAsk.last(); high(); })]); }
  function high(){ var g=h('div',{class:'wtg',role:'group','aria-label':T('Ύψος κύματος','Wave height')});
    [0,1,2,3].forEach(function(i){ var L=hLab(i); g.append(h('button',{type:'button',class:'btn wtb',data:i?{}:{f:'1'},onclick:function(){ pick(i); }},sketch(i),h('b',{text:L[0]}),h('span',{text:L[1]}))); });
    put(c.from==='map'?T('Πόσο ψηλό είναι το κύμα;','How high are the waves?'):T('Πόσο ψηλό ήταν το κύμα;','How high were the waves?'),[h('p',{class:'sub',text:T('Από το χαμηλότερο σημείο του κύματος ως την κορυφή. Τα συνηθισμένα κύματα, όχι το μεγαλύτερο.','From the bottom to the top. The usual waves, not the biggest one.')}),g,h('button',{type:'button',class:'btn full',text:T('Δεν ξέρω','I don’t know'),onclick:function(){ pick(UNK); }})]); }
  function pick(i){ ht=i; w=w0; var v=w?judge(ht,w.here):null; B.seaAsk.put(c.obT,{ht:ht,res:v,shore:c.shore?1:0,brk:w&&w.breaking?1:0});
    var m=open()&&!code(c).sent?build(c,w,ht):null; if(m) ask(m); else res(false); }
  function ask(m){ var st=h('p',{class:'sub',role:'status'}), y, n, go=function(){ y.disabled=n.disabled=true; st.textContent=T('Αποστολή…','Sending…');
      send(m).then(function(){ var k=keyOf(m.id); if(k!=null) setId(k,{id:m.id,sent:true}); res(m.id); },function(e){ var no=/^no:/.test(e&&e.message||''); y.disabled=n.disabled=false; y.textContent=T('Ξανά','Retry'); if(no&&all().some(function(r){ return r.id===m.id; })) st.textContent=T('Τώρα δεν δεχόμαστε άλλες αναφορές. Δεν ξέρουμε αν έφτασε η πρώτη σου προσπάθεια: ο κωδικός της μένει στο Προφίλ, για να μπορείς να τη διαγράψεις.','We can’t take more reports right now. We don’t know if your first try arrived: its code is kept in Profile, so you can delete it.'); else if(no){ m.id=code(c).id; st.textContent=T('Δεν στάλθηκε: δεν δεχόμαστε άλλες αναφορές αυτή τη στιγμή. Η απάντησή σου έμεινε στο κινητό.','Not sent: we can’t take more reports right now. Your answer stayed on the phone.'); } else st.textContent=T('Δεν ήρθε επιβεβαίωση. Η απάντησή σου έμεινε στο κινητό. Δοκίμασε ξανά με σήμα.','No confirmation came back. Your answer stayed on the phone. Try again with signal.'); }); };
    y=h('button',{type:'button',class:'btn',data:{f:'1'},text:T('Στείλ’ το','Send it'),onclick:go}); n=h('button',{type:'button',class:'btn',text:T('Όχι','No'),onclick:function(){ res(false); }});
    put(T('Να το στείλουμε στο Alkyon;','Send it to Alkyon?'),[h('p',{class:'wtp',text:T('Μας δείχνει πόσο συχνά πέφτει έξω η πρόγνωση κύματος. Στέλνουμε τι είδες, την ώρα, την πρόγνωση και μια περιοχή περίπου 10 km.','It shows us how often the wave forecast is off. We get what you saw, the time, the forecast and an area of about 10 km.')}),
      h('p',{class:'wtp',text:T('Όχι το ακριβές σημείο, τα ψάρια, το όνομα ή ο λογαριασμός σου. Αποθηκεύεται χωρίς να γράφεται ο λογαριασμός σου. Μπορείς να τη διαγράψεις όποτε θέλεις, από το Προφίλ.','Not your exact spot, catches, name or account. It is stored without your account ID. You can delete it whenever you like, in Profile.')}),
      h('details',{class:'wtd'},h('summary',{text:T('Δες ακριβώς τι φεύγει','See exactly what is sent')}),h('dl',null,rows(m).map(function(r){ return h('div',null,h('dt',{text:r[0]}),h('dd',{text:r[1]})); }))),h('div',{class:'wt2'},n,y),st]); }
  function res(id){ var v=w&&ok(w.here)?judge(ht,w.here):null, k=[], t=T('Ευχαριστούμε','Thank you');
    if(v){ var hv=Math.round(w.here*10)/10; /* ίδια στρογγύλευση με τον αριθμό που φαίνεται */ t=hv<LO[ht]?T('Είδες πιο ψηλό κύμα από την πρόγνωση','You saw higher waves than forecast'):hv>HI[ht]?T('Είδες πιο χαμηλό κύμα από την πρόγνωση','You saw lower waves than forecast'):T('Η πρόγνωση πέφτει στο εύρος που διάλεξες','The forecast falls in the range you chose'); /* καπετάνιος P0: το 30 % μένει μόνο για τη στατιστική (res), ποτέ «δεν φαίνεται μεγάλη διαφορά» */
      k.push(h('dl',{class:'wtc'},h('div',null,h('dt',{text:T('Εσύ είδες','You saw')}),h('dd',{text:hLab(ht)[0]})),h('div',null,h('dt',{text:T('Η πρόγνωση εκεί','Our forecast there')}),h('dd',{text:w.here<0.3?'< '+fmt(0.3):'≈ '+fmt(w.here)})),Math.abs(w.open-w.here)>0.2?h('div',null,h('dt',{text:T('Ανοιχτά','Open sea')}),h('dd',{text:fmt(w.open)})):null)); }
    if(v) k.push(h('p',{class:'wtp',text:T('Μία απάντηση δεν επιβεβαιώνει την πρόγνωση: μπορεί να πέσει έξω οποιαδήποτε μέρα, και το πραγματικό κύμα να είναι ψηλότερο.','One answer does not confirm the forecast: it can be off on any day, and the real waves may be higher.')}));
    else k.push(h('p',{class:'wtp',text:ht===UNK?T('Κρατήσαμε την απάντησή σου.','Your answer is saved.'):c.shore||(w&&w.breaking)?T('Κρατήσαμε την απάντησή σου. Κύμα που σκάει στην ακτή δεν το συγκρίνουμε με την πρόγνωση.','Your answer is saved. We don’t compare waves breaking on the shore with the forecast.'):T('Κρατήσαμε την απάντησή σου. Για εκείνο το σημείο και ώρα δεν έχουμε σύγκριση με την πρόγνωση.','Your answer is saved. For that spot and time we have no comparison with the forecast.')}));
    if(id) k.push(sentBox(id)); else k.push(h('p',{class:'sub',text:c.from==='fish'?T('Το ύψος μένει στο κινητό.','The height stays on the phone.'):T('Η απάντησή σου μένει στο κινητό.','Your answer stays on the phone.')})); k.push(h('button',{type:'button',class:'btn pri full',data:{f:'1'},text:T('Εντάξει','OK'),onclick:function(){ if(end) end(); }})); put(t,k); }
  if(c.pic!=null){ w0=held(c); high(); } else pic(); }
function why(e){ return /^no:later/.test(e&&e.message||'')?T('Δεν διαγράφηκε. Δοκίμασε ξανά αύριο ή στείλε μας τον κωδικό με email.','Not deleted. Try again tomorrow, or email us the code.'):T('Δεν επιβεβαιώθηκε η διαγραφή. Δοκίμασε ξανά με σήμα.','Deletion not confirmed. Try again with signal.'); }
function copyB(id){ return h('button',{type:'button',class:'btn sm wtcp',text:T('Αντιγραφή','Copy'),'aria-label':T('Αντιγραφή κωδικού ','Copy code ')+id,onclick:function(){ var no=function(){ B.toast(T('Δεν αντιγράφηκε. Κράτα πατημένο τον κωδικό.','Not copied. Press and hold the code.')); }; try{ navigator.clipboard.writeText(id).then(function(){ B.toast(T('Ο κωδικός αντιγράφηκε.','Code copied.')); },no); }catch(e){ no(); } }}); }
/* δύο πατήματα στην ίδια θέση δεν διαγράφουν: το «Όχι» μπαίνει εκεί που ήταν το κουμπί */
function delB(lab,say,run){ var w=h('div',{class:'wtdel'}); function a(){ w.replaceChildren(h('button',{type:'button',class:'btn sm wtx',text:lab,onclick:q})); }
  function q(){ var n=h('button',{type:'button',class:'btn sm',text:T('Όχι','No'),onclick:a}), y=h('button',{type:'button',class:'btn sm wty',text:T('Ναι, διαγραφή','Yes, delete'),onclick:function(){ n.disabled=y.disabled=true; say(T('Διαγραφή…','Deleting…')); run().then(function(){},function(e){ say(why(e)); a(); }); }}); w.replaceChildren(n,y); try{ n.focus({preventScroll:true}); }catch(e){} }
  a(); return w; }
function sentBox(id){ var st=h('p',{class:'sub',role:'status'}), b=h('div',{class:'wtbox'});
  b.append(h('b',{text:T('Στάλθηκε. Ευχαριστούμε.','Sent. Thank you.')}),h('div',{class:'wtcr'},h('span',{class:'wtcode',text:id}),copyB(id)),h('p',{class:'sub',text:T('Ο κωδικός μένει και στο Προφίλ › Λογαριασμός › Αναφορές κύματος.','The code is also kept in Profile › Account › Wave reports.')}),
    delB(T('Διαγραφή της αναφοράς','Delete this report'),function(t){ st.textContent=t; },function(){ return del(id).then(function(){ b.replaceChildren(h('p',{class:'sub',role:'status',text:T('Η αναφορά διαγράφηκε. Η απάντησή σου μένει στο κινητό.','The report was deleted. Your answer stays on the phone.')})); }); }),st); return b; }
function when(r){ var d=new Date((r.at||'')+':00:00Z'); if(!isFinite(d)) d=new Date(r.t); return B.pad(d.getDate())+'/'+B.pad(d.getMonth()+1)+'/'+d.getFullYear()+' '+B.pad(d.getHours())+':00'; }
/* Προφίλ › Λογαριασμός › Απόρρητο: όσες έστειλε αυτός ο λογαριασμός (ή χωρίς λογαριασμό) από αυτό το κινητό */
function list(onclose){ var b=h('div',{class:'bform wtlist'}), top=h('p',{class:'sub',role:'status'}), sh;
  function paint(){ var a=mine(), o=all().length-a.length, k=[h('p',{class:'wtp',text:T('Όσες έστειλες από αυτό το κινητό. Η διαγραφή σβήνει την αναφορά από εμάς. Η απάντησή σου στο κινητό και το ψάρι σου μένουν.','The ones you sent from this phone. Deleting removes the report from our side. Your answer on the phone and your catch stay.')}),top];
    a.forEach(function(r){ var st=h('p',{class:'wtst'+(r.st==='ok'?'':' bad'),role:'status',text:r.st==='ok'?'':r.st==='fail'?T('Δεν επιβεβαιώθηκε η διαγραφή. Δοκίμασε ξανά με σήμα.','Deletion not confirmed. Try again with signal.'):T('Δεν ξέρουμε αν έφτασε. Μπορείς να τη διαγράψεις.','We don’t know if it arrived. You can delete it.')}), cat=B.seaAsk.cats[r.pic];
      k.push(h('section',{class:'card wtr'},h('b',{text:when(r)}),h('p',{class:'wtv',text:(cat?T(cat.el,cat.en)+' · ':'')+(LO[r.ht]!=null?hLab(r.ht)[0]:'')}),h('div',{class:'wtcr'},h('span',{class:'wtcode',text:r.id}),copyB(r.id)),st,delB(T('Διαγραφή','Delete'),function(t){ st.textContent=t; },function(){ return del(r.id).then(function(){ top.textContent=T('Η αναφορά διαγράφηκε.','The report was deleted.'); paint(); }); }))); });
    if(a.length>1) k.push(delB(T('Διαγραφή όλων','Delete all')+' ('+a.length+')',function(t){ top.textContent=t; },function(){ var n=0, N=a.length, er=null; return a.reduce(function(p,r){ return p.then(function(){ if(er) return; return del(r.id).then(function(){ n++; },function(e){ er=e; }); }); },Promise.resolve()).then(function(){ top.textContent=er?T('Διαγράφηκαν ','Deleted ')+n+T(' από ',' of ')+N+'. '+why(er):T('Διαγράφηκαν όλες.','All deleted.'); paint(); try{ b.closest('.sheet').scrollTop=0; }catch(e){} }); }));
    if(!a.length) k.push(h('p',{class:'wtp',text:T('Δεν υπάρχουν αναφορές σου σε αυτό το κινητό.','There are no reports of yours on this phone.')}));
    if(o>0) k.push(h('p',{class:'sub',text:uid()?T('Υπάρχουν κι άλλες, που στάλθηκαν με άλλον λογαριασμό ή χωρίς σύνδεση. Για να τις δεις, μπες όπως ήσουν τότε.','There are others, sent with another account or while signed out. To see them, sign in or out as you were then.'):T('Υπάρχουν κι άλλες, που στάλθηκαν με λογαριασμό. Για να τις δεις, συνδέσου με εκείνον.','There are others, sent with an account. To see them, sign in with it.')}));
    b.replaceChildren.apply(b,k); }
  paint(); sh=B.sheet({page:true,title:T('Αναφορές κύματος','Wave reports'),body:b,onclose:onclose}); return sh; }
/* πριν από τη διαγραφή λογαριασμού: οι αναφορές δεν έχουν λογαριασμό, άρα δεν σβήνονται μαζί */
function accNote(){ var n=mine().length; if(!n) return null; var d=h('div',{class:'wtbox'},h('p',{class:'wtp',text:T('Οι αναφορές κύματος που έστειλες (','The wave reports you sent (')+n+T(') δεν σβήνονται μαζί με τον λογαριασμό. Αν δεν τις διαγράψεις τώρα, θα φαίνονται σε αυτό το κινητό χωρίς σύνδεση.',') are not deleted with the account. If you don’t delete them now, they will show on this phone without signing in.')}),h('button',{type:'button',class:'btn full',text:T('Δες τις και διάγραψέ τις πρώτα','See and delete them first'),onclick:function(){ list(function(){ var x=accNote(); if(x) d.replaceWith(x); else d.remove(); }); }})); return d; }
function unbind(u){ if(!u) return; keep(all().map(function(r){ if(r.u===u) r.u=''; return r; })); Object.keys(ids()).forEach(function(k){ if(k.indexOf(u+'|')===0) setId(k,null); }); /* μόνο η λίστα μένει: ο επόμενος χωρίς σύνδεση δεν παίρνει τον ενεργό κωδικό (ChatGPT P1) */ } /* ο λογαριασμός δεν υπάρχει πια: να μη χαθεί η δυνατότητα διαγραφής */
function sheet(c,onclose){ var b=h('div',{class:'bform wtf'}), sh=B.sheet({stack:true,title:' ',body:b,onclose:onclose}), q=b.closest('.sheet'), hd=q&&q.querySelector('h2,h3'); try{ flow(b,c,function(){ sh.close(); },function(t){ if(hd) hd.textContent=t; }); }catch(e){ sh.close(); } return sh; }
/* Χάρτης: μόνο για τώρα και με πρόσφατο GPS ως 1 km από το σημείο */
function mapOk(lat,lon,ms){ if(B.flag&&!B.flag('seaask')) return false; if(B.prof&&B.prof()==='lake') return false; if(Math.abs(Math.floor(Date.now()/HOUR)*HOUR-ms)>1) return false; var p=B.lastPos?B.lastPos():null; if(!p||!ok(p.lat)||!ok(p.lon)||!(Date.now()-p.t<600000)) return false;
  var y=(p.lat-lat)*111.2, x=(p.lon-lon)*111.2*Math.cos(lat*Math.PI/180); return Math.sqrt(x*x+y*y)<=1; }
function mapAsk(){ var p=B.lastPos&&B.lastPos(); if(!p) return; sheet({lat:p.lat,lon:p.lon,ms:Date.now(),trip:'',from:'map',shore:!!(B.prof&&B.prof()==='shore'),now:true}); }
B.waveTell={flow:flow,sheet:sheet,mapOk:mapOk,mapAsk:mapAsk,open:open,judge:judge,_anon:anon,_build:build,_held:held,_send:send,_code:code,_del:del,_all:all,_mine:mine,any:function(){ return all().length; },count:function(){ return mine().length; },sum:function(){ var a=mine(), C=function(s){ return a.filter(function(r){ return r.st===s; }).length; }, q=C('try'), f=C('fail'), n=C('ok'); return [n?n+(n===1?T(' στάλθηκε',' sent'):T(' στάλθηκαν',' sent')):'',q?q+(q===1?T(' ίσως έφτασε',' may have arrived'):T(' ίσως έφτασαν',' may have arrived')):'',f?f+T(' για διαγραφή ξανά',' to delete again'):''].filter(Boolean).join(' · '); },list:list,accNote:accNote,unbind:unbind}; if(window.__ALK_WT_TEST) B.waveTell._test=function(v){ OPEN=!!v; }; /* μόνο σε tests: πρέπει να υπάρχει ΠΡΙΝ φορτώσει το αρχείο */
})();

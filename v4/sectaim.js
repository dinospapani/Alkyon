/* Alkyon 4 · sect-aim 1.14.236 (Dinos 9/12 22:24–23:11 «Κάν' τα όλα», σχέδιο v2 με τη διάταξη που πρότεινε το ChatGPT):
   η Τομή βυθού γίνεται «οθόνη απόφασης»: πού να ρίξω, τι να βάλω, είναι ασφαλές.
   - Στόχοι (ως 3 είδη) από την ενεργή έξοδο ή από την τελευταία επιλογή· αλλάζουν μόνο την Τομή.
   - «Ρίξε εδώ»: για κάθε κατεύθυνση ανά 5° υπολογίζεται πού πέφτει το δόλωμα με τον άνεμο (μοντέλο βολής castsim) και
     βαθμολογείται: όχι στεριά / απαγόρευση, βάθος μέσα στη ζώνη των στόχων, αλλαγή βυθού, άνεμος από πίσω, λίγη παράσυρση από το ρεύμα
     πάνω σε βράχια, λίγα βράχια στο μάζεμα. Ενδεικτικό: άνεμος από πρόγνωση, ρεύμα από μοντέλο ~4 km.
   - Στον χάρτη: πράσινη διαδρομή της βολής σου (καμπυλώνει με τον πλάγιο άνεμο), καρφίτσα «Πέφτει εδώ», παράσυρση στη βύθιση,
     λίγα βέλη ανέμου/ρεύματος και δύο μικρές ετικέτες. Η θέση σου σέρνεται (section.js).
   - «Βάλε»: τεχνητό ανά στόχο (καλαμαριέρα: νούμερο από βάθος + ρεύμα, χρώμα από φως = συνήθης πρακτική· σουπιά χωριστά· λαβράκι: minnow)
     + αν το εύρος βάρους του καλαμιού δεν ταιριάζει.
   - Βράχος: κύμα κατά μέτωπο → προσοχή / κίνδυνος (εκτίμηση από πρόγνωση ανοιχτά, ποτέ «ασφαλές» με βεβαιότητα).
   - Καλύτερη ώρα, μάζεμα πάνω από βράχια, κοιλιά πετονιάς σε πλάγιο άνεμο, «ίσως καλύτερα πιο πέρα» (έλεγξε πρόσβαση και ασφάλεια).
   - Πυξίδα: δόνηση όταν το κινητό δείχνει την προτεινόμενη κατεύθυνση.
   Δεν αγγίζει Δείκτη / AlkyonScore / Καλύτερα σημεία. Τίποτα δεν στέλνεται πουθενά. */
(function(){
'use strict';
var B=window.AK, h=B.h, T=B.T, EN=B.EN, ls=B.ls;
var KTG='alkyon-sect-tg', D2R=Math.PI/180;
var S=null, plan=null, pkey='', ml=null, pills=null, buzz=false, redraw=false;
function SEC(){ return B.section; } function H(){ return B.section&&B.section._h; }
function num(v,d){ return B.num?B.num(v,d==null?1:d):(Math.round(v*10)/10).toString(); }
/* ---------- στόχοι ---------- */
function grpOf(n){ n=String(n||'').toLowerCase(); if(/σουπιοκαλ|bigfin|sepioteuthis/.test(n)) return 'squid'; if(/σουπι|cuttle|sepia/.test(n)) return 'cuttle'; if(/καλαμ|squid|loligo|θράψαλ|θραψαλ|illex|todarodes/.test(n)) return 'squid';
  if(/χταπ|octop|μοσχι/.test(n)) return 'octo'; if(/λαβρ|λαυρ|seabass|sea bass|labrax/.test(n)) return 'bass'; return 'fish'; }
function fromTrip(){ try{ var s=B.trip&&B.trip.state&&B.trip.state(); if(s&&s.active&&s.targets&&s.targets.length) return s.targets.map(function(x){ return x.name; }).filter(Boolean).slice(0,3); }catch(e){} return null; }
function shortN(n){ return String(n||'').replace(/^(European|Common|Atlantic|Mediterranean)\s+/i,''); }
function tgs(){ return (S&&S.tg)||[]; }
function setTg(a){ if(!S) return; S.tg=a.slice(0,3); ls.set(KTG,S.tg); bandFromTg(); pkey=''; SEC()._info(); SEC()._req(); SEC()._draw(); }
function bandFromTg(){ if(!S) return; var t=tgs()[0]; if(!t){ return; } var R=B.habRange?B.habRange([t]):null; if(R&&R.b>R.a) S.band={a:R.a,b:R.b,sp:t}; }
function bandsOf(){ var out=[]; tgs().forEach(function(n){ var R=B.habRange?B.habRange([n]):null; if(R&&R.b>R.a) out.push({n:n,a:R.a,b:R.b}); }); return out; }
/* ---------- βάθος / βυθός σε σημείο ---------- */
function depthAt(la,lo){ var X=H(); if(!S||!X) return null; if(S.grid&&S.grid.dls&&X.landAt(S.grid,la,lo)) return 0; var v=S.sdb?X.sdbAt(S.sdb,la,lo):null; if(v&&v.z<=15) return v.z;
  var e=X.gridDepth(S.grid,la,lo); if(e==null) return null; return e<=0.5?0:e; }
function kindAt(la,lo){ var X=H(); return S&&S.hab&&X?X.habAt(S.hab,la,lo):null; }
function banned(la,lo){ if(!B.zoneCheck||!S||!S.zReady) return false; try{ var r=B.zoneCheck(la,lo); return !!(r&&r.inside&&(!r.rule||r.rule.k==='ban')); }catch(e){ return false; } }
/* ---------- δόλωμα ανά στόχο ---------- */
var KIND={squid:{k:'egi',w:20,d:45},cuttle:{k:'egi',w:20,d:40},octo:{k:'octo',w:40,d:35},bass:{k:'minnow',w:20,d:55},fish:{k:'sinker',w:40,d:70}};
function lureOf(){ var g=grpOf(tgs()[0]); return KIND[g]||KIND.fish; }
/* ---------- πρόταση ---------- */
function castFn(lu){ var C=window.AlkyonCast, X=H(); if(!C||!X) return null; var set=X.curSet(), cal=set&&set.cal, v0;
  if(cal) v0=C.v0For(cal,lu.w,cal.k||'sinker'); else v0=C.v0From({d:Math.min(lu.d,S.L*0.9),w:lu.w},lu.k);
  return {cal:!!cal,f:function(b,wd){ return C.fly(lu.w,lu.k,v0,wd?C.windRel(wd.kn,wd.dir,b):null); }}; }
function evalB(b,ctx){ var X=H(), r=ctx.cast.f(b,ctx.wd), x=Math.min(S.L,r.x), y=r.y; if(!(x>=8)) return null;
  var p0=X.fwd(S.lat,S.lon,b,x), lp=Math.abs(y)>=0.5?X.fwd(p0[0],p0[1],(b+(y>0?90:270))%360,Math.abs(y)):p0, z=depthAt(lp[0],lp[1]);
  if(z==null||z<=0.4) return {b:b,x:x,y:y,ll:lp,bad:'land'}; if(banned(lp[0],lp[1])) return {b:b,x:x,y:y,ll:lp,bad:'ban'};
  var sc=0, why=[], kd=kindAt(lp[0],lp[1]);
  var inB=ctx.bands.some(function(q){ return z>=q.a&&z<=q.b; }); if(ctx.bands.length){ if(inB){ sc+=3; } else { var dd=Math.min.apply(null,ctx.bands.map(function(q){ return z<q.a?q.a-z:z-q.b; })); sc-=Math.min(3,dd/4); } }
  var pa=X.fwd(S.lat,S.lon,b,Math.max(0,x-12)), pb=X.fwd(S.lat,S.lon,b,Math.min(S.L,x+12)), ka=kindAt(pa[0],pa[1]), kb=kindAt(pb[0],pb[1]);
  var edge=!!(kd&&kd!=='none'&&((ka&&ka!=='none'&&ka!==kd)||(kb&&kb!=='none'&&kb!==kd))); if(edge){ sc+=1; why.push('edge'); }
  if(ctx.g==='bass'&&(kd==='rock'||ka==='rock')) sc+=0.5; if((ctx.g==='squid'||ctx.g==='cuttle')&&(kd==='posi'||kd==='cymo')) sc+=0.5;
  var wr=ctx.wd&&window.AlkyonCast?window.AlkyonCast.windRel(ctx.wd.kn,ctx.wd.dir,b):null; if(wr){ sc+=Math.max(-1.5,Math.min(1.5,wr.along*0.2)); sc-=Math.min(1,Math.abs(wr.cross)*0.08); }
  /* βύθιση: πόσο το παίρνει το ρεύμα και πού καταλήγει */
  var C=window.AlkyonCast, sink=C&&C.sinkTime?C.sinkTime(ctx.lu.k,z):null, dr=0, de=null; if(sink&&ctx.cur&&ctx.cur.kn>0){ dr=ctx.cur.kn*0.5144*sink*0.6; if(dr>=1){ de=X.fwd(lp[0],lp[1],ctx.cur.dir,dr); var kz=kindAt(de[0],de[1]), zz=depthAt(de[0],de[1]); if(zz!=null&&zz<=0.4) sc-=2; else if(kz==='rock'&&ctx.lu.k!=='minnow') sc-=0.7; } }
  /* κοιλιά πετονιάς: ο πλάγιος άνεμος την τραβά και μετά την πτώση */
  var bow=wr&&sink?Math.abs(wr.cross)*Math.min(sink,20)*0.15:0;
  /* μάζεμα πάνω από βράχια (όχι τα πρώτα 10 m) */
  var rk=0, rkA=null, rkB=null; for(var d=10;d<x;d+=5){ var q=X.fwd(S.lat,S.lon,b,d); if(kindAt(q[0],q[1])==='rock'){ rk++; if(rkA==null) rkA=d; rkB=d; } } if(ctx.lu.k!=='minnow') sc-=Math.min(1,rk*0.05);
  return {b:b,x:x,y:y,ll:lp,z:z,k:kd,sc:sc,edge:edge,inB:inB,sink:sink,dr:dr,de:de,bow:bow,rk:rk?{a:rkA,b:rkB}:null,wr:wr}; }
function rockRisk(ctx,face){ var X=H(), hs=X.hsAt(S.t||0), wd=X.wdAt?X.wdAt(S.t||0):null; if(hs==null) return null; var head=wd!=null?Math.abs(((wd-face+540)%360)-180)<=60:true;
  var lv=hs>=1.2&&head?'red':(hs>=0.8&&head)||hs>=1.5?'amber':'green'; return {hs:hs,head:head,lv:lv}; }
function bestTime(ctx){ var X=H(); if(!X) return null; var g=ctx.g, out=null;
  if(g==='squid'||g==='cuttle'||g==='bass'){ for(var t=0;t<=24;t+=0.5){ var sk=X.skyAt(t); var nx=X.skyAt(t+0.5); if(sk&&sk.ph==='dusk'&&sk.sun!=null&&sk.sun<3&&(g==='bass'||(nx&&nx.sun!=null&&nx.sun<sk.sun))){ var a=t, b=Math.min(24,t+(g==='bass'?1.5:2.5)); out={a:X.msAt(a),b:X.msAt(b)}; break; } } }
  if(!out){ var Hs=X.fcHours().filter(function(f){ return f.ms>=X.msAt(0)&&f.ms<=X.msAt(24)&&f.score!=null&&(f.wind==null||f.wind<=14); }); if(Hs.length){ var m=Hs.reduce(function(a,c){ return c.score>a.score?c:a; }); out={a:m.ms,b:m.ms+2*3600000}; } }
  return out; }
function nearby(ctx,cur){ var X=H(); if(!S.grid||!S.grid.land&&!S.grid.dls) return null; var best=null;
  for(var r=80;r<=300;r+=55) for(var a=0;a<360;a+=20){ var p=X.fwd(S.lat,S.lon,a,r); if(!X.landAt(S.grid,p[0],p[1])) continue; var sea=null;
    for(var k=0;k<360;k+=45){ var q=X.fwd(p[0],p[1],k,18), z=depthAt(q[0],q[1]); if(z!=null&&z>0.8){ sea=k; break; } } if(sea==null) continue;
    var s0={lat:S.lat,lon:S.lon}, bb=null; S.lat=p[0]; S.lon=p[1]; try{ for(var b=0;b<360;b+=15){ var e=evalB(b,ctx); if(e&&!e.bad&&(!bb||e.sc>bb.sc)) bb=e; } }finally{ S.lat=s0.lat; S.lon=s0.lon; }
    if(bb&&(!best||bb.sc>best.sc)) best={sc:bb.sc,lat:p[0],lon:p[1],r:r,a:a}; }
  return best&&best.sc>=(cur?cur.sc:-9)+1.5?best:null; }
function compute(){ var X=H(); if(!S||!X||!window.AlkyonCast) return null; var lu=lureOf(), cast=castFn(lu); if(!cast) return null;
  var ctx={lu:lu,cast:cast,wd:X.windNow(),cur:X.curAt(S.t||0),bands:bandsOf(),g:grpOf(tgs()[0])}, all=[];
  for(var b=0;b<360;b+=5){ var e=evalB(b,ctx); if(e) all.push(e); }
  var ok=all.filter(function(e){ return !e.bad; }), best=ok.reduce(function(a,c){ return !a||c.sc>a.sc?c:a; },null), line=null;
  var good=best?ok.filter(function(e){ return e.sc>=best.sc-1; }).map(function(e){ return e.b; }):[];
  var face=best?best.b:S.brg, risk=rockRisk(ctx,face), out={ctx:ctx,best:best,line:line,good:good,risk:risk,time:bestTime(ctx),cal:cast.cal};
  if(risk&&risk.lv==='red'){ out.best=null; out.unsafe=true; }
  if(!out.unsafe&&(!best||best.sc<1)) try{ out.near=nearby(ctx,best); }catch(e){}
  return out; }
function keyOf(){ var X=H(), wd=X&&X.windNow(); return [S.lat.toFixed(5),S.lon.toFixed(5),S.L,Math.round((S.t||0)*2),tgs().join('|'),!!S.grid,!!S.sdb,!!S.hab,!!S.zReady,!!S.cop,!!S.mar,wd?wd.kn+'/'+wd.dir:'',X?X.hsAt(S.t||0):'',X&&X.wdAt?X.wdAt(S.t||0):'',X&&X.curSet()?(X.curSet().id+':'+!!X.curSet().cal):''].join(';'); }
function getPlan(){ if(!S) return null; if(S.grid===undefined&&S.sdb===undefined) return null; var k=keyOf(); if(k!==pkey){ pkey=k; var had=!!(plan&&(plan.best||plan.line)); try{ plan=compute(); }catch(e){ plan=null; } if(!had&&plan&&plan.best) redraw=true; }
  /* η γραμμή σου (αλλάζει σε κάθε σύρσιμο) χωριστά από την πρόταση (ακριβή, μία φορά ανά αλλαγή συνθηκών) */
  if(plan&&(!plan.line||plan.line.b!==S.brg)){ try{ plan.line=evalB(S.brg,plan.ctx)||null; }catch(e){ plan.line=null; } } return plan; }
/* ---------- κείμενα ---------- */
function hm(ms){ var d=new Date(ms); return B.pad(d.getHours())+':'+B.pad(d.getMinutes()); }
function dirW(b){ var X=H(); return X.COMP16[Math.round(((b%360)+360)%360/22.5)%16]; }
function lureText(p){ var X=H(), g=p.ctx.g, z=p.best?p.best.z:p.line&&p.line.z, sk=X.skyAt(S.t||0)||{}, cur=p.ctx.cur, night=sk.ph==='dark'||sk.ph==='moon', dim=sk.ph==='dark'||(night&&(sk.cloud||0)>=60), murky=sk.vis!=null&&sk.vis<5;
  if(g==='squid'||g==='cuttle'){ var s=z==null?3.0:z<=6?2.5:z<=15?3.0:3.5; if(cur&&cur.kn>=0.6&&s<3.5) s+=0.5;
    var col=dim?T('λάμψη (glow) / πορτοκαλί','glow / orange'):night?T('φυσικό, ασημί φύλλο','natural, silver foil'):murky?T('πορτοκαλί / ροζ','orange / pink'):T('φυσικό / καφέ, κόκκινο φύλλο','natural / brown, red foil');
    return {img:'../img/tk3/squid-jig.webp',t:T('Καλαμαριέρα #','Squid jig #')+s.toFixed(1),s:col+(z!=null?' · '+T('βύθιση ~','sinks ~')+Math.round(z*3)+'″':''),n:(g==='cuttle'?T('Σουπιά: αργά, στον βυθό, σε άμμο ή λιβάδι','Cuttlefish: slow, on the bottom, over sand or seagrass'):T('Τη νύχτα ανεβαίνουν: δούλεψε και πιο ψηλά','At night they rise: work it higher too')),w:[10,25],src:T('συνήθης πρακτική','common practice')}; }
  if(g==='octo') return {img:'../img/tk3/k-lure.webp',t:T('Χταποδιέρα','Octopus jig'),s:T('σύρε αργά στον βυθό','drag slowly on the bottom'),w:[30,80],src:T('συνήθης πρακτική','common practice')};
  if(g==='bass') return {img:'../img/tk3/minnow.webp',t:T('Minnow 9–12 cm, 15–25 g','Minnow 9–12 cm, 15–25 g'),s:night?T('σκούρο, αργό μάζεμα, κοντά στην επιφάνεια','dark, slow retrieve, near the top'):T('ασημί / φυσικό','silver / natural')+((p.risk&&p.risk.hs>=0.8)?T(' · βυθιζόμενο με κύμα',' · sinking in waves'):''),w:[15,25],src:T('συνήθης πρακτική','common practice')};
  var gW=Math.max(20,Math.round(((z||10)*(cur&&cur.kn>=0.6?2:1.2))/10)*10); return {img:'../img/tk3/g-weights.webp',t:T('Βυθού, βαρίδι ~','Bottom rig, sinker ~')+gW+' g',s:cur&&cur.kn>=0.3?T('βαρύτερο με το ρεύμα','heavier for the current'):T('δόλωμα στον βυθό','bait on the bottom'),w:[gW*0.7,gW*1.3],src:T('συνήθης πρακτική','common practice')}; }
function rodWarn(lt){ var X=H(), set=X.curSet(); if(!set||!lt||!lt.w) return null; var rod=X.memOf(set).rod; if(!rod||!rod.lw) return null; var a=+rod.lw[0], b=+rod.lw[1];
  if(a>lt.w[1]*1.4) return T('Το καλάμι σου (','Your rod (')+a+'–'+b+T(' g) είναι πολύ βαρύ εδώ.',' g) is too heavy here.'); if(b<lt.w[0]*0.7) return T('Το καλάμι σου (','Your rod (')+a+'–'+b+T(' g) είναι πολύ ελαφρύ εδώ.',' g) is too light here.'); return null; }
/* ---------- UI ---------- */
function chips(pan){ var box=pan.querySelector('.sctg'); if(!box) return; var t=tgs();
  box.replaceChildren.apply(box,t.map(function(n,i){ return h('span',{class:'sctgc'+(i===0?' on':'')},h('button',{type:'button',class:'sctgn','aria-label':T('Κύριος στόχος: ','Main target: ')+n,onclick:function(){ var a=t.slice(); a.splice(i,1); a.unshift(n); setTg(a); },text:(grpOf(n)==='squid'||grpOf(n)==='cuttle'||grpOf(n)==='octo'?'🦑 ':'🐟 ')+shortN(n)}),
    h('button',{type:'button',class:'sctgx','aria-label':T('Βγάλε ','Remove ')+n,text:'✕',onclick:function(){ setTg(t.filter(function(x){ return x!==n; })); }})); }).concat(t.length<3?[h('button',{type:'button',class:'chip sm sctga',text:'+ '+T('Στόχος','Target'),onclick:function(){ if(B.speciesPick) B.speciesPick(function(nm){ if(nm&&t.indexOf(nm)<0) setTg(t.concat([nm])); }); }})]:[])); }
function aimCard(pan,p){ var bx=pan.querySelector('.scaim'); if(!bx) return; bx.hidden=false; bx.className='scaim'; var X=H();
  if(!p){ bx.replaceChildren(h('small',{class:'scaim0',text:T('Υπολογίζω πού να ρίξεις…','Working out where to cast…')})); return; }
  if(p.unsafe){ bx.classList.add('red'); bx.replaceChildren(h('b',{text:'⚠ '+T('Όχι ρίψη από τον βράχο τώρα','No casting from the rock now')}),h('small',{text:T('Κύμα ','Waves ')+num(p.risk.hs)+T(' m κατά πάνω σου (εκτίμηση από πρόγνωση). Βρες πιο προστατευμένο σημείο.',' m coming at you (forecast estimate). Find a more sheltered spot.')})); return; }
  var b=p.best, ln=p.line; bx.replaceChildren();
  if(!b){ bx.classList.add('dim'); bx.append(h('b',{text:T('Δεν βρίσκω καλή βολή από εδώ','No good cast from here')}),h('small',{text:T('Στεριά, απαγόρευση ή άγνωστο βάθος σε όλες τις κατευθύνσεις.','Land, closed area or unknown depth in every direction.')})); }
  else { var on=Math.abs(((S.brg-b.b+540)%360)-180)<=4, wv=b.wr?(b.wr.along>=1.5?T('ούριος','tailwind'):b.wr.along<=-1.5?T('κόντρα','headwind'):Math.abs(b.wr.cross)>=1.5?T('πλάγιος','crosswind'):null):null;
    var sub=[T('πέφτει ','lands ')+num(b.z)+' m',b.k&&b.k!=='none'&&X.KN[b.k]?X.KN[b.k]:null,b.edge?T('άκρη βυθού','seabed edge'):null,wv,Math.abs(b.y)>=3?T('ο αέρας το πάει ','wind bends it ')+Math.round(Math.abs(b.y))+' m '+(b.y>0?T('δεξιά','right'):T('αριστερά','left')):null].filter(Boolean).join(' · ');
    bx.append(h('div',{class:'scaimh'},h('div',null,h('b',{text:'📍 '+T('Ρίξε ','Cast ')+dirW(b.b)+' · ~'+Math.round(b.x)+' m'}),h('small',{text:sub})),
      on?h('span',{class:'scaimok',text:'✓'}):h('button',{type:'button',class:'btn scaimgo',text:T('Γύρνα εκεί','Turn there'),onclick:function(){ SEC()._setBrg(b.b); }})));
    var x2=[]; if(b.dr>=2) x2.push(T('στη βύθιση παρασύρεται ~','drifts ~')+Math.round(b.dr+b.bow)+' m'); if(b.rk) x2.push(T('μάζεμα πάνω από βράχια ','retrieve over rock ')+b.rk.a+'–'+b.rk.b+' m: '+T('κράτα ψηλά','keep it high'));
    if(p.time) x2.push('⏱ '+T('καλύτερα ','best ')+hm(p.time.a)+'–'+hm(p.time.b)); if(!p.cal) x2.push(T('συνηθισμένη βολή (βαθμονόμησε το σετ σου)','typical cast (calibrate your set)'));
    if(x2.length) bx.append(h('small',{class:'scaimx',text:x2.join(' · ')})); }
  if(p.near){ bx.append(h('button',{type:'button',class:'chip sm scnear',text:T('Ίσως καλύτερα ','Maybe better ')+Math.round(p.near.r)+' m '+dirW(p.near.a)+' · '+T('έλεγξε πρόσβαση και ασφάλεια','check access & safety'),onclick:function(){ SEC()._moveTo(p.near.lat,p.near.lon); }})); }
  bx.append(h('small',{class:'scaimi',text:T('Ενδεικτικό: άνεμος από πρόγνωση, ρεύμα από μοντέλο ~4 km.','Indicative: forecast wind, ~4 km current model.')})); }
function lureCard(pan,p){ var bx=pan.querySelector('.sclure'); if(!bx) return; if(!p||p.unsafe||(!p.best&&!p.line)){ bx.hidden=true; return; } var lt=lureText(p), rw=rodWarn(lt); bx.hidden=false;
  bx.replaceChildren(h('img',{src:lt.img,alt:'',loading:'lazy'}),h('div',null,h('b',{text:T('Βάλε: ','Use: ')+lt.t}),h('small',{text:lt.s}),h('small',{class:'sclsrc',text:(lt.n?lt.n+' · ':'')+lt.src}),rw?h('small',{class:'sclwarn',text:rw}):null)); }
function tiles(pan,p){ var bx=pan.querySelector('.sctiles'); if(!bx) return; var X=H(), sk=X.skyAt(S.t||0)||{}, r=p&&p.risk, cp=S.cop, U=window.AlkyonUnits, t0=cp&&cp.P&&cp.P[0]?cp.P[0].t:null;
  var tl=function(cls,ic,a,b){ return h('div',{class:'sctl1 '+(cls||'')},h('b',{text:ic+' '+a}),h('small',{text:b})); }, out=[];
  if(r) out.push(tl(r.lv,'🪨',r.lv==='red'?T('Κίνδυνος','Danger'):r.lv==='amber'?T('Προσοχή','Caution'):T('Χαμηλός κίνδυνος','Low risk'),T('κύμα ','waves ')+num(r.hs)+' m · '+T('εκτίμηση','estimate')));
  if(sk.ill!=null) out.push(tl('','🌙',T('Φεγγάρι ','Moon ')+Math.round(sk.ill)+'%',sk.ph==='dark'?T('σκοτάδι','dark'):sk.ph==='moon'?T('φως φεγγαριού','moonlight'):sk.ph==='dusk'?T('σούρουπο','dusk'):T('μέρα','day')));
  if(t0!=null) out.push(tl('','💧',U&&U.temp?U.temp(t0,1):num(t0)+'°',cp.th?T('θερμοκλινές ~','thermocline ~')+Math.round(cp.th.top)+' m':T('νερό','water')));
  bx.hidden=!out.length; bx.replaceChildren.apply(bx,out); }
function zonesTidy(pan){ var z=pan.querySelector('.sczones'); if(!z||z.hidden) return; var seen={}, t=tgs().map(function(x){ return String(x).toLowerCase(); }), hid=0;
  [].forEach.call(z.querySelectorAll('.sczsp'),function(bn){ var nm=((bn.querySelector('b')||{}).textContent||'').trim(), k=nm.toLowerCase(), tg=t.some(function(x){ return x&&(k.indexOf(x)>=0||x.indexOf(k)>=0); });
    bn.classList.toggle('tgt',tg); var dup=!!seen[k]; seen[k]=1; var hide=dup||(t.length&&!tg&&!z.classList.contains('all')); bn.hidden=hide; if(hide&&!dup) hid++; });
  var mb=z.querySelector('.sczmore'); if(mb) mb.remove(); if(hid&&t.length) z.append(h('button',{type:'button',class:'chip sm sczmore',text:'+ '+hid+T(' ακόμα συνηθισμένα εδώ',' more usually found here'),onclick:function(){ z.classList.add('all'); zonesTidy(pan); }})); }
function info(pan){ S=SEC().state(); if(!S) return; var p=getPlan(); chips(pan); aimCard(pan,p); lureCard(pan,p); tiles(pan,p); zonesTidy(pan); if(redraw){ redraw=false; setTimeout(function(){ if(SEC().state()) SEC()._draw(); },0); } }
/* ---------- γράφημα ---------- */
function chart(c,o){ S=SEC().state(); var p=plan; if(!S||!p||!p.line||p.line.bad) return; var e=p.line, X0=o.X, x=X0(e.x), ys=o.Y(-o.lvl), yb=o.Y(e.z-o.lvl), good=p.best&&Math.abs(((S.brg-p.best.b+540)%360)-180)<=4;
  var col=good?'#3ccf8e':'#ffd23f'; c.save(); c.strokeStyle=col; c.lineWidth=2.5; c.setLineDash([5,4]); c.beginPath(); c.moveTo(x,ys); c.lineTo(x,yb); c.stroke(); c.setLineDash([]);
  c.fillStyle=col; c.beginPath(); c.arc(x,yb,6,0,7); c.fill(); c.strokeStyle='#06231a'; c.lineWidth=2; c.stroke();
  if(e.dr>=1&&e.de){ var dx=e.dr*Math.cos(((p.ctx.cur?p.ctx.cur.dir:0)-S.brg)*D2R); c.strokeStyle='#4fd8ff'; c.lineWidth=2; c.setLineDash([3,3]); c.beginPath(); c.moveTo(x,ys+4); c.quadraticCurveTo(x,(ys+yb)/2,X0(Math.max(0,Math.min(S.L,e.x+dx))),yb-6); c.stroke(); c.setLineDash([]); }
  var t=(good?T('Καλύτερο σημείο · ','Best spot · '):T('Πέφτει · ','Lands · '))+num(e.z)+' m'; c.font='800 11px system-ui,sans-serif'; var w=c.measureText(t).width+14, lx=Math.max(o.pl,Math.min(o.W-o.pr-w,x-w/2));
  c.fillStyle=col; c.beginPath(); if(c.roundRect) c.roundRect(lx,ys+12,w,20,10); else c.rect(lx,ys+12,w,20); c.fill(); c.fillStyle='#06231a'; c.textAlign='left'; c.fillText(t,lx+7,ys+26); c.restore(); }
/* ---------- χάρτης ---------- */
function arrow(deg,col,len,dash){ var w=len+12, c2=w/2; return '<svg width="'+w+'" height="'+w+'" viewBox="0 0 '+w+' '+w+'" style="transform:rotate('+deg+'deg)"><path d="M'+c2+' '+(len+6)+' L'+c2+' 14" stroke="'+col+'" stroke-width="3" stroke-linecap="round"'+(dash?' stroke-dasharray="5 4"':'')+'/><path d="M'+c2+' 3 L'+(c2-7)+' 15 L'+(c2+7)+' 15 Z" fill="'+col+'"/></svg>'; }
function mapLayer(lay){ S=SEC().state(); var X=H(), L=window.L; if(!S||!lay||!L||!X) return; var map=window.AlkyonCore&&window.AlkyonCore.map&&window.AlkyonCore.map(); if(ml){ try{ ml.remove(); }catch(e){} } ml=L.layerGroup().addTo(lay);
  var p=plan||getPlan(), wd=X.windNow(), cur=X.curAt(S.t||0), ic=function(html,w,hh,ax,ay){ return L.divIcon({className:'scam',html:html,iconSize:[w,hh],iconAnchor:[ax,ay]}); };
  if(wd&&wd.kn>=1) [[S.brg-35,S.L*0.45],[S.brg+35,S.L*0.7]].forEach(function(a){ var q=X.fwd(S.lat,S.lon,(a[0]+360)%360,a[1]); if(depthAt(q[0],q[1])) L.marker(q,{interactive:false,keyboard:false,icon:ic(arrow((wd.dir+180)%360,'rgba(255,255,255,.92)',30),42,42,21,21)}).addTo(ml); });
  if(cur&&cur.kn>=0.05) [[S.brg+60,S.L*0.5],[S.brg+25,S.L*0.85]].forEach(function(a){ var q=X.fwd(S.lat,S.lon,(a[0]+360)%360,a[1]); if(depthAt(q[0],q[1])) L.marker(q,{interactive:false,keyboard:false,icon:ic(arrow(cur.dir,'#4fd8ff',24,true),36,36,18,18)}).addTo(ml); });
  if(p&&p.line&&!p.line.bad&&!p.unsafe){ var e=p.line, pts=[]; for(var i=0;i<=24;i++){ var f=i/24, a=X.fwd(S.lat,S.lon,S.brg,e.x*f), off=Math.abs(e.y)*Math.pow(f,1.8); pts.push(off>=0.3?X.fwd(a[0],a[1],(S.brg+(e.y>0?90:270))%360,off):a); }
    var good=p.best&&Math.abs(((S.brg-p.best.b+540)%360)-180)<=4, col=good?'#3ccf8e':'#ffd23f';
    L.polyline(pts,{color:'#06231a',weight:7,opacity:.5,interactive:false}).addTo(ml); L.polyline(pts,{color:col,weight:4,dashArray:'8 6',interactive:false}).addTo(ml);
    L.marker(e.ll,{interactive:false,keyboard:false,icon:ic('<i class="scpin'+(good?'':' y')+'"></i><b class="scpinl'+(good?'':' y')+'">'+(good?T('Πέφτει εδώ','Lands here'):T('Πέφτει','Lands'))+' · '+num(e.z)+' m</b>',36,36,18,18)}).addTo(ml);
    if(e.dr>=1&&e.de){ L.polyline([e.ll,e.de],{color:'#4fd8ff',weight:3,dashArray:'4 4',interactive:false}).addTo(ml); }
    if(p.best&&!good){ var bq=X.fwd(S.lat,S.lon,p.best.b,p.best.x); L.polyline([[S.lat,S.lon],bq],{color:'#3ccf8e',weight:2,opacity:.55,dashArray:'2 6',interactive:false}).addTo(ml); L.marker(bq,{keyboard:false,icon:ic('<b class="scbest">'+T('καλύτερα ','better ')+dirW(p.best.b)+' ›</b>',100,26,-16,44)}).on('click',function(){ SEC()._setBrg(p.best.b); }).addTo(ml); } }
  if(map){ var host=map.getContainer(); if(!pills||!host.contains(pills)){ pills=h('div',{class:'scpills'}); host.append(pills); }
    pills.replaceChildren.apply(pills,[wd&&wd.kn>=1?h('span',{class:'scpw',text:'🌬 '+dirW(wd.dir)+' '+Math.round(wd.kn)+' kn'+(wd.gust!=null&&wd.gust>=wd.kn+5?' · '+T('ριπές ','gusts ')+Math.round(wd.gust):'')}):null,cur?h('span',{class:'scpc',text:'🌊 '+num(cur.kn,cur.kn<1?2:1)+' kn · '+T('ενδεικτικό','indicative')}):null].filter(Boolean)); } }
function closeAll(){ if(ml){ try{ ml.remove(); }catch(e){} ml=null; } if(pills){ pills.remove(); pills=null; } S=null; plan=null; pkey=''; }
/* ---------- πυξίδα: δόνηση στην προτεινόμενη κατεύθυνση ---------- */
function ori(hd){ var p=plan; if(!p||!p.best) return; var d=Math.abs(((hd-p.best.b+540)%360)-180); if(d<=5&&!buzz){ buzz=true; try{ if(navigator.vibrate) navigator.vibrate(80); }catch(e){} } else if(d>10) buzz=false; }
function open(st){ S=st; plan=null; pkey=''; buzz=false; if(!S.tg){ var t=fromTrip()||ls.get(KTG,null)||(S.band&&S.band.sp?[S.band.sp]:[]); S.tg=(t||[]).slice(0,3); } if(S.tg.length) bandFromTg(); }
B.sectAim={open:open,info:info,chart:chart,map:mapLayer,ori:ori,close:closeAll,dim:function(){ return !!(plan&&(plan.best||plan.line)); },_plan:function(){ return getPlan(); },_grp:grpOf,_setTg:setTg};
})();

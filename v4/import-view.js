/* Alkyon 4 · Εισαγωγή από plotter, GPS και ρολόι κατάδυσης.
   - GPX (Garmin, Lowrance, Simrad, Raymarine, Humminbird, Navionics, OpenCPN): waypoints → σημεία (με βάθος αν υπάρχει), tracks → έξοδοι με διαδρομή
   - KML (Google Earth / My Maps): Placemark σημεία → σημεία, γραμμές → διαδρομές
   - CSV: στήλες γεωγραφικό πλάτος / μήκος / όνομα / βάθος (αναγνωρίζονται αυτόματα)
   - FIT / UDDF (Garmin Descent, Suunto, Shearwater κ.ά.): καταδύσεις, με τον κοινό κώδικα της κλασικής (../divelog.js, alkyon-dives)
   Όλα γίνονται στο κινητό, τίποτα δεν στέλνεται. Πριν την αποθήκευση δείχνει προεπισκόπηση και παραλείπει διπλά. */
(function(){
'use strict';
var B=window.AK, h=B.h, T=B.T, EN=B.EN, ls=B.ls;
function S(){ return B.store; }
function num(v){ v=parseFloat(String(v).replace(',','.')); return isFinite(v)?v:null; }
function km(a,b,c,d){ var R=Math.PI/180, dl=(c-a)*R, dn=(d-b)*R, x=Math.sin(dl/2)*Math.sin(dl/2)+Math.cos(a*R)*Math.cos(c*R)*Math.sin(dn/2)*Math.sin(dn/2); return 12742*Math.asin(Math.min(1,Math.sqrt(x))); }
function ok(la,lo){ return la!=null&&lo!=null&&Math.abs(la)<=90&&Math.abs(lo)<=180&&!(la===0&&lo===0); }
function kids(el,name){ return [].slice.call(el.getElementsByTagName('*')).filter(function(n){ return (n.localName||n.nodeName).toLowerCase()===name; }); }
function txt(el,name){ var n=kids(el,name)[0]; return n?(n.textContent||'').trim():''; }
/* βάθος σε waypoint: Garmin gpxx:Depth, Lowrance/Humminbird *depth*, ή αρνητικό ύψος (ele) */
function depthOf(el){ var d=null; [].slice.call(el.getElementsByTagName('*')).some(function(n){ var nm=(n.localName||n.nodeName).toLowerCase(); if(/depth/.test(nm)){ var v=num(n.textContent); if(v!=null){ d=Math.abs(v); return true; } } return false; });
  if(d==null){ var e=num(txt(el,'ele')); if(e!=null&&e<0) d=Math.abs(e); } return d!=null&&d>0&&d<3000?Math.round(d*10)/10:null; }
function thin(pts){ if(pts.length<=400) return pts; var k=Math.ceil(pts.length/400); return pts.filter(function(_,i){ return i%k===0||i===pts.length-1; }); }
function trackOf(name,pts){ var m=0; for(var i=1;i<pts.length;i++) m+=km(pts[i-1][0],pts[i-1][1],pts[i][0],pts[i][1]);
  var ts=pts.map(function(p){ return p[2]; }).filter(Boolean); return {name:name||'',pts:thin(pts.map(function(p){ return [+p[0].toFixed(5),+p[1].toFixed(5)]; })),km:Math.round(m*10)/10,t0:ts.length?Math.min.apply(null,ts):null,t1:ts.length?Math.max.apply(null,ts):null,n:pts.length}; }

function parseGpx(text){ var x=new DOMParser().parseFromString(text,'application/xml'); if(x.getElementsByTagName('parsererror').length) throw new Error('xml');
  var out={wp:[],tr:[]};
  kids(x,'wpt').forEach(function(w){ var la=num(w.getAttribute('lat')), lo=num(w.getAttribute('lon')); if(!ok(la,lo)) return; out.wp.push({name:txt(w,'name')||txt(w,'desc')||'',notes:txt(w,'desc')||txt(w,'cmt')||'',lat:la,lon:lo,depth:depthOf(w),sym:txt(w,'sym')}); });
  kids(x,'trk').forEach(function(t){ var pts=[]; kids(t,'trkpt').forEach(function(p){ var la=num(p.getAttribute('lat')), lo=num(p.getAttribute('lon')), tm=Date.parse(txt(p,'time'))||null; if(ok(la,lo)) pts.push([la,lo,tm]); }); if(pts.length>1) out.tr.push(trackOf(txt(t,'name'),pts)); });
  kids(x,'rte').forEach(function(r){ var pts=[]; kids(r,'rtept').forEach(function(p){ var la=num(p.getAttribute('lat')), lo=num(p.getAttribute('lon')); if(ok(la,lo)) pts.push([la,lo,null]); }); if(pts.length>1) out.tr.push(trackOf(txt(r,'name')||T('Πορεία','Route'),pts)); });
  return out; }
function parseKml(text){ var x=new DOMParser().parseFromString(text,'application/xml'); if(x.getElementsByTagName('parsererror').length) throw new Error('xml');
  var out={wp:[],tr:[]};
  kids(x,'placemark').forEach(function(pm){ var nm=txt(pm,'name'), ds=txt(pm,'description').replace(/<[^>]+>/g,' ').trim();
    kids(pm,'point').forEach(function(pt){ var c=txt(pt,'coordinates').split(','); var lo=num(c[0]), la=num(c[1]), al=num(c[2]); if(ok(la,lo)) out.wp.push({name:nm,notes:ds,lat:la,lon:lo,depth:al!=null&&al<0?Math.abs(al):null}); });
    kids(pm,'linestring').forEach(function(ln){ var pts=txt(ln,'coordinates').split(/\s+/).map(function(s){ var c=s.split(','); return [num(c[1]),num(c[0]),null]; }).filter(function(p){ return ok(p[0],p[1]); }); if(pts.length>1) out.tr.push(trackOf(nm,pts)); }); });
  return out; }
/* csv-dms (5/12/2026): συντεταγμένη από κελί όπως τη γράφει το plotter. Καθαρός δεκαδικός (34.7458 / 34,7458) διαβάζεται όπως πριν·
   μοίρες/λεπτά/δευτερόλεπτα, N/S/E/W ή NMEA DDMM.mmm (34°45.000'N, 34 45.000N, N34°45'00", 33.5S, 3445.000) από το AlkyonCoord.parse,
   τον ίδιο αναγνώστη της φόρμας σημείου. Πριν: κρατούσε μόνο τον πρώτο αριθμό (34°45.000'N → 34°00', 33.5S → +33.5). */
function coordCell(v,axis){ var s=String(v==null?'':v).trim(), P=window.AlkyonCoord, lim=axis==='lat'?90:180;
  if(/^[-+]?\d+(?:[.,]\d+)?$/.test(s)){ var x=num(s); if(x!=null&&Math.abs(x)<=lim) return x; }
  if(P&&P.parse&&s){ var y=P.parse(s,axis); if(isFinite(y)) return y; }
  return /^[-+]?\d+(?:[.,]\d+)?$/.test(s)?num(s):null; }
/* csv-hemi (5/12/2026): το γράμμα N/S/E/W σε δική του στήλη (N/S, NS, E/W, EW, lat dir, lon dir, hemisphere, ημισφαίριο) ή χωρίς τίτλους
   «34.75,N,32.40,E» όπως στο NMEA. Το γράμμα μπαίνει στην τιμή και τη διαβάζει το AlkyonCoord.parse. Γράμμα που δεν ταιριάζει
   (E/W σε πλάτος, N/S σε μήκος, άλλο γράμμα από αυτό της τιμής, «-» με N/E) → null → η γραμμή παραλείπεται. Κενή στήλη → όπως πριν. */
function isHemiHead(h){ return /^(n\/s|ns|n-s|s\/n|e\/w|ew|e-w|w\/e|hemi|hemisphere|ημισφαίριο|ημισφαιριο)$/.test(h)||/^(lat|lon|lng|long|latitude|longitude|πλάτος|μήκος)[ _.\-]*(dir|direction|hemi|hemisphere|ref|ns|ew|n\/s|e\/w)$/.test(h)||/hemisphere|ημισφαίρι|ημισφαιρι/.test(h); }
function hemiCols(hd,iLa,iLo){ var hLa=-1, hLo=-1;
  hd.forEach(function(h,i){ if(!isHemiHead(h)) return;
    var ax=/n\/s|^ns$|n-s|s\/n|^lat|^πλάτος/.test(h)?'lat':/e\/w|^ew$|e-w|w\/e|^lon|^lng|^long|^μήκος/.test(h)?'lon':i===iLa+1?'lat':i===iLo+1?'lon':null;
    if(ax==='lat'&&hLa<0) hLa=i; else if(ax==='lon'&&hLo<0) hLo=i; });
  return [hLa,hLo]; }
function withHemi(v,h,axis){ var s=String(v==null?'':v).trim(), L=String(h==null?'':h).trim().toUpperCase(); if(!L) return s;
  if(!(axis==='lat'?/^[NS]$/:/^[EW]$/).test(L)) return null;
  var has=s.toUpperCase().match(/[NSEW]/); if(has) return has[0]===L?s:null;
  if(/^\s*[-−–]/.test(s)){ if(L==='N'||L==='E') return null; s=s.replace(/^\s*[-−–]\s*/,''); }
  return s+L; }
function parseCsv(text){ var lines=text.replace(/^﻿/,'').split(/\r?\n/).filter(function(l){ return l.trim(); }); if(!lines.length) throw new Error('empty');
  var sep=(lines[0].match(/;/g)||[]).length>(lines[0].match(/,/g)||[]).length?';':lines[0].indexOf('\t')>=0?'\t':',';
  function cells(l){ var o=[], cur='', q=false; for(var i=0;i<l.length;i++){ var ch=l[i]; if(ch==='"'){ if(q&&l[i+1]==='"'){ cur+='"'; i++; } else q=!q; } else if(ch===sep&&!q){ o.push(cur); cur=''; } else cur+=ch; } o.push(cur); return o.map(function(s){ return s.trim(); }); }
  var hd=cells(lines[0]).map(function(s){ return s.toLowerCase(); });
  var find=function(re){ for(var i=0;i<hd.length;i++) if(re.test(hd[i])&&!isHemiHead(hd[i])) return i; return -1; };
  var iLa=find(/^(lat|latitude|πλάτος|y)$|lat/), iLo=find(/^(lon|lng|long|longitude|μήκος|x)$|lon|lng/), iN=find(/name|όνομα|title|label|ident/), iD=find(/depth|βάθος/), iNo=find(/note|desc|comment|σημείωσ|σχόλ/), start=1, hc=hemiCols(hd,iLa,iLo), hLa=hc[0], hLo=hc[1];
  if(iLa<0||iLo<0){ var c0=cells(lines[0]); iLa=0; iLo=1; iN=2; iD=-1; iNo=-1; hLa=hLo=-1; start=num(c0[0])!=null?0:1;
    var c1=cells(lines[start]||'');
    if(/^[NS]$/i.test(c1[1]||'')&&/^[EW]$/i.test(c1[3]||'')){ hLa=1; iLo=2; hLo=3; iN=4; } }
  var out={wp:[],tr:[]};
  lines.slice(start).forEach(function(l){ var c=cells(l), vLa=hLa>=0?withHemi(c[iLa],c[hLa],'lat'):c[iLa], vLo=hLo>=0?withHemi(c[iLo],c[hLo],'lon'):c[iLo];
    if(vLa==null||vLo==null) return;
    var la=coordCell(vLa,'lat'), lo=coordCell(vLo,'lon');
    if(ok(la,lo)) out.wp.push({name:iN>=0?c[iN]||'':'',notes:iNo>=0?c[iNo]||'':'',lat:la,lon:lo,depth:iD>=0&&num(c[iD])!=null?Math.abs(num(c[iD])):null}); });
  return out; }

/* 2/12/2026 (Dinos): Furuno. Τα TZtouch / TZtouch2 / TZtouch3 / GP-1871F βγάζουν GPX (προτιμάται, το διαβάζει το parseGpx) ή «CSV» μορφής NavNet 3D:
   πρώτη γραμμή «WP,<major>,<minor>», μετά ID, ομάδα, εμφάνιση, πλάτος (DD-MM.mmmmN), μήκος (DDD-MM.mmmmE), όνομα, σχόλιο, θερμ. (0,1 °C), βάθος (0,01 m), …
   Τα παλιά GP (π.χ. GP-33/39) γράφουν γραμμές NMEA «$PFEC,GPwpl,ddmm.mm,N,dddmm.mm,E,ΟΝΟΜΑ,…». Το «_rte.csv» έχει μόνο αριθμούς σημείων, όχι θέσεις. */
function furLL(s,neg){ s=String(s||'').trim().toUpperCase(); if(!s) return null; var m=/^(\d{1,3})-(\d{1,2}(?:\.\d+)?)-?([NSEW])?$/.exec(s), v;
  if(m) v=+m[1]+(+m[2])/60; else { var n=num(s.replace(/[NSEW]$/,'')); if(n==null) return null; v=n; m=[0,0,0,(/[NSEW]$/.exec(s)||[''])[0]]; }
  if(m[3]==='S'||m[3]==='W'||neg) v=-v; return v; }
function nmeaLL(v,h){ var n=num(v); if(n==null) return null; var d=Math.floor(n/100), r=d+(n-d*100)/60; return (h==='S'||h==='W')?-r:r; }
function isFuruno(t){ var l=t.replace(/^﻿/,'').split(/\r?\n/).filter(function(x){ return x.trim()&&!/^\s*#/.test(x); }); return !!l.length&&(/^\s*(WP|RT)\s*,\s*\d+/i.test(l[0])||/\$PFEC,GPwpl/i.test(t)); }
function parseFuruno(text){ var out={wp:[],tr:[]}, L=text.replace(/^﻿/,'').split(/\r?\n/);
  if(/\$PFEC,GPwpl/i.test(text)){ L.forEach(function(l){ var c=l.split('*')[0].split(','); if(!/GPwpl/i.test(c[1]||'')) return; var la=nmeaLL(c[2],(c[3]||'').trim().toUpperCase()), lo=nmeaLL(c[4],(c[5]||'').trim().toUpperCase());
    if(ok(la,lo)) out.wp.push({name:(c[6]||'').trim(),notes:(c[8]||'').replace(/^@./,'').trim(),lat:la,lon:lo,depth:null}); }); return out; }
  var data=L.filter(function(x){ return x.trim()&&!/^\s*#/.test(x); }); if(!data.length) return out;
  if(/^\s*RT\s*,/i.test(data[0])){ var e=new Error('furuno-rte'); throw e; }
  data.slice(1).forEach(function(l){ var c=l.split(',').map(function(x){ return x.replace(/^"|"$/g,'').trim(); }); var la=furLL(c[3]), lo=furLL(c[4]);
    if(!ok(la,lo)) return; var dp=num(c[8]); out.wp.push({name:c[5]||'',notes:c[6]||'',lat:la,lon:lo,depth:dp!=null&&dp>0&&dp<300000?Math.round(dp/10)/10:null}); });
  return out; }

/* ---------- import-registry (5/12/2026): οι μορφές ως parsers στο κοινό μητρώο (v4/import-registry.js, περιοχή «plotter") ----------
   Ίδια σειρά και ίδιοι κανόνες με πριν:
   1) από το όνομα: FIT και UDDF (καταδύσεις, αν υπάρχει το divelog.js), κλειστές μορφές κατασκευαστή (μόνο μήνυμα)
   2) από όνομα και κείμενο: KML (.kml ή <kml στην αρχή), Furuno (.csv/.txt με γραμμή WP/RT ή $PFEC,GPwpl), CSV (.csv/.txt), αλλιώς GPX */
var REG=window.AlkImport;
var PLOTTER=[
  {id:'fit',label:'FIT (ρολόι κατάδυσης)',kind:'dive',match:function(n){ return /\.fit$/.test(n)&&!!window.AlkyonDiveLog; },read:function(buf){ return AlkyonDiveLog.parseFit(buf); },provides:['position','time','depth','meta']},
  {id:'uddf',label:'UDDF (ρολόι κατάδυσης)',kind:'dive',match:function(n){ return /\.uddf$/.test(n)&&!!window.AlkyonDiveLog; },read:function(txt){ return AlkyonDiveLog.parseUddf(txt); },provides:['position','time','depth','meta']},
  {id:'closed',label:'κλειστή μορφή κατασκευαστή',kind:'closed',match:function(n){ return /\.(kmz|usr|adm|fsh|gdb|tzd|tzx)$/.test(n); },read:function(){ return null; },provides:[]},
  {id:'kml',label:'KML',needsText:true,match:function(n,t){ return /\.kml$/.test(n)||(t!=null&&/<kml[\s>]/i.test(t.slice(0,500))); },read:parseKml,provides:['position','depth','route','meta']},
  {id:'furuno',label:'Furuno CSV / NMEA',needsText:true,match:function(n,t){ return /\.csv$|\.txt$/.test(n)&&t!=null&&isFuruno(t); },read:parseFuruno,provides:['position','depth','meta']},
  {id:'csv',label:'CSV',needsText:true,match:function(n){ return /\.csv$|\.txt$/.test(n); },read:parseCsv,provides:['position','depth','meta']},
  {id:'gpx',label:'GPX',needsText:true,match:function(){ return true; },read:parseGpx,provides:['position','time','depth','route','meta']}];
PLOTTER.forEach(function(p){ p.area='plotter'; p.needsText=!!p.needsText; if(REG) REG.add(p); });
function pick(name,text){ if(REG) return REG.pick('plotter',name,text);
  var n=String(name||'').toLowerCase(), i; for(i=0;i<PLOTTER.length;i++) if(!PLOTTER[i].needsText&&PLOTTER[i].match(n,null)) return PLOTTER[i]; if(text==null) return null;
  for(i=0;i<PLOTTER.length;i++) if(PLOTTER[i].match(n,text)) return PLOTTER[i]; return null; }

/* ---------- αποθήκευση ---------- */
function existsSpot(w){ return S().raw('spots').some(function(s){ return !s.deleted&&typeof s.lat==='number'&&km(s.lat,s.lon,w.lat,w.lon)<0.03&&(!w.name||!s.name||String(s.name).toLowerCase()===String(w.name).toLowerCase()); }); }
function existsTrip(t){ return S().raw('trips').some(function(x){ return !x.deleted&&t.t0&&x.startMs&&Math.abs(x.startMs-t.t0)<60000; }); }
function day(ms){ var d=new Date(ms); return d.getFullYear()+'-'+B.pad(d.getMonth()+1)+'-'+B.pad(d.getDate()); }
function saveAll(res,sel,src){ var ns=0, nt=0;
  res.wp.forEach(function(w,i){ if(!sel.wp[i]) return; var o={name:(w.name||T('Σημείο','Spot')+' '+(i+1)).slice(0,60),lat:+w.lat.toFixed(6),lon:+w.lon.toFixed(6),type:'',notes:[w.notes,src?T('Εισαγωγή: ','Imported: ')+src:''].filter(Boolean).join(' · ').slice(0,300)}; if(w.depth!=null) o.depth=w.depth; S().save('spots',o); ns++; });
  res.tr.forEach(function(t,i){ if(!sel.tr[i]) return; var t0=t.t0||Date.now(), t1=t.t1||t0, mid=t.pts[Math.floor(t.pts.length/2)];
    S().save('trips',{date:day(t0),spot:(t.name||T('Διαδρομή','Track')).slice(0,60),startMs:t.t0||undefined,endMs:t.t1||undefined,manual:!t.t0,count:0,kg:0,km:t.km,track:t.pts,lat:mid[0],lon:mid[1],notes:T('Εισαγωγή διαδρομής','Imported track')+(src?': '+src:'')}); nt++; });
  return {ns:ns,nt:nt}; }

/* ---------- προεπισκόπηση ---------- */
function preview(res,file,sh0){
  var sel={wp:res.wp.map(function(w){ return !existsSpot(w); }),tr:res.tr.map(function(t){ return !existsTrip(t); })}, body=h('div',{class:'bform'}), sh;
  var dupW=sel.wp.filter(function(v){ return !v; }).length, dupT=sel.tr.filter(function(v){ return !v; }).length;
  function line(on,title,sub,fn){ var cb=h('input',{type:'checkbox',checked:on}); cb.addEventListener('change',function(){ fn(cb.checked); count(); }); return h('label',{class:'imrow'},cb,h('span',{class:'tx'},h('b',{text:title}),h('small',{text:sub}))); }
  var go=h('button',{class:'btn pri full',type:'button'});
  function count(){ var a=sel.wp.filter(Boolean).length, b=sel.tr.filter(Boolean).length; go.textContent=T('Εισαγωγή ','Import ')+[a?a+' '+T(a===1?'σημείου':'σημείων',a===1?'spot':'spots'):'',b?b+' '+T(b===1?'διαδρομής':'διαδρομών',b===1?'track':'tracks'):''].filter(Boolean).join(T(' και ',' and ')); go.disabled=!a&&!b; }
  body.append(h('p',{class:'sub',text:file.name+' · '+res.wp.length+' '+T('σημεία','waypoints')+' · '+res.tr.length+' '+T('διαδρομές','tracks')+((dupW||dupT)?' · '+(dupW+dupT)+T(' υπάρχουν ήδη (δεν επιλέχθηκαν)',' already exist (not selected)'):'')}));
  if(res.wp.length){ var l1=h('div',{class:'imlist'}); res.wp.slice(0,300).forEach(function(w,i){ l1.append(line(sel.wp[i],w.name||T('Σημείο ','Spot ')+(i+1),(window.AlkyonCoord?AlkyonCoord.fmt(w.lat,w.lon):w.lat.toFixed(5)+', '+w.lon.toFixed(5))+(w.depth!=null?' · '+w.depth+' m':'')+(sel.wp[i]?'':' · '+T('υπάρχει ήδη','already exists')),function(v){ sel.wp[i]=v; })); });
    body.append(h('h3',{class:'h3',text:T('Σημεία (waypoints)','Waypoints')}),l1); }
  if(res.tr.length){ var l2=h('div',{class:'imlist'}); res.tr.forEach(function(t,i){ l2.append(line(sel.tr[i],t.name||T('Διαδρομή ','Track ')+(i+1),(t.t0?new Date(t.t0).toLocaleString(EN?'en-GB':'el-GR',{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'})+' · ':'')+t.km+' km · '+t.n+T(' σημεία',' points'),function(v){ sel.tr[i]=v; })); });
    body.append(h('h3',{class:'h3',text:T('Διαδρομές → έξοδοι','Tracks → trips')}),l2); }
  go.addEventListener('click',function(){ var r=saveAll(res,sel,file.name); sh.close(); if(sh0) sh0.close(true); B.toast(T('Εισήχθησαν ','Imported ')+r.ns+T(' σημεία και ',' spots and ')+r.nt+T(' διαδρομές.',' tracks.')); if(r.ns&&B.mapGo){ var w=res.wp.filter(function(_,i){ return sel.wp[i]; })[0]; if(w) setTimeout(function(){ B.mapGo(w.lat,w.lon,12); },400); } });
  count(); body.append(go); sh=B.sheet({title:T('Προεπισκόπηση εισαγωγής','Import preview'),body:body,stack:true});
}
function handle(file,msg,sh0){
  var n=(file.name||'').toLowerCase(); msg.textContent=T('Ανάγνωση…','Reading…');
  var P=pick(n,null);
  if(P&&P.kind==='dive'){
    var r=new FileReader(), fit=P.id==='fit'; r.onerror=function(){ msg.textContent=T('Δεν διαβάστηκε το αρχείο.','Could not read the file.'); };
    r.onload=function(){ try{ var res=P.read(r.result), a=ls.get('alkyon-dives',[])||[], id=String(res.start)+'-'+res.dives.length;
        if(a.some(function(s){ return s.id===id; })){ msg.textContent=T('Αυτό το αρχείο έχει ήδη εισαχθεί.','This file was already imported.'); return; }
        res.id=id; res.src=fit?'fit':'uddf'; res.name=(file.name||'').slice(0,60); a.push(res); ls.set('alkyon-dives',a);
        msg.textContent=T('Εισήχθησαν ','Imported ')+res.dives.length+T(' καταδύσεις. Φαίνονται στο Ημερολόγιο › Έξοδοι, με τύπο ψαρέματος «Ψαροντούφεκο».',' dives. They show in Logbook › Trips with the Spearfishing type.'); }
      catch(e){ msg.textContent=(e&&e.message==='nodives')?T('Δεν βρέθηκαν καταδύσεις (χρειάζονται δεδομένα βάθους). Αν είναι διαδρομή GPS από ρολόι, εξήγαγέ την ως GPX.','No dives found (depth data needed). If it is a GPS route from a watch, export it as GPX.'):T('Το αρχείο δεν αναγνωρίστηκε.','The file was not recognised.'); } };
    if(fit) r.readAsArrayBuffer(file); else r.readAsText(file); return; }
  if(P&&P.kind==='closed'){ msg.textContent=T('Αυτή η μορφή είναι κλειστή του κατασκευαστή. Από το plotter ή την εφαρμογή του κάνε εξαγωγή σε GPX και φέρε αυτό το αρχείο.','This is a closed manufacturer format. Export to GPX from the plotter or its app and import that file.'); return; }
  file.text().then(function(t){ var res=pick(n,t).read(t);
    if(!res.wp.length&&!res.tr.length){ msg.textContent=T('Δεν βρέθηκαν σημεία ή διαδρομές στο αρχείο.','No waypoints or tracks found in the file.'); return; }
    msg.textContent=''; preview(res,file,sh0); }).catch(function(e){ msg.textContent=e&&e.message==='furuno-rte'?T('Αυτό είναι αρχείο διαδρομών Furuno (_rte.csv) και δεν έχει θέσεις. Φέρε το αρχείο σημείων (_wpt.csv) ή κάνε εξαγωγή σε GPX.','This is a Furuno routes file (_rte.csv) and has no positions. Bring the waypoints file (_wpt.csv) or export to GPX.'):T('Το αρχείο δεν διαβάστηκε. Υποστηρίζονται GPX, KML, CSV (και Furuno), FIT και UDDF.','The file could not be read. GPX, KML, CSV (including Furuno), FIT and UDDF are supported.'); });
}
B.importSheet=function(){
  var msg=h('p',{class:'sub',role:'status'}), sh, f=h('input',{type:'file',accept:'.gpx,.kml,.kmz,.csv,.txt,.fit,.uddf,.usr,.adm,.tzd,application/gpx+xml,application/vnd.google-earth.kml+xml,text/csv',hidden:true});
  f.addEventListener('change',function(){ var x=f.files&&f.files[0]; f.value=''; if(x) handle(x,msg,sh); });
  function src(ic,t,d){ return h('div',{class:'imsrc'},h('span',{class:'imi',html:'<svg viewBox="0 0 24 24" aria-hidden="true">'+ic+'</svg>'}),h('span',{class:'tx'},h('b',{text:t}),h('small',{text:d}))); }
  var PL='<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M7 21h10M12 17v4M7 12l3-3 3 2 4-4"/>', WA='<circle cx="12" cy="12" r="6"/><path d="M9 3h6l1 3H8zM9 21h6l1-3H8zM12 9v3l2 1"/>', MP='<path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2z"/><path d="M9 4v14M15 6v14"/>', TB='<path d="M4 5h16v14H4zM4 10h16M10 5v14"/>';
  sh=B.sheet({page:true,title:T('Εισαγωγή από plotter ή ρολόι','Import from plotter or watch'),body:h('div',{class:'bform'},
    src(PL,T('Plotter / GPS · GPX','Plotter / GPS · GPX'),T('Garmin, Furuno, Lowrance, Simrad, Raymarine, Humminbird, Navionics. Σημεία → Τα σημεία μου, διαδρομές → Έξοδοι.','Garmin, Furuno, Lowrance, Simrad, Raymarine, Humminbird, Navionics. Waypoints → My spots, tracks → Trips.')),
    src(WA,T('Ρολόι κατάδυσης · FIT, UDDF','Dive watch · FIT, UDDF'),T('Garmin Descent, Suunto, Shearwater, Mares κ.ά. Βάθος και χρόνος κάθε κατάδυσης.','Garmin Descent, Suunto, Shearwater, Mares and others. Depth and time of each dive.')),
    src(MP,T('Google Earth / My Maps · KML','Google Earth / My Maps · KML'),T('Σημεία και γραμμές.','Points and lines.')),
    src(TB,T('Πίνακας · CSV','Spreadsheet · CSV'),T('Στήλες: πλάτος, μήκος, όνομα, βάθος (σε οποιαδήποτε σειρά). Και το CSV σημείων της Furuno (NavNet 3D / TZtouch, «_wpt.csv»).','Columns: latitude, longitude, name, depth (any order). Also Furuno waypoint CSV (NavNet 3D / TZtouch, “_wpt.csv”).')),
    h('label',{class:'btn pri full'},T('Διάλεξε αρχείο','Choose a file'),f),msg,
    B.plotterScan?h('button',{class:'btn full',type:'button',text:T('Φωτογραφία οθόνης plotter (AI)','Photo of a plotter screen (AI)'),onclick:function(){ sh.close(true); B.plotterScan(); }}):null,
    h('p',{class:'foot',text:T('Τα αρχεία διαβάζονται μόνο στο κινητό σου. Αν το plotter σώζει σε δική του μορφή (π.χ. Lowrance .usr, Garmin .adm, Furuno .tzd), κάνε εξαγωγή σε GPX από το μενού του ή από την εφαρμογή του (ActiveCaptain, Navico, RayConnect). Furuno TZtouch: Files › Export File Format › GPX.','Files are read only on your phone. If the plotter saves its own format (e.g. Lowrance .usr, Garmin .adm, Furuno .tzd), export to GPX from its menu or app (ActiveCaptain, Navico, RayConnect). Furuno TZtouch: Files › Export File Format › GPX.')}))});
};
B.importParse={gpx:parseGpx,kml:parseKml,csv:parseCsv,furuno:parseFuruno,isFuruno:isFuruno,pick:pick};
})();

/* Alkyon 4 · επιλογή θέσης με συντεταγμένες ή στον χάρτη (v31z521)
   Ίδια πεδία με την κλασική (AlkyonCoord: DD / DMS / DDM, επικόλληση συνδέσμου Google Maps),
   κουμπιά «Επικόλληση» και «Η θέση μου», και μικρός χάρτης με σταυρό για να το διαλέγεις με το δάχτυλο. */
(function(){
var B=window.AK, h=B.h, T=B.T;
var SAT='https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';
B.coordBox=function(lat,lon,opt){ opt=opt||{};
  var PC=window.AlkyonCoord, la=h('input',{type:'text',inputmode:'text','aria-label':T('Γεωγραφικό πλάτος','Latitude')}), lo=h('input',{type:'text',inputmode:'text','aria-label':T('Γεωγραφικό μήκος','Longitude')});
  var mapBox=h('div',{class:'cpmap',hidden:!opt.map}), mm=null, mk=null, quiet=false, msg=h('small',{class:'wn cpmsg'});
  /* nc251 (Dinos 12/12): ένα πεδίο για επικόλληση ολόκληρων συντεταγμένων ή link (κράτα πατημένο → Επικόλληση). Στο Android το κουμπί «Επικόλληση» συχνά δεν έχει πρόσβαση στο πρόχειρο. */
  var pst=h('input',{type:'text',class:'cppaste',inputmode:'text',autocomplete:'off',autocapitalize:'off',spellcheck:'false','aria-label':T('Επικόλλησε συντεταγμένες ή link','Paste coordinates or a link'),placeholder:T('Επικόλλησε συντεταγμένες ή link','Paste coordinates or a map link')});
  function pstGo(){ var t=String(pst.value||'').trim(); if(!t) return; var p=PC&&PC.parsePair?PC.parsePair(t):null; if(p){ set(p[0],p[1]); msg.textContent=''; pst.value=''; pst.placeholder=T('✓ Μπήκαν · επικόλλησε άλλες αν θες','✓ Filled in · paste others if you like'); } else if(t.length>6) msg.textContent=T('Δεν τις κατάλαβα. Δοκίμασε π.χ. 35.1856, 33.3823','Couldn’t read that. Try e.g. 35.1856, 33.3823'); }
  pst.addEventListener('paste',function(){ setTimeout(pstGo,30); }); pst.addEventListener('input',function(){ clearTimeout(pst._t); pst._t=setTimeout(pstGo,500); }); pst.addEventListener('change',pstGo);
  var row=h('div',{class:'cprow'},h('label',{class:'fld'},h('span',{text:T('Πλάτος','Latitude')}),la),h('label',{class:'fld'},h('span',{text:T('Μήκος','Longitude')}),lo));
  function get(){ if(PC&&PC.get) return PC.get(la,lo); var a=parseFloat(la.value), b=parseFloat(lo.value); return isNaN(a)||isNaN(b)?null:{lat:a,lon:b}; }
  function set(a,b,fromMap){ if(typeof a!=='number'||typeof b!=='number') return; if(PC&&PC.set) PC.set(la,lo,a,b); else { la.value=a.toFixed(5); lo.value=b.toFixed(5); } if(mm&&!fromMap){ quiet=true; mm.setView([a,b],Math.max(mm.getZoom(),13)); setTimeout(function(){ quiet=false; },400); } if(opt.onChange) opt.onChange(a,b); }
  function changed(){ var g=get(); if(g){ msg.textContent=''; if(mm){ quiet=true; mm.panTo([g.lat,g.lon]); setTimeout(function(){ quiet=false; },400); } if(opt.onChange) opt.onChange(g.lat,g.lon); } }
  if(PC&&PC.bind) PC.bind(la,lo,function(){ changed(); }); else { la.addEventListener('change',changed); lo.addEventListener('change',changed); }
  function openMap(){ mapBox.hidden=false; mb.setAttribute('aria-pressed','true'); if(mbl) mbl.textContent=mbT(); if(mm){ setTimeout(function(){ mm.invalidateSize(); },60); return; }
    var g=get()||B.lastPos()||{lat:35.0,lon:33.2}, el=h('div',{class:'cpmm'});
    mapBox.append(el,h('i',{class:'cpx','aria-hidden':'true'}),h('small',{class:'cphint',text:T('Μετακίνησε τον χάρτη: η θέση είναι στο κέντρο','Move the map: the position is at the centre')}));
    /* v31z532: φόρτωσε το Leaflet αν δεν έχει ανοίξει ακόμα ο Χάρτης */
    (window.L?Promise.resolve():(B.leaflet?B.leaflet():Promise.resolve())).catch(function(){}).then(function(){ setTimeout(function(){ if(!window.L||mm) return; mm=L.map(el,{zoomControl:false,attributionControl:false}).setView([g.lat,g.lon],13); L.tileLayer(SAT,{maxZoom:18}).addTo(mm);
      mm.on('moveend',function(){ if(quiet) return; var c=mm.getCenter(); set(+c.lat.toFixed(5),+c.lng.toFixed(5),true); });
      setTimeout(function(){ mm.invalidateSize(); },300); },50); }); }
  /* 1.9.44: ο χάρτης είναι ξεχωριστό, μεγάλο κουμπί (όχι κρυμμένος στο τέλος της σειράς) */
  var mbT=function(){ return mapBox.hidden?T('Διάλεξε στον χάρτη','Pick on the map'):T('Κλείσε τον χάρτη','Close the map'); };
  /* forms-1202 (Dinos 2/12/2026): «Διάλεξε στον χάρτη» ανοίγει ΜΕΓΑΛΟ χάρτη σε όλη την οθόνη (όπως η φόρμα ψαριού), όχι τον μικρό μέσα στη φόρμα.
     Η φόρμα μένει ανοιχτή από κάτω· «Εδώ» γράφει τις συντεταγμένες. Ο μικρός χάρτης μένει μόνο με opt.map (ανοιχτός από την αρχή). */
  var mb=h('button',{type:'button',class:'btn cpmapb','aria-pressed':String(!!opt.map),onclick:function(){ if(!opt.map&&B.bigPick){ var g=get()||(typeof lat==='number'?{lat:lat,lon:lon}:null)||B.lastPos(); B.bigPick({lat:g&&g.lat,lon:g&&g.lon,title:opt.bigTitle,ok:function(a,b){ set(a,b); try{ if(opt.onChange) opt.onChange(a,b); }catch(x){} }}); return; } if(mapBox.hidden) openMap(); else { mapBox.hidden=true; mb.setAttribute('aria-pressed','false'); } mbl.textContent=mbT(); }},h('i',{class:'cpmi',html:B.iconSvg?B.iconSvg('map'):''})), mbl=h('span',{text:T('Διάλεξε στον χάρτη','Pick on the map')}); mb.append(mbl);
  var tools=h('div',{class:'chips cptools'},
    h('button',{type:'button',class:'chip sm',text:'📋 '+T('Επικόλληση','Paste'),onclick:function(){ if(!navigator.clipboard||!navigator.clipboard.readText){ msg.textContent=T('Κράτα πατημένο το πεδίο «Πλάτος» και επικόλλησε εκεί.','Long-press the Latitude field and paste there.'); return; }
      navigator.clipboard.readText().then(function(t){ var p=PC&&PC.parsePair?PC.parsePair(t):null; if(p){ set(p[0],p[1]); msg.textContent=''; } else msg.textContent=T('Δεν βρήκα συντεταγμένες στο πρόχειρο.','No coordinates found on the clipboard.'); }).catch(function(){ msg.textContent=T('Δεν δόθηκε πρόσβαση στο πρόχειρο. Επικόλλησε στο πεδίο «Πλάτος».','No clipboard access. Paste into the Latitude field.'); }); }}),
    opt.noPos?null:h('button',{type:'button',class:'chip sm',text:'📍 '+T('Η θέση μου','My position'),onclick:function(){ msg.textContent=T('Βρίσκω τη θέση σου…','Finding your position…'); B.locate(8000).then(function(p){ if(p){ set(+p.lat.toFixed(5),+p.lon.toFixed(5)); msg.textContent=''; } else msg.textContent=T('Δεν βρέθηκε θέση.','No position found.'); }); }}),
    h('button',{type:'button',class:'chip sm',text:'📷 '+T('Από εικόνα','From image'),title:T('Screenshot ή φωτογραφία του plotter','Plotter screenshot or photo'),onclick:function(){ /* 1.9.18 */
      msg.textContent=''; B.loadScripts(['coordscan.js']).then(function(){ return B.coordScan.pick(); }).then(function(p){ if(p){ set(p.lat,p.lon); changed(); } }).catch(function(){ msg.textContent=T('Δεν φόρτωσε. Έλεγξε τη σύνδεση.','Did not load. Check the connection.'); }); }}),
    null);
  var el=h('div',{class:'cpbox'},pst,row,opt.noMap?null:mb,tools,h('small',{class:'note cpnote',text:T('Διάλεξε μορφή (όπως στο plotter σου) ή πάτα «Επικόλληση» για συντεταγμένες ή σύνδεσμο Google Maps από το πρόχειρο.','Pick the format (as on your plotter), or tap “Paste” for coordinates or a Google Maps link from the clipboard.')}),msg,mapBox);
  /* 1.9.55: η αρχική θέση μπαίνει μόνο αν στο μεταξύ δεν έχει δοθεί άλλη (αλλιώς έσβηνε το σημείο που διάλεξες στον μεγάλο χάρτη) */
  var setN=0, set0=set; set=function(){ setN++; return set0.apply(null,arguments); };
  if(typeof lat==='number'&&typeof lon==='number'){ var n0=setN; setTimeout(function(){ if(setN===n0) set0(lat,lon); },0); }
  if(opt.map) setTimeout(openMap,0);
  return {el:el,get:get,set:set,openMap:openMap};
};
/* forms-1202: μεγάλος χάρτης επιλογής σημείου σε όλη την οθόνη (ίδια εμφάνιση με το «Στον χάρτη» της φόρμας ψαριού: .bpov)·
   o = {lat, lon, title, ok(lat, lon)}. Δείχνει τα σημεία σου (★) και τα ψάρια σου για να βρίσκεις γρήγορα πού ήσουν. */
B.bigPick=function(o){ o=o||{}; var g0={lat:typeof o.lat==='number'?o.lat:35.0,lon:typeof o.lon==='number'?o.lon:33.2}, S=B.store;
  var fmt=function(a,b){ return window.AlkyonCoord&&AlkyonCoord.fmt?AlkyonCoord.fmt(a,b):a.toFixed(5)+', '+b.toFixed(5); };
  var el=h('div',{class:'bpm'}), rd=h('b',{class:'bprd'}), ov, mm=null;
  function close(){ try{ mm&&mm.remove(); }catch(x){} ov.remove(); }
  ov=h('div',{class:'bpov cpbig',role:'dialog','aria-modal':'true','aria-label':o.title||T('Διάλεξε σημείο','Pick a point')},el,h('i',{class:'bpx','aria-hidden':'true'}),
    h('div',{class:'bptop'},h('button',{type:'button',class:'iconbtn',html:B.iconSvg('close'),'aria-label':T('Κλείσιμο','Close'),onclick:close}),h('span',{text:o.title||T('Μετακίνησε τον χάρτη στο σημείο','Move the map to the spot')}),h('button',{type:'button',class:'iconbtn',html:B.iconSvg('gps'),'aria-label':T('Η θέση μου','My position'),onclick:function(){ B.locate(8000).then(function(p){ if(p&&mm) mm.setView([p.lat,p.lon],15); }); }})),
    h('div',{class:'bpbot'},rd,h('button',{type:'button',class:'btn pri full',text:T('Εδώ','Here'),onclick:function(){ var c=mm&&mm.getCenter(); if(!c) return; var a=+c.lat.toFixed(5), b=+c.lng.toFixed(5); close(); try{ if(o.ok) o.ok(a,b); }catch(x){} }})));
  document.body.append(ov);
  (window.L?Promise.resolve():(B.leaflet?B.leaflet():Promise.resolve())).catch(function(){}).then(function(){ if(!window.L){ rd.textContent=T('Ο χάρτης δεν φόρτωσε.','The map did not load.'); return; }
    mm=L.map(el,{zoomControl:false,attributionControl:false}).setView([g0.lat,g0.lon],typeof o.lat==='number'?15:9);
    L.tileLayer(SAT,{maxZoom:19}).addTo(mm);
    L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',{maxZoom:19,opacity:.8}).addTo(mm);
    try{ S.raw('spots').forEach(function(x){ if(x.deleted||typeof x.lat!=='number') return; L.marker([x.lat,x.lon],{icon:L.divIcon({className:'bpspot',html:'<span>★ '+String(x.name||'').replace(/[<>&]/g,'')+'</span>',iconSize:null})}).on('click',function(){ mm.setView([x.lat,x.lon],Math.max(mm.getZoom(),15)); }).addTo(mm); });
      S.raw('bites').forEach(function(b){ if(b.deleted||typeof b.lat!=='number') return; L.circleMarker([b.lat,b.lon],{radius:4,color:'#fff',weight:1.5,fillColor:'#d4502b',fillOpacity:.9}).addTo(mm); }); }catch(x){}
    var upd=function(){ var c=mm.getCenter(); rd.textContent=fmt(c.lat,c.lng); }; mm.on('move',upd); upd(); setTimeout(function(){ mm.invalidateSize(); },120); });
  return {close:close}; };
/* κοντινά μαγαζιά ψαρικής: Google Maps γύρω από τη θέση σου (τίποτα δεν αποθηκεύεται), ίδιο με τον Οδηγό */
B.nearShops=function(){ var go=function(la,lo,z){ window.open('https://www.google.com/maps/search/fishing+tackle+store'+(la!=null?'/@'+la.toFixed(5)+','+lo.toFixed(5)+','+z+'z':''),'_blank','noopener'); };
  var fb=function(){ var c=B.lastPos(); if(c) go(c.lat,c.lon,13); else go(null,null,0); };
  if(!navigator.geolocation){ fb(); return; } navigator.geolocation.getCurrentPosition(function(p){ go(p.coords.latitude,p.coords.longitude,14); },fb,{enableHighAccuracy:false,timeout:8000,maximumAge:300000}); };
})();

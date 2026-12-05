/* Alkyon 4 · Οδηγός (#guide): είδη (τα 100 είδη της Κύπρου με φωτογραφίες, μαλάκια, καρκινοειδή, περιοχές, GBIF), τεχνικές, νόμοι,
   λίστα ασφαλείας, μαγαζιά και κόμποι. Ίδιο περιεχόμενο με την κλασική: ο κώδικας είναι κοινός (guide-core.js, ../knots.js).
   Στα αγγλικά η μετάφραση γίνεται με το ίδιο λεξικό της κλασικής (../i18n.js), μόνο μέσα στον Οδηγό. */
(function(){
'use strict';
var B=window.AK, h=B.h, T=B.T, EN=B.EN;
var page=null, ready=null, core=null;
function load(src){ return new Promise(function(res){ var s=document.createElement('script'); s.src=src; s.onload=res; s.onerror=res; document.head.appendChild(s); }); }
var HTML='<div class="seg gseg" role="group" aria-label="Ενότητα οδηγού">'+
  '<button type="button" data-g="species" aria-pressed="true">Είδη</button><button type="button" data-g="tech" aria-pressed="false">Τεχνικές</button>'+
  '<button type="button" data-g="law" aria-pressed="false">Νόμοι</button><button type="button" data-g="safety" aria-pressed="false">Ασφάλεια</button>'+
  '<button type="button" data-g="shops" aria-pressed="false">Μαγαζιά</button></div>'+
  '<div id="g-species" class="list"><input type="text" id="spQ" class="search-in" placeholder="Αναζήτηση είδους (ελλ., αγγλ., λατ.)" aria-label="Αναζήτηση είδους"><div class="note" id="spCount"></div><div class="list" id="spList"></div><button class="btn ghost" type="button" id="spOnline" hidden>Αναζήτηση online (GBIF)</button></div>'+
  '<div id="g-tech" class="list" hidden></div><div id="g-law" class="list" hidden></div>'+
  '<div id="g-shops" class="list" hidden><div class="card"><h3>Κοντινά μαγαζιά ψαρικής</h3><p class="note">Ανοίγει το Google Maps με αναζήτηση γύρω από τη θέση σου, με ώρες, τηλέφωνα και οδηγίες. Η θέση δεν αποθηκεύεται στην εφαρμογή.</p><div class="row" style="margin-top:8px"><button class="btn acc" type="button" id="sShops">Άνοιγμα στο Google Maps</button></div></div></div>'+
  '<div id="g-safety" hidden><div class="card"><h3>Λίστα πριν την έξοδο</h3><div id="checks"></div><p class="note" style="margin:10px 0 0">Γενική λίστα. Έλεγξε τις υποχρεώσεις που ισχύουν για το σκάφος και την άδεια ψαρέματος σου.</p></div>'+
  '<div class="card" style="margin-top:16px"><h3>Κανονισμοί</h3><p>Ελάχιστα μεγέθη, κλειστές περιόδοι, προστατευόμενα είδη και άδειες αλλάζουν. Επιβεβαίωσέ τα πριν κρατήσεις ψάρι: στην Κύπρο στο Τμήμα Αλιείας και Θαλασσίων Ερευνών, στην Ελλάδα στο Λιμενικό Σώμα.</p></div>'+
  '<div class="card" style="margin-top:16px"><h3>Έκτακτη ανάγκη στη θάλασσα</h3><p><b>Κύπρος:</b> 112 · VHF κανάλι 16</p><p><b>Ελλάδα:</b> 112 · 108 (Λιμενικό Σώμα) · VHF κανάλι 16</p></div></div>';
function build(){
  page=h('div',{class:'page guide'});
  page.append(h('div',{class:'top'},h('div',{style:{display:'flex',alignItems:'center',gap:'12px'}},h('a',{class:'iconbtn',href:'#forecast','aria-label':T('Πίσω','Back'),html:B.iconSvg('back')})   /* 1.14.36: το «Πίσω» το χειρίζεται το B.goBack (shell.js)· το δικό μου history.back() έκανε διπλό πίσω */,h('h1',{class:'lt',text:T('Οδηγός','Guide')}))));
  var sec=h('section',{id:'tab-guide',class:'gbody'}); sec.innerHTML=HTML; page.append(sec);
  return sec;
}
/* τα δεδομένα των ειδών, των περιοχών και των μεγεθών φορτώνονται μόνο όταν ανοίξει ο Οδηγός */
function deps(){ var p=window.AlkyonPacks?window.AlkyonPacks.need(['species-cy100','region-cy']).catch(function(){}):Promise.resolve(), L=(window.AlkyonPacks?[]:['../cy100.js']).concat(window.SPECIES_REG?[]:['../regions.js']).concat(window.MIN_SIZES||window.AlkyonPacks?[]:['../rules.js']);   /* 1.14.133: 100 είδη και μεγέθη από τα packs */
  if(EN&&!window.AlkyonTrWatch){ window.ALKYON_NO_DOMTR=true; L.unshift('../i18n.js'); }
  L.forEach(function(f){ p=p.then(function(){ return load(f); }); }); return p; }
B.guideReady=function(){ if(ready) return ready;
  ready=deps().then(function(){ var tmp=null; if(!page.isConnected){ tmp=h('div',{hidden:true}); tmp.append(page); document.body.append(tmp); } var sec=page.querySelector('#tab-guide'); if(EN&&window.AlkyonTrWatch&&!window.ALKYON_TRBODY) AlkyonTrWatch(sec);
    try{ core=window.AlkyonGuideCore(); }catch(e){ console.error(e); }
    if(EN){ var q=sec.querySelector('#spQ'); if(q){ q.placeholder='Search species (Greek, English, Latin)'; q.setAttribute('aria-label','Search species'); } var gs=sec.querySelector('.gseg'); if(gs) gs.setAttribute('aria-label','Guide section'); }   /* 1.14.43 */
    /* 1.12.27: οι κόμποι αφαιρέθηκαν προσωρινά ώσπου να έρθουν επαγγελματικά βίντεο (ο κώδικας μένει στο ../knots.js) */
    if(tmp){ tmp.remove(); } }).then(function(){ return core; });
  return ready; };
/* για τη φόρμα ψαριού: ελάχιστο μέγεθος από τους κανονισμούς (ίδιο με την κλασική) */
B.minSize=function(name){ if(!window.MIN_SIZES) return null; var c=core; if(!c) return null; var sp=c.matchSp(name); if(!sp) return null; return {la:sp.la,min:c.minOf(sp.la)}; };
/* 1.14.35: B.guideGo('law') / B.guideGo('species','Σαργός'): ενότητα και αναζήτηση μόλις είναι έτοιμος */
B.guideApply=function(){ var o=B.ls.get('alkyon-v4-guidego',null); if(!o||Date.now()-o.t>60000) return; B.ls.set('alkyon-v4-guidego',null);
  B.guideReady().then(function(){ setTimeout(function(){ var sec=page&&page.querySelector('#tab-guide'); if(!sec) return; var b=sec.querySelector('.gseg button[data-g="'+o.tab+'"]'); if(b) b.click();
    if(o.q){ var i=sec.querySelector('#spQ'); if(i){ i.value=o.q; i.dispatchEvent(new Event('input',{bubbles:true})); } } },60); }); };
B.view('guide',{title:T('Οδηγός','Guide'),mount:function(el){
  if(!page) build(); el.replaceChildren(page); B.guideApply();
  if(!core){ var w=h('div',{class:'sk',style:{height:'120px',marginTop:'12px'}}); page.querySelector('#g-species').append(w); B.guideReady().then(function(){ w.remove(); }); }
},unmount:function(){}});
})();

/* Alkyon · φορτωτής Species / Region packs (§13 α, 3/12/2026· β από 1.14.129).
   Ένα pack είναι JSON (packs/<id>.json, παράγεται από tools/build-packs.mjs). Ο φορτωτής το ελέγχει και δίνει τα δεδομένα
   ΜΕ ΤΑ ΙΔΙΑ ΟΝΟΜΑΤΑ ΚΑΙ ΤΗΝ ΙΔΙΑ ΜΟΡΦΗ που δίνουν τα αρχεία JS (window.SPKB, window.ZONES, …).
   need([ids]) (1.14.133): ό,τι λείπει από το pack, αλλιώς (παλιά cache, χωρίς σήμα και χωρίς αντίγραφο) από τα παλιά .js (FALLBACK),
   που μένουν μέχρι το τελευταίο βήμα του (β). Η πηγή κάθε pack γράφεται στο window.ALKYON_PACK_SRC (για τα tests). */
(function(root){
'use strict';
var FORMAT='alkyon-pack/1';
/* πεδίο pack → όνομα που χρησιμοποιεί η εφαρμογή. Πρώτα ανά id, μετά ανά είδος (και χώρα για τις περιοχές) */
var MAP={
  species:{kb:'SPKB',names:'SPECIES_DB'},
  region:{cy:{minSizes:'MIN_SIZES',zones:'ZONES'},gr:{zones:'ZONES_GR',local:'GR_LOCAL'}},
  laws:{laws:'ALKYON_LAWS',eu:'ALKYON_LAWS_EU'},
  'laws-local':{laws:'ALKYON_LAWS_LOCAL'},   /* 1.14.129 (β): νόμοι Κύπρου/Ελλάδας */
  'region-gr':{zones:'ZONES_GR'},          /* 1.14.140 (β): Ελλάδα, ζώνες MPA */
  'region-gr-local':{local:'GR_LOCAL'},     /* 1.14.140 (β): Ελλάδα, τοπικές απαγορεύσεις Λιμενικών */
  'species-cy100':{list:'CY100'},           /* 1.14.133 (β): τα 100 είδη της Κύπρου */
  'species-cy100-en':{list:'CY100EN'}
};
/* τα παλιά αρχεία κάθε pack (εφεδρεία), σχετικά με τη σελίδα v4/ */
var FALLBACK={'laws-local':['../laws-local.js'],'laws-world':['../laws-world.js'],'region-cy':['../rules.js','../zones.js'],
  'species-cy100':['../cy100.js'],'species-cy100-en':['../cy100-en.js'],'region-gr':['../zones-gr.js'],'region-gr-local':['../gr-local.js']};
function mapOf(id,kind,country){ return MAP[id]||(kind==='region'?MAP.region[country]:MAP[kind]); }
function fieldsOf(p){ if(!p||p.format!==FORMAT) throw new Error('pack: άγνωστη μορφή'); var m=mapOf(p.id,p.kind,p.country); if(!m) throw new Error('pack: άγνωστο είδος '+p.kind+(p.country?'/'+p.country:'')); return m; }
/* pack → { ΟΝΟΜΑ: δεδομένα } */
function globals(p){ var m=fieldsOf(p), o={}; Object.keys(m).forEach(function(k){ if(p[k]===undefined) throw new Error('pack '+p.id+': λείπει '+k); o[m[k]]=p[k]; }); return o; }
/* φόρτωση από το δίκτυο/cache */
function load(id,base){ var u=(base||'../packs/')+id+'.json'; return fetch(u).then(function(r){ if(!r.ok) throw new Error('pack '+id+': '+r.status); return r.json(); }).then(function(p){ fieldsOf(p); if(p.id!==id) throw new Error('pack: λάθος id'); return p; }); }
/* εφαρμογή στο window (ποτέ πάνω από ό,τι υπάρχει ήδη, για να μη διπλοφορτωθεί) */
function apply(p,win){ win=win||root; var g=globals(p); Object.keys(g).forEach(function(k){ if(win[k]===undefined) win[k]=g[k]; }); return g; }
/* ονόματα που δίνει ένα pack (από το id) */
var NAMES={'laws-world':['ALKYON_LAWS','ALKYON_LAWS_EU'],'region-cy':['MIN_SIZES','ZONES'],'region-gr':['ZONES_GR'],'region-gr-local':['GR_LOCAL'],'species-med':['SPKB','SPECIES_DB']};
function namesOf(id){ if(NAMES[id]) return NAMES[id]; var m=MAP[id]; return m?Object.keys(m).map(function(k){ return m[k]; }):[]; }
function has(id){ var n=namesOf(id); return n.length>0&&n.every(function(k){ return root[k]!==undefined; }); }
function script(src){ return new Promise(function(res,rej){ var s=root.document.createElement('script'); s.src=src; s.onload=function(){ res(); }; s.onerror=function(){ s.remove(); rej(new Error(src)); }; root.document.head.appendChild(s); }); }
var P={};
function need(ids){
  var S=root.ALKYON_PACK_SRC=root.ALKYON_PACK_SRC||{};
  return Promise.all(ids.map(function(id){
    if(has(id)){ if(!S[id]) S[id]='ready'; return P[id]||Promise.resolve(); }
    if(!P[id]) P[id]=load(id).then(function(p){ apply(p); if(!has(id)) throw new Error('pack '+id); S[id]='pack'; })
      .catch(function(){ var fb=FALLBACK[id]||[];
        return fb.reduce(function(q,f){ return q.then(function(){ return has(id)?0:script(f); }); },Promise.resolve()).then(function(){ if(!has(id)) throw new Error('pack '+id); S[id]='js'; }); })
      .catch(function(e){ delete P[id]; throw e; });
    return P[id];
  }));
}
root.AlkyonPacks={FORMAT:FORMAT,globals:globals,load:load,apply:apply,need:need,has:has,_map:MAP,_fallback:FALLBACK};
})(typeof window!=='undefined'?window:globalThis);

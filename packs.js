/* Alkyon · φορτωτής Species / Region packs (§13 α, 3/12/2026).
   Ένα pack είναι JSON (packs/<id>.json, παράγεται από tools/build-packs.mjs). Ο φορτωτής το ελέγχει και δίνει τα δεδομένα
   ΜΕ ΤΑ ΙΔΙΑ ΟΝΟΜΑΤΑ ΚΑΙ ΤΗΝ ΙΔΙΑ ΜΟΡΦΗ που δίνουν σήμερα τα αρχεία JS (window.SPKB, window.ZONES, …).
   Στο (α) δεν φορτώνεται από την εφαρμογή· το (β) θα αλλάξει την πηγή μία χώρα τη φορά, με τα ίδια tests ισοδυναμίας. */
(function(root){
'use strict';
var FORMAT='alkyon-pack/1';
/* πεδίο pack → όνομα που χρησιμοποιεί σήμερα η εφαρμογή */
var MAP={
  species:{kb:'SPKB',names:'SPECIES_DB'},
  region:{cy:{minSizes:'MIN_SIZES',zones:'ZONES',species100:'CY100',species100En:'CY100EN'},gr:{zones:'ZONES_GR',local:'GR_LOCAL'}},
  laws:{laws:'ALKYON_LAWS',eu:'ALKYON_LAWS_EU'},
  'laws-local':{laws:'ALKYON_LAWS_LOCAL'}   /* 1.14.129 (β): νόμοι Κύπρου/Ελλάδας */
};
function fieldsOf(p){ if(!p||p.format!==FORMAT) throw new Error('pack: άγνωστη μορφή'); var m=p.kind==='region'?MAP.region[p.country]:(p.kind==='laws'&&MAP[p.id])||MAP[p.kind]; if(!m) throw new Error('pack: άγνωστο είδος '+p.kind+(p.country?'/'+p.country:'')); return m; }
/* pack → { ΟΝΟΜΑ: δεδομένα } */
function globals(p){ var m=fieldsOf(p), o={}; Object.keys(m).forEach(function(k){ if(p[k]===undefined) throw new Error('pack '+p.id+': λείπει '+k); o[m[k]]=p[k]; }); return o; }
/* φόρτωση από το δίκτυο/cache (στο (β)) */
function load(id,base){ var u=(base||'../packs/')+id+'.json'; return fetch(u).then(function(r){ if(!r.ok) throw new Error('pack '+id+': '+r.status); return r.json(); }).then(function(p){ fieldsOf(p); if(p.id!==id) throw new Error('pack: λάθος id'); return p; }); }
/* εφαρμογή στο window (στο (β)· ποτέ πάνω από ό,τι υπάρχει ήδη, για να μη διπλοφορτωθεί) */
function apply(p,win){ win=win||root; var g=globals(p); Object.keys(g).forEach(function(k){ if(win[k]===undefined) win[k]=g[k]; }); return g; }
root.AlkyonPacks={FORMAT:FORMAT,globals:globals,load:load,apply:apply,_map:MAP};
})(typeof window!=='undefined'?window:globalThis);

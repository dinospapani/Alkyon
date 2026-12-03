/* Alkyon 4 · §21 Ποιότητα δεδομένων σε Πρόγνωση/Χάρτη (data-quality, 3/12/2026).
   Κάθε κύρια τιμή → {s, src, at, note}: s = 'fresh' (κανονική πρόγνωση, χωρίς ένδειξη) | 'ver' (μέτρηση) | 'est' (εκτίμηση) | 'miss' (λείπει) | 'old' (παλιό).
   Ένδειξη φαίνεται ΜΟΝΟ στις εξαιρέσεις (ήρεμο design)· με πάτημα: πηγή, ώρα, τι σημαίνει.
   Κανόνες: παλιά τιμή δεν φαίνεται ποτέ σαν ζωντανή· τιμή που λείπει δεν αντικαθίσταται σιωπηλά.
   ΔΕΝ αλλάζει καμία τιμή ούτε τον βαθμό: μόνο ετικέτες. */
(function(){
'use strict';
var B=window.AK, h=B.h, T=B.T, EN=B.EN;
var H=3600e3;
/* όριο «παλιό» ανά τύπο δεδομένων */
var LIM={wx:3*H,wave:3*H,sst:36*H,clar:4*24*H,radar:0.5*H};
var KIND={wind:'wx',gust:'wx',pres:'wx',rain:'wx',air:'wx',temp:'wx',wave:'wave',period:'wave',sst:'sst',clar:'clar',radar:'radar'};
var SRC={wx:T('Open-Meteo (μοντέλο καιρού)','Open-Meteo (weather model)'),wave:T('Open-Meteo Marine (μοντέλο θάλασσας)','Open-Meteo Marine (sea model)'),sst:T('Open-Meteo Marine (μοντέλο θάλασσας)','Open-Meteo Marine (sea model)'),clar:T('δορυφόρος (Copernicus)','satellite (Copernicus)'),radar:T('ραντάρ ΤΜ Κύπρου','Cyprus Met radar')};
var NAME={wind:T('Άνεμος','Wind'),gust:T('Ριπές','Gusts'),pres:T('Πίεση','Pressure'),rain:T('Βροχή','Rain'),air:T('Θερμοκρασία αέρα','Air temperature'),temp:T('Θερμοκρασία αέρα','Air temperature'),wave:T('Κύμα','Waves'),period:T('Περίοδος κύματος','Wave period'),sst:T('Θερμοκρασία νερού','Water temperature'),clar:T('Διαύγεια','Clarity'),radar:T('Ραντάρ','Radar')};
var LAB={fresh:T('Πρόγνωση','Forecast'),ver:T('Επαληθευμένο','Verified'),est:T('Εκτίμηση','Estimate'),miss:T('Λείπει','Missing'),old:T('Παλιό','Old')};
var SYM={ver:'✓',est:'≈',miss:'–',old:'⏱'};
function hm(t){ var d=new Date(t); return B.pad(d.getHours())+':'+B.pad(d.getMinutes()); }
function when(t){ var d=new Date(t), n=new Date(); return d.toDateString()===n.toDateString()?hm(t):d.toLocaleDateString(EN?'en-GB':'el-GR',{day:'numeric',month:'short'})+' '+hm(t); }
/* k: είδος τιμής · v: η ώρα της πρόγνωσης (π.χ. fc.days[].hours[]) ή {value} · ctx: {t: ώρα λήψης, wf: διόρθωση κύματος ≠ 1, ver: true αν είναι μέτρηση, src} */
function of(k,v,ctx){ ctx=ctx||{}; var kind=KIND[k]||'wx', val=v==null?null:(typeof v==='object'?v[k==='air'?'temp':k]:v), at=ctx.t||null, q={k:k,s:'fresh',src:ctx.src||SRC[kind],at:at,note:''};
  if(val==null||(typeof val==='number'&&!isFinite(val))){ q.s='miss'; q.note=ctx.missNote||T('Η πηγή δεν έδωσε τιμή.','The source gave no value.'); return q; }
  if(at&&Date.now()-at>LIM[kind]){ q.s='old'; q.note=T('Πάνω από ','Older than ')+fmtLim(LIM[kind])+T(': μπορεί να έχει αλλάξει.',': it may have changed.'); return q; }
  if(ctx.ver){ q.s='ver'; q.note=T('Μέτρηση.','Measurement.'); return q; }
  if(k==='wave'&&typeof v==='object'&&v&&v.waveOff!=null){ q.s='est'; q.note=T('Τοπική εκτίμηση κοντά στην ακτή (ο άνεμος έρχεται από τη στεριά). Ανοιχτά το μοντέλο δίνει ','Local estimate near the shore (wind from land). Offshore the model gives ')+(window.AlkyonUnits&&AlkyonUnits.wave?AlkyonUnits.wave(v.waveOff):B.num(v.waveOff,1)+' m')+'.'; return q; }
  if((k==='wave'||k==='period')&&ctx.wf&&Math.abs(ctx.wf-1)>=0.03){ q.s='est'; q.note=T('Διορθωμένο ×','Adjusted ×')+B.num(ctx.wf,2)+T(' από τις δικές σου παρατηρήσεις θάλασσας.',' from your own sea observations.'); return q; }
  return q; }
function fmtLim(ms){ return ms>=24*H?Math.round(ms/24/H)+T(' μέρες',' days'):ms>=H?Math.round(ms/H)+T(' ώρες',' hours'):Math.round(ms/60000)+T(' λεπτά',' min'); }
function text(q){ return (NAME[q.k]||q.k)+': '+LAB[q.s]+(q.src?' · '+q.src:'')+(q.at?' · '+when(q.at):'')+(q.note?'. '+q.note:''); }
/* μικρή ένδειξη (μόνο για εξαιρέσεις)· πάτημα = πηγή, ώρα, τι σημαίνει */
function badge(q){ if(!q||q.s==='fresh') return null; var tx=text(q);
  return h('button',{type:'button',class:'dqb '+q.s,'aria-label':tx,title:tx,text:SYM[q.s],onclick:function(ev){ ev.stopPropagation(); ev.preventDefault(); B.toast(tx,7000); }}); }
/* ολόκληρη πρόγνωση παλιά; (για ετικέτα πάνω/κάτω) */
function stale(t,kind){ return !!t&&Date.now()-t>LIM[kind||'wx']; }
B.dq={of:of,badge:badge,text:text,stale:stale,LIM:LIM,LAB:LAB,SYM:SYM};
})();

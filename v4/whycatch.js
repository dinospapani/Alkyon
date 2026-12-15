/* Alkyon 4 · στάδιο 6 (29/11/2026): «Γιατί έπιασα εδώ;» στις λεπτομέρειες κάθε ψαριού.
   Πάνω στο υπάρχον προσωπικό μοντέλο (personal.js, B.adv.model): για τις συνθήκες αυτού του ψαριού (φως, σελήνη, πίεση, άνεμος)
   δείχνει πόσο πιο συχνά (ή πιο σπάνια) πιάνεις σε τέτοιες συνθήκες σε σχέση με τον μέσο ρυθμό σου, πάντα με πόσα ψάρια και πόσες ώρες.
   Με λίγα δεδομένα λέει «Δεν έχουμε ακόμα αρκετά δικά σου δεδομένα». Συσχέτιση, όχι αιτία. Δεν αλλάζει κανέναν βαθμό. */
(function(){
'use strict';
var B=window.AK, h=B.h, T=B.T, EN=B.EN;
function windCls(w){ return w==null||isNaN(w)?null:w<8?0:w<=14?1:2; }
var LB={block:function(i){ return (EN?PP.LIGHT_EN:PP.LIGHT_EL)[i]; },
  moon:function(i){ return [T('νέα σελήνη','new moon'),T('α΄ τέταρτο','first quarter'),T('πανσέληνος','full moon'),T('δ΄ τέταρτο','last quarter')][i]; },
  ptrend:function(i){ return [T('πίεση που πέφτει απότομα','pressure falling fast'),T('πίεση που πέφτει αργά','pressure falling slowly'),T('σταθερή πίεση','steady pressure'),T('πίεση που ανεβαίνει','rising pressure')][i]; },
  wind:function(i){ return [T('ήπιος άνεμος','light wind'),T('μέτριος άνεμος','moderate wind'),T('δυνατός άνεμος','strong wind')][i]; }};
/* δείκτες συνθηκών αυτού του ψαριού, με τον ίδιο τρόπο που τα μετρά το μοντέλο */
function idx(b,utc){ var ms=PP.biteMs(b,utc), o={};
  if(ms!=null&&typeof b.lat==='number') o.block=PP.phaseAt(ms,b.lat,b.lon,typeof b.tz==='number'?b.tz:utc); /* tz-history (§25) */
  if(ms!=null) o.moon=PP.moonOf(ms);
  var pi=['fast','slow','stable','rise'].indexOf(b.ptrend); if(pi>=0) o.ptrend=pi;
  var wi=windCls(b.wind); if(wi!=null) o.wind=wi; return o; }
function fmtX(m){ return '×'+B.num(m,1); }
function rows(b,M){ var utc=B.adv.utcMin(), ix=idx(b,utc), out=[];
  Object.keys(ix).forEach(function(k){ var fx=M.factors[k]&&M.factors[k][ix[k]]; if(!fx||!(fx.h>=2)) return;
    out.push({k:k,i:ix[k],m:fx.m,c:Math.round(fx.c),h:fx.h,few:fx.c<5}); });
  return out.sort(function(a,b){ return Math.abs(Math.log(b.m))-Math.abs(Math.log(a.m)); }); }
function card(b){ try{
  if(!b||b.miss||b.gear||!window.PP||!B.adv||!B.adv.model) return null;
  var M=B.adv.model(), c=h('div',{class:'card whyc'},h('h2',{text:T('Γιατί έπιασα εδώ;','Why did I catch here?')}));
  if(!M||!M.ready){ var P=M&&M.progress, N=P&&P.need;
    c.append(h('p',{class:'p',text:T('Δεν έχουμε ακόμα αρκετά δικά σου δεδομένα για να πούμε τι ταιριάζει σε σένα.','We don’t have enough of your own data yet to say what works for you.')}));
    if(P&&N) c.append(h('p',{class:'foot',text:T('Χρειάζονται: ','Needed: ')+Math.min(P.sessions,N.sessions)+'/'+N.sessions+T(' έξοδοι · ',' trips · ')+Math.min(Math.round(P.hours),N.hours)+'/'+N.hours+T(' ώρες · ',' hours · ')+Math.min(P.catches,N.catches)+'/'+N.catches+T(' ψάρια',' catches')}));
    return c; }
  var R=rows(b,M); if(!R.length){ c.append(h('p',{class:'p',text:T('Δεν υπάρχουν αρκετές ώρες ψαρέματος σε αυτές τις συνθήκες για σύγκριση.','Not enough fishing hours in these conditions to compare.')})); return c; }
  var ul=h('ul',{class:'whyl'}); R.forEach(function(r){ var up=r.m>=1.15, dn=r.m<=0.87;
    ul.append(h('li',{class:up?'up':dn?'dn':'eq'},h('b',{text:(up?'▲ ':dn?'▼ ':'＝ ')+LB[r.k](r.i)}),
      h('span',{text:' · '+(up?T('πιάνεις πιο συχνά ','you catch more often '):dn?T('πιάνεις πιο σπάνια ','you catch less often '):T('όπως συνήθως ','as usual '))+(up||dn?fmtX(r.m)+' ':'')+'('+r.c+T(' ψάρια σε ',' fish in ')+B.num(r.h,1)+T(' ώρες',' hours')+')'+(r.few?T(' · λίγα δείγματα',' · few samples'):'')}))); });
  c.append(ul);
  var V=M.valid, ok=V&&V.gain>0.05;
  c.append(h('p',{class:'foot',text:(ok?T('Το προσωπικό σου μοντέλο προβλέπει τις εξόδους σου καλύτερα από τον μέσο όρο. ','Your personal model predicts your trips better than average. '):T('Το προσωπικό σου μοντέλο δεν έχει αποδειχθεί ακόμα καλύτερο από τον μέσο όρο: δες τα ως ένδειξη. ','Your personal model has not yet proved better than average: treat this as a hint. '))+
    T('Από ','From ')+M.S+T(' εξόδους, ',' trips, ')+Math.round(M.H)+T(' ώρες και ',' hours and ')+M.C+T(' ψάρια. Συσχέτιση, όχι αιτία.',' catches. Correlation, not cause.')}));
  return c; }catch(e){ return null; } }
/* στάδιο 7: ποιότητα των συνθηκών του ψαριού: από πού ήρθαν (μέτρηση / πρόγνωση / εκτίμηση) και τι λείπει. Το «λείπει» δεν γίνεται ποτέ μηδέν. */
function qual(b){ try{ if(!b||b.gear) return null; var K=[['wind',T('άνεμος','wind')],['wave',T('κύμα','waves')],['press',T('πίεση','pressure')],['sst',T('νερό','water temp')],['cloud',T('νέφωση','cloud')]];
  var has=K.filter(function(k){ return b[k[0]]!=null&&b[k[0]]!==''; }), miss=K.filter(function(k){ return !(b[k[0]]!=null&&b[k[0]]!==''); }), parts=[];
  /* catch-baro3 (1.14.151): η μετρημένη τάση λέει και την πηγή (κινητό ή Garmin) */
  if(b.ptm&&b.ptm.src) parts.push(h('span',{class:'dq meas',text:(b.ptm.src==='garmin'?T('μέτρηση: τάση πίεσης από το βαρόμετρο του Garmin','measured: pressure trend from the Garmin barometer'):T('μέτρηση: τάση πίεσης από το βαρόμετρο του κινητού','measured: pressure trend from the phone barometer'))+' ('+(b.ptm.d3>0?'+':b.ptm.d3<0?'−':'±')+B.num(Math.abs(b.ptm.d3),1)+T(' hPa σε 3 ώρες)',' hPa in 3 h)')}));
  else if(b.pb&&b.pb.hpa) parts.push(h('span',{class:'dq meas',text:T('μέτρηση: πίεση από το βαρόμετρο του κινητού','measured: pressure from the phone barometer')}));
  if(has.length) parts.push(h('span',{class:'dq '+(b.hist?'est':'model'),text:(b.hist?(b.cond&&b.cond.src==='fcpast'?T('ιστορικό μοντέλου κοντά στο σημείο του ψαριού (~2–10 km): ','historical model near the catch spot (~2–10 km): '):T('εκτίμηση από ιστορικά δεδομένα (~25 km): ','estimate from historical data (~25 km): ')):T('πρόγνωση της ώρας (μοντέλο): ','forecast for that hour (model): '))+has.map(function(k){ return k[1]; }).join(', ')}));
  if(miss.length) parts.push(h('span',{class:'dq miss',text:T('λείπει: ','missing: ')+miss.map(function(k){ return k[1]; }).join(', ')}));
  return parts.length?h('p',{class:'dqline'},h('b',{text:T('Δεδομένα: ','Data: ')}),parts):null; }catch(e){ return null; } }
B.whyCatch={card:card,qual:qual,_idx:idx};
})();

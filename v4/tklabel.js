/* Alkyon 1.14.118 · B5 · Εξοπλισμός: ανάγνωση ετικέτας / κουτιού με φωτογραφία.
   Όπως το coordscan: το κείμενο διαβάζεται ΣΤΟ ΚΙΝΗΤΟ (Tesseract, ανοιχτός κώδικας· ~4 MB, κατεβαίνει μόνο την πρώτη φορά).
   Η φωτογραφία δεν ανεβαίνει πουθενά. Ο χρήστης βλέπει τι βρέθηκε και επιβεβαιώνει πριν συμπληρωθεί οτιδήποτε.
   Βρίσκει: μοντέλο της βιβλιοθήκης (μάρκα + λέξεις του μοντέλου), βάρος, μήκος, αντοχή (lb/kg), PE, drag, σχέση μετάδοσης, ρουλεμάν.
   B.tkLabel.scan(rows) → Promise {name, spec, row} ή null · B.tkLabel.parse(text, rows) για τα tests. */
(function(){
'use strict';
var B=window.AK, h=B.h, T=B.T;
var CDN='https://cdn.jsdelivr.net/npm/', LIB=CDN+'tesseract.js@6.0.1/dist/', CORE=CDN+'tesseract.js-core@6.0.0', LANG=CDN+'@tesseract.js-data/eng@1.0.0/4.0.0_best_int';
var libP=null, worker=null, curFin=null;
function lib(){ if(window.Tesseract) return Promise.resolve(window.Tesseract); if(libP) return libP;
  libP=new Promise(function(res,rej){ var s=document.createElement('script'); s.src=LIB+'tesseract.min.js'; s.crossOrigin='anonymous'; s.onload=function(){ res(window.Tesseract); }; s.onerror=function(){ libP=null; rej(new Error('lib')); }; document.head.appendChild(s); });
  return libP; }
function getWorker(prog){ if(worker) return Promise.resolve(worker);
  return lib().then(function(Ts){ return Ts.createWorker('eng',1,{workerPath:LIB+'worker.min.js',corePath:CORE,langPath:LANG,logger:function(m){ if(prog&&m&&typeof m.progress==='number') prog(m.status,m.progress); }}); })
    .then(function(w){ worker=w; return w; }); }
function prep(file){ return new Promise(function(res,rej){ var url=URL.createObjectURL(file), im=new Image();
  im.onload=function(){ var w=im.naturalWidth, hh=im.naturalHeight, k=Math.min(2.5,Math.max(1,1800/Math.max(w,hh))), c=document.createElement('canvas'); c.width=Math.round(w*k); c.height=Math.round(hh*k);
    var x=c.getContext('2d'); x.drawImage(im,0,0,c.width,c.height); URL.revokeObjectURL(url);
    var d=x.getImageData(0,0,c.width,c.height), p=d.data, sum=0, n=p.length/4, i;
    for(i=0;i<p.length;i+=4){ var g=0.299*p[i]+0.587*p[i+1]+0.114*p[i+2]; p[i]=p[i+1]=p[i+2]=g; sum+=g; }
    if(sum/n<110) for(i=0;i<p.length;i+=4){ p[i]=p[i+1]=p[i+2]=255-p[i]; }
    x.putImageData(d,0,0); res(c); };
  im.onerror=function(){ URL.revokeObjectURL(url); rej(new Error('img')); }; im.src=url; }); }

/* ---------- κείμενο → στοιχεία ---------- */
function norm(s){ return String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9.+#/]+/g,' ').trim(); }
function toks(s){ return norm(s).split(' ').filter(function(t){ return t.length>=2||/\d/.test(t); }); }
function nf(x){ return parseFloat(String(x).replace(',','.')); }
function uniq(a){ return a.filter(function(x,i){ return a.indexOf(x)===i; }); }
/* μοντέλο της βιβλιοθήκης: η μάρκα πρέπει να υπάρχει στο κείμενο· μετά όσο περισσότερες λέξεις του μοντέλου (οι αριθμοί μετράνε διπλά) */
function bestRow(text,rows){ var tx=' '+norm(text)+' ', best=null;
  (rows||[]).forEach(function(r){ var br=norm(r[1]); if(!br||tx.indexOf(' '+br+' ')<0&&tx.indexOf(' '+br.replace(/ /g,''))<0) return;
    var mt=toks(r[2]), hit=0, tot=0; mt.forEach(function(t){ var w=/\d/.test(t)?2:1; tot+=w; if(tx.indexOf(' '+t+' ')>=0||(t.length>=4&&tx.indexOf(t)>=0)) hit+=w; });
    if(!tot) return; var sc=hit/tot+(hit>=2?0.1:0); if(hit&&sc>=0.6&&(!best||sc>best.sc||(sc===best.sc&&mt.length>best.n))) best={r:r,sc:sc,n:mt.length}; });
  return best?best.r:null; }
function specs(text){ var s=String(text||'').replace(/\s+/g,' '), o=[], m, re;
  var g=[]; re=/(\d{1,3}(?:[.,]\d{1,2})?)\s*(?:g|gr|grs|gram|grams)\b/gi; while((m=re.exec(s))) g.push(nf(m[1])); g=uniq(g.filter(function(v){ return v>0&&v<=2000; }));
  var oz=[]; re=/(\d{1,2}(?:[.,]\d{1,2})?|\d\/\d{1,2})\s*oz\b/gi; while((m=re.exec(s))) oz.push(m[1]);
  var len=[]; re=/(\d{1,2}(?:[.,]\d{1,2})?)\s*m\b(?!m)/gi; while((m=re.exec(s))){ var v=nf(m[1]); if(v>=0.5&&v<=7) len.push(v); }
  var ft=[]; re=/(\d{1,2})\s*['’]\s*(\d{1,2})?\s*(?:"|”|in)?|\b(\d{1,2}(?:[.,]\d)?)\s*ft\b/gi; while((m=re.exec(s))){ if(m[3]) ft.push(m[3]+' ft'); else if(+m[1]>=4&&+m[1]<=16) ft.push(m[1]+"'"+(m[2]?m[2]+'"':'')); }
  var mm=[]; re=/(\d{2,3})\s*mm\b/gi; while((m=re.exec(s))){ var v2=+m[1]; if(v2>=20&&v2<=400) mm.push(v2); }
  var lb=[]; re=/(\d{1,3}(?:[.,]\d)?)\s*(?:lb|lbs)\b/gi; while((m=re.exec(s))) lb.push(nf(m[1]));
  var pe=null; if((m=/\bPE\s*#?\s*(\d(?:[.,]\d{1,2})?)/i.exec(s))) pe=nf(m[1]);
  var drag=null; if((m=/(?:max\.?\s*)?drag[^\d]{0,12}(\d{1,2}(?:[.,]\d)?)\s*(kg|lb)/i.exec(s))) drag=nf(m[1])+' '+m[2].toLowerCase();
  var ratio=null; if((m=/\b(\d(?:[.,]\d)?)\s*:\s*1\b/.exec(s))) ratio=nf(m[1]);
  var bb=null; if((m=/\b(\d{1,2})\s*\+\s*(\d)\s*(?:BB|bearings?)/i.exec(s))) bb=m[1]+'+'+m[2]; else if((m=/\b(\d{1,2})\s*(?:BB|ball ?bearings?)\b/i.exec(s))) bb=m[1];
  var dia=null; if((m=/\b(0[.,]\d{2,3})\s*mm\b/i.exec(s))) dia=nf(m[1]);
  if(len.length) o.push(uniq(len).slice(0,2).map(function(v){ return String(v).replace('.',','); }).join('/')+' m'); else if(ft.length) o.push(uniq(ft)[0]);
  if(g.length) o.push(g.length>1?Math.min.apply(null,g)+'-'+Math.max.apply(null,g)+' g':g[0]+' g'); else if(oz.length) o.push(uniq(oz).join('-')+' oz');
  if(mm.length&&!len.length) o.push(mm[0]+' mm');
  if(dia) o.push(String(dia).replace('.',',')+' mm');
  if(pe!=null) o.push('PE '+pe);
  if(lb.length) o.push(uniq(lb).slice(0,2).join('-')+' lb');
  if(drag) o.push('drag '+drag);
  if(ratio) o.push(ratio+':1');
  if(bb) o.push(bb+' BB');
  return o.join(' · '); }
function parse(text,rows){ var r=bestRow(text,rows); return {row:r,name:r?(r[1]+' '+r[2]).trim():'',spec:specs(text),text:String(text||'')}; }

/* ---------- ροή: φωτογραφία → ανάγνωση → επιβεβαίωση ---------- */
function scan(rows){ return new Promise(function(done){
  /* m-tk-sheets T6: ακύρωση της κάμερας δεν αφήνει κρυφό <input>· όσα έμειναν από παλιότερα σβήνονται εδώ */
  if(curFin) curFin(null); [].forEach.call(document.querySelectorAll('input.tklblin'),function(x){ try{ x.remove(); }catch(e){} });
  var inp=h('input',{type:'file',accept:'image/*',hidden:true,class:'tklblin'}); inp.setAttribute('capture','environment'); document.body.append(inp);
  var ended=false, fin=function(v){ try{ inp.remove(); }catch(e){} if(curFin===fin) curFin=null; if(ended) return; ended=true; done(v); }; curFin=fin;
  inp.addEventListener('cancel',function(){ fin(null); });
  inp.addEventListener('change',function(){ var f=inp.files&&inp.files[0]; if(!f){ fin(null); return; }
    var st=h('p',{class:'sub',role:'status',text:T('Διαβάζω την ετικέτα…','Reading the label…')}), body=h('div',{class:'bform'},st,h('small',{class:'sub',text:T('Η φωτογραφία δεν ανεβαίνει πουθενά· το κείμενο διαβάζεται στο κινητό σου.','The photo is not uploaded anywhere; the text is read on your phone.')}));
    /* m-tk-sheets T1 (audit 24/12): stack, ώστε κάθε κλείσιμο (Συμπλήρωσε, ✕, έξω, Κλείσιμο, αποτυχία) να γυρίζει στη φόρμα γεμάτη */
    var done1=false, sh=B.sheet({title:T('Ανάγνωση ετικέτας','Read the label'),stack:true,body:body,onclose:function(){ if(!done1) fin(null); }}), first=!worker;
    Promise.all([prep(f),getWorker(function(s,p){ var pc=Math.round(p*100); st.textContent=/load|init/i.test(s)?(first?T('Κατεβάζω τον αναγνώστη (μία φορά, ~4 MB)… ','Downloading the reader (once, ~4 MB)… '):T('Ετοιμάζω… ','Preparing… '))+pc+'%':T('Διαβάζω… ','Reading… ')+pc+'%'; })])
      .then(function(r){ return r[1].recognize(r[0]); }).then(function(res){ var t=res&&res.data&&res.data.text||'', o=parse(t,rows);
        body.replaceChildren();
        if(!o.name&&!o.spec){ body.append(h('p',{text:T('Δεν βρέθηκε μάρκα ή χαρακτηριστικά. Δοκίμασε πιο κοντά, με καλό φως, μόνο την ετικέτα.','No brand or specs found. Try closer, in good light, only the label.')}),h('button',{type:'button',class:'btn full',text:T('Κλείσιμο','Close'),onclick:function(){ sh.close(); }})); return; }
        var nmI=h('input',{type:'text',maxlength:'120',value:o.name}), spI=h('input',{type:'text',maxlength:'120',value:o.spec});
        body.append(h('label',{class:'fld'},h('span',{text:T('Μοντέλο (από τη βιβλιοθήκη)','Model (from the library)')}),nmI,o.name?null:h('small',{class:'sub',text:T('Δεν βρέθηκε στη βιβλιοθήκη· γράψε το όνομα.','Not found in the library; type the name.')})),
          h('label',{class:'fld'},h('span',{text:T('Χαρακτηριστικά που διαβάστηκαν','Specs read')}),spI),
          h('details',{class:'sub'},h('summary',{text:T('Τι διάβασε','What it read')}),h('pre',{class:'nodec',style:'white-space:pre-wrap;font-size:12px',text:t.slice(0,800)})),
          h('button',{type:'button',class:'btn pri full',text:T('Συμπλήρωσε τη φόρμα','Fill in the form'),onclick:function(){ done1=true; sh.close(); fin({name:nmI.value.trim(),spec:spI.value.trim(),row:o.row&&(o.row[1]+' '+o.row[2]).trim()===nmI.value.trim()?o.row:null}); }}),
          h('small',{class:'sub',text:T('Έλεγξέ τα πριν την αποθήκευση: η ανάγνωση κάνει λάθη.','Check them before saving: reading makes mistakes.')})); })
      .catch(function(){ body.replaceChildren(h('p',{text:T('Η ανάγνωση δεν έγινε (χρειάζεται σύνδεση την πρώτη φορά).','Reading failed (needs a connection the first time).')}),h('button',{type:'button',class:'btn full',text:T('Κλείσιμο','Close'),onclick:function(){ sh.close(); }})); }); });
  inp.click(); }); }
B.tkLabel={scan:scan,parse:parse,specs:specs};
})();

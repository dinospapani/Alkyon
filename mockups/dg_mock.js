(()=>{ const B=AK,h=B.h,T=B.T;
const css=document.createElement('style'); css.textContent=`
.mk-warn{border:2px solid #ff9f0a;border-radius:14px;padding:12px 14px;margin:0 0 10px}
.mk-warn b{display:block;font-size:18px;font-weight:800;margin-bottom:4px}
.mk-warn p{margin:0 0 10px;font-size:15px}
.mk-q b{display:block;font-size:24px;font-weight:800;margin:0 0 4px}
.mk-q p{margin:0 0 12px;font-size:15px}
.mk-row{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:12px}
.mk-row .btn{min-height:56px;font-size:19px;font-weight:800}
.mk-slide{position:relative;height:60px;border-radius:30px;background:rgba(48,209,88,.18);border:2px solid #30d158;display:flex;align-items:center;justify-content:center;font-size:17px;font-weight:700}
.mk-slide i{position:absolute;left:4px;top:4px;width:48px;height:48px;border-radius:50%;background:#30d158;color:#04210f;display:flex;align-items:center;justify-content:center;font-style:normal;font-size:24px;font-weight:900}
.mk-seg{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin:6px 0 4px}
.mk-seg button{min-height:48px;border-radius:12px;font-size:16px;font-weight:700}
.mk-seg button[aria-pressed=true]{background:#ff9f0a;color:#1b1000;border-color:#ff9f0a}
.mk-lock{position:fixed;inset:0;background:linear-gradient(#0b2a3a,#04121a);z-index:9999;color:#fff;font-family:inherit;padding:70px 14px}
.mk-lock .clk{text-align:center;font-size:76px;font-weight:300;margin-bottom:40px}
.mk-n{background:rgba(255,255,255,.16);backdrop-filter:blur(10px);border-radius:20px;padding:12px 14px;margin-bottom:10px}
.mk-n small{opacity:.8;font-size:13px} .mk-n b{display:block;font-size:16px;margin:2px 0} .mk-n p{margin:0;font-size:15px}
.mk-n .acts{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-top:10px}
.mk-n .acts span{background:rgba(255,255,255,.18);border-radius:12px;padding:12px 4px;text-align:center;font-weight:700;font-size:15px}
`; document.head.append(css);
window.__mock=function(s){
 if(s==='start'){ const body=h('div',{class:'bform'},
   h('div',{class:'mk-warn'},h('b',{text:'⚠ '+T('Χωρίς αυτόματη ειδοποίηση','No automatic safety alerts')}),
     h('p',{text:T('Χωρίς λογαριασμό, κανείς δεν ειδοποιείται αν δεν γυρίσεις στην ώρα σου.','Without an account, nobody is notified if you miss your return time.')}),
     h('button',{class:'btn pri full',type:'button',style:{minHeight:'56px',fontSize:'18px'},text:'🛡 '+T('Άνοιξε ειδοποιήσεις ασφαλείας','Turn on safety alerts')}),
     h('small',{class:'sub',text:T('Δωρεάν · 10″ με Apple ή Google. Ο server ειδοποιεί την επαφή σου ακόμα κι αν το κινητό σου κλείσει.','Free · 10 s with Apple or Google. Our server alerts your contact even if your phone is off.')}),
     h('button',{class:'btn full',type:'button',style:{marginTop:'10px',minHeight:'52px'},text:'✉ '+T('Στείλε το πλάνο μου (χειροκίνητα)','Send my plan (manual)')}),
     h('small',{class:'sub',text:T('WhatsApp / SMS: πού πας, πότε γυρνάς, θέση και τι να κάνει αν αργήσεις. Δεν ειδοποιεί μόνο του.','WhatsApp / SMS: where, back by, position and what to do if you are late. Not automatic.')})),
   h('button',{class:'btn full',type:'button',style:{minHeight:'48px'},text:T('Συνέχεια χωρίς ειδοποιήσεις','Continue without alerts')}));
   B.sheet({title:T('Πριν φύγεις','Before you leave'),body}); }
 if(s==='prompt'){ const body=h('div',{class:'bform mk-q'},h('small',{class:'sub',style:{fontWeight:'800'},text:T('ΜΕΝΟΥΝ 15 ΛΕΠΤΑ','15 MINUTES LEFT')}),
   h('b',{style:{fontSize:'44px',lineHeight:'1.1'},text:'17:00'}),
   h('p',{text:T('Αν δεν παρατείνεις ή δεν πεις «Γύρισα» ως τις 17:00, ειδοποιείται αυτόματα η Μαρία.','If you don\'t extend or say “I\'m back” by 17:00, Maria is alerted automatically.')}),
   h('div',{style:{fontWeight:'800',margin:'0 0 6px'},text:T('Παράταση','Extend')}),
   h('div',{class:'mk-row'},h('button',{class:'btn',type:'button',style:{flexDirection:'column',minHeight:'64px'}},h('b',{text:'+30′',style:{fontSize:'20px',margin:'0'}}),h('small',{text:'→ 17:30'})),h('button',{class:'btn',type:'button',style:{flexDirection:'column',minHeight:'64px'}},h('b',{text:T('+1 ώρα','+1 hour'),style:{fontSize:'20px',margin:'0'}}),h('small',{text:'→ 18:00'}))),
   h('p',{class:'sub',text:T('Η Μαρία παίρνει τη νέα ώρα.','Maria gets the new time.')}),
   h('div',{class:'mk-slide',style:{height:'68px',borderRadius:'34px',marginTop:'14px'}},h('i',{text:'→',style:{width:'56px',height:'56px'}}),h('span',{text:T('Σύρε: Γύρισα · τέλος εξόδου','Slide: I\'m back · end trip')})));
   B.sheet({title:T('Ώρα επιστροφής','Return time'),body}); }
 if(s==='checkin'){ const seg=h('div',{class:'mk-seg'}); [T('Όχι','Off'),'1 '+T('ώ.','h'),'2 '+T('ώ.','h'),'3 '+T('ώ.','h')].forEach((x,i)=>seg.append(h('button',{class:'btn',type:'button',style:{minHeight:'54px'},'aria-pressed':i===2?'true':'false',text:x})));
   const body=h('div',{class:'bform'},h('label',{class:'ttime'},h('span',{text:T('Επιστροφή έως','Back by')}),h('input',{type:'time',value:'17:00'})),
    h('div',{style:{margin:'14px 0 2px',fontWeight:'800',fontSize:'17px'},text:T('Έλεγχος «Είμαι καλά»','“I\'m OK” check-ins')}),h('small',{class:'sub',text:T('Προαιρετικό · σε ρωτάμε κάθε','Optional · ask me every')}),seg,
    h('ol',{style:{margin:'6px 0 0 18px',padding:'0',fontSize:'15px',lineHeight:'1.4'}},h('li',{text:T('Σε ρωτάμε στην οθόνη κλειδώματος ή στο ρολόι.','We ask on the lock screen or watch.')}),h('li',{text:T('Αν δεν απαντήσεις, έχεις 15 λεπτά.','If you don\'t answer, you have 15 minutes.')}),h('li',{text:T('Μετά ειδοποιείται η επαφή σου.','Then your contact is alerted.')})),
    h('small',{class:'sub',text:T('Χρειάζεται σήμα. Όχι για ψαροντούφεκο (το κινητό μένει στη βάρκα).','Needs signal. Not for spearfishing (phone stays in the boat).')}),
    h('button',{class:'btn pri full',type:'button',style:{marginTop:'14px'},text:'▶ '+T('Έναρξη εξόδου','Start trip')}));
   B.sheet({title:T('Έναρξη εξόδου','Start trip'),body}); }
 if(s==='lock'){ document.body.append(h('div',{class:'mk-lock'},h('div',{class:'clk',text:'16:45'}),
   h('div',{class:'mk-n'},h('small',{text:'ALKYON · '+T('ΩΡΑ ΕΠΙΣΤΡΟΦΗΣ','RETURN TIME')}),h('b',{text:T('Επιστροφή στις 17:00;','Back by 17:00?')}),h('p',{text:T('Αλλιώς ειδοποιείται η Μαρία.','Otherwise Maria is alerted.')}),
     h('div',{class:'acts'},h('span',{text:'+30′'}),h('span',{text:T('+1 ώρα','+1 h')}),h('span',{text:T('Άνοιξε','Open')}))),
   h('div',{class:'mk-n'},h('small',{text:'ALKYON · '+T('ΕΛΕΓΧΟΣ','CHECK-IN')}),h('b',{text:T('Είσαι καλά;','Are you OK?')}),h('p',{text:T('Αν δεν απαντήσεις σε 15 λεπτά, ειδοποιείται η Μαρία.','If you don\'t answer in 15 minutes, Maria is alerted.')}),
     h('div',{class:'acts',style:{gridTemplateColumns:'1fr 1fr'}},h('span',{text:'✓ '+T('Είμαι καλά','I\'m OK')}),h('span',{text:T('Άνοιξε','Open')}))))); }
};})()

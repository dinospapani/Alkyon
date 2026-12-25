/* m-small-378 (Dinos 25/12/2026 06:24 «Ναι σε όλα»): Β παλιά πρόγνωση / νύχτα σε χρώμα προειδοποίησης (Μ2.15) · Γ «Έλεγχος για ενημέρωση» (Μ13.07). Το Δ (όνομα αρχείου κοινοποίησης, Μ12.33 δ) είναι στον κλάδο m-share-name: περιμένει δοκιμή σε πραγματικό κινητό. */
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
const R=p=>fs.readFileSync(new URL('../../'+p,import.meta.url),'utf8');
function load(o){ o=o||{}; const src=R('v4/shell.js'), a=src.indexOf('/* «Νέα έκδοση διαθέσιμη»'), b=src.indexOf('B._updNum=num;',a), code=src.slice(a,src.indexOf('})();',b)+5);
  const st={}, bars=[], tm=[], iv=[], cls=new Set(o.trip?['ontrip']:[]), el=(tag,at,...k)=>({tag,at:at||{},kids:k,remove(){ const i=bars.indexOf(this); if(i>=0) bars.splice(i,1); }});
  const AK={T:(a)=>a,h:el,ls:{get:(k,d)=>k in st?st[k]:d,set:(k,v)=>{ st[k]=v; }},on(){},toast(){}};
  const window={AK,ALKYON_VERSION:o.cur||'1.14.378',LANG:'el',AKN:o.native?{site:'https://x/',platform:o.native,openExternal(){},upd:o.upd||null}:undefined};
  const document={body:{classList:{contains:c=>cls.has(c)},append(b){ bars.push(b); }},addEventListener(){},visibilityState:'visible'};
  const navigator={onLine:o.online!==false,serviceWorker:{getRegistration:async()=>null}};
  const fetch=async u=>{ o.calls&&o.calls.push(u); if(o.hang) return new Promise(z=>{ o.release=()=>z({ok:true,headers:{get:()=>new Date().toUTCString()},text:async()=>"window.ALKYON_VERSION='"+(o.srv||'1.14.378')+"';",json:async()=>o.json||{}}); }); if(o.fail) throw new Error('net'); if(o.status) return {ok:false}; return {ok:true,headers:{get:k=>k==='date'?(o.date===undefined?new Date().toUTCString():o.date):null},text:async()=>o.body!=null?o.body:"window.ALKYON_VERSION='"+(o.srv||'1.14.378')+"';",json:async()=>o.json===undefined?{}:o.json}; };
  new Function('window','document','navigator','fetch','location','setTimeout','setInterval',code)(window,document,navigator,fetch,{reload(){},href:''},(f,ms)=>{ tm.push([f,ms]); return 0; },(f)=>{ iv.push(f); return 0; });
  return {AK,st,bars,cls,tm,iv}; }

test('Γ web: ίδια έκδοση → «latest»· νεότερη → «bar» (βγαίνει η μπάρα)· σφάλμα δικτύου, 404 ή άκυρη απάντηση → «fail», ΠΟΤΕ «latest»', async()=>{
  let L=load({srv:'1.14.378'}); assert.equal(await L.AK.updCheck(),'latest'); assert.equal(L.bars.length,0);
  L=load({srv:'1.14.379'}); assert.equal(await L.AK.updCheck(),'bar'); assert.equal(L.bars.length,1); assert.equal(await L.AK.updCheck(),'bar'); assert.equal(L.bars.length,1);
  L=load({fail:true}); assert.equal(await L.AK.updCheck(),'fail'); L=load({status:404}); assert.equal(await L.AK.updCheck(),'fail'); L=load({body:'<html>captive portal</html>'}); assert.equal(await L.AK.updCheck(),'fail'); });
test('Γ: χωρίς σύνδεση → «offline», σε έξοδο → «trip», και στις δύο περιπτώσεις κανένα αίτημα', async()=>{
  const c1=[], c2=[]; assert.equal(await load({online:false,calls:c1}).AK.updCheck(),'offline'); assert.equal(await load({trip:true,calls:c2,srv:'1.15.0'}).AK.updCheck(),'trip'); assert.equal(c1.length+c2.length,0); });
test('Γ εφαρμογή (iPhone / Android χωρίς Play): το «Αργότερα» των 3 ημερών ξεχνιέται και η μπάρα ξαναβγαίνει· χωρίς απάντηση → «fail»', async()=>{
  const j={ios:{v:'1.14.379',url:'itms-beta://x',el:'νέα'}}; let L=load({native:'ios',json:j}); const later={v:'1.14.379',t:Date.now()}; L.st['alkyon-store-upd']=later; assert.equal(await L.AK.updCheck(),'bar'); assert.equal(L.bars.length,1); assert.equal(L.st['alkyon-store-upd'],later); /* το «Αργότερα» παρακάμπτεται, ΔΕΝ σβήνεται */
  L=load({native:'ios',json:{ios:{v:'1.14.378',url:'u'}}}); assert.equal(await L.AK.updCheck(),'latest'); L=load({native:'ios',fail:true}); assert.equal(await L.AK.updCheck(),'fail'); });
test('Γ Android με Google Play: «τίποτα νεότερο για σένα» → «latest»· διαθέσιμη → «bar»· το Play δεν απαντά και το app-version.json λείπει → «fail»', async()=>{
  const U=i=>({info:async()=>{ if(i==='x') throw new Error('play'); return i; },start:async()=>{}});
  assert.equal(await load({native:'android',upd:U({available:false}),json:{}}).AK.updCheck(),'latest'); let st=0; const UP={info:async()=>({inProgress:true}),start:async()=>{ st++; }}; assert.equal(await load({native:'android',upd:UP,json:{}}).AK.updCheck(),'updating'); assert.equal(st,1); /* ενημέρωση που κατεβαίνει: ποτέ «έχεις την τελευταία» */ assert.equal(await load({native:'android',upd:U({available:true,code:1014379}),json:{}}).AK.updCheck(),'bar');
  assert.equal(await load({native:'android',upd:U('x'),fail:true}).AK.updCheck(),'fail'); assert.equal(await load({native:'android',upd:U('x'),json:{android:{v:'1.14.379',url:'u'}}}).AK.updCheck(),'bar'); });
test('Γ: η σειρά στο Προφίλ › Σχετικά και τα κείμενα· ο αυτόματος έλεγχος μένει όπως ήταν', ()=>{ const p=R('v4/profile-view.js'), s=R('v4/shell.js');
  assert.match(p,/B\.updCheck\?row\('backup',T\('Έλεγχος για ενημέρωση','Check for update'\)/); assert.match(p,/Έχεις την τελευταία έκδοση · /); assert.match(p,/Το Google Play δεν έχει νεότερη έκδοση για σένα/); assert.match(p,/Η ενημέρωση κατεβαίνει ήδη από το Google Play\./); assert.match(p,/li\.setAttribute\('aria-busy','true'\)/); assert.match(p,/Χωρίς σύνδεση: ο έλεγχος δεν έγινε\./); assert.match(p,/Σε έξοδο δεν γίνεται έλεγχος για ενημέρωση/); assert.match(p,/Ο έλεγχος δεν ολοκληρώθηκε\. Δοκίμασε ξανά σε λίγο\./);
  assert.match(s,/setTimeout\(check,8000\); setInterval\(check,15\*60000\);/); });
test('Β: παλιά πρόγνωση και νύχτα στο χρώμα της προειδοποίησης (κεχριμπαρί), όχι στο πορτοκαλί των ενεργειών', ()=>{ const c=R('v4/refine.css'), i=c.indexOf('m-start-warn'); assert.ok(i>0); const t=c.slice(i);
  assert.match(t,/\.tsone \.tsafe \.tcond\.old b,\.tsone \.tsafe \.tcond\.old \.tcico\{color:var\(--fair-ink\)\}/); assert.match(t,/\.tsone \.tsnight\{color:var\(--fair-ink\);font-weight:600\}/); assert.ok(!/--accent/.test(t)); });

test('Γ: έξοδος που ξεκινά όσο περιμένει η απάντηση → καμία μπάρα· δύο έλεγχοι μαζί δεν μπερδεύουν το αποτέλεσμα· χωρίς απάντηση σε 15″ → «fail»', async()=>{ const src=R('v4/shell.js');
  assert.match(src,/function showStore\(v,url,notes,forced,play\)\{ if\(bar\|\|document\.body\.classList\.contains\('ontrip'\)\) return;/); assert.match(src,/function show\(v\)\{ if\(bar\|\|\(dis===v&&!manual\)\|\|document\.body\.classList\.contains\('ontrip'\)\) return;/);
  assert.match(src,/function check\(\)\{ if\(inflight\) return inflight;/); assert.match(src,/if\(g===gen&&inflight===q\)\{ if\(manual\) gen\+\+; err=true; \} res\(\); \},15000\)/); assert.match(src,/if\(!forced&&!manual\)\{ try\{/); assert.ok(!/B\.ls\.set\(NK,null\)/.test(src));
  const L=load({srv:'1.14.379'}); const [a,b]=await Promise.all([L.AK.updCheck(),L.AK.updCheck()]); assert.equal(a,'bar'); assert.equal(b,'bar'); assert.equal(L.bars.length,1); });

test('Γ web: ο service worker δίνει το αποθηκευμένο version.js όταν δεν υπάρχει δίκτυο (200, παλιά κεφαλίδα Date ή καμία) → «fail», όχι «latest»', async()=>{
  assert.equal(await load({srv:'1.14.378',date:new Date(Date.now()-3*3600000).toUTCString()}).AK.updCheck(),'fail'); assert.equal(await load({srv:'1.14.378',date:null}).AK.updCheck(),'fail');
  assert.equal(await load({srv:'1.14.379',date:null}).AK.updCheck(),'bar'); /* νεότερη έκδοση στη μνήμη: η μπάρα βγαίνει, δεν είναι ψέμα */ });
test('Γ εφαρμογή: λείπει το κλειδί της πλατφόρμας ή το app-version.json δεν ήρθε → «fail» (και στο Android όταν το Play λέει «τίποτα»)', async()=>{
  assert.equal(await load({native:'ios',json:{android:{v:'1.14.378',url:'u'}}}).AK.updCheck(),'fail'); assert.equal(await load({native:'ios',json:{ios:{url:'u'}}}).AK.updCheck(),'fail');
  const U={info:async()=>({available:false}),start:async()=>{}}; assert.equal(await load({native:'android',upd:U,fail:true}).AK.updCheck(),'fail'); assert.equal(await load({native:'android',upd:U,json:{}}).AK.updCheck(),'latest'); });

/* γύρος 2 (ελεγκτές 25/12): κενά που βρήκαν οι μεταλλάξεις */
const tick=()=>new Promise(z=>setImmediate(z));
test('Γ: δεύτερος έλεγχος στην ίδια σελίδα δίνει ΝΕΟ αποτέλεσμα (το inflight, το err και το prog καθαρίζουν)', async()=>{
  const o={fail:true}, L=load(o); assert.equal(await L.AK.updCheck(),'fail'); o.fail=false; o.srv='1.14.378'; assert.equal(await L.AK.updCheck(),'latest'); o.srv='1.14.379'; assert.equal(await L.AK.updCheck(),'bar'); assert.equal(L.bars.length,1); });
test('Γ: μετά τον χειροκίνητο έλεγχο ο ΑΥΤΟΜΑΤΟΣ σέβεται ξανά το «Αργότερα» (το manual ξαναγίνεται false)', async()=>{
  const o={native:'ios',json:{ios:{v:'1.14.378',url:'u'}}}, L=load(o); assert.equal(await L.AK.updCheck(),'latest');
  o.json={ios:{v:'1.14.379',url:'u'}}; L.st['alkyon-store-upd']={v:'1.14.379',t:Date.now()}; assert.equal(L.iv.length,1); await L.iv[0](); await tick(); assert.equal(L.bars.length,0);
  assert.equal(await L.AK.updCheck(),'bar'); assert.equal(L.bars.length,1); });
test('Γ: αίτημα που δεν απαντά → στα 15″ «fail»· ο επόμενος έλεγχος τρέχει κανονικά· η απάντηση που ήρθε αργά δεν βγάζει μπάρα', async()=>{
  const o={hang:true,srv:'1.14.379'}, L=load(o); const p=L.AK.updCheck(); await tick(); const t=L.tm.find(x=>x[1]===15000); assert.ok(t); t[0](); assert.equal(await p,'fail');
  const late=o.release; o.hang=false; o.srv='1.14.378'; assert.equal(await L.AK.updCheck(),'latest'); late(); await tick(); await tick(); assert.equal(L.bars.length,0); assert.equal(await L.AK.updCheck(),'latest'); });
test('Γ: έξοδος που ξεκινά ΜΕΣΑ στον έλεγχο → «trip», ποτέ «latest»· το Play απορρίπτει και το json δεν έχει κλειδί android → «fail»· iPhone με νεότερη χωρίς σύνδεσμο → «fail»', async()=>{
  const o={hang:true,srv:'1.14.379'}, L=load(o); const p=L.AK.updCheck(); await tick(); L.cls.add('ontrip'); o.release(); assert.equal(await p,'trip'); assert.equal(L.bars.length,0);
  const U={info:async()=>{ throw new Error('play'); },start:async()=>{}}; assert.equal(await load({native:'android',upd:U,json:{}}).AK.updCheck(),'fail');
  assert.equal(await load({native:'ios',json:{ios:{v:'1.14.379'}}}).AK.updCheck(),'fail'); });
test('Γ: «Google Play» στο κείμενο μόνο όταν απάντησε το ίδιο το Play', async()=>{
  let L=load({native:'android',upd:{info:async()=>({available:false}),start:async()=>{}},json:{android:{v:'1.14.378',url:'u'}}}); assert.equal(await L.AK.updCheck(),'latest'); assert.equal(L.AK.updCheck.viaPlay(),true);
  L=load({native:'android',upd:{info:async()=>{ throw new Error('x'); },start:async()=>{}},json:{android:{v:'1.14.378',url:'u'}}}); assert.equal(await L.AK.updCheck(),'latest'); assert.equal(L.AK.updCheck.viaPlay(),false);
  const p=R('v4/profile-view.js'); assert.match(p,/if\(li&&li\.isConnected\) B\.closeSheet\(\);/); assert.match(p,/Καμία νεότερη στο Google Play · /); assert.match(p,/Πάτα «Ενημέρωση» κάτω\./); });
test('Γ: ο χειροκίνητος έλεγχος περιμένει τον αυτόματο που ήδη τρέχει και μετά κάνει δικό του αίτημα', async()=>{
  const calls=[], o={hang:true,calls,srv:'1.14.378'}, L=load(o); L.iv[0](); await tick(); assert.equal(calls.length,1); const p=L.AK.updCheck(); await tick(); assert.equal(calls.length,1); o.hang=false; o.release(); assert.equal(await p,'latest'); assert.equal(calls.length,2); });
test('Γ: ο ΑΥΤΟΜΑΤΟΣ έλεγχος με απάντηση πάνω από 15″ βγάζει ακόμα τη μπάρα (όπως πριν)· μετά το όριο ο επόμενος έλεγχος τρέχει', async()=>{
  const calls=[], o={hang:true,calls,srv:'1.14.379'}, L=load(o); L.iv[0](); await tick(); L.tm.find(x=>x[1]===15000)[0](); await tick(); o.release(); await tick(); await tick(); assert.equal(L.bars.length,1);
  const o2={hang:true,calls:[],srv:'1.14.378'}, L2=load(o2); L2.iv[0](); await tick(); L2.tm.find(x=>x[1]===15000)[0](); await tick(); o2.hang=false; assert.equal(await L2.AK.updCheck(),'latest'); assert.equal(o2.calls.length,2); });

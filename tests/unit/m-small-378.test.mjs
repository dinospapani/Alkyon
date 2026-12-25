/* m-small-378 (Dinos 25/12/2026 06:24 «Ναι σε όλα»): Β παλιά πρόγνωση / νύχτα σε χρώμα προειδοποίησης (Μ2.15) · Γ «Έλεγχος για ενημέρωση» (Μ13.07) · Δ όνομα αρχείου κοινοποίησης χωρίς χρόνο (Μ12.33 δ, tests στο native-files) */
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
const R=p=>fs.readFileSync(new URL('../../'+p,import.meta.url),'utf8');
function load(o){ o=o||{}; const src=R('v4/shell.js'), a=src.indexOf('/* «Νέα έκδοση διαθέσιμη»'), b=src.indexOf('B._updNum=num;',a), code=src.slice(a,src.indexOf('})();',b)+5);
  const st={}, bars=[], cls=new Set(o.trip?['ontrip']:[]), el=(tag,at,...k)=>({tag,at:at||{},kids:k,remove(){ const i=bars.indexOf(this); if(i>=0) bars.splice(i,1); }});
  const AK={T:(a)=>a,h:el,ls:{get:(k,d)=>k in st?st[k]:d,set:(k,v)=>{ st[k]=v; }},on(){},toast(){}};
  const window={AK,ALKYON_VERSION:o.cur||'1.14.378',LANG:'el',AKN:o.native?{site:'https://x/',platform:o.native,openExternal(){},upd:o.upd||null}:undefined};
  const document={body:{classList:{contains:c=>cls.has(c)},append(b){ bars.push(b); }},addEventListener(){},visibilityState:'visible'};
  const navigator={onLine:o.online!==false,serviceWorker:{getRegistration:async()=>null}};
  const fetch=async u=>{ o.calls&&o.calls.push(u); if(o.fail) throw new Error('net'); if(o.status) return {ok:false}; return {ok:true,text:async()=>o.body!=null?o.body:"window.ALKYON_VERSION='"+(o.srv||'1.14.378')+"';",json:async()=>o.json||{}}; };
  new Function('window','document','navigator','fetch','location','setTimeout','setInterval',code)(window,document,navigator,fetch,{reload(){},href:''},()=>0,()=>0);
  return {AK,st,bars}; }

test('Γ web: ίδια έκδοση → «latest»· νεότερη → «bar» (βγαίνει η μπάρα)· σφάλμα δικτύου, 404 ή άκυρη απάντηση → «fail», ΠΟΤΕ «latest»', async()=>{
  let L=load({srv:'1.14.378'}); assert.equal(await L.AK.updCheck(),'latest'); assert.equal(L.bars.length,0);
  L=load({srv:'1.14.379'}); assert.equal(await L.AK.updCheck(),'bar'); assert.equal(L.bars.length,1); assert.equal(await L.AK.updCheck(),'bar'); assert.equal(L.bars.length,1);
  L=load({fail:true}); assert.equal(await L.AK.updCheck(),'fail'); L=load({status:404}); assert.equal(await L.AK.updCheck(),'fail'); L=load({body:'<html>captive portal</html>'}); assert.equal(await L.AK.updCheck(),'fail'); });
test('Γ: χωρίς σύνδεση → «offline», σε έξοδο → «trip», και στις δύο περιπτώσεις κανένα αίτημα', async()=>{
  const c1=[], c2=[]; assert.equal(await load({online:false,calls:c1}).AK.updCheck(),'offline'); assert.equal(await load({trip:true,calls:c2,srv:'1.15.0'}).AK.updCheck(),'trip'); assert.equal(c1.length+c2.length,0); });
test('Γ εφαρμογή (iPhone / Android χωρίς Play): το «Αργότερα» των 3 ημερών ξεχνιέται και η μπάρα ξαναβγαίνει· χωρίς απάντηση → «fail»', async()=>{
  const j={ios:{v:'1.14.379',url:'itms-beta://x',el:'νέα'}}; let L=load({native:'ios',json:j}); L.st['alkyon-store-upd']={v:'1.14.379',t:Date.now()}; assert.equal(await L.AK.updCheck(),'bar'); assert.equal(L.bars.length,1);
  L=load({native:'ios',json:{ios:{v:'1.14.378',url:'u'}}}); assert.equal(await L.AK.updCheck(),'latest'); L=load({native:'ios',fail:true}); assert.equal(await L.AK.updCheck(),'fail'); });
test('Γ Android με Google Play: «τίποτα νεότερο για σένα» → «latest»· διαθέσιμη → «bar»· το Play δεν απαντά και το app-version.json λείπει → «fail»', async()=>{
  const U=i=>({info:async()=>{ if(i==='x') throw new Error('play'); return i; },start:async()=>{}});
  assert.equal(await load({native:'android',upd:U({available:false}),json:{}}).AK.updCheck(),'latest'); assert.equal(await load({native:'android',upd:U({available:true,code:1014379}),json:{}}).AK.updCheck(),'bar');
  assert.equal(await load({native:'android',upd:U('x'),fail:true}).AK.updCheck(),'fail'); assert.equal(await load({native:'android',upd:U('x'),json:{android:{v:'1.14.379',url:'u'}}}).AK.updCheck(),'bar'); });
test('Γ: η σειρά στο Προφίλ › Σχετικά και τα κείμενα· ο αυτόματος έλεγχος μένει όπως ήταν', ()=>{ const p=R('v4/profile-view.js'), s=R('v4/shell.js');
  assert.match(p,/B\.updCheck\?row\('backup',T\('Έλεγχος για ενημέρωση','Check for update'\)/); assert.match(p,/Έχεις την τελευταία έκδοση \(/); assert.match(p,/Χωρίς σύνδεση: ο έλεγχος δεν έγινε\./); assert.match(p,/Σε έξοδο δεν γίνεται έλεγχος για ενημέρωση/); assert.match(p,/Ο έλεγχος δεν ολοκληρώθηκε\. Δοκίμασε ξανά σε λίγο\./);
  assert.match(s,/setTimeout\(check,8000\); setInterval\(check,15\*60000\);/); });
test('Β: παλιά πρόγνωση και νύχτα στο χρώμα της προειδοποίησης (κεχριμπαρί), όχι στο πορτοκαλί των ενεργειών', ()=>{ const c=R('v4/refine.css'), i=c.indexOf('m-start-warn'); assert.ok(i>0); const t=c.slice(i);
  assert.match(t,/\.tsone \.tsafe \.tcond\.old b,\.tsone \.tsafe \.tcond\.old \.tcico\{color:var\(--fair-ink\)\}/); assert.match(t,/\.tsone \.tsnight\{color:var\(--fair-ink\);font-weight:700\}/); assert.ok(!/--accent/.test(t)); });

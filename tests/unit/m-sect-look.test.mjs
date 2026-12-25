// m-sect-look (25/12/2026): τύπος βυθού (secthab) και ζωγράφος της Τομής (sectpic), οι καθαρές συναρτήσεις
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import vm from 'node:vm';
function load(){ const g={AK:{},console,Math,Float32Array,setTimeout,clearTimeout}; g.globalThis=g; vm.createContext(g); for(const f of ['secthab.js','sectpic.js']) vm.runInContext(fs.readFileSync(new URL('../../v4/'+f,import.meta.url),'utf8'),g); return g.AK; }
const px=(...c)=>Uint8ClampedArray.from(c.flat()), H=o=>Object.assign({bb:[34,33,34.02,33.02],cy:true,N:2,NG:2,pg:null},o);
test('secthab.at: Κύπρος, χρώμα → τύπος, σωστή γωνία της εικόνας, έξω από το κουτί null',()=>{ const A=load().sectHab, h=H({px:px([10,120,40,255],[140,140,140,255],[230,230,40,255],[0,0,0,0])});
  assert.equal(A.at(h,34.015,33.005),'posi'); assert.equal(A.at(h,34.015,33.015),'rock'); assert.equal(A.at(h,34.005,33.005),'cymo'); assert.equal(A.at(h,34.005,33.015),'none'); assert.equal(A.at(h,34.03,33.005),null); assert.equal(A.at(null,34,33),null); });
test('secthab.at: Ευρώπη χωρίς υπόμνημα χρωμάτων → ποτέ μαντεψιά',()=>{ const A=load().sectHab; assert.equal(A.at(H({cy:false,px:px([200,180,90,255],[200,180,90,255],[200,180,90,255],[200,180,90,255])}),34.01,33.01),'none'); });
test('sectpic: βήμα κλίμακας = το πρώτο που χωράει· παρεμβολή σωστή στη μέση, και δίπλα σε κενό ή στεριά η πλησιέστερη τιμή (ποτέ μίξη)',()=>{ const P=load().sectPic, L=[5,10,20,50];
  assert.equal(P.step(1,30,L),50); assert.equal(P.step(0.5,30,L),20); assert.equal(P.step(0.1,30,L),5);
  assert.equal(P.bil({nx:2,ny:2,v:[10,20,30,40]},0.5,0.5),25); assert.equal(P.bil({nx:2,ny:2,v:[10,20,30,null]},0.45,0.45),10); assert.equal(P.bil({nx:2,ny:2,v:[10,20,30,null]},0.9,0.9),null); assert.equal(P.bil({nx:2,ny:2,v:[10,20,-1,40]},0.6,0.4),20); });

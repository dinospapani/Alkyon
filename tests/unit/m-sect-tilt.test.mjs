/* m-sect-tilt: πόσο έμενε πίσω η πετονιά στην τσιμπιά */
import {test} from 'node:test'; import assert from 'node:assert/strict'; import {createRequire} from 'node:module';
const R=createRequire(import.meta.url), P=R('../../v4/sectpass.js'), E=R('../../v4/sectev.js'), at={dir:135,z:30};
test('λίγο 0,25 και πολύ 0,6 × βάθος, προς τα εκεί από όπου ήρθες, ως 40 m',()=>{ assert.deepEqual(P.lag(1,at),{m:8,brg:315}); assert.deepEqual(P.lag(2,at),{m:18,brg:315}); assert.equal(P.lag(2,{dir:0,z:200}).m,40); assert.equal(P.lag(1,{dir:0,z:4}),null); });
test('κάθετα, αλλού, καμία απάντηση, χωρίς βάθος ή ντριφτ → δεν σχεδιάζεται',()=>{ for(const lt of [0,3,null,undefined,'1']) assert.equal(P.lag(lt,at),null); assert.equal(P.lag(2,null),null); assert.equal(P.lag(2,{dir:135,z:0}),null); });
test('φορά μόνο από ντριφτ εκείνης της στιγμής: ζωντανό, ποτέ με μοτέρ',()=>{ const d={ok:true,dir:90,src:'live'}; assert.deepEqual(P.lagAt(d,20,false),{dir:90,z:20}); assert.equal(P.lagAt(d,20,true),null); assert.equal(P.lagAt(d,null,false),null); assert.equal(P.lagAt({ok:true,dir:90,src:'prev',ageMin:4},20,false),null); assert.equal(P.lagAt({ok:false},20,false),null); });
test('συμβάν: lt 0–3 μόνο ως αριθμός',()=>{ assert.deepEqual(E.sanExtra({lt:0}),{lt:0}); assert.deepEqual(E.sanExtra({lt:3}),{lt:3}); for(const lt of [4,-1,'2',null,NaN]) assert.deepEqual(E.sanExtra({lt}),{}); });

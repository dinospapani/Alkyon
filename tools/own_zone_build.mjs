/* Alkyon · m-own-zone (Dinos 26/12/2026 18:20, 18:56): ως πού φτάνει ο υπολογισμός «Κύμα Alkyon» (εξωτερικό άκρο των κελιών cx_*, ~10 km από ακτή).
   node tools/own_zone_build.mjs  → v4/data/own-zone.json  ·  --check: βγαίνει 1 αν το αρχείο δεν ταιριάζει με τα cx_*.
   {v, n:πλήθος κελιών, l:[[lat0,lon0,dlat,dlon,…]]} σε 1/1000 της μοίρας. Εξομάλυνση ως ~1 km. Βρόχοι με λιγότερα από 25 κελιά μέσα φεύγουν. Στο άκρο πλακιδίου που λείπει: καμία γραμμή. */
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm'; import {fileURLToPath} from 'node:url';
const R=path.join(path.dirname(fileURLToPath(import.meta.url)),'..'), OUT=path.join(R,'v4/data/own-zone.json');
export async function build(){
  const g={ALKYON_BASE:'',setTimeout(){},Uint8Array,Int32Array,Float64Array,Math,Array,JSON,isFinite,Promise,Object,String,atob:s=>Buffer.from(s,'base64').toString('binary'),fetch:f=>Promise.resolve({ok:fs.existsSync(path.join(R,f)),json:()=>JSON.parse(fs.readFileSync(path.join(R,f),'utf8'))})};
  g.window=g; g.self=g; g.globalThis=g; vm.createContext(g); vm.runInContext(fs.readFileSync(path.join(R,'seastate-core.js'),'utf8'),g); const S=g.AlkyonSeaCore;
  const tiles=JSON.parse(fs.readFileSync(path.join(R,'cx_index.json'),'utf8')).tiles.map(t=>/cx_([NS])(\d+)([EW])(\d+)/.exec(t)).map(m=>[(m[1]==='S'?-1:1)*m[2],(m[3]==='W'?-1:1)*m[4]]), have=new Set(tiles.map(t=>t+''));
  const D=new Map(); for(const [la,lo] of tiles){ await S.cellLoad(la+.5,lo+.5); for(let a=la*100;a<la*100+100;a++) for(let o=lo*100;o<lo*100+100;o++){ const c=S.cellAt(a/100+.005,o/100+.005); if(c) D.set(a+','+o,S.distKm(c)); } }
  const seg=[]; for(const [k,d] of D){ if(d<7.5) continue; const [a,o]=k.split(',').map(Number);
    for(const [da,dn,p,q] of [[1,0,[a+1,o],[a+1,o+1]],[-1,0,[a,o+1],[a,o]],[0,1,[a+1,o+1],[a,o+1]],[0,-1,[a,o],[a+1,o]]]){ const A=a+da,O=o+dn; if(D.has(A+','+O)||!have.has(Math.floor(A/100)+','+Math.floor(O/100))) continue; seg.push([p,q]); } }
  const st=new Map(), ends=new Set(); for(const s of seg){ const k=s[0]+''; (st.get(k)||st.set(k,[]).get(k)).push(s); ends.add(s[1]+''); }
  const take=k=>{ const x=st.get(k); return x&&x.length?x.pop():null; }, ch=[], go=k=>{ let s=take(k); if(!s) return; const l=[s[0],s[1]]; while((s=take(l[l.length-1]+''))) l.push(s[1]); ch.push(l); };
  for(const k of st.keys()) if(!ends.has(k)) go(k); for(const k of st.keys()) while(st.get(k).length) go(k);
  const area=l=>Math.abs(l.reduce((s,p,i)=>{ const q=l[(i+1)%l.length]; return s+p[1]*q[0]-q[1]*p[0]; },0))/2, L=[];
  for(const l of ch){ const closed=l[0]+''===l[l.length-1]+''; if(closed?area(l)<25:l.length<8) continue; const p=closed?l.slice(0,-1):l, n=p.length, r=4; let o=p.map((_,i)=>{ let x=0,y=0,c=0; const w=closed?r:Math.min(r,i,n-1-i); for(let j=i-w;j<=i+w;j++){ const q=p[(j%n+n)%n]; x+=q[0]; y+=q[1]; c++; } return [Math.round(x/c*10),Math.round(y/c*10)]; });
    o=o.filter((_,i)=>i%4===0||i===o.length-1); if(closed) o.push(o[0]); const f=[o[0][0],o[0][1]]; for(let i=1;i<o.length;i++) f.push(o[i][0]-o[i-1][0],o[i][1]-o[i-1][1]); L.push(f); }
  return JSON.stringify({v:1,n:D.size,l:L}); }
if(process.argv[1]===fileURLToPath(import.meta.url)){ const s=await build(); if(process.argv.includes('--check')){ const ok=fs.existsSync(OUT)&&fs.readFileSync(OUT,'utf8')===s; console.log(ok?'ok':'own-zone.json: δεν ταιριάζει με τα cx_*, τρέξε node tools/own_zone_build.mjs'); process.exit(ok?0:1); } fs.writeFileSync(OUT,s); const j=JSON.parse(s); console.log(j.l.length+' γραμμές, '+j.l.reduce((a,l)=>a+l.length/2,0)+' σημεία, '+s.length+' bytes, κελιά '+j.n); }

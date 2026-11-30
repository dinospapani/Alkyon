// usage: node conv.js brand.txt out.json ; line: kind|name|w(g, comma)|mm|spec extra   ; "#" comments; "@brand X" sets brand
const fs=require('fs');const [inp,outp]=process.argv.slice(2);let brand='';const out=[];
const KN={egi:'squid jig (egi)',trsq:'trolling squid / cuttlefish lure',minnow:'minnow',crank:'crankbait',jerk:'jerkbait',pencil:'stickbait / pencil',popper:'popper',jig:'metal jig',slow:'slow pitch jig',micro:'casting / micro jig',soft:'soft plastic',head:'jig head',spoon:'spoon',tai:'tai rubber / tenya',inch:'inchiku',troll:'trolling lure',spin:'spinner',vib:'vibration / blade',sabiki:'sabiki',other:'lure'};
for(const ln of fs.readFileSync(inp,'utf8').split('\n')){const t=ln.trim();if(!t||t[0]==='#')continue;if(t.startsWith('@brand ')){brand=t.slice(7).trim();continue;}
 const [k,name,w,mm,extra]=t.split('|');const sp=[KN[k]||k];if(mm)sp.push(mm+' mm');if(extra)sp.push(extra);
 const d={model:brand+' '+name,spec:sp.join(' · '),kind:k};if(w)d.w=w.split(',').map(Number);out.push(['lure',brand,name,d]);}
fs.writeFileSync(outp,'[\n'+out.map(r=>JSON.stringify(r)).join(',\n')+'\n]\n');console.log(outp,out.length);

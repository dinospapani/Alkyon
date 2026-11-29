const fs=require('fs');const out=[];const KN={egi:'squid jig (egi)',trsq:'trolling squid jig',lead:'lead squid jig',minnow:'minnow',crank:'crankbait / deep diver',pencil:'stickbait / pencil',popper:'popper',jig:'metal jig',micro:'micro jig',soft:'soft plastic',other:'lure'};
for(const ln of fs.readFileSync('/home/claude/raw/dtd.txt','utf8').split('\n')){ if(!ln.trim()||ln[0]==='#')continue;
 let [k,m,sz,g,mm,sink,note]=ln.split('|');
 if(k==='rod'){out.push(['rod','DTD',m,{model:'DTD '+m,spec:sink.replace(/^spec:/,''),tech:'egi'}]);continue;}
 const name=sz?m+' '+sz:m; const sp=[];
 if(k==='egi'){sp.push(KN.egi); if(/^\d(\.\d)?B?$/.test(sz))sp.push('size '+sz);} else sp.push(KN[k]);
 if(mm)sp.push(mm+' mm');
 if(sink)sp.push(/^(suspending|sinking|floating|deep diver)$|^dives/.test(sink)?sink:'sink '+sink);
 if(note&&note!==KN[k]&&!(k==='trsq'&&note==='trolling squid jig'))sp.push(note.replace(/ · trolling squid jig$/,''));
 const d={model:'DTD '+name,spec:[...new Set(sp)].join(' · '),kind:k==='lead'?'egi':k}; if(g)d.w=[+g];
 out.push(['lure','DTD',name,d]);
}
const acc=[['LED Profi 40 W white','immersion lamp · 40 W · 3200 lm · 5 m cable · white'],['LED Profi 40 W green','immersion lamp · 40 W · 3200 lm · 5 m cable · green'],['UV Torch','UV torch for charging glow jigs, beads and lures · 3 × AAA'],['Head LED Lamp 3 W','head lamp · 3 W · 120 lm · 3 × AAA'],['Head LED Lamp 1 W','head lamp · 1 W'],['Head LED Lamp Profi 3 W','head lamp · 3 W']];
for(const [n,s] of acc)out.push(['acc','DTD',n,{model:'DTD '+n,spec:s,kind:n.startsWith('UV')?'other':'led'}]);
const dbl=out.filter(r=>/(\b\S+) \1$/.test(r[2]));if(dbl.length)console.log('doubled:',dbl.map(r=>r[2]));
fs.writeFileSync('/home/claude/alkyon/tools/tackle-data/dtd.json','[\n'+out.map(r=>JSON.stringify(r)).join(',\n')+'\n]\n');console.log(out.length);

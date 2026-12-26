"""Γράφει στο v4/tackle-art.js τη λίστα των εικόνων 3D που υπάρχουν στο img/tk3/ (ανάμεσα στα σημάδια @@T3LIST)."""
import os, re, json
R=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
names=sorted(f[:-5] for f in os.listdir(os.path.join(R,'img','tk3')) if f.endswith('.webp') and not f.endswith('-m.webp') and not f.endswith('-clear.webp')) # -clear: διάφανη εκδοχή χωρίς μάσκα (μπουλντό)
fixed={n[2:]:n for n in names if n.startswith('g-') and n!='g-line'}
block='/*@@T3LIST*/B.tkArt.HAS3D='+json.dumps({n:1 for n in names},separators=(',',':'))+';\n'+ \
      ''.join("T3['%s']='%s';"%(k,v) for k,v in sorted(fixed.items()))+'/*@@T3END*/'
p=os.path.join(R,'v4','tackle-art.js'); s=open(p,encoding='utf-8').read()
s=re.sub(r'/\*@@T3LIST\*/.*?/\*@@T3END\*/',block,s,flags=re.S) if '@@T3END' in s else s.replace('/*@@T3LIST*/',block)
open(p,'w',encoding='utf-8').write(s); print(len(names),'εικόνες')

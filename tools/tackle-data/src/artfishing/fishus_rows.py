import pymupdf as fitz, re, json, sys
sys.path.insert(0,'/home/claude/af')
d=fitz.open('/home/claude/mis/f.pdf')
src=json.load(open('/home/claude/af/fishus.json'))
PAGES={s['series']:None for s in src}
import importlib.util
spec=importlib.util.spec_from_file_location('f','/home/claude/af/fishus.py')
S=[l for l in open('/home/claude/af/fishus.py').read().split('\n')]
# reuse page lists
txt=open('/home/claude/af/fishus.py').read(); Sdef=eval(txt[txt.index('S=[')+2:txt.index("]\nd=fitz")+1])
pages={n:p for n,p,k in Sdef}
out=[]; miss=[]
def num(s):
    m=re.search(r'(\d+(?:[.,]\d+)?)\s*gr?\b',s or '');  return float(m.group(1).replace(',','.')) if m else None
for s in src:
    rows=[]
    for pn in pages[s['series']]:
        for t in d[pn-1].find_tables().tables:
            ex=t.extract()
            if not ex or not ex[0] or (ex[0][0] or '').strip() not in ('Ref.','Ref'): continue
            H=[(h or '').replace('\n',' ').strip() for h in ex[0]]
            for r in ex[1:]:
                c={H[i]:(r[i] or '').replace('\n',' ').strip() for i in range(len(H)) if H[i]}
                if re.match(r'^F[A-Z0-9-]{3,}$',c.get('Ref.',c.get('Ref',''))): rows.append(c)
    if not rows:
        for pn in pages[s['series']]:
            p=d[pn-1]; W=p.get_text('words'); h=[w for w in W if w[4] in ('Ref.','Ref')]
            if not h: continue
            hy=h[0][1]; heads=sorted([w for w in W if abs(w[1]-hy)<16 and w[0]>=h[0][0]-5 and w[4] not in ('(mm)','(€)','(m)','mm)')],key=lambda w:w[0])
            HN=[]; 
            for w in heads:
                if HN and w[0]-HN[-1][1]<6: HN[-1]=[HN[-1][0],w[2],HN[-1][2]+' '+w[4]]
                else: HN.append([w[0],w[2],w[4]])
            refs=sorted([w for w in W if re.match(r'^F[A-Z0-9-]{4,}$',w[4]) and w[1]>hy+5 and abs(w[0]-h[0][0])<30],key=lambda w:w[1])
            if not refs: continue
            cells={r[4]:{} for r in refs}
            for w in W:
                if w[1]<=hy+8 or w[1]>refs[-1][3]+45 or re.match(r'^F[A-Z0-9-]{4,}$',w[4]) and abs(w[0]-h[0][0])<30: continue
                yc=(w[1]+w[3])/2; r=min(refs,key=lambda r:abs((r[1]+r[3])/2-yc))
                if abs((r[1]+r[3])/2-yc)>40: continue
                xc=(w[0]+w[2])/2; hh=min(HN,key=lambda H:abs((H[0]+H[1])/2-xc) if not (H[0]-4<=xc<=H[1]+4) else -1)
                cells[r[4]].setdefault(hh[2],[]).append(w)
            for r in refs:
                c={'Ref.':r[4]}
                for k,v in cells[r[4]].items():
                    if k in ('Ref.','Ref'): continue
                    c[{'Size':'Size (mm)','RRP':'RRP (€)'}.get(k,k)]=' '.join(x[4] for x in sorted(v,key=lambda w:(round(w[1]/5),w[0])))
                rows.append(c)
    if not rows: miss.append(s['series']); continue
    base=[]
    for c in rows:
        ref=c.get('Ref.') or c.get('Ref'); _sz=re.findall(r'\d+(?:[.,]\d+)?',c.get('Size (mm)','')); size=_sz[0].replace(',','.') if _sz else ''
        codes=[x for x in re.findall(r'\b[A-Z0-9]{1,4}\b',re.sub(r'\b(REG|MIM|REAL|UV|GLOW)\b:?',' ',c.get('Colors',''))) if x in s['labels'] or re.fullmatch(r'\d{2,3}',x) or len(x)<=4]
        codes=list(dict.fromkeys(codes))
        base.append((ref,size,c,codes))
    names={}
    for ref,size,c,codes in base:
        nm=(s['series']+(' '+size if size and not s['series'].endswith(' '+size) else '')).strip()
        names.setdefault(nm,[]).append(ref)
    for ref,size,c,codes in base:
        nm=(s['series']+(' '+size if size and not s['series'].endswith(' '+size) else '')).strip()
        if len(names[nm])>1:
            alt=[k for k in ('Type','Sound','Weight') if len({x[2].get(k,'') for x in base if (s['series']+(' '+x[1] if x[1] and not s['series'].endswith(' '+x[1]) else '')).strip()==nm})>1]
            nm=nm+' '+(c.get(alt[0]).split(' ')[0].title() if alt and alt[0]!='Weight' else (str(int(num(c.get('Weight')))) + ' g' if alt else ref))
        w=num(c.get('Weight'))
        parts=[size+' mm' if size else None, (('%g' % w).replace('.',',')+' g') if w else None]
        for k in ('Type','Sound','Depth','Depth (m)','Swimming depth','Action'):
            if c.get(k): parts.append(c[k].lower() if k in ('Type','Sound') else (k.split(' ')[0].lower()+' '+c[k]))
        if c.get('Hook'): parts.append(c['Hook'])
        parts.append('ref. '+ref)
        cc=[x for x in codes]
        ph=set(s['photos'])
        d0={'model':'Fishus '+nm,'spec':' · '.join(p for p in parts if p),'kind':s['kind']}
        if w: d0['w']=[w]
        if s['photos']: d0['img']='fishus/%s.webp'%s['slug']
        if cc:
            d0['cols']=','.join(x+('*' if x in ph else '') for x in cc)
            cn='|'.join('%s=%s'%(x,s['labels'][x]) for x in cc if x in s['labels'])
            if cn: d0['cn']=cn
        out.append(['lure','Fishus',nm,d0])
json.dump(out,open('/home/claude/af/fishus-rows.json','w'),ensure_ascii=False,indent=0)
print(len(out),'rows; no table:',miss)
for r in out[:6]+out[-6:]: print(r[2],'|',r[3]['spec'],'|',r[3].get('cols'))

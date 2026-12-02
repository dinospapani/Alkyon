import pymupdf as fitz, re, json, io, os, sys
from PIL import Image, ImageChops
PDF='/home/claude/mis/f.pdf'; OUT='/home/claude/af/fishus'; os.makedirs(OUT+'/c',exist_ok=True)
S=[('Espetit',[15,16,17],'minnow'),('Espetit Goliath',[18],'minnow'),('Thalastick',[19],'pencil'),('Half Beak',[20],'pencil'),('Espetron',[21],'minnow'),
('Don Belone Mini',[22],'pencil'),('Don Belone 140',[23],'pencil'),('Don Belone 230',[24],'pencil'),('Don Belone 240',[25],'pencil'),('Ubuntu',[27,28],'popper'),
('Ubuntu Big Cup',[29],'popper'),('Espetron Long Minnow',[30],'minnow'),('Espetit Shallow',[31],'minnow'),('Espetit Trolling',[32],'troll'),('Ippai',[33,34],'minnow'),
('Wobly',[35,36],'spoon'),('Wobly Extreme',[37],'spoon'),('Espetit Blitz',[38],'minnow'),('Espetit Class-D',[39],'minnow'),('Espetit Jerk SP',[41,42],'jerk'),
('Espetit Jerk SK',[43,44],'jerk'),('Espetit Heavy',[45],'minnow'),('Espetit Ballast',[46],'minnow'),('Assault Crank MR',[47],'crank'),('Assault Crank',[48],'crank'),
('Esparrall',[49,50],'spoon'),('Esparrall Metal Vib',[51],'vib'),('Esparrall Spin Tail',[52],'spin'),('Cerberus',[53,54],'pencil'),('Cerberus Lite',[55,56],'pencil'),
('Shanny FBL Tail',[57],'soft'),('The Lobster',[58],'soft'),('Wobly Shadmix',[59],'soft'),('Espetit Sandeel',[60],'soft'),('Wobly PDL',[61,62],'soft'),('Bass Trap',[63],'soft'),
('Mojo Craw',[64],'soft'),('Mojo Nymph',[65],'soft'),('Espetit Soft Jerk',[66],'soft'),('Espetit Dead Jerk',[67],'soft'),('Espetit Soft Shad',[68],'soft'),('Espetit Fat Shad',[69],'soft'),
('Cerberus Shad',[70,71],'soft'),('Espetit Soft Pelagic',[72],'soft'),('Espejig',[73,74],'jig'),('Umiko Casting Jig',[75],'micro'),('Anka Slow',[76],'slow'),('Shiro Slow Inchiku',[77],'inch'),
('Raga Slide',[78],'jig'),('Real Fish Stick',[79],'pencil'),('Shad Attack',[80],'soft'),('Shad Attack Slow',[81],'soft'),('Shad Attack Tails',[82],'soft'),('Softy Max',[83],'soft'),('Naoki Eel',[84,85,86],'soft')]
d=fitz.open(PDF)
def slug(s): return re.sub(r'[^a-z0-9]+','-',s.lower()).strip('-')
def grab(x,size=200):
    pm=fitz.Pixmap(d,x); sm=None
    try:
        s=d.xref_get_key(x,'SMask')[1]
        if s and s!='null': sm=fitz.Pixmap(d,int(s.split()[0]))
    except Exception: pass
    if pm.n-pm.alpha>3: pm=fitz.Pixmap(fitz.csRGB,pm)
    im=Image.open(io.BytesIO(pm.tobytes('png'))).convert('RGB')
    if sm:
        mk=Image.open(io.BytesIO(sm.tobytes('png'))).convert('L').resize(im.size); bg=Image.new('RGB',im.size,'white'); bg.paste(im,(0,0),mk); im=bg
    bb=ImageChops.difference(im,Image.new('RGB',im.size,'white')).convert('L').point(lambda v:255 if v>14 else 0).getbbox() or (0,0)+im.size
    im=im.crop(bb); Sx=max(im.size); sq=Image.new('RGB',(Sx,Sx),'white'); sq.paste(im,((Sx-im.width)//2,(Sx-im.height)//2)); sq.thumbnail((size,size)); return sq,bool(sm)
def hasmask(x):
    try: s=d.xref_get_key(x,'SMask')[1]; return bool(s and s!='null')
    except Exception: return False
report=[]; rows=[]
for name,pages,kind in S:
    sl=slug(name); labels={}; table=[]; heads=None
    for pn in pages:
        p=d[pn-1]; W=p.get_text('words'); D=p.get_text('dict')
        hdr=[w for w in W if w[4] in ('Ref.','Ref')]; hy=hdr[0][1] if hdr else 1e9
        imgs=[(i['xref'],i['bbox']) for i in p.get_image_info(xrefs=True) if i['width']>=150 and hasmask(i['xref']) and (i['bbox'][2]-i['bbox'][0])<330]
        for b in D['blocks']:
            for l in b.get('lines',[]):
                ss=[s for s in l['spans'] if s['text'].strip()]
                if len(ss)>=2 and re.fullmatch(r'[A-Z0-9]{1,4}',ss[0]['text'].strip()) and ss[0]['bbox'][1]<hy:
                    code=ss[0]['text'].strip(); nm=' '.join(s['text'].strip() for s in ss[1:]).strip()
                    lb=ss[0]['bbox']; lx=(lb[0]+l['bbox'][2])/2; ly=lb[1]
                    best=None
                    for x,bb in imgs:
                        if bb[3]-15<=ly<=bb[3]+45 and bb[0]-20<=lx<=bb[2]+20:
                            dd=abs(ly-bb[3])+abs(lx-(bb[0]+bb[2])/2)*0.3
                            if best is None or dd<best[0]: best=(dd,x)
                    if code not in labels: labels[code]={'name':nm.title() if nm.isupper() else nm,'x':best[1] if best else None}
        if hdr:
            hx=hdr[0][0]; heads=sorted([w for w in W if abs(w[1]-hy)<16 and w[0]>=hx-5],key=lambda w:w[0])
            refs=sorted([w for w in W if re.match(r'^F[A-Z0-9-]{4,}$',w[4]) and w[1]>hy+5 and abs(w[0]-hx)<30],key=lambda w:w[1])
            for i,r in enumerate(refs):
                y0=r[1]-14; y1=refs[i+1][1]-3 if i+1<len(refs) else r[1]+40
                cells=[w for w in W if y0<=w[1]<y1 and w[0]>r[2]-2]
                col={}
                for w in cells:
                    h=[hh for hh in heads if hh[0]<=w[0]+12]; key=h[-1][4] if h else '?'
                    col.setdefault(key,[]).append(w)
                txt={k:' '.join(x[4] for x in sorted(v,key=lambda w:(round(w[1]/4),w[0]))) for k,v in col.items()}
                table.append((r[4],txt))
    # images
    have={}
    for c,v in labels.items():
        if v['x']:
            im,_=grab(v['x']); im.save('%s/c/%s-%s.webp'%(OUT,sl,c.lower()),'WEBP',quality=70,method=6); have[c]=1
    if have:
        c0=list(have)[0]; Image.open('%s/c/%s-%s.webp'%(OUT,sl,c0.lower())).save('%s/%s.webp'%(OUT,sl),'WEBP',quality=72,method=6)
    report.append((name,[t[0] for t in table],len(labels),len(have)))
    rows.append({'series':name,'slug':sl,'kind':kind,'labels':{k:v['name'] for k,v in labels.items()},'photos':sorted(have),'table':table})
json.dump(rows,open('/home/claude/af/fishus.json','w'),ensure_ascii=False,indent=1)
for r in report: print(r)

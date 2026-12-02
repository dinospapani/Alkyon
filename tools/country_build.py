"""Alkyon 1.14.118 · v4/country.bin: κωδικός χώρας ανά κελί 0,1° (worldwide, audit §2.4).
Πηγή: Natural Earth 1:10m admin-0 (δημόσιο κτήμα) μέσω του npm πακέτου world-atlas (countries-10m.json) και i18n-iso-countries για ISO alpha-2.
Βήματα:  npm i world-atlas@2 topojson-client i18n-iso-countries  →  node tools/country_src.mjs  (γράφει ctry.json)
         python3 tools/country_build.py 10 3.3  (10 κελιά/μοίρα, θάλασσα ως 3,3° ≈ 200 ν.μ. από την πλησιέστερη στεριά)  →  cp country.bin v4/
Μορφή: 'AKCT', R (u16), n κωδικοί, n×2 γράμματα, μετά ανά γραμμή (βορράς→νότος): πλήθος τμημάτων (varint), και ανά τμήμα μήκος (varint) + δείκτης κωδικού (byte, 0 = καμία χώρα)."""
import json, numpy as np, sys
from PIL import Image, ImageDraw
from scipy import ndimage
R=int(sys.argv[1]) if len(sys.argv)>1 else 10   # κελιά ανά μοίρα
MAXD=float(sys.argv[2]) if len(sys.argv)>2 else 3.3  # μοίρες (περίπου 200 ν.μ.)
W,H=360*R,180*R
data=json.load(open('ctry.json'))
codes=sorted({d['c'] for d in data}); idx={c:i+1 for i,c in enumerate(codes)}
def polys(g):
    if g['type']=='Polygon': return [g['coordinates']]
    if g['type']=='MultiPolygon': return g['coordinates']
    return []
def area(r):
    a=0
    for i in range(len(r)-1): a+=r[i][0]*r[i+1][1]-r[i+1][0]*r[i][1]
    return abs(a)/2
items=[]
for d in data:
    for p in polys(d['g']): items.append((area(p[0]),idx[d['c']],p[0]))
items.sort(key=lambda x:-x[0])
img=Image.new('I',(W,H),0); dr=ImageDraw.Draw(img)
for a,v,r in items:
    pts=[((x+180)*R,(90-y)*R) for x,y in r]
    if len(pts)>=3: dr.polygon(pts,fill=v,outline=v)
A=np.array(img,dtype=np.int32)
land=A>0
dist,(iy,ix)=ndimage.distance_transform_edt(~land,return_indices=True)
B=A[iy,ix]; B[dist>MAXD*R]=0
B=B.astype(np.uint8)
# RLE: ανά γραμμή, ζεύγη (μήκος varint, δείκτης byte)
out=bytearray(b'AKCT'); out+=bytes([R&255,R>>8,len(codes)]); out+=''.join(codes).encode()
def vi(x):
    b=bytearray()
    while True:
        c=x&127; x>>=7
        if x: b.append(c|128)
        else: b.append(c); return b
for y in range(H):
    row=B[y]; ch=np.flatnonzero(np.diff(row))+1; st=np.concatenate(([0],ch)); en=np.concatenate((ch,[W]))
    out+=vi(len(st))
    for s,e in zip(st,en): out+=vi(int(e-s)); out.append(int(row[s]))
open('country.bin','wb').write(out); print(len(codes),'codes',len(out),'bytes')
np.save('grid.npy',B); json.dump(codes,open('codes.json','w'))

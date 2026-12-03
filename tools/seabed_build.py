"""Alkyon B3 · ναυάγια (EMODnet Human Activities «Worldwide wrecks locations», UKHO, 12/2024) → seabed/wr_<lat10>_<lon10>.json
Άδεια: EMODnet CC-BY 4.0· πηγή UK Hydrographic Office, Open Government Licence v3.0. Όχι για ναυσιπλοΐα.
Φίλτρο (έγκριση Dinos 30/11–1/12, 3/12): μόνο «ναυάγιο» (όχι εμπόδια), πάντα κάτω από το νερό, βάθος ≤ 300 m ή άγνωστο (null),
όχι πολεμικοί τάφοι / προστατευόμενα / μνημεία. Οι απαγορευμένες περιοχές φιλτράρονται στην εφαρμογή (ζώνες).
Μορφή κάθε κομματιού 10°×10°: {"v":1,"w":[[lat,lon,ελάχιστο_βάθος_m,βάθος_νερού_m|null,"όνομα","τύπος",έτος|null],…]}"""
import urllib.request, json, os, re, math, sys
U='https://ows.emodnet-humanactivities.eu/wfs?service=WFS&version=2.0.0&request=GetFeature&typeNames=emodnet:wwshipwrecks&outputFormat=application/json&sortBy=wreck_id&count=%d&startIndex=%d'
PAGE=20000
def get(u):
    req=urllib.request.Request(u, headers={'User-Agent':'Alkyon/1.14 (alkyonfishing.com)'})
    with urllib.request.urlopen(req, timeout=300) as r: return json.loads(r.read())
def num(v):
    try: x=float(str(v).replace(',','.')); return x if math.isfinite(x) else None
    except Exception: return None
BAD=re.compile(r'war ?grave|maritime grave|protected|designated|monument|military remains|heritage', re.I)
# πολεμικά πλοία: συχνά τάφοι ή προστατευόμενα· έξω για σιγουριά
MIL=re.compile(r'\b(HMS|USS|HMAS|HMCS|HMNZS|SMS|KMS|HMT|HMY)\b|warship|war ship|submarine|u-?boat|destroyer|cruiser|frigate|corvette|minesweeper|mine sweeper|gunboat|battleship|aircraft carrier|naval|torpedo boat|landing craft|military', re.I)
feats=[]; i=0
while True:
    j=get(U%(PAGE,i)); f=j.get('features') or []; feats+=f; print('page',i,len(f), flush=True)
    if len(f)<PAGE: break
    i+=PAGE
    if i>400000: break
cats={}; out={}; kept=0; why={}
def no(k): why[k]=why.get(k,0)+1
for f in feats:
    p=f.get('properties') or {}; g=f.get('geometry') or {}
    c=str(p.get('wreck_cate') or ''); cats[c]=cats.get(c,0)+1
    if not re.search(r'wreck', c, re.I) or re.search(r'obstruct|foul', c, re.I): no('cat'); continue
    if not re.search(r'always under water|submerged', str(p.get('water_leve') or ''), re.I): no('level'); continue
    txt=' '.join(str(p.get(k) or '') for k in ('status','circumstan','surveying_','markers','name','type'))
    if BAD.search(txt): no('protected'); continue
    if MIL.search(' '.join(str(p.get(k) or '') for k in ('name','type','flag'))): no('military'); continue
    d=num(p.get('depth')); wd=num(p.get('water_dept'))
    # wrecks-unified (Dinos 3/12/2026): μπαίνουν και όσα έχουν άγνωστο βάθος (null)· > 300 m ή ≤ 0 μένουν έξω
    if d is not None and (d<=0 or d>300): no('depth'); continue
    if d is None: why['nodepth_kept']=why.get('nodepth_kept',0)+1
    try: lon,lat=g['coordinates'][:2]
    except Exception: no('geom'); continue
    if not (-90<=lat<=90 and -180<=lon<=180): no('geom'); continue
    nm=re.sub(r'\s+',' ',str(p.get('name') or '')).strip()
    if nm.lower() in ('n/a','unknown','none',''): nm=''
    ty=re.sub(r'\s+',' ',str(p.get('type') or '')).strip()
    if ty.lower() in ('n/a','unknown'): ty=''
    ds=str(p.get('date_sunk') or ''); yr=int(ds[:4]) if re.match(r'^(1[5-9]|20)\d\d',ds) else None
    k='%d_%d'%(math.floor(lat/10)*10, math.floor(lon/10)*10)
    out.setdefault(k,[]).append([round(lat,5),round(lon,5),round(d,1) if d is not None else None,round(wd,1) if wd and wd>0 else None,nm[:40],ty[:30],yr]); kept+=1
os.makedirs('seabed',exist_ok=True)
for fn in os.listdir('seabed'):
    if fn.startswith('wr_'): os.remove(os.path.join('seabed',fn))
for k,v in out.items():
    v.sort(key=lambda r:(r[0],r[1])); json.dump({'v':1,'w':v},open('seabed/wr_%s.json'%k,'w'),ensure_ascii=False,separators=(',',':'))
json.dump({'v':1,'src':'EMODnet Human Activities wwshipwrecks (UKHO)','n':kept,'all':len(feats),'tiles':sorted(out.keys()),'cats':cats,'dropped':why},open('seabed/wr_index.json','w'),ensure_ascii=False,indent=0)
print('kept',kept,'of',len(feats),'tiles',len(out),'dropped',why)

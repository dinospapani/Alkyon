"""Alkyon · m-zones-fix: ενιαίο περίγραμμα για ΘΠΠ με «πυρήνα» και «ουδέτερη ζώνη» (zones.js).
Τα δύο πολύγωνα ακουμπούν αλλά τα σημεία τους δεν συμπίπτουν ακριβώς, άρα η ένωση υπολογίζεται εδώ μία φορά (shapely)
και γράφεται στο zones.js: "g" = όνομα ομάδας, "u" = εξωτερικό όριο της ένωσης (στο πρώτο μέλος). Το z.p (έλεγχος θέσης) δεν αλλάζει.
Χρήση: python3 tools/zones-outline.py [--check]"""
import json,re,sys,os,subprocess
from shapely.geometry import Polygon
from shapely.ops import unary_union
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); F=os.path.join(ROOT,'zones.js')
s=open(F,encoding='utf-8').read()
head=s.index('window.ZONES=['); a=head+len('window.ZONES='); b=s.index('];\n',a)+1
Z=json.loads(s[a:b])
G={}
for i,z in enumerate(Z):
    m=re.match(r'(.*?) - (ουδέτερη ζώνη|πυρήνας)$',z['n'])
    if m: G.setdefault(m.group(1),[]).append(i)
for g,idx in G.items():
    polys=[Polygon([(q[1],q[0]) for q in ring]).buffer(0) for i in idx for ring in Z[i]['p'][:1]]
    u=unary_union([p.buffer(2e-5,join_style=2) for p in polys]).buffer(-2e-5,join_style=2).simplify(1e-5)
    if u.geom_type!='Polygon': u=max(u.geoms,key=lambda x:x.area)
    ring=[[round(y,5),round(x,5)] for x,y in u.exterior.coords]
    for k,i in enumerate(idx):
        Z[i]['g']=g
        if k==0: Z[i]['u']=ring
        else: Z[i].pop('u',None)
new=s[:a]+json.dumps(Z,ensure_ascii=False,separators=(',',':'))+s[b:]
if '--check' in sys.argv:
    if new!=s: print('zones.js: λείπει/παλιό περίγραμμα ομάδας — τρέξε tools/zones-outline.py'); sys.exit(1)
    print('OK: περιγράμματα ομάδων ζωνών ενημερωμένα'); sys.exit(0)
open(F,'w',encoding='utf-8').write(new); print('ομάδες:',{g:len(i) for g,i in G.items()})

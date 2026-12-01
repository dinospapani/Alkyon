"""Alkyon B3 · έλεγχος (μόνο ανάγνωση) των υπηρεσιών EMODnet / GEBCO από το GitHub Actions: ονόματα στρωμάτων, CORS, μορφή απαντήσεων.
Γράφει tools/seabed_probe.txt. Τρέχει από το .github/workflows/seabed-sync.yml."""
import urllib.request, re, sys, json
OUT=[]
def p(*a): OUT.append(' '.join(str(x) for x in a)); print(*a)
def get(u, origin=True, n=400000):
    req=urllib.request.Request(u, headers={'User-Agent':'Alkyon/1.14 (alkyonfishing.com)', **({'Origin':'https://alkyonfishing.com'} if origin else {})})
    try:
        with urllib.request.urlopen(req, timeout=90) as r:
            b=r.read(n); return r.status, dict(r.headers), b
    except Exception as e: return None, {}, str(e).encode()
def names(xml, tag='Name'):
    return re.findall(r'<(?:\w+:)?%s>([^<]+)</(?:\w+:)?%s>'%(tag,tag), xml)
SB='https://ows.emodnet-seabedhabitats.eu/geoserver/'
for path,kind in (('emodnet_view/wms','WMS'),('emodnet_view_maplibrary/wms','WMS'),('emodnet_open_maplibrary/wfs','WFS'),('emodnet_open/wfs','WFS')):
    u=SB+path+'?service=%s&request=GetCapabilities'%kind
    st,h,b=get(u, n=60_000_000); x=b.decode('utf-8','replace')
    nm=names(x)
    p('##',path,st,len(b),'bytes', 'CORS=',h.get('Access-Control-Allow-Origin'))
    for n in nm:
        if re.search(r'eusm2025|eusm2023_eunis2019|cy005|cyprus|seagrass_eov|posidonia', n, re.I): p('  ',n)
HA='https://ows.emodnet-humanactivities.eu/'
for u in (HA+'wfs?service=WFS&request=GetCapabilities', HA+'geoserver/ows?service=WFS&request=GetCapabilities'):
    st,h,b=get(u, n=30_000_000); x=b.decode('utf-8','replace')
    p('##',u,st,len(b),'CORS=',h.get('Access-Control-Allow-Origin'))
    for n in names(x):
        if re.search(r'wreck|shipwreck', n, re.I): p('  ',n)
# GEBCO GetFeatureInfo (Φλόριντα) + CORS
d=0.002; lat,lon=25.6,-80.0
u='https://wms.gebco.net/mapserv?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetFeatureInfo&LAYERS=gebco_latest_2&QUERY_LAYERS=gebco_latest_2&STYLES=&CRS=EPSG:4326&BBOX=%.5f,%.5f,%.5f,%.5f&WIDTH=3&HEIGHT=3&I=1&J=1&INFO_FORMAT=text/plain'%(lat-d,lon-d,lat+d,lon+d)
st,h,b=get(u); p('## GEBCO GFI',st,'CORS=',h.get('Access-Control-Allow-Origin'),'CT=',h.get('Content-Type')); p(b.decode('utf-8','replace')[:600])
u2=u.replace('25.6','34.5').replace('-80.0','33.5')
st,h,b=get(u.replace('%.5f'%(lat-d),'%.5f'%(34.5-d))); 
# GEBCO GetMap CORS (εικόνα)
st,h,b=get('https://wms.gebco.net/mapserv?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=gebco_latest_2&STYLES=&CRS=EPSG:3857&BBOX=-8961000,2900000,-8900000,2960000&WIDTH=256&HEIGHT=256&FORMAT=image/png&TRANSPARENT=true')
p('## GEBCO GetMap',st,h.get('Content-Type'),len(b))
open('tools/seabed_probe.txt','w').write('\n'.join(OUT)+'\n')

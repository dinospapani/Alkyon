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
# GEBCO GetFeatureInfo: παραλλαγές (ποια δίνει τιμή)
def gfi(layer, ver, lat, lon, fmt):
    d=0.01
    if ver=='1.3.0': q='VERSION=1.3.0&CRS=EPSG:4326&BBOX=%.4f,%.4f,%.4f,%.4f&I=1&J=1'%(lat-d,lon-d,lat+d,lon+d)
    else: q='VERSION=1.1.1&SRS=EPSG:4326&BBOX=%.4f,%.4f,%.4f,%.4f&X=1&Y=1'%(lon-d,lat-d,lon+d,lat+d)
    return 'https://wms.gebco.net/mapserv?SERVICE=WMS&REQUEST=GetFeatureInfo&LAYERS=%s&QUERY_LAYERS=%s&STYLES=&WIDTH=3&HEIGHT=3&INFO_FORMAT=%s&'%(layer,layer,fmt)+q
st,h,b=get('https://wms.gebco.net/mapserv?service=WMS&request=GetCapabilities', n=3_000_000); x=b.decode('utf-8','replace')
p('## GEBCO caps',st,len(b)); p('  layers:',names(x)[:40])
p('  queryable:',re.findall(r'<Layer queryable="1"[^>]*>\s*<Name>([^<]+)',x)[:20]); p('  formats:',re.findall(r'<Format>([^<]+)</Format>',x[x.find('GetFeatureInfo'):x.find('GetFeatureInfo')+1500]))
for layer in ('gebco_latest_2','GEBCO_LATEST_2','gebco_latest','gebco_latest_sub_ice_topo'):
    for ver in ('1.3.0','1.1.1'):
        for fmt in ('text/plain','application/json','text/html'):
            st,h,b=get(gfi(layer,ver,25.5,-79.5,fmt)); t=b.decode('utf-8','replace').strip().replace('\n',' | ')[:300]
            if 'no results' not in t: p('## GEBCO',layer,ver,fmt,st,'CORS=',h.get('Access-Control-Allow-Origin'),'::',t)
# EUSeaMap / Κύπρος / ναυάγια: δείγματα GetFeatureInfo και WFS
def sbgfi(path, layer, lat, lon):
    d=0.002
    return 'https://ows.emodnet-seabedhabitats.eu/geoserver/%s/wms?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetFeatureInfo&LAYERS=%s&QUERY_LAYERS=%s&STYLES=&CRS=EPSG:4326&BBOX=%.5f,%.5f,%.5f,%.5f&WIDTH=3&HEIGHT=3&I=1&J=1&INFO_FORMAT=application/json'%(path,layer,layer,lat-d,lon-d,lat+d,lon+d)
for path,layer,lat,lon in (('emodnet_view','eusm2025_eunis2019_200',34.66,32.70),('emodnet_view','eusm2025_eunis2019_200',37.80,23.90),('emodnet_view_maplibrary','cy005001',34.66,32.70),('emodnet_view_maplibrary','cy005001',34.98,34.05),('emodnet_view_maplibrary','mediseh_posidonia',37.80,23.90)):
    st,h,b=get(sbgfi(path,layer,lat,lon)); p('## GFI',layer,lat,lon,st,'::',b.decode('utf-8','replace')[:900])
u='https://ows.emodnet-humanactivities.eu/wfs?service=WFS&version=2.0.0&request=GetFeature&typeNames=emodnet:wwshipwrecks&count=3&outputFormat=application/json'
st,h,b=get(u); p('## wrecks sample',st,'::',b.decode('utf-8','replace')[:2500])
u='https://ows.emodnet-humanactivities.eu/wfs?service=WFS&version=2.0.0&request=GetFeature&typeNames=emodnet:wwshipwrecks&resultType=hits'
st,h,b=get(u); p('## wrecks hits',st,'::',b.decode('utf-8','replace')[:400])
open('tools/seabed_probe.txt','w').write('\n'.join(OUT)+'\n')

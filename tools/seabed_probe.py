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
# παγκόσμιο βάθος με CORS: NOAA ERDDAP (ETOPO)
for u in ('https://coastwatch.pfeg.noaa.gov/erddap/griddap/etopo180.json?altitude[(25.5)][(-79.5)]',
          'https://coastwatch.pfeg.noaa.gov/erddap/griddap/ETOPO_2022_v1_15s.json?z[(25.5)][(-79.5)]',
          'https://coastwatch.pfeg.noaa.gov/erddap/griddap/ETOPO_2022_v1_30s.json?z[(25.5)][(-79.5)]',
          'https://coastwatch.pfeg.noaa.gov/erddap/griddap/etopo360.json?altitude[(25.5)][(280.5)]'):
    st,h,b=get(u); p('## ERDDAP',u.split('griddap/')[1][:40],st,'CORS=',h.get('Access-Control-Allow-Origin'),'::',b.decode('utf-8','replace').replace('\n',' ')[:400])
st,h,b=get('https://ows.emodnet-seabedhabitats.eu/geoserver/emodnet_view_maplibrary/wms?service=WMS&request=GetCapabilities', n=60_000_000); x=b.decode('utf-8','replace')
k=x.find('<Name>cy005001</Name>'); p('## cy005001 caps ::', re.sub(r'\s+',' ',x[k-200:k+1500]))
k=x.find('<Name>eusm2025_eunis2019_full</Name>')
# EUSeaMap / Κύπρος / ναυάγια: δείγματα GetFeatureInfo και WFS
def sbgfi(path, layer, lat, lon):
    d=0.01
    return 'https://ows.emodnet-seabedhabitats.eu/geoserver/%s/wms?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetFeatureInfo&LAYERS=%s&QUERY_LAYERS=%s&STYLES=&CRS=EPSG:4326&BBOX=%.5f,%.5f,%.5f,%.5f&WIDTH=101&HEIGHT=101&I=50&J=50&INFO_FORMAT=application/json'%(path,layer,layer,lat-d,lon-d,lat+d,lon+d)
for path,layer,lat,lon in (('emodnet_view','eusm2025_eunis2019_full',34.66,32.70),('emodnet_view','eusm2025_eunis2019_full',43.3,5.2),('emodnet_view','eusm2025_eunis2019_200',37.80,23.90),('emodnet_view_maplibrary','cy005001',34.66,32.70),('emodnet_view_maplibrary','cy005001',34.98,34.05),('emodnet_view_maplibrary','cy005001',34.70,33.10),('emodnet_view_maplibrary','cy005001',34.92,32.32),('emodnet_view','eusm2025_eunis2019_full',37.80,23.90),('emodnet_view','eusm2025_eunis2019_full',35.5,33.0),('emodnet_view_maplibrary','mediseh_posidonia',37.80,23.90)):
    st,h,b=get(sbgfi(path,layer,lat,lon)); p('## GFI',layer,lat,lon,st,'::',b.decode('utf-8','replace')[:900])
u='https://ows.emodnet-humanactivities.eu/wfs?service=WFS&version=2.0.0&request=GetFeature&typeNames=emodnet:wwshipwrecks&count=3&outputFormat=application/json'
st,h,b=get(u); p('## wrecks sample',st,'::',b.decode('utf-8','replace')[:2500])
u='https://ows.emodnet-humanactivities.eu/wfs?service=WFS&version=2.0.0&request=GetFeature&typeNames=emodnet:wwshipwrecks&resultType=hits&bbox=30,-6,46,37,EPSG:4326'
st,h,b=get(u); p('## wrecks hits',st,'::',b.decode('utf-8','replace')[:400])
open('tools/seabed_probe.txt','w').write('\n'.join(OUT)+'\n')

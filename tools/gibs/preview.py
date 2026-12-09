#!/usr/bin/env python3
"""GIBS (NASA) προεπισκόπηση για το brief Κ1.48β: βρίσκει layers στο GetCapabilities και κατεβάζει μωσαϊκό Κύπρου (z7). Μόνο για εικόνες brief."""
import requests, re, math, io, json, os
from PIL import Image
CAP='https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/1.0.0/WMTSCapabilities.xml'
cap=requests.get(CAP,timeout=120).text
ids=re.findall(r'<ows:Identifier>([^<]+)</ows:Identifier>',cap)
want=[i for i in ids if re.search(r'(Chlorophyll|MUR|Sea_Surface_Temp|SST|TrueColor|PACE|OCI|Turbid|Kd_490|Particulate)',i,re.I)]
os.makedirs('out',exist_ok=True); open('out/layers.txt','w').write('\n'.join(sorted(set(want))))
def lay(i):
    k=cap.find('<ows:Identifier>'+i+'</ows:Identifier>'); seg=cap[k:k+6000]
    tms=re.search(r'<TileMatrixSet>([^<]+)</TileMatrixSet>',seg); fmt=re.search(r'<Format>image/(\w+)</Format>',seg); dflt=re.search(r'<Default>([^<]+)</Default>',seg)
    return tms and tms.group(1), fmt and fmt.group(1), dflt and dflt.group(1)
def tx(lon,lat,z): n=2**z; return (lon+180)/360*n, (1-math.log(math.tan(math.radians(lat))+1/math.cos(math.radians(lat)))/math.pi)/2*n
PICK=['VIIRS_SNPP_CorrectedReflectance_TrueColor','MODIS_Aqua_Chlorophyll_A','VIIRS_NOAA20_Chlorophyll_a','VIIRS_SNPP_Chlorophyll_a','OCI_PACE_Chlorophyll_a','GHRSST_L4_MUR_Sea_Surface_Temperature','GHRSST_L4_MUR_Sea_Surface_Temperature_Anomalies']
rep={}
for i in PICK+[x for x in want if 'PACE' in x or 'OCI' in x][:3]:
    if i not in ids: rep[i]='δεν υπάρχει'; continue
    tms,fmt,d=lay(i); z=min(7,int(re.search(r'Level(\d+)',tms).group(1))) if tms else 7
    x0,y0=tx(32.0,35.8,z); x1,y1=tx(34.8,34.4,z); X0,Y0,X1,Y1=int(x0),int(y0),int(x1),int(y1)
    ext='jpg' if fmt=='jpeg' else 'png'; im=Image.new('RGBA',((X1-X0+1)*256,(Y1-Y0+1)*256)); ok=0
    for X in range(X0,X1+1):
        for Y in range(Y0,Y1+1):
            u=f'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/{i}/default/{d or "default"}/{tms}/{z}/{Y}/{X}.{ext}'
            # το «default» δίνει την πιο πρόσφατη· για ημερήσια δοκίμασε και χθες/προχθές
            r=requests.get(u,timeout=60)
            if r.status_code==200 and len(r.content)>500:
                im.paste(Image.open(io.BytesIO(r.content)).convert('RGBA'),((X-X0)*256,(Y-Y0)*256)); ok+=1
    im.save(f'out/{i}.png'); rep[i]={'tms':tms,'fmt':fmt,'default':d,'z':z,'tiles_ok':ok}
json.dump(rep,open('out/report.json','w'),indent=1,ensure_ascii=False); print(json.dumps(rep,indent=1,ensure_ascii=False))

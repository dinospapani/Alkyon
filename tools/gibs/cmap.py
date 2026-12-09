#!/usr/bin/env python3
"""GIBS: colormaps (υπόμνημα) για τα layers του brief GIBS. Μόνο για τον κώδικα του υπομνήματος."""
import requests, re, os, json
CAP='https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/1.0.0/WMTSCapabilities.xml'
cap=requests.get(CAP,timeout=120).text; os.makedirs('out',exist_ok=True); rep={}
for i in ['GHRSST_L4_MUR_Sea_Surface_Temperature','GHRSST_L4_MUR_Sea_Surface_Temperature_Anomalies','VIIRS_NOAA20_Chlorophyll_a','VIIRS_SNPP_CorrectedReflectance_TrueColor','VIIRS_NOAA20_CorrectedReflectance_TrueColor','VIIRS_NOAA21_CorrectedReflectance_TrueColor','MODIS_Terra_CorrectedReflectance_TrueColor']:
    k=cap.find('<ows:Identifier>'+i+'</ows:Identifier>'); seg=cap[max(0,k-4000):k+6000]
    j=cap.find('<ows:Identifier>'+i+'</ows:Identifier>'); a=cap.rfind('<Layer>',0,j); b=cap.find('</Layer>',j); L=cap[a:b]
    hrefs=re.findall(r'xlink:href="([^"]+)"',L); rep[i]={'cm':hrefs}
    dims=re.findall(r'<Dimension>[\s\S]*?</Dimension>',cap[k:k+8000]); rep[i]['dim']=dims[0][:600] if dims else ''
    for h in [x for x in hrefs if 'colormap' in x.lower() and x.endswith('.xml')]+['https://gibs.earthdata.nasa.gov/colormaps/v1.3/GHRSST_Sea_Surface_Temperature.xml','https://gibs.earthdata.nasa.gov/colormaps/v1.3/GHRSST_Sea_Surface_Temperature_Anomalies.xml']:
        r=requests.get(h,timeout=60); rep[i]['cmst']=r.status_code
        if r.ok: open('out/cm_'+h.split('/')[-1],'w').write(r.text)
json.dump(rep,open('out/cmap.json','w'),indent=1); print(json.dumps(rep,indent=1))

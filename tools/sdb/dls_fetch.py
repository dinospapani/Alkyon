#!/usr/bin/env python3
"""ΤΚΧ (Hydrography_Data_EN): ισοβαθείς (53) + ακτογραμμές (51, 52) για τις περιοχές ελέγχου ATL24. Μόνο για τον έλεγχο (όχι για την εφαρμογή)."""
import json, sys, requests, os
B = 'https://eservices.dls.moi.gov.cy/arcgis/rest/services/National/Hydrography_Data_EN/MapServer/'
AREAS = {  # S, W, N, E
    'latsi': (35.00, 32.24, 35.12, 32.44), 'paphos': (34.70, 32.34, 34.84, 32.50),
    'limassol': (34.60, 32.96, 34.72, 33.16), 'larnaca': (34.84, 33.56, 34.98, 33.72),
    'protaras': (34.94, 33.96, 35.08, 34.10)}
def q(layer, bb):
    S, W, N, E = bb; feats = []; off = 0
    while True:
        r = requests.get(B + f'{layer}/query', params={'where': '1=1', 'geometry': f'{W},{S},{E},{N}', 'geometryType': 'esriGeometryEnvelope', 'inSR': 4326,
              'spatialRel': 'esriSpatialRelIntersects', 'outFields': '*', 'outSR': 4326, 'f': 'geojson', 'resultOffset': off, 'resultRecordCount': 1000}, timeout=180)
        r.raise_for_status(); j = r.json(); f = j.get('features', []); feats += f
        if not j.get('exceededTransferLimit') and not (j.get('properties') or {}).get('exceededTransferLimit') or not f: break
        off += len(f)
    return feats
for a, bb in AREAS.items():
    iso = q(53, bb); coast = q(51, bb) + q(52, bb)
    keys = list((iso[0]['properties'] if iso else {}).keys())
    print(a, 'ισοβαθείς', len(iso), 'ακτή', len(coast), 'πεδία', keys)
    json.dump({'area': a, 'bbox': bb, 'iso': iso, 'coast': coast}, open(f'tools/sdb/dls/{a}.json', 'w'))

#!/usr/bin/env python3
"""ΤΚΧ (Hydrography_Data_EN, layer 43): Θαλάσσια Γεωγραφικά Ονόματα → v4/data/cy-sea-names.json (dls-data 1.14.220).
Χρήση μόνο με την άδεια του ΤΚΧ για δημόσια χρήση· μέχρι τότε η εφαρμογή τα δείχνει μόνο σε admin + testers."""
import json, requests, datetime
U = 'https://eservices.dls.moi.gov.cy/arcgis/rest/services/National/Hydrography_Data_EN/MapServer/43/query'
d = requests.get(U, params={'where': '1=1', 'outFields': '*', 'outSR': 4326, 'f': 'geojson'}, timeout=120).json()
TM = {'Toponym': 't', 'Cove': 'c', 'Point': 'p', 'Rock': 'r', 'Island or Islet': 'i', 'Cape': 'k', 'Bay': 'b', 'Shoal': 's'}
out = [[p['NAME'].strip(), (p['TRANSLITERATION'] or '').strip(), round(p['LATITUDE'], 5), round(p['LONGITUDE'], 5), TM.get(p['DESCRIPTION'].strip(), 't'),
        (p['COMMUNITY'] or '').strip(), (p['DISTRICT'] or '').strip(), (p['MAP'] or '').strip()] for p in (f['properties'] for f in d['features'])]
json.dump({'v': 1, 'src': 'Θαλάσσια Γεωγραφικά Ονόματα © ΤΚΧ (Hydrography_Data_EN, layer 43) / Μόνιμη Κυπριακή Επιτροπή Τυποποίησης Γεωγραφικών Ονομάτων',
           'date': datetime.date.today().isoformat(), 'n': out}, open('v4/data/cy-sea-names.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print(len(out), 'ονόματα')

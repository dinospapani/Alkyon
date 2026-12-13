#!/usr/bin/env python3
"""Ελέγχει αν ο λογαριασμός Copernicus Marine δουλεύει (χωρίς να γράφει ποτέ κωδικούς) και ποια datasets έχει
το προϊόν παράκτιου βάθους BATHYMETRY_GLO_PHY_COASTAL_L4_MY_016_001."""
import json, os, subprocess, time
out = {'t': time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime()),
       'secrets_present': {'user': bool(os.environ.get('COPERNICUSMARINE_SERVICE_USERNAME')),
                           'password': bool(os.environ.get('COPERNICUSMARINE_SERVICE_PASSWORD'))}}
def run(cmd, n=4000):
    p = subprocess.run(cmd, capture_output=True, text=True, timeout=600)
    txt = (p.stdout + '\n' + p.stderr)
    pw = os.environ.get('COPERNICUSMARINE_SERVICE_PASSWORD') or '\0'
    return p.returncode, txt.replace(pw, '***')[-n:]
rc, txt = run(['copernicusmarine', 'login', '--check-credentials-valid'])
out['login_rc'] = rc; out['login_ok'] = (rc == 0); out['login_msg'] = txt[-600:]
rc, txt = run(['copernicusmarine', 'describe', '--product-id', 'BATHYMETRY_GLO_PHY_COASTAL_L4_MY_016_001'], n=200000)
out['describe_rc'] = rc
try:
    d = json.loads(txt[txt.index('{'):])
    ds = []
    for pr in d.get('products', []):
        out['product_title'] = pr.get('title')
        for x in pr.get('datasets', []):
            vs = x.get('versions', [{}])[-1]; parts = vs.get('parts', [{}])
            svc = [s.get('service_name') for s in parts[0].get('services', [])] if parts else []
            ds.append({'id': x.get('dataset_id'), 'name': x.get('dataset_name'), 'services': svc})
    out['datasets'] = ds
except Exception as ex:
    out['describe_err'] = str(ex); out['describe_tail'] = txt[-1500:]
os.makedirs('tools/depthprobe/out', exist_ok=True)
json.dump(out, open('tools/depthprobe/out/login.json', 'w'), indent=1, ensure_ascii=False)
print(json.dumps({k: v for k, v in out.items() if k not in ('describe_tail',)}, ensure_ascii=False)[:3000])

"""Εικόνες για τον έλεγχο διαδρομής (tools/route_check.mjs): δορυφόρος Esri + διαδρομή + ξέρες/βράχια/ναυάγια OSM κοντά της.
Μόνο για έλεγχο από τον Dinos, δεν μπαίνει στην εφαρμογή."""
import json, glob, os, math
from staticmap import StaticMap, Line, CircleMarker
SAT = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'
COL = {'w': '#ffd400', 'r': '#ff3b30', 'a': '#ff3b30', 'c': '#ff3b30', 'R': '#ff3b30', 'o': '#ff9500', 'f': '#ff2d55', 's': '#ff2d55'}
def draw(j, fn, box=None, size=(1200, 1500), zoom=None):
    m = StaticMap(size[0], size[1], url_template=SAT, tile_size=256)
    pts = [(p[1], p[0]) for p in j['pts']]
    if box:
        s, n, w, e = box
        pts_in = [p for p in pts if s <= p[1] <= n and w <= p[0] <= e]
    m.add_line(Line(pts, '#000000', 9)); m.add_line(Line(pts, '#ff8a00', 5))
    for x in j.get('nearShoals', []):
        m.add_marker(CircleMarker((x['lon'], x['lat']), '#000000', 15)); m.add_marker(CircleMarker((x['lon'], x['lat']), COL.get(x['kind'], '#ff3b30'), 11))
    m.add_marker(CircleMarker(pts[0], '#ffffff', 20)); m.add_marker(CircleMarker(pts[0], '#1f9d6b', 14))
    m.add_marker(CircleMarker(pts[-1], '#ffffff', 20)); m.add_marker(CircleMarker(pts[-1], '#d64532', 14))
    if box:
        s, n, w, e = box
        for c in [(w, s), (e, n)]: m.add_marker(CircleMarker(c, '#00000000', 0))
        img = m.render(zoom=zoom, center=((w + e) / 2, (s + n) / 2))
    else:
        img = m.render()
    img.save(fn)
for f in glob.glob('route_check/*.json'):
    j = json.load(open(f)); base = f[:-5]
    if not j.get('pts'): continue
    draw(j, base + '_all.png')
    # ζουμ γύρω από τα πιο «στενά» σημεία: ελάχιστη απόσταση από στεριά και κάθε ξέρα σε ≤ 250 m
    spots = []
    if j.get('minCoast'): spots.append((j['minCoast']['lat'], j['minCoast']['lon'], 'coast'))
    for x in j.get('nearShoals', []):
        if x['dist'] <= 250 and not any(abs(x['lat'] - s[0]) < 0.02 and abs(x['lon'] - s[1]) < 0.02 for s in spots): spots.append((x['lat'], x['lon'], 'shoal'))
    P0 = j['pts'][0]; P1 = j['pts'][-1]
    for nm, (la, lo) in (('start', P0), ('end', P1)):
        d = 0.009
        draw(j, '%s_%s.png' % (base, nm), box=(la - d, la + d, lo - d * 1.2, lo + d * 1.2), size=(1000, 1000), zoom=16)
    for i, (la, lo, why) in enumerate(spots[:6]):
        d = 0.018
        draw(j, '%s_zoom%d.png' % (base, i + 1), box=(la - d, la + d, lo - d * 1.2, lo + d * 1.2), size=(1000, 1000), zoom=15)
print('ok')

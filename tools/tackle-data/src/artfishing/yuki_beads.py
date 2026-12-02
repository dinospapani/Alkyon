# Yuki 2027 · χάντρες και πλωτές χάντρες (σελ. 190-193 του PDF), 2/12/2026. Μία γραμμή ανά σειρά, γραμμένη με το χέρι.
# Έξω: Floating Soft Bar και Soft Floating (κορδόνι/μπάρα αφρού για κόψιμο).
# Χρήση: python3 yuki_beads.py <out.json>
import json, sys
B = [
 ('Microbeads', 'micro tube beads · inner Ø 0,35-0,90 mm · 16 colours incl. glow · ref. PC-MI'),
 ('Microtube', 'micro tube · Ø 0,65 mm · transparent · ref. PC-MI-T'),
 ('Crystal Beads', 'faceted bead · 4 mm · red, blue, transparent · ref. PC-C4'),
 ('Fluo Hard Round Bead', 'hard round bead · 4 mm · inner 0,50 mm · fluo orange, red, yellow · ref. PC-FH4'),
 ('Glow Hard Round Beads', 'glow hard round bead · 2-8 mm · ref. PC-FR'),
 ('Glow Hard Oval Beads', 'glow hard oval bead · 2x3 to 10x15 mm · ref. PC-FO'),
 ('Soft Bead Round', 'soft round bead · 6 and 8 mm · black · ref. PC-SB'),
 ('Crossed Beads', 'crossed bead · XXS-L · transparent, blue · ref. PC-A / PC-T'),
 ('Soft Beads', 'extra soft bead with glitter · S and L · white, red, green glow, yellow glow, pink glow · ref. PC-S'),
 ('Assorted Round Floats', 'floating round bead assortment · red, yellow, white, glow · ref. PF-FL'),
 ('Round Floating Bead with Stopper', 'floating bead with stopper · 6,8-13 mm · 13 colours incl. glow, UV and smelly · ref. PFY-R / PF-R'),
 ('Oval Floating Bead', 'oval floating bead · XXS-L · white, pink glow, green glow, orange · ref. PF-S'),
 ('Oval Floating Bead with Stopper', 'oval floating bead with stopper · XXS-S and 14x7 mm · 26 colours incl. glow, glossy and smelly · ref. PFY-P / PF-O'),
]
out = [['acc', 'Yuki', n, {'model': 'Yuki ' + n, 'spec': s, 'kind': 'beads'}] for n, s in B]
json.dump(out, open(sys.argv[1], 'w'), ensure_ascii=False, indent=0); print(len(out))

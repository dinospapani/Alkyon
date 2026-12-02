# Yuki 2027 · αξεσουάρ ψαρέματος (σελ. 224-232 του PDF), 2/12/2026. Γραμμένα με το χέρι, μόνο όσα ενέκρινε ο Dinos (2/12):
# feeders, stoppers, καμπανάκια/alarms, ατσάλινα παράμαλλα, clips συρτής. Έξω: κουτιά, κουβάδες, γάντια, εργαλεία,
# κόλλες, φακοί, ζυγαριές, θήκες, displays. Όπου η αντιστοίχιση ref → όνομα δεν είναι σίγουρη (LEL-S/LEL-L, STOP-T, STOP10/15, MH), έμειναν έξω.
# Χρήση: python3 yuki_acc.py <out.json>
import json, sys
A = [
 ('Feeder Spring', 'sinker', 'feeder spring · 0, 20, 30, 40, 70 g · ref. MCE'),
 ('Groove Feeder Spring', 'sinker', 'feeder spring · 30, 40, 50 g · Ø 50-70 mm · ref. MCG'),
 ('Feeder Spring Anti-Tangle', 'sinker', 'feeder spring with anti-tangle boom · 30, 40 g · ref. MCEL'),
 ('Rocket Feeder', 'sinker', 'rocket feeder · 30, 40, 60 g · Ø 30 mm · ref. MCER'),
 ('Cage Feeder', 'sinker', 'cage feeder · 20, 40, 60 g · ref. SWF'),
 ('Fast Trolling Sinker S.S. Clip', 'sinker', 'fast trolling sinker with stainless steel clips · 100, 150, 200, 300, 400, 500 g · ref. PLOCF'),
 ('Rubber Stopper', 'beads', 'rubber line stopper · ultra-small, small, medium, big · ref. STOP01-04'),
 ('Float Stopper', 'beads', 'float stopper · black · S, M, L, XL · ref. STOPC'),
 ('Steel Cable with Hook', 'rig', 'steel trace with hook · hooks 1, 2, 4, 1/0, 2/0, 3/0, 4/0 · 50 cm · ref. CA6'),
 ('Steel Cable with Treble Hook', 'rig', 'steel trace with treble hook · hooks 2, 4, 6, 8, 10 · 50 cm · ref. CA3T'),
 ('Steel Cable Blister', 'rig', 'steel traces · 15, 24, 30 cm · 72 pcs · ref. CA072 / CA030'),
 ('Bell Bite Indicator Double', 'other', 'bite indicator bell · double · ref. CAS1'),
 ('Bell Bite Indicator Simple', 'other', 'bite indicator bell · single · ref. CAS2'),
 ('Quick Bite Alarm', 'other', 'electronic bite alarm · ref. LEL-Q'),
]
out = [['acc', 'Yuki', n, {'model': 'Yuki ' + n, 'spec': s, 'kind': k}] for n, k, s in A]
json.dump(out, open(sys.argv[1], 'w'), ensure_ascii=False, indent=0); print(len(out))

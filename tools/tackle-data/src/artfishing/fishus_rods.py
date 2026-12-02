# Fishus καλάμια (κατάλογος FISHUS-LURES 2027, σελ. 3-13), 2/12/2026.
# Οι πίνακες «Ref./Name/RRP» και «χαρακτηριστικά» είναι χωριστοί και σπασμένοι στο PDF,
# γι' αυτό η ένωση γράφτηκε με το χέρι από τις σελίδες (ελέγχθηκε γραμμή-γραμμή με το find_tables).
# Πεδία: ref, σειρά, μήκος cm, action, CW g (lo,hi ή None,max), βάρος g, PE (lo,hi ή None,max), κομμάτια, τύπος, tech, drag kg
# Φωτογραφίες: όχι. Τα καλάμια στον κατάλογο είναι μακριές λωρίδες· σε 240 px δεν διαβάζονται ως εικονίδιο.
import json, sys
R = [
 # SW rod range (σελ. 3)
 ('CFSW1','SW1',226,'MH/Fast',(28,85),151,(1.5,3.0),1,'spinning','cast',None),
 ('CFSW18','SW1',243,'MH/Fast',(28,85),156,(1.5,3.0),2,'spinning','cast',None),
 ('CFSW2','SW2',259,'MH/Fast',(20,70),181,(1.5,3.0),2,'spinning','cast',None),
 ('CFSW3','SW3',259,'ML/Regular Fast',(9,42),167,(1.0,2.0),2,'spinning','cast',None),
 ('CFSW4','SW4',264,'ML/Regular Fast',(7,28),154,(0.4,1.0),2,'spinning','cast',None),
 ('CFSW5','SW5',246,'ML/Regular Fast',(7,24),142,(0.4,1.0),2,'spinning','cast',None),
 ('CFSWOFF','SW Offshore Rock',221,'L/Regular Fast',(0.8,12),152,(0.6,1.0),1,'spinning','cast',None),
 ('CFSWEGI','SW Eging',251,'Regular Fast','EGI 2.5-3.5',131,(0.2,0.6),2,'spinning','egi',None),
 # FW rod range (σελ. 5)
 ('CFFWX0','FWX0',236,'H/Fast',(56,140),185,(3,5),'1+handle','casting','cast',None),
 ('CFFW0','FW0',221,'H/Fast',(21,85),155,(1.5,2.5),1,'casting','cast',None),
 ('CFFW1','FW1',224,'H/Fast',(9,42),136,(1.5,2.5),1,'casting','cast',None),
 ('CFFW2','FW2',213,'MH/Fast',(10,28),114,(1.5,2.0),1,'casting','cast',None),
 ('CFFW3','FW3',213,'M/Fast',(7,20),106,(0.6,1.0),1,'casting','cast',None),
 ('CFFW4','FW4',213,'M/Fast',(7,21),125,(0.6,1.0),1,'spinning','cast',None),
 ('CFFW5','FW5',213,'ML/Fast',(4,10),129,(0.6,1.0),1,'spinning','cast',None),
 ('CFFW6','FW6',228,'ML/Fast',(4,10),135,(0.6,1.0),1,'spinning','cast',None),
 ('CFFW7','FW7',224,'MH/Moderate Fast',(7,34),119,(1.5,2.5),1,'casting','cast',None),
 ('CFFW8','FW8',213,'M/Fast',(5,21),112,(0.6,1.0),1,'casting','cast',None),
 # Backo (σελ. 7, 9)
 ('CFBK82TH','Backo Tuna H',250,'Regular Fast',(40,120),343,(4,8),2,'spinning','pop',12),
 ('CFBK84TX','Backo Tuna X',255,'Regular Fast',(90,160),381,(6,8),2,'spinning','pop',14),
 ('CFBK96SH','Backo Shore',292,'Regular Fast',(28,60),289,None,2,'spinning','cast',4),  # PE «5-4» στον κατάλογο: δεν μπαίνει
 ('CFBK83OFF','Backo Offshore',253,'Fast',(30,75),320,(4,8),2,'spinning','pop',9),
 ('CFBK83ML','Backo ML',253,'Medium Light',(25,60),267,(2,4),2,'spinning','cast',None),
 ('CFBK80ML','Backo ML',243,'Medium Light',(25,50),265,(2,3),2,'spinning','cast',None),
 # Siam (σελ. 10)
 ('CFSM70ML','Siam',213,'ML/Medium Fast',(3.5,21),130,None,2,'spinning','cast',None),
 ('CFSM76M','Siam',228,'M/Medium Fast',(5,15),145,None,2,'spinning','cast',None),
 ('CFSM80M','Siam',240,'M/Medium Fast',(14,35),177,None,2,'spinning','cast',None),
 ('CFSM80ML','Siam',240,'ML/Medium Fast',(7,21),165,None,2,'spinning','cast',None),
 ('CFSM86MH','Siam',259,'MH/Fast',(10,40),200,None,2,'spinning','cast',None),
 ('CFSM90H','Siam',273,'H/Extra Fast',(20,70),250,None,2,'spinning','cast',None),
 ('CFSM10H','Siam',300,'H/Extra Fast',(20,70),261,None,2,'spinning','cast',None),
 ('CFSM76T','Siam Travel',228,'Fast',(14,42),182,None,4,'spinning','cast',None),
 ('CFSMTK','Siam Tataki',200,None,(None,70),137,(0.4,1.0),2,'spinning','jig',None),
 ('CFSMEGI','Siam Egi',250,None,'EGI 2.0-3.5',140,(0.4,1.0),2,'spinning','egi',None),
 # Starling (σελ. 11-12)
 ('CFST70ML1','Starling',213,'ML/Medium Fast',(3.5,21),130,None,2,'spinning','cast',None),
 ('CFST70M1','Starling',213,'M/Medium Fast',(7,28),135,None,2,'spinning','cast',None),
 ('CFST76M1','Starling',228,'M/Medium Fast',(5,15),138,None,2,'spinning','cast',None),
 ('CFST76ML1','Starling',228,'ML/Medium Fast',(3,10),136,None,2,'spinning','cast',None),
 ('CFST80ML1','Starling',240,'ML/Medium Fast',(7,21),154,None,2,'spinning','cast',None),
 ('CFST80M1','Starling',240,'M/Medium Fast',(14,35),177,None,2,'spinning','cast',None),
 ('CFST80M2','Starling',240,'M/Medium Fast',(15,40),165,None,2,'spinning','cast',None),
 ('CFST86MH1','Starling',259,'MH/Fast',(7,28),193,None,2,'spinning','cast',None),
 ('CFST86MH2','Starling',259,'MH/Fast',(10,40),192,None,2,'spinning','cast',None),
 ('CFST86MH3','Starling',259,'MH/Fast',(15,50),189,None,2,'spinning','cast',None),
 ('CFST90H1','Starling',275,'H/Fast',(20,70),215,None,2,'spinning','cast',None),
 ('CFST96M1','Starling',290,'M/Medium Fast',(10,35),205,None,2,'spinning','cast',None),
 ('CFST76T4','Starling Travel',228,'Fast',(14,42),156,None,4,'spinning','cast',None),
 ('CFST76T5','Starling Travel',228,'Regular Fast',(14,42),161,None,5,'spinning','cast',None),
 ('CFST84TM1','Starling Tenya',255,'M',(10,90),146,(0.8,1.2),2,'spinning','jig',None),
 ('CFST69RB','Starling Rubber',205,None,(None,180),154,(0.8,1.2),2,'casting','jig',None),
 ('CFST63SL','Starling Slow Light',190,None,(None,150),127,(None,2.5),1,'casting','slow',None),
 ('CFST63SM','Starling Slow Jigging',190,None,(None,230),76,(None,2.5),1,'casting','slow',None),
 # σελ. 13
 ('CFAK25E','Akita Egi',248,'Regular Fast','EGI 1.8-3.5',114,(0.2,0.6),2,'spinning','egi',None),
 ('CFSS22','Slow Silicon',221,'MH/Fast',(100,200),190,(2.0,3.0),2,'casting','jig',None),
]
def g(x): return ('%g' % x).replace('.', ',')
out = []
for ref, ser, cm, act, cw, wt, pe, sec, typ, tech, drag in R:
    m = ('%.2f' % (cm / 100)).replace('.', ',')
    if isinstance(cw, tuple):
        cws = (g(cw[0]) + '-' + g(cw[1]) + ' g') if cw[0] is not None else 'max ' + g(cw[1]) + ' g'
    else:
        cws = cw.replace('.', ',')
    name = '%s %s m %s' % (ser, m, cws.replace(' g', 'g').replace('max ', 'max'))
    if 'Travel' in ser: name += ' %s pcs' % sec
    parts = [m + ' m', 'CW ' + cws, g(wt) + ' g']
    if act: parts.append(act)
    if pe: parts.append('PE ' + (g(pe[0]) + '-' + g(pe[1]) if pe[0] is not None else 'max ' + g(pe[1])))
    parts.append({1: '1 section', '1+handle': '1 section + handle'}.get(sec, '%s sections' % sec))
    parts.append(typ)
    if drag: parts.append('drag %g kg' % drag)
    parts.append('ref. ' + ref)
    d = {'model': 'Fishus ' + name, 'spec': ' · '.join(parts), 'tech': tech}
    if isinstance(cw, tuple) and cw[0] is not None: d['lw'] = [float(cw[0]), float(cw[1])]
    if pe and pe[0] is not None: d['pe'] = [float(pe[0]), float(pe[1])]
    out.append(['rod', 'Fishus', name, {k: d[k] for k in ('model', 'spec', 'lw', 'pe', 'tech') if k in d}])
names = [r[2] for r in out]
assert len(names) == len(set(names)), [n for n in names if names.count(n) > 1]
if __name__ == '__main__':
    json.dump(out, open(sys.argv[1], 'w'), ensure_ascii=False, indent=0)
    for r in out: print(r[2], '|', r[3]['spec'])

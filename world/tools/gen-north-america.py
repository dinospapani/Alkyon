import json, os, sys
OUT = sys.argv[1]
C = "2026-12-15"
def R(id, action, when, en, url, ref, verified=True, el=None, **kw):
    r = {"id": id, "action": action, "when": when, "msg": {"en": en}, "source": {"url": url, "ref": ref},
         "verified": verified, "checked": C, "checkedBy": "verify-north-america", "expires": None, "reviewBy": "2027-12-15"}
    if el: r["msg"]["el"] = el
    r.update(kw); return r
def P(id, extends, match, langs=("el","en"), **kw):
    p = {"id": id, "extends": list(extends), "version": 1, "checked": C, "match": match, "langs": list(langs)}
    p.update(kw); return p
def card(c, *t): return {"card": c, "tech": list(t)}
packs = []

# URLs
FWC_SP="https://myfwc.com/fishing/saltwater/recreational/spearing/"
FWC_FW="https://myfwc.com/fishing/freshwater/regulations/taking-fish/"
FWC_SH="https://myfwc.com/fishing/saltwater/recreational/sharks/"
ASMFC="https://www.asmfc.org/species/atlantic-striped-bass"
ECFR="https://www.ecfr.gov/current/title-50/chapter-VI/part-622/subpart-B/section-622.30"
NOAA_D="https://www.fisheries.noaa.gov/action/continuation-management-measures-reduce-reef-fish-release-mortality"
HMS="https://www.fisheries.noaa.gov/permit/atlantic-highly-migratory-species-angling-permit-open-access"
TPWD="https://tpwd.texas.gov/regulations/outdoor-annual/fishing/general-rules-regulations/legal-devices-for-fish"
TPWD_R="https://tpwd.texas.gov/newsmedia/releases/?req=20251208a"
CDFW="https://wildlife.ca.gov/Fishing/Ocean/Regulations/Sport-Fishing/General-Ocean-Fishing-Regs"
CDFW_AR="https://wildlife.ca.gov/Regions/Marine/FAQ/general-commercial-and-recreational-recreational-alabama-or-umbrella-rigs"
CCR230="https://regulations.justia.com/states/california/title-14/division-1/subdivision-1/chapter-2/article-1/section-2-30"
NCDR="https://www.deq.nc.gov/about/divisions/marine-fisheries/public-information-and-education/using-drones-fishing"
NCLIM="https://deq.nc.gov/about/divisions/marine-fisheries/rules-proclamations-and-size-and-bag-limits/recreational-size-and-bag-limits"
NCSP="https://deq.nc.gov/marine-fisheries/public-info-education/recreational-gigspear-guide/open"
NYB="https://dec.ny.gov/node/122181"
NYG="https://dec.ny.gov/things-to-do/freshwater-fishing/regulations/general"
MA="https://www.mass.gov/info-details/recreational-saltwater-fishing-regulations"
MNAR="https://dnr.state.mn.us/regulations/fishing/alabamarig.html"
MN315="https://www.revisor.mn.gov/statutes/cite/97C.315"
MN381="https://www.revisor.mn.gov/statutes/cite/97C.381"
MI="https://www.legislature.mi.gov/documents/mcl/pdf/mcl-324-48703.pdf"
MO="https://mdc.mo.gov/fishing/regulations/alabama-rig-regulations"
WIH="https://dnr.wisconsin.gov/topic/Fishing/questions/rodsbaits"
WIT="https://dnr.wisconsin.gov/topic/Fishing/questions/troll.html"
WII="https://dnr.wisconsin.gov/topic/Fishing/icefishing/IcefishTechniques.html"
KYD="https://apps.legislature.ky.gov/law/kar/titles/301/003/140/"
KY410="https://apps.legislature.ky.gov/Law/kar/titles/301/001/410/"
QCB="https://www.quebec.ca/tourisme-et-loisirs/activites-sportives-et-de-plein-air/peche-sportive/techniques-peche/utilisation-appats"
QCL="https://www.quebec.ca/tourisme-et-loisirs/activites-sportives-et-de-plein-air/peche-sportive/techniques-peche/ligne-et-mouche"
QCO="https://www.quebec.ca/tourisme-loisirs-sport/activites-sportives-et-de-plein-air/peche-sportive/techniques-peche/autres-types-de-peche"
ONB="https://www.ontario.ca/document/ontario-fishing-regulations-summary/bait"
ONT="https://www.ontario.ca/page/rules-using-fishing-tackle"
ONR="https://laws-lois.justice.gc.ca/eng/regulations/SOR-2007-237/FullText.html"
BCT="https://www.pac.dfo-mpo.gc.ca/fm-gp/rec/illegal-illegales-eng.html"
BCF="https://laws-lois.justice.gc.ca/eng/regulations/SOR-96-137/page-3.html"
MX="https://dof.gob.mx/nota_detalle_popup.php?codigo=5323155"
BS="https://www.bahamas.com/fishing-faq"
BSF="https://faolex.fao.org/docs/pdf/bha169355.pdf"

SHARKS=["Selachimorpha"]
STRIPER=["Morone saxatilis"]

# ---------------- US base ----------------
us_cards = {
 "lake":[card("bass","Soft plastic (black bass)","Texas / Carolina / Ned","t.flip","t.wacky","Επιφάνειας (topwater)","Drop shot"),
         card("float","Με πλωτήρα","Ζωντανό δόλωμα"),
         card("bottom","Βυθού με δόλωμα","Drifting","Jigging"),
         card("cast","Spinning","Μικρό spinner (πέρκα)","t.softjig","Fly fishing"),
         card("troll","Τρόλινγκ","Συρτή με downrigger","t.spider")],
 "boat":[card("vert","Βυθού","Καθετή βαθιά","Drifting","Jigging","Slow jigging","Τσαπαρί"),
         card("troll","t.biggame","Συρτή αφρού","Συρτή βυθού","Συρτή με downrigger"),
         card("chum","t.chum_drift","Καθετή με ζωντανό","Συρτή με ζωντανό","t.kite"),
         card("cast","Spinning","t.softjig","Popping / stickbait","Fly fishing","Light / ultralight"),
         card("float","Με πλωτήρα")],
 "shore":[card("surf","Surf casting","Βυθού"),
          card("cast","Spinning","t.softjig","Popping / stickbait","Fly fishing","Jigging","Light / ultralight"),
          card("apiko","Με πλωτήρα","Ζωντανό δόλωμα","Τσαπαρί")],
 "river":[card("cast","Spinning","Μικρό spinner (πέρκα)","t.softjig"),
          card("fly","t.fly_nymph","t.fly_dry","t.fly_streamer","t.fly_wet","t.fly_spey"),
          card("bottom","Βυθού με δόλωμα"),
          card("float","Με πλωτήρα","t.trot"),
          card("drift","t.driftbait","t.backtroll")],
 "ice":[card("ice","Jigging","t.tipup","t.deadstick","t.ice_bait","t.ice_spear")],
 "spear":[card("spear","Περιπλάνηση","Αναμονή","Τρύπες και φωλιές","Βαθιά κατάδυση","Στην επιφάνεια")]}
us_presets=[
 {"id":"us-sight","label":{"en":"Sight fishing (flats)"},"set":{"tech":"Spinning","spot":"flats"}},
 {"id":"us-crank","label":{"en":"Cranking"},"set":{"tech":"Spinning","lure":"crank"}},
 {"id":"us-jerk","label":{"en":"Jerkbait"},"set":{"tech":"Spinning","lure":"jerk"}},
 {"id":"us-spinnerbait","label":{"en":"Spinnerbait / chatterbait"},"set":{"tech":"Spinning","lure":"chatter"}},
 {"id":"us-swimbait","label":{"en":"Swimbait"},"set":{"tech":"Spinning","lure":"swim"}},
 {"id":"us-shaky","label":{"en":"Shaky head"},"set":{"tech":"t.wacky","lure":"head"}},
 {"id":"us-lindy","label":{"en":"Lindy / live-bait rigging (walleye)"},"set":{"tech":"Βυθού με δόλωμα","rig":"sinker"}},
 {"id":"us-harness","label":{"en":"Crawler harness"},"set":{"tech":"Τρόλινγκ","rig":"r-harness"}},
 {"id":"us-bouncer","label":{"en":"Bottom bouncer"},"set":{"tech":"Τρόλινγκ","rig":"r-bouncer"}},
 {"id":"us-santee","label":{"en":"Catfish drifting (Santee rig)"},"set":{"tech":"Drifting","rig":"r-santee"}},
 {"id":"us-fluke","label":{"en":"Fluke drift (bucktail + teaser)"},"set":{"tech":"Drifting","rig":"r-fluke","lure":"bucktail"}},
 {"id":"us-planer","label":{"en":"Planer boards"},"set":{"tech":"Τρόλινγκ","rig":"r-planer"}},
 {"id":"us-dipsy","label":{"en":"Diver (Dipsy) trolling"},"set":{"tech":"Συρτή βυθού","rig":"r-diver"}},
 {"id":"us-leadcore","label":{"en":"Lead core / copper"},"set":{"tech":"Συρτή βυθού","rig":"r-leadcore"}},
 {"id":"us-lbsf","label":{"en":"Land-based shark fishing"},"set":{"tech":"Surf casting","hookType":"circle"}},
 {"id":"us-popcork","label":{"en":"Popping cork"},"set":{"tech":"Με πλωτήρα","rig":"r-pcork"}},
 {"id":"us-lionfish","label":{"en":"Lionfish (pole spear)"},"set":{"tech":"Περιπλάνηση","gear":"pole"}}]
us_labels_en={"Καθετή βαθιά":"Deep dropping","Drifting":"Drift fishing","t.chum_drift":"Chunking",
 "b-prawn":"Shrimp","b-mullet":"Finger mullet","b-glycera":"Bloodworm","b-bloodworm":"Sandworm (ragworm)",
 "b-maggot":"Spikes (maggots)","b-fishstrip":"Cut bait / cut shad","Τσαπαρί":"Sabiki",
 "multi":"Hi-lo rig","sinker":"Fish-finder / sliding sinker","free":"Freeline","float":"Bobber / slip float",
 "longline":"Trotline / setline"}
us_bait={"B":["b-squid","b-prawn","b-menhaden","b-fishstrip","b-clam","b-glycera","b-bloodworm","b-crab","b-mullet","b-sandflea","b-mackerel","b-herring"],
 "V":["b-prawn","b-menhaden","b-pinfish","b-mullet","b-sardine","b-crab","b-eel","b-killie","b-herring"],
 "L":["b-worm","b-minnow","b-leech","b-crayfish","b-maggot","b-insect","b-liver","b-stink","b-eggs","b-dough","b-corn","b-sardine","b-fishstrip"],
 "liveFresh":["b-minnow","b-leech","b-crayfish"]}
us_rigs={"B":["multi","single","sinker","free","float","bcast","r-fluke","r-pcork","r-knocker","r-3way","r-santee","r-harness","r-bouncer","r-spawn","r-planer","r-diver","r-leadcore"],
 "V":["sinker","free","float","r-pcork","r-knocker","r-3way"]}
us_lures=["soft","head","crank","jerk","spin","chatter","swim","bassjig","frog","buzz","pencil","popper","spoon","jig","minnow","bucktail","troll","skirt","flasher","fly","sabiki","umbrella","vib","slow"]
us_rules=[
 R("us-drone-aha","warn",{"deploy":"drone"},"Drone bait drops: TPWD says the federal Airborne Hunting Act forbids drones to aid taking fish; state rules differ",TPWD,"TPWD Outdoor Annual 2026-27, Legal Devices (50 CFR 19.11)"),
 R("us-striper-circle","warn",{"species":STRIPER,"bait":"natural","geo":"us-atlantic"},"Striped bass with natural bait: inline circle hook required",ASMFC,"ASMFC Atlantic Striped Bass FMP, Addendum VI"),
 R("us-gulf-reef-circle","warn",{"type":"boat","species":["Lutjanidae","Epinephelidae","Serranidae","Balistidae"],"bait":"natural","geo":"us-gulf-federal"},"Gulf reef fish: non-stainless circle hooks with natural bait; dehooking device on board",ECFR,"50 CFR 622.30(a)-(b)"),
 R("us-gulf-descend","info",{"type":"boat","species":["Lutjanidae","Epinephelidae","Serranidae"],"geo":"us-gulf-federal"},"Descending device recommended (federal requirement expired 14 Jan 2026; continuation under review)",NOAA_D,"50 CFR 622.30(c) expired; NOAA framework action (info gathering 07/2026)",reviewBy="2027-06-15"),
 R("us-hms-permit","info",{"type":"boat","species":["Thunnus","Istiophoridae","Xiphias gladius","Selachimorpha"],"geo":"us-atlantic-federal"},"Atlantic HMS: vessel needs an HMS Angling permit (shark endorsement for sharks)",HMS,"NOAA HMS Angling permit"),
 R("us-hms-spear","warn",{"card":"spear","species":["Thunnus thynnus","Istiophoridae","Xiphias gladius"],"geo":"us-atlantic-federal"},"Speargun allowed only for free-swimming albacore, bigeye, skipjack and yellowfin",HMS,"NOAA HMS Angling permit, authorized gears"),
 R("us-arig-generic","warn",{"lure":"umbrella"},"Alabama/umbrella rig: hook and lure limits per line differ by state",MNAR,"State rules differ (MN, MO, CA, WI, MI, NY checked)",verified=False),
 R("us-livefresh-generic","warn",{"type":["lake","river","ice"],"live":True,"bait":["b-minnow","b-leech","b-crayfish"]},"Live baitfish: use and transport are restricted in many states (VHS, invasives); check local rules",NYB,"Generic; NY verified, others not",verified=False),
 R("us-spearfresh-generic","warn",{"card":"spear","type":["lake","river"]},"Freshwater spearing: most states allow only listed rough/nongame fish in listed waters",TPWD,"Generic (FL, TX, KY, MN, CA verified separately)",verified=False)]
packs.append(P("US",[],{"country":"US","sub":None},
 types={"order":["lake","boat","shore","river","ice","spear"],"hide":[]},cards=us_cards,presets=us_presets,
 labels={"el":{},"en":us_labels_en,"local":{}},bait=us_bait,rigs=us_rigs,lures=us_lures,
 gear={"show":["rod","handline","trap","longline"],"hide":["net"]},rules=us_rules,noRulesBanner=False))

def sub(code, order, cards=None, rules=(), hide=(), **kw):
    d = dict(types={"order":order,"hide":list(hide)}, rules=list(rules))
    if cards: d["cards"]=cards
    d.update(kw)
    packs.append(P("US-"+code,["US"],{"country":"US","sub":code},**d))

# FL
FL_SPEAR=["Istiophoridae","Aetobatus narinari","Mobula birostris","Acipenser","Selachimorpha","Albula vulpes","Megalops atlanticus","Epinephelus itajara","Centropomus","Callinectes sapidus","Epinephelus striatus","Cynoscion nebulosus","Sciaenops ocellatus","Cynoscion regalis","Menippe mercenaria","Trachinotus carolinus","Alectis ciliaris","Trachinotus falcatus","Lobotes surinamensis","Panulirus argus","Acanthuridae","Aulostomidae","Pomacanthidae","Chaetodontidae","Diodontidae","Fistulariidae","Holocentridae","Ostraciidae","Pomacentridae","Scaridae","Syngnathidae","Tetraodontidae","Balistidae"]
sub("FL",["boat","shore","lake","river","spear"],hide=["ice"],
 cards={"boat":[card("chum","t.chum_drift","t.kite","Καθετή με ζωντανό","Συρτή με ζωντανό"),
   us_cards["boat"][0], card("cast","Spinning","t.softjig","Fly fishing","Popping / stickbait","Light / ultralight"),
   card("troll","t.biggame","Συρτή αφρού","Συρτή βυθού"), card("float","Με πλωτήρα")],
  "shore":[card("surf","Surf casting","Βυθού"),card("cast","Spinning","t.softjig","Fly fishing","Popping / stickbait","Light / ultralight"),card("apiko","Ζωντανό δόλωμα","Με πλωτήρα","Τσαπαρί")],
  "lake":[us_cards["lake"][0],card("float","Ζωντανό δόλωμα","Με πλωτήρα"),us_cards["lake"][2],us_cards["lake"][3]]},
 bait={"B":["b-prawn","b-squid","b-menhaden","b-pinfish","b-mullet","b-sardine","b-crab","b-ballyhoo","b-clam","b-sandflea","b-fishstrip"],
       "V":["b-prawn","b-pinfish","b-sardine","b-mullet","b-crab","b-menhaden","b-ballyhoo"]},
 rules=[R("fl-fresh-spear","hide",{"type":["lake","river"],"card":"spear"},"No spearing and no speargun in fresh water",FWC_SP,"FWC spearing rules; FWC freshwater taking fish"),
  R("fl-spear-species","warn",{"card":"spear","species":FL_SPEAR},"Spearing prohibited for this species in Florida",FWC_SP,"FWC spearing: prohibited species"),
  R("fl-spear-areas","info",{"card":"spear"},"No powerheads, bangsticks or rebreathers. No spearing within 100 yd of public beaches, fishing piers and bridges, 100 ft of jetties, or in Monroe Co. from Long Key north",FWC_SP,"FWC spearing: gear and areas"),
  R("fl-beach-chum","warn",{"type":"shore","spot":"beach","chum":True},"Chumming from the beach is prohibited (any species)",FWC_SH,"FWC shark rules"),
  R("fl-shark","warn",{"type":["shore","boat"],"species":SHARKS},"Sharks: non-offset non-stainless circle hook with natural bait, no treble/multiple hook, cutting device required; shore anglers 16+ need the free shore-based shark permit",FWC_SH,"FWC shark rules"),
  R("fl-fresh-gamebait","info",{"type":["lake","river"],"live":True},"Live game fish may not be used as bait",FWC_FW,"FWC freshwater taking fish")],
 labels={"en":{"b-sardine":"Pilchard / scaled sardine"}})
# NOTE b-sardine label kept off: tab scope problem
packs[-1]["labels"]={"el":{},"en":{},"local":{}}

# TX
sub("TX",["boat","shore","lake","river","spear"],hide=["ice"],
 cards={"boat":[card("cast","Spinning","t.softjig","Popping / stickbait","Light / ultralight","Fly fishing"),card("float","Με πλωτήρα"),us_cards["boat"][0],card("chum","t.chum_drift","Καθετή με ζωντανό","Συρτή με ζωντανό","t.kite"),card("troll","t.biggame","Συρτή αφρού","Συρτή βυθού")],
  "shore":[card("cast","Spinning","t.softjig","Popping / stickbait","Light / ultralight"),card("surf","Surf casting","Βυθού"),card("apiko","Με πλωτήρα","Ζωντανό δόλωμα","Τσαπαρί")]},
 rules=[R("tx-drone","hide",{"deploy":"drone"},"Texas: drones may not be used to deploy bait",TPWD_R,"TPWD release 08/12/2025; Outdoor Annual 2026-27 (50 CFR 19.11)"),
  R("tx-fresh-spear","warn",{"card":"spear","type":["lake","river"]},"Fresh water: spear and speargun for nongame fish only; no speargun on Community Fishing Lakes",TPWD,"TPWD Outdoor Annual 2026-27, Legal Devices"),
  R("tx-fresh-hooks","validate",{"type":["lake","river"],"hooks":{"gt":100}},"Fresh water: max 100 hooks on all devices",TPWD,"TPWD Outdoor Annual 2026-27, Legal Devices")])

# CA
CA_SPEAR=["Stereolepis gigas","Hypsypops rubicundus","Mycteroperca jordani","Mycteroperca xenarcha","Oncorhynchus","Salmo","Xiphias gladius"]
sub("CA",["boat","shore","lake","river","spear"],hide=["ice"],
 cards={"boat":[card("vert","Βυθού","Jigging","Drifting","Καθετή βαθιά","Τσαπαρί"),card("troll","Συρτή με downrigger","t.mooching","Συρτή αφρού","t.biggame"),card("chum","t.chum_drift","Καθετή με ζωντανό","Συρτή με ζωντανό"),card("cast","Spinning","t.softjig","Popping / stickbait","Fly fishing"),card("float","Με πλωτήρα")],
  "shore":[card("surf","Surf casting","Βυθού"),card("cast","Spinning","t.softjig","Light / ultralight","Jigging"),card("apiko","Με πλωτήρα","Τσαπαρί","Ζωντανό δόλωμα")]},
 bait={"B":["b-squid","b-anchovy","b-sardine","b-prawn","b-mussel","b-clam","b-bloodworm","b-sandflea","b-herring","b-fishstrip"],"V":["b-anchovy","b-sardine","b-mackerel","b-squid"]},
 rules=[R("ca-spear-species","warn",{"card":"spear","species":CA_SPEAR},"Spearing not allowed for giant sea bass, garibaldi, gulf/broomtail grouper, trout, salmon, broadbill",CDFW,"14 CCR 28.90"),
  R("ca-spear-streams","info",{"card":"spear"},"No spear within 100 yd of stream mouths north of Ventura County",CDFW,"14 CCR 28.90, 28.95"),
  R("ca-inland-spear","warn",{"card":"spear","type":["lake","river"]},"Inland spearing only for listed species in Colorado River and Valley districts (Valley: 1 May-15 Sep)",CCR230,"14 CCR 2.30"),
  R("ca-sfbay-hooks","validate",{"type":["boat","shore"],"geo":"us-ca-sf-bay","hooks":{"gt":3}},"San Francisco Bay: one line, max 3 hooks",CDFW,"14 CCR 28.65"),
  R("ca-groundfish-hooks","validate",{"type":"boat","species":["Sebastes","Ophiodon elongatus","Hexagrammos","Scorpaenichthys marmoratus","Scorpaena guttata"],"hooks":{"gt":2}},"Rockfish, lingcod, cabezon, greenlings aboard: one line, max 2 hooks",CDFW,"14 CCR 28.65"),
  R("ca-salmon","warn",{"species":["Oncorhynchus tshawytscha","Oncorhynchus kisutch"],"geo":"us-ca-north-pt-conception"},"Ocean salmon north of Pt Conception: one rod, max 2 single barbless hooks",CDFW_AR,"14 CCR 27.80, 28.65"),
  R("ca-pier","info",{"type":"shore","spot":"pier"},"Public piers: max 2 rods/lines or 2 crab nets/traps",CDFW,"14 CCR 28.65"),
  R("ca-sfbay-night","warn",{"type":"boat","geo":"us-ca-sf-bay","time":"night"},"SF Bay (Golden Gate-Carquinez): no finfish from boats 1 h after sunset to 1 h before sunrise",CDFW,"14 CCR 27.56")])

# NC
sub("NC",["boat","shore","lake","river","spear"],hide=["ice"],
 cards={"boat":[us_cards["boat"][0],card("troll","t.biggame","Συρτή αφρού","Συρτή βυθού"),us_cards["boat"][2],us_cards["boat"][3],us_cards["boat"][4]]},
 rules=[R("nc-drone-ok","suppress",{"deploy":"drone"},"North Carolina: drone bait deployment and fish spotting are legal; National Seashores and military bases may differ",NCDR,"G.S. 14-401.24(b) exception (NC DMF)",target="us-drone-aha"),
  R("nc-spear-species","warn",{"card":"spear","species":["Sciaenops ocellatus","Morone saxatilis","Selachimorpha","Panulirus argus","Menippe mercenaria","Megalops atlanticus"]},"Coastal: no spearing or gigging of red drum, striped bass, sharks, spiny lobster, stone crab, tarpon",NCLIM,"NC DMF limits notes A, C; gig/spear guide (2022)")])

# NY
sub("NY",["lake","boat","shore","river","ice","spear"],
 rules=[R("ny-baitfish","warn",{"type":["lake","river","ice"],"live":True,"bait":["b-minnow"]},"Baitfish: certified bait with receipt ≤10 days; own-caught baitfish may not be moved by motor vehicle; banned on some waters",NYB,"NYSDEC Personal use of baitfish"),
  R("ny-lines","validate",{"type":["lake","river"],"lines":{"gt":3}},"Max 3 lines, each ≤5 lures/baits and ≤15 hook points",NYG,"NYSDEC general freshwater regulations"),
  R("ny-ice-lines","validate",{"type":"ice","lines":{"gt":7}},"Ice: max 7 lines (any devices), in immediate attendance",NYG,"NYSDEC general freshwater regulations"),
  R("ny-spear","warn",{"card":"spear","type":["lake","river","ice"]},"Freshwater spearfishing = hand-propelled spear only; species and waters are limited",NYG,"NYSDEC definition (species rules not read)",verified=False)])

# MA
sub("MA",["boat","shore","lake","river","ice","spear"],
 cards={"boat":[us_cards["boat"][0],us_cards["boat"][3],card("troll","Συρτή αφρού","t.biggame","Συρτή βυθού"),us_cards["boat"][2],us_cards["boat"][4]],
  "shore":[card("cast","Spinning","t.softjig","Popping / stickbait","Fly fishing","Light / ultralight"),card("surf","Surf casting","Βυθού"),card("apiko","Με πλωτήρα","Ζωντανό δόλωμα","Τσαπαρί")]},
 rules=[R("ma-spear-species","warn",{"card":"spear","species":["Morone saxatilis","Homarus americanus"]},"Striped bass and lobster may not be taken by spearfishing",MA,"MA DMF recreational saltwater regulations (2026)"),
  R("ma-shark-circle","warn",{"species":SHARKS,"bait":"natural"},"Sharks: circle hooks required (except flies/artificial lures)",MA,"MA DMF recreational saltwater regulations (2026)"),
  R("ma-striper-gaff","info",{"species":STRIPER},"Striped bass: no gaff, no stringer or live-well holding; slot 28 to <31 in, 1 fish",MA,"MA DMF recreational saltwater regulations (2026)")])

GL_LAKE=[card("troll","Τρόλινγκ","Συρτή με downrigger","t.spider"),us_cards["lake"][0],card("bottom","Jigging","Βυθού με δόλωμα","Drifting"),us_cards["lake"][1],us_cards["lake"][3]]
# MN
sub("MN",["lake","ice","river","spear"],hide=["boat","shore"],
 cards={"lake":[card("bottom","Jigging","Βυθού με δόλωμα","Drifting"),us_cards["lake"][1],us_cards["lake"][0],card("troll","Τρόλινγκ","t.spider"),us_cards["lake"][3]]},
 rules=[R("mn-lines","validate",{"type":["lake","river"],"lines":{"gt":1}},"One line (2 on some Lake Superior areas and lower Minnesota/Mississippi rivers)",MN315,"Minn. Stat. 97C.315 subd. 1"),
  R("mn-ice-lines","validate",{"type":"ice","lines":{"gt":2}},"Ice: max 2 lines",MN315,"Minn. Stat. 97C.315 subd. 1"),
  R("mn-arig","warn",{"lure":"umbrella"},"One lure or bait per line inland: an A-rig is legal only with one hook/bait (other wires hookless)",MNAR,"MN DNR Alabama rig guidance"),
  R("mn-spider","warn",{"tech":"t.spider"},"One line per angler: spider rigging with several rods is not allowed for one angler",MN315,"Minn. Stat. 97C.315 subd. 1"),
  R("mn-harpoon","warn",{"card":"spear"},"Harpoon (spear gun) only for native rough fish and common carp",MN381,"Minn. Stat. 97C.381"),
  R("mn-darkhouse","warn",{"tech":"t.ice_spear"},"Darkhouse spearing: licence and species limits apply",MN381,"Not read (97C.355 covers shelters only)",verified=False)])
# MI
sub("MI",["lake","ice","river","spear"],hide=["boat","shore"],cards={"lake":GL_LAKE},
 rules=[R("mi-lines","validate",{"lines":{"gt":3}},"Max 3 lines",MI,"MCL 324.48703"),
  R("mi-hooks","validate",{"hooks":{"gt":6}},"Max 6 hooks on all lines",MI,"MCL 324.48703"),
  R("mi-tipup","info",{"type":"ice","tech":"t.tipup"},"Tip-ups must be marked with owner's name and address",MI,"MCL 324.48703")])
# MO
sub("MO",["lake","river","spear"],hide=["boat","shore","ice"],
 rules=[R("mo-hooks","validate",{"hooks":{"gt":3}},"Max 3 hooks per pole (each A-rig lure counts)",MO,"MDC Alabama rig regulations"),
  R("mo-poles","validate",{"lines":{"gt":3}},"Max 3 unlabeled poles, 33 hooks total (Mississippi River: 2 poles, 50 hooks)",MO,"MDC Alabama rig regulations")])
# WI
sub("WI",["lake","ice","river","spear"],hide=["boat","shore"],cards={"lake":GL_LAKE},
 rules=[R("wi-hooks","validate",{"type":["lake","river"],"hooks":{"gt":3}},"Inland: max 3 hooks, baits or lures per person (multi-hook lure counts as one)",WIH,"WI DNR (NR 20)"),
  R("wi-troll","info",{"card":"troll"},"Motor trolling: Florence, Iron, Oneida, Vilas counties 1 per person, max 3 per boat",WIT,"NR 20.03(40)"),
  R("wi-ice-lines","validate",{"type":"ice","lines":{"gt":3}},"Ice: max 3 lines",WII,"Not read in code",verified=False),
  R("wi-minnows","info",{"live":True,"bait":["b-minnow"]},"Minnows are illegal on some lakes",WII,"WI DNR ice fishing page")])
# KY
sub("KY",["lake","river","spear"],hide=["boat","shore","ice"],
 rules=[R("ky-drone","hide",{"deploy":"drone"},"Kentucky: drones may not be used to fish",KYD,"301 KAR 3:140 §1(1)(a), eff. 16/10/2025"),
  R("ky-spear","warn",{"card":"spear"},"Underwater spearing: rough fish only, lakes ≥1,000 acres, 15/day (≤5 catfish)",KY410,"301 KAR 1:410 §3(7)"),
  R("ky-scuba","warn",{"card":"spear","scuba":True},"Skin or scuba diving prohibited in department-owned lakes",KY410,"301 KAR 1:410 §3(1)"),
  R("ky-trotline","info",{"gear":"longline"},"Max 2 trotlines (≤50 hooks), 25 set lines or 50 jug lines (1 hook each)",KY410,"301 KAR 1:410 §4")])

# ---------------- Canada ----------------
ca_cards={"lake":[card("bottom","Jigging","Βυθού με δόλωμα"),card("troll","Τρόλινγκ","Συρτή με downrigger"),us_cards["lake"][0],card("cast","Spinning","t.softjig","Μικρό spinner (πέρκα)","Fly fishing"),card("float","Με πλωτήρα","Ζωντανό δόλωμα")],
 "ice":[card("ice","Jigging","t.tipup","t.deadstick","t.ice_bait")],
 "river":[card("float","t.trot","Με πλωτήρα"),card("fly","t.fly_nymph","t.fly_dry","t.fly_streamer","t.fly_wet","t.fly_spey"),card("drift","t.driftbait"),card("cast","Spinning","Μικρό spinner (πέρκα)")],
 "boat":[card("troll","Συρτή με downrigger","t.mooching","Συρτή αφρού"),card("vert","Βυθού","Jigging","Τσαπαρί","Drifting"),card("cast","Spinning","t.softjig","Fly fishing"),card("chum","t.chum_drift","Καθετή με ζωντανό"),card("float","Με πλωτήρα")],
 "shore":[card("cast","Spinning","Light / ultralight","Jigging"),card("surf","Surf casting","Βυθού"),card("apiko","Με πλωτήρα","Τσαπαρί")],
 "spear":us_cards["spear"]}
packs.append(P("CA",[],{"country":"CA","sub":None},types={"order":["lake","ice","river","boat","shore","spear"],"hide":[]},cards=ca_cards,
 presets=[p for p in us_presets if p["id"] in ("us-harness","us-bouncer","us-planer","us-dipsy","us-leadcore","us-lindy","us-crank","us-jerk")],
 labels={"el":{},"en":{"Τσαπαρί":"Sabiki","b-maggot":"Maggots","b-fishstrip":"Cut bait","float":"Bobber / slip float","sinker":"Sliding sinker"},"local":{}},
 bait={"L":["b-worm","b-minnow","b-leech","b-sardine","b-eggs","b-maggot","b-crayfish","b-corn"],"liveFresh":["b-minnow","b-leech"],
  "B":["b-herring","b-anchovy","b-squid","b-mackerel","b-clam","b-prawn"],"V":["b-herring","b-mackerel"]},
 rigs={"B":["multi","single","sinker","float","r-harness","r-bouncer","r-3way","r-spawn","r-planer","r-diver","r-leadcore"],"V":["sinker","free","float"]},
 lures=["spoon","spin","jig","head","soft","crank","jerk","minnow","flasher","fly","bucktail","chatter","swim","bassjig","frog","troll","sabiki","umbrella"],
 gear={"show":["rod","handline","trap"],"hide":["net","longline"]},
 rules=[R("ca-spear-generic","warn",{"card":"spear"},"Spearfishing rules differ by province (ON bans spear guns; BC fresh water closed; QC allowed with exceptions)",ONR,"Generic; see provincial packs",verified=False)],noRulesBanner=False))

packs.append(P("CA-QC",["CA"],{"country":"CA","sub":"QC"},langs=("el","en","fr"),
 types={"order":["lake","ice","river","boat","shore","spear"],"hide":[]},
 cards={"ice":[card("ice","t.tipup","Jigging","t.ice_bait","t.deadstick")]},
 labels={"el":{},"en":{},"local":{"fr":{"t.tipup":"Brimbale","Jigging":"Dandinette","b-minnow":"Ménés","b-leech":"Sangsue","b-worm":"Ver de terre","Τρόλινγκ":"Pêche à la traîne","Fly fishing":"Pêche à la mouche","Spinning":"Pêche au lancer","spear":"Pêche sous-marine","ice":"Pêche blanche"}}},
 bait={"liveFresh":[]},
 rules=[R("qc-live-baitfish","hide",{"type":["lake","river","ice"],"live":True,"bait":["b-minnow"]},"Live baitfish banned everywhere in Québec (since 1 Apr 2017), incl. winter",QCB,"Québec, Utilisation des appâts (updated 16/01/2026)"),
  R("qc-dead-baitfish","warn",{"type":["lake","river","ice"],"bait":["b-sardine","b-minnow"],"live":False},"Dead baitfish only in listed waters in winter; bass, pike, walleye, perch, trout etc. banned even dead; import banned",QCB,"Québec, Utilisation des appâts"),
  R("qc-lines","validate",{"type":["lake","river"],"lines":{"gt":1}},"One line under constant watch",QCL,"Québec, Pêche à la ligne ou à la mouche (04/03/2026)"),
  R("qc-ice-lines","validate",{"type":"ice","lines":{"gt":10}},"Winter: up to 5 or 10 lines depending on zone",QCO,"Québec, Autres types de pêche (18/06/2026)"),
  R("qc-hooks","validate",{"hooks":{"gt":3}},"Max 3 hooks per line (zone 25 / west L. St-François 4; salmon rivers 1)",QCL,"Québec, Pêche à la ligne ou à la mouche"),
  R("qc-salmon-fly","info",{"type":"river","species":["Salmo salar"]},"Most salmon rivers are fly-only; 1 fly, 2 points",QCL,"Québec, Pêche à la ligne ou à la mouche"),
  R("qc-spear","warn",{"card":"spear","species":["Salmo salar","Morone saxatilis","Esox masquinongy","Salvelinus namaycush","Acipenser"]},"Spearing banned for Atlantic salmon/ouananiche, striped bass, muskellunge, lake trout, sturgeon; and in zones 17, 22-24",QCO,"Québec, Autres types de pêche"),
  R("qc-night-salmon","warn",{"type":"river","time":"night","geo":"ca-qc-salmon-river"},"Salmon rivers: no fishing from 1 h after sunset",QCO,"Québec, Autres types de pêche")]))

packs.append(P("CA-ON",["CA"],{"country":"CA","sub":"ON"},
 types={"order":["lake","ice","river","spear"],"hide":["boat","shore"]},
 rules=[R("on-bmz","warn",{"type":["lake","river","ice"],"live":True,"bait":["b-minnow","b-leech"]},"Bait Management Zones: no moving baitfish/leeches between BMZs; receipt outside home BMZ; use within 2 weeks",ONB,"Ontario fishing regulations summary, Bait"),
  R("on-crayfish","info",{"bait":["b-crayfish"]},"Crayfish: use only in the water where caught",ONB,"Ontario fishing regulations summary, Bait"),
  R("on-lines","validate",{"type":["lake","river"],"lines":{"gt":1}},"One line (2 from a boat on the Great Lakes)",ONT,"Ontario, Rules for using fishing tackle"),
  R("on-ice-lines","validate",{"type":"ice","lines":{"gt":2}},"Ice: 2 lines, within 60 m and in clear view",ONT,"Ontario, Rules for using fishing tackle"),
  R("on-hooks","validate",{"hooks":{"gt":4}},"Max 4 hooks per line; each lure hook counts",ONT,"Ontario, Rules for using fishing tackle"),
  R("on-speargun","hide",{"card":"spear","gear":"speargun"},"Spear guns are prohibited in Ontario",ONR,"Ontario Fishery Regulations 2007 (SOR/2007-237), prohibited gear (e)"),
  R("on-spear","warn",{"card":"spear"},"Hand spear only for listed species, zones and seasons",ONR,"SOR/2007-237 Schedule 6 (not read)",verified=False)]))

packs.append(P("CA-BC",["CA"],{"country":"CA","sub":"BC"},
 types={"order":["boat","river","lake","shore","ice","spear"],"hide":[]},
 cards={"boat":[card("troll","Συρτή με downrigger","t.mooching","Συρτή αφρού"),card("vert","Βυθού","Jigging","Τσαπαρί","Drifting"),card("cast","Spinning","t.softjig","Fly fishing"),card("float","Με πλωτήρα")],
  "river":[card("float","t.trot","Με πλωτήρα"),card("fly","t.fly_spey","t.fly_nymph","t.fly_streamer","t.fly_dry"),card("drift","t.driftbait","t.backtroll"),card("cast","Spinning","Μικρό spinner (πέρκα)")]},
 bait={"liveFresh":[]},
 rules=[R("bc-barbless","warn",{"type":["boat","shore"],"species":["Oncorhynchus"]},"Tidal waters: barbless hooks for salmon, cutthroat and steelhead",BCT,"DFO Pacific, illegal practices (2023-03-22)"),
  R("bc-spear-species","warn",{"card":"spear","species":["Oncorhynchus","Salvelinus","Acipenser","Octopodidae","Enteroctopus dofleini"]},"Tidal: spears prohibited for salmon, trout, char, sturgeon, octopus, shellfish except shrimp",BCT,"DFO Pacific, illegal practices"),
  R("bc-single-hook","validate",{"type":["boat","shore"],"hooks":{"gt":1}},"Tidal: one hook/lure/fly (except bait-holding hooks, Fraser bar rig, and herring, mackerel, anchovy, sand lance, sardine, squid)",BCT,"DFO Pacific, illegal practices"),
  R("bc-light","warn",{"type":["boat","shore"],"light":True},"Lights only if submerged on the line within 1 m of the hook",BCT,"DFO Pacific, illegal practices"),
  R("bc-fresh-livefish","hide",{"type":["lake","river","ice"],"live":True,"bait":["b-minnow"]},"Non-tidal waters: live fin fish as bait closed all year",BCF,"BC Sport Fishing Regs 1996 (SOR/96-137) s.63 item 10"),
  R("bc-fresh-spear","warn",{"card":"spear","type":["lake","river","ice"]},"Non-tidal: spear fishing closed unless a regional schedule opens it",BCF,"SOR/96-137 s.53, s.63 item 3"),
  R("bc-unattended","info",{"type":["boat","shore"]},"Never leave a line unattended; fixed sinker >1 kg only on a downrigger",BCT,"DFO Pacific, illegal practices")]))

# ---------------- Mexico ----------------
packs.append(P("MX",[],{"country":"MX","sub":None},langs=("el","en","es"),
 types={"order":["boat","shore","lake","spear","river"],"hide":["ice"]},
 cards={"boat":[card("troll","t.biggame","Συρτή αφρού","Συρτή βυθού"),card("chum","Καθετή με ζωντανό","Συρτή με ζωντανό","t.chum_drift"),card("vert","Βυθού","Jigging","Τσαπαρί","Slow jigging"),card("cast","Spinning","Popping / stickbait","Fly fishing","t.softjig"),card("float","Με πλωτήρα")],
  "shore":[card("cast","Spinning","Popping / stickbait","Fly fishing","Light / ultralight"),card("surf","Surf casting","Βυθού"),card("apiko","Ζωντανό δόλωμα","Με πλωτήρα")],
  "lake":[us_cards["lake"][0],card("cast","Spinning","Μικρό spinner (πέρκα)","t.softjig"),card("float","Με πλωτήρα"),card("bottom","Βυθού με δόλωμα")],
  "spear":us_cards["spear"]},
 labels={"el":{},"en":{"b-prawn":"Shrimp"},"local":{"es":{"Συρτή αφρού":"Curricán","t.biggame":"Pesca de altura (curricán)","Ζωντανό δόλωμα":"Carnada viva","Βυθού":"Pesca a fondo","Fly fishing":"Pesca con mosca","spear":"Pesca submarina","bass":"Lobina","b-sardine":"Sardina"}}},
 bait={"B":["b-squid","b-sardine","b-mackerel","b-prawn","b-fishstrip"],"V":["b-sardine","b-mackerel","b-mullet","b-squid"],"L":["b-worm","b-corn","b-dough"],"liveFresh":[]},
 rigs={"B":["single","multi","sinker","float"],"V":["sinker","free","float"]},
 lures=["skirt","troll","pencil","popper","jig","slow","minnow","soft","head","spoon","fly","crank","frog","spin","chatter"],
 gear={"show":["rod","handline"],"hide":["net","longline","trap"]},
 rules=[R("mx-no-molluscs","hide",{"card":"octo"},"Sport fishing may not take crustaceans or molluscs (squid excepted)",MX,"NOM-017-PESC-1994 (mod. 2013) 4.2"),
  R("mx-spear-scuba","hide",{"card":"spear","scuba":True},"Spearfishing: breath-hold only",MX,"NOM-017-PESC-1994 4.5"),
  R("mx-spear-light","hide",{"card":"spear","light":True},"Spearfishing: light attraction devices prohibited",MX,"NOM-017-PESC-1994 4.5"),
  R("mx-spear-permit","info",{"card":"spear"},"Individual permit required; one rubber/spring/pneumatic speargun; max 5 fish/day",MX,"NOM-017-PESC-1994 4.3 c), 4.5, 4.9.4"),
  R("mx-electric","warn",{"gear":"electric"},"Electric reels only for people with disabilities",MX,"NOM-017-PESC-1994 4.6 e)"),
  R("mx-inland-rod","validate",{"type":["lake","river"],"lines":{"gt":1}},"Inland waters: one rod in use",MX,"NOM-017-PESC-1994 4.6 b)"),
  R("mx-inland-livefish","hide",{"type":["lake","river"],"live":True,"bait":["b-minnow","b-sardine"]},"Inland waters: live fish as bait prohibited",MX,"NOM-017-PESC-1994 4.7 c)"),
  R("mx-deep-hooks","validate",{"type":"boat","tech":["Καθετή βαθιά","Βυθού"],"hooks":{"gt":4}},"Deep-water fishing: one rod or hand line, max 4 hooks; robador/grampín banned",MX,"NOM-017-PESC-1994 4.6 c)"),
  R("mx-passive","hide",{"gear":["longline","net"]},"Longlines and nets prohibited in sport fishing",MX,"NOM-017-PESC-1994 4.16 a)"),
  R("mx-bag","info",{"type":["boat","shore"]},"10 fish/day (≤5 per species); billfish or shark 1/day; dorado, tarpon, roosterfish max 2. Fresh water 5/day",MX,"NOM-017-PESC-1994 4.9.1-4.9.2"),
  R("mx-chum","info",{"chum":True},"Chumming banned in tournaments; live animals may not be thrown as bait unless hooked",MX,"NOM-017-PESC-1994 4.8")],noRulesBanner=False))

# ---------------- Bahamas ----------------
packs.append(P("BS",[],{"country":"BS","sub":None},
 types={"order":["boat","shore","spear"],"hide":["lake","river","ice"]},
 cards={"boat":[card("troll","t.biggame","Συρτή αφρού","Συρτή βυθού"),card("vert","Βυθού","Jigging","Τσαπαρί"),card("cast","Fly fishing","Spinning","Popping / stickbait"),card("chum","t.chum_drift","Καθετή με ζωντανό")],
  "shore":[card("cast","Fly fishing","Spinning","Light / ultralight"),card("surf","Βυθού","Surf casting"),card("apiko","Με πλωτήρα","Ζωντανό δόλωμα")],
  "spear":[card("spear","Περιπλάνηση","Τρύπες και φωλιές","Αναμονή")]},
 presets=[{"id":"bs-flats","label":{"en":"Bonefishing (flats)"},"set":{"tech":"Fly fishing","spot":"flats"}},
  {"id":"bs-sling","label":{"en":"Hawaiian sling"},"set":{"gear":"sling"}}],
 labels={"el":{},"en":{"b-prawn":"Shrimp"},"local":{}},
 bait={"B":["b-squid","b-prawn","b-crab","b-sardine","b-fishstrip","b-ballyhoo"],"V":["b-sardine","b-prawn","b-crab"]},
 lures=["skirt","troll","fly","jig","pencil","popper","bucktail","head","soft","minnow"],
 gear={"show":["rod","handline"],"hide":["net","longline","trap"]},
 rules=[R("bs-speargun","hide",{"card":"spear","gear":"speargun"},"Spear guns are not allowed in The Bahamas",BS,"Ministry of Tourism fishing FAQ"),
  R("bs-scuba","hide",{"card":"spear","scuba":True},"Scuba or air compressor may not be used for fishing",BS,"Ministry of Tourism fishing FAQ"),
  R("bs-sling","info",{"card":"spear"},"Hawaiian sling only, with permission on the sport fishing permit (visitors). No spearing within 1 mile of New Providence or 200 yd of any Out Island",BS,"Ministry of Tourism fishing FAQ"),
  R("bs-rods","validate",{"type":"boat","lines":{"gt":6}},"Max 6 rods in use",BS,"Ministry of Tourism fishing FAQ"),
  R("bs-flats","info",{"species":["Albula vulpes","Trachinotus falcatus","Megalops atlanticus","Centropomus","Rachycentron canadum"],"spot":"flats"},"Flats species: hook and line only; catch and release unless one fish kept for food",BSF,"Flats Fishing Regulations 2017 (S.I. 2/2017)"),
  R("bs-bag","info",{"type":"boat"},"Foreign vessel: 18 pelagics; 20 demersal or 60 lb; 10 lobster in season; 6 conch",BS,"Ministry of Tourism fishing FAQ")],noRulesBanner=False))

for p in packs:
    with open(os.path.join(OUT,p["id"]+".json"),"w",encoding="utf-8") as f:
        json.dump(p,f,ensure_ascii=False,indent=1)
print(len(packs))

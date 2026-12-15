import json, os, sys
OUT = sys.argv[1]
CK = "2026-12-15"
def R(i, a, when, en, el, url, ref, v, **kw):
    r = {"id": i, "action": a, "when": when, "msg": {"el": el, "en": en},
         "source": {"url": url, "ref": ref}, "verified": v, "checked": CK,
         "checkedBy": "verify-north-europe", "expires": kw.pop("expires", None),
         "reviewBy": kw.pop("reviewBy", "2027-12-15")}
    r.update(kw); return r
def C(card, *tech): return {"card": card, "tech": list(tech)}
def pack(pid, ext, match, langs, types, cards, presets, labels, bait, rigs, lures, gear, rules, nrb=False):
    p = {"id": pid, "extends": ext, "version": 1, "checked": CK, "match": match, "langs": langs,
         "types": types, "cards": cards, "presets": presets, "labels": labels, "bait": bait,
         "rigs": rigs, "lures": lures, "gear": gear, "rules": rules, "noRulesBanner": nrb}
    json.dump(p, open(os.path.join(OUT, pid + ".json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
def sub(pid, ext, match, rules, **kw):
    p = {"id": pid, "extends": ext, "version": 1, "checked": CK, "match": match}
    p.update(kw); p["rules"] = rules
    json.dump(p, open(os.path.join(OUT, pid + ".json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)

FLY = ["t.fly_dry", "t.fly_nymph", "t.fly_wet", "t.fly_streamer"]
SPEAR = C("spear", "Περιπλάνηση", "Αναμονή", "Τρύπες και φωλιές", "Στην επιφάνεια", "Στον κυματισμό", "Βαθιά κατάδυση")
FRESH = ["lake", "river"]
LIVEMSG = ("Live fish as bait is prohibited here", "Το ζωντανό ψάρι ως δόλωμα απαγορεύεται εδώ")

# ---------- EU-BALTIC (geo layer) ----------
BALT_URL = "https://lawplayer.com/eu/act/32026R2707"
sub("EU-BALTIC", [], {"geo": "ices-sd-22-32"}, [
 R("baltic-cod", "forceRelease", {"geo": "ices-sd-22-32", "species": ["Gadus morhua"]},
   "Baltic SD 22-32: recreational cod fishing prohibited; release (by-catch may be kept in SD 27-32)",
   "Βαλτική SD 22-32: απαγορεύεται ο μπακαλιάρος· απελευθέρωση", BALT_URL,
   "Council Reg. (EU) 2026/2707 Art. 9 (2027; secondary mirror) / Council doc 14179/25 Art. 10 (2026 draft)", False,
   reviewBy="2027-01-31"),
 R("baltic-salmon", "warn", {"geo": "ices-sd-22-31", "species": ["Salmo salar"]},
   "Baltic SD 22-31: recreational salmon fishing prohibited except listed derogations (e.g. 1 adipose-clipped salmon/day where allowed, north of 59°30'N 1 May-31 Aug)",
   "Βαλτική SD 22-31: απαγορεύεται ο σολομός εκτός εξαιρέσεων", BALT_URL,
   "Council Reg. (EU) 2026/2707 Art. 10 (2027; secondary mirror) / Council doc 14179/25 Art. 11 (2026 draft)", False,
   reviewBy="2027-01-31")])

# ---------- GB ----------
BASS = "https://www.gov.uk/government/publications/bass-industry-guidance-2026/bass-fishing-guidance-2025"
gb_labels = {"el": {}, "en": {"Τσαπαρί": "Feathers / sabiki", "Απίκο": "Pole / whip", "Βυθού με δόλωμα": "Legering",
   "Hair rig": "Carp (boilies, hair rig)", "b-bloodworm": "Ragworm", "Jigging": "Pirking / wreck jigging",
   "Light / ultralight": "LRF", "Surf casting": "Beachcasting", "Feeder / κυπρίνος": "Feeder (quiver tip)",
   "Drifting": "Drift fishing", "sabiki": "Feathers / hokkai", "jig": "Pirk", "spoon": "Spoon (Toby)"}, "local": {}}
pack("GB", [], {"country": "GB", "sub": None}, ["el", "en"],
 {"order": ["shore", "lake", "river", "boat", "spear"], "hide": ["ice"]},
 {"shore": [C("surf", "Surf casting", "Βυθού", "t.uptide"), C("cast", "Spinning", "Light / ultralight", "Popping / stickbait", "t.softjig", "Fly fishing"), C("apiko", "Τσαπαρί", "Με πλωτήρα")],
  "boat": [C("vert", "Βυθού", "t.uptide", "Drifting", "Jigging", "Τσαπαρί", "t.softjig"), C("cast", "Spinning", "t.softjig", "Popping / stickbait", "Fly fishing"), C("troll", "Συρτή αφρού")],
  "lake": [C("coarse", "Απίκο", "Waggler", "Με πλωτήρα", "Feeder / κυπρίνος", "Method feeder", "Βυθού με δόλωμα"), C("bottom", "Hair rig", "Feeder / κυπρίνος", "Method feeder", "Βυθού με δόλωμα"), C("pred", "Spinning", "t.softjig", "Drop shot", "t.deadbait"), C("fly", "Fly fishing", "t.fly_wet", "t.fly_nymph", "t.fly_dry", "t.fly_streamer"), C("float", "Ψωμί στην επιφάνεια (κυπρίνος)", "Με πλωτήρα", "Waggler")],
  "river": [C("coarse", "t.trot", "Waggler", "Feeder / κυπρίνος", "Βυθού με δόλωμα", "Απίκο"), C("fly", *FLY, "t.fly_spey"), C("pred", "Spinning", "t.softjig", "Drop shot", "t.deadbait")],
  "spear": [SPEAR]},
 [{"id": "gb-flying-collar", "label": {"en": "Flying collar", "el": "Flying collar (boom)"}, "set": {"tech": "Drifting", "rig": "r-boom", "lure": "soft"}},
  {"id": "gb-feathers", "label": {"en": "Mackerel feathers", "el": "Φτερά σκουμπριού (τσαπαρί)"}, "set": {"tech": "Τσαπαρί", "lure": "sabiki"}}],
 gb_labels,
 {"B": ["b-lug", "b-bloodworm", "b-crab", "b-mackerel", "b-mackstrip", "b-squid", "b-sandeel", "b-razor", "b-mussel", "b-prawn"],
  "V": ["b-sandeel", "b-mackerel", "b-prawn", "b-crab"],
  "L": ["b-maggot", "b-caster", "b-worm", "b-bread", "b-corn", "b-pellet", "b-boilie", "b-hemp", "b-meat", "b-sardine"]},
 {"B": ["multi", "bcast", "r-pulley", "r-gang", "single", "float", "feeder", "r-leadclip", "r-zig", "r-snap", "apiko", "r-boom"], "V": ["sinker", "free", "float"]},
 ["soft", "jig", "sabiki", "minnow", "pencil", "spoon", "spin", "jerk", "fly", "head"],
 {"show": ["rod", "handline"]},
 [R("gb-bass-cr", "forceRelease", {"species": ["Dicentrarchus labrax"], "date": {"from": "02-01", "to": "03-31", "recurring": True}},
    "Sea bass: catch and release only 1 Feb-31 Mar (rod and line)", "Λαβράκι: μόνο απελευθέρωση 1/2-31/3", BASS,
    "MMO Bass fishing guidance 2026 §6.1 (updated 27 Feb 2026)", True, expires="2026-12-31", reviewBy="2027-02-28"),
  R("gb-bass-bag", "limit", {"species": ["Dicentrarchus labrax"]}, "Sea bass: max 3 per day; minimum 42 cm",
    "Λαβράκι: έως 3/ημέρα· ελάχιστο 42 cm", BASS, "MMO Bass fishing guidance 2026 §6.1, §6.3", True,
    bag=3, size={"min": 42}, expires="2026-12-31", reviewBy="2027-02-28"),
  R("gb-spear-sea", "info", {"type": "spear"}, "Spearfishing at sea: no national licence found; species size/bag rules still apply",
    "Ψαροντούφεκο: δεν βρέθηκε εθνικός κανόνας· ισχύουν όρια μεγέθους", BASS, "no official spearfishing text found", False),
  R("gb-passive", "warn", {"gear": ["net", "longline", "trap"]}, "Nets, long-lines and pots may be restricted (local byelaws)",
    "Δίχτυα/παραγάδια/παγίδες ίσως απαγορεύονται", "https://www.gov.uk/government/collections/local-fishing-byelaws", "local byelaws, not checked", False)])

ENG_T = "https://www.gov.uk/freshwater-rod-fishing-rules/tackle-you-can-use"
ENG_C = "https://www.gov.uk/freshwater-rod-fishing-rules/when-and-where-you-can-fish"
ENG_L = "https://www.gov.uk/freshwater-rod-fishing-rules/fish-size-and-catch-limits"
LIC = "https://www.gov.uk/fishing-licences/when-you-need-licence"
EA_S = "https://consult.environment-agency.gov.uk/fisheries/proposed-national-salmon-byelaws"
close = R("ew-coarse-close", "warn", {"type": "river", "species": ["coarse", "Anguilla anguilla"], "date": {"from": "03-15", "to": "06-15", "recurring": True}},
    "River close season for coarse fish and eels: 15 Mar-15 Jun (some canals/eel areas differ)",
    "Κλειστή περίοδος ποταμών για coarse και χέλι: 15/3-15/6", ENG_C, "EA/NRW national byelaws via gov.uk (England & Wales)", True)
lic = R("ew-licence", "info", {"type": ["lake", "river"]}, "Rod licence needed for salmon, trout, freshwater fish, smelt, eel (age 13+; 13-16 free)",
    "Απαιτείται άδεια καλαμιού (13+ ετών)", LIC, "gov.uk rod licence guide", True)
sub("GB-ENG", ["GB"], {"country": "GB", "sub": "ENG"}, [close, lic,
 R("eng-salmon-spring", "forceRelease", {"species": ["Salmo salar"], "date": {"from": "01-01", "to": "06-15", "recurring": True}},
   "Salmon before 16 June: mandatory release; artificial fly or lure only", "Σολομός πριν τις 16/6: υποχρεωτική απελευθέρωση· μόνο μύγα/τεχνητό",
   EA_S, "EA National Salmon & Sea Trout Protection Byelaws (confirmed Dec 2018, in force 1 Jan 2019)", True, reviewBy="2027-06-01"),
 R("eng-salmon-spring-bait", "hide", {"species": ["Salmo salar"], "tab": "bait", "date": {"from": "01-01", "to": "06-15", "recurring": True}},
   "Salmon before 16 June: artificial fly or lure only", "Σολομός πριν τις 16/6: μόνο τεχνητά", ENG_T, "gov.uk tackle rules", True),
 R("eng-live-samewater", "warn", {"type": ["lake", "river"], "live": True}, "Fish used as bait only on the same water where caught",
   "Ψάρι-δόλωμα μόνο στο ίδιο νερό που πιάστηκε", ENG_T, "EA byelaws via gov.uk tackle rules", True),
 R("eng-crayfish-bait", "hide", {"bait": "b-crayfish"}, "Crayfish may not be used as bait", "Η καραβίδα απαγορεύεται ως δόλωμα", ENG_T, "EA byelaws via gov.uk tackle rules", True),
 R("eng-eel-release", "forceRelease", {"type": ["lake", "river"], "species": ["Anguilla anguilla"]}, "Eels must be released alive (conger excepted)",
   "Τα χέλια απελευθερώνονται ζωντανά", ENG_L, "gov.uk fish size and catch limits", True),
 R("eng-river-limits", "limit", {"type": "river", "species": ["Esox lucius", "Thymallus thymallus"]},
   "Rivers: 1 pike/day up to 65 cm; 2 grayling/day 30-38 cm; 15 small fish up to 20 cm", "Ποτάμια: 1 λούτσος ≤65 cm· 2 θύμαλλοι 30-38 cm",
   ENG_L, "gov.uk fish size and catch limits", True)])
NRW = "https://naturalresources.wales/guidance-and-advice/business-sectors/fisheries/angling-byelaws/minimum-fish-size-and-catch-limits/?lang=en"
NRWB = "https://www.naturalresourceswales.gov.uk/guidance-and-advice/business-sectors/fisheries/angling-byelaws/using-lures-and-baits/?lang=en"
sub("GB-WLS", ["GB"], {"country": "GB", "sub": "WLS"}, [close, lic,
 R("wls-salmon-release", "forceRelease", {"species": ["Salmo salar"]}, "Wales: all salmon must be returned (all rivers, all year)",
   "Ουαλία: όλοι οι σολομοί επιστρέφονται", NRW, "All Wales rod & line byelaws (NRW)", True),
 R("wls-seatrout-60", "forceRelease", {"species": ["Salmo trutta"], "size": {"min": 60}}, "Wales: sea trout over 60 cm must be released",
   "Ουαλία: θαλάσσια πέστροφα >60 cm επιστρέφεται", NRW, "All Wales rod & line byelaws (NRW)", True),
 R("wls-salmon-worm", "hide", {"species": ["Salmo salar"], "bait": "b-worm"}, "Wales: worm fishing for salmon prohibited; barbless hooks",
   "Ουαλία: σκουλήκι για σολομό απαγορεύεται", NRWB, "NRW lures and baits byelaws", True)])
sub("GB-SCT", ["GB"], {"country": "GB", "sub": "SCT"}, [
 R("sct-no-licence", "info", {"type": ["lake", "river"]}, "Scotland: no rod licence; you need the fishing-rights owner's permission",
   "Σκωτία: χωρίς άδεια καλαμιού· χρειάζεται άδεια ιδιοκτήτη", "https://www.gov.scot/policies/salmon-and-recreational-fisheries/recreational-fishing/", "gov.scot recreational fishing", True),
 R("sct-salmon-grade", "warn", {"species": ["Salmo salar"]}, "Rivers graded 'poor' (below conservation limit): mandatory catch and release; no salmon rod fishing on Sundays",
   "Ποτάμια 'poor': υποχρεωτική απελευθέρωση σολομού· όχι Κυριακή", "https://www.gov.scot/policies/salmon-and-recreational-fisheries/conservation/",
   "Conservation of Salmon (Scotland) Regulations as amended 2025; annual gradings", True, reviewBy="2027-03-01")])
sub("GB-NIR", ["GB"], {"country": "GB", "sub": "NIR"}, [
 R("nir-licence", "info", {"type": ["lake", "river"]}, "Rod licence (DAERA or Loughs Agency) needed in fresh water; sea angling exempt except salmon/sea trout",
   "Άδεια καλαμιού (DAERA / Loughs Agency) σε γλυκά νερά", "https://www.nidirect.gov.uk/articles/angling-rod-licences-explained", "nidirect rod licences", True)])

# ---------- IE ----------
IFI = "https://www.fisheriesireland.ie/news/media-releases/angling-regulations-reminder-ahead-of-summer-season"
pack("IE", [], {"country": "IE", "sub": None}, ["el", "en"],
 {"order": ["shore", "lake", "river", "boat", "spear"], "hide": ["ice"]},
 {"shore": [C("surf", "Surf casting", "Βυθού"), C("cast", "Spinning", "Popping / stickbait", "t.softjig", "Light / ultralight", "Fly fishing"), C("apiko", "Τσαπαρί", "Με πλωτήρα")],
  "boat": [C("vert", "Drifting", "Βυθού", "t.uptide", "Jigging", "Τσαπαρί", "t.softjig"), C("cast", "Spinning", "t.softjig")],
  "lake": [C("fly", "t.fly_wet", "t.fly_dry", "Fly fishing", "t.fly_nymph", "t.fly_streamer"), C("pred", "Spinning", "t.softjig", "t.deadbait", "Drop shot"), C("coarse", "Feeder / κυπρίνος", "Method feeder", "Waggler", "Απίκο", "Με πλωτήρα", "Βυθού με δόλωμα")],
  "river": [C("fly", *FLY, "t.fly_spey"), C("cast", "Spinning"), C("coarse", "t.trot", "Feeder / κυπρίνος")],
  "spear": [SPEAR]},
 [{"id": "ie-dapping", "label": {"en": "Dapping (live mayfly)", "el": "Dapping (ζωντανό έντομο)"}, "set": {"tech": "t.fly_dry", "bait": "b-insect"}},
  {"id": "ie-rubby", "label": {"en": "Shark drift with rubby dubby", "el": "Καρχαρίας με μαλάγρα"}, "set": {"tech": "Drifting", "bait": "b-mackerel", "chum": True}}],
 {"el": {}, "en": gb_labels["en"], "local": {}},
 {"B": ["b-lug", "b-bloodworm", "b-crab", "b-mackerel", "b-mackstrip", "b-sandeel", "b-squid", "b-razor", "b-mussel"], "V": ["b-sandeel", "b-mackerel"],
  "L": ["b-maggot", "b-worm", "b-corn", "b-bread", "b-sardine", "b-caster", "b-pellet"]},
 {"B": ["multi", "bcast", "r-pulley", "single", "float", "feeder", "r-snap", "r-boom"], "V": ["sinker", "free"]},
 ["soft", "jig", "sabiki", "minnow", "pencil", "spoon", "spin", "fly", "head"], {"show": ["rod", "handline"]},
 [R("ie-live-fresh", "hide", {"type": FRESH, "live": True}, *LIVEMSG, IFI,
    "Prohibition on the Use of Live Fish as Bait in Fresh Water Bye-law No. 592, 1977 (listed in S.I. 587/2008); IFI release 27/06/2022", True),
  R("ie-pike", "limit", {"species": ["Esox lucius"]}, "Pike: 1 per day; pike over 50 cm may not be killed", "Λούτσος: 1/ημέρα· >50 cm δεν θανατώνεται",
    IFI, "Conservation of Pike Bye-law No. 809, 2006 (under review 2025)", True, bag=1, size={"maxKill": 50}),
  R("ie-coarse", "limit", {"type": FRESH, "species": ["coarse"]}, "Coarse fish: 4 per day; none over 25 cm may be killed; max 2 rods",
    "Coarse: 4/ημέρα· >25 cm δεν θανατώνεται· έως 2 καλάμια", IFI, "Bye-law No. 806, 2006 (under review 2025)", True, bag=4, size={"maxKill": 25}, lines={"max": 2}),
  R("ie-bass-closed", "warn", {"species": ["Dicentrarchus labrax"], "date": {"from": "05-15", "to": "06-15", "recurring": True}},
    "Bass: closed to rod fishing 15 May-15 Jun", "Λαβράκι: κλειστό 15/5-15/6", "https://www.irishstatutebook.ie/eli/2007/si/368", "S.I. 368/2007 (Bye-law 826) Art. 5", True),
  R("ie-bass-bag", "limit", {"species": ["Dicentrarchus labrax"]}, "Bass: max 2 per 24 hours", "Λαβράκι: έως 2 ανά 24ωρο",
    "https://www.irishstatutebook.ie/eli/2007/si/368", "S.I. 368/2007 (Bye-law 826) Art. 4", True, bag=2),
  R("ie-bass-min", "warn", {"species": ["Dicentrarchus labrax"]}, "Bass: minimum size 40 cm (not re-checked)", "Λαβράκι: ελάχιστο 40 cm",
    "https://www.irishstatutebook.ie/2006/en/si/0230.html", "S.I. 230/2006 (page failed to load 15/12/2026)", False, size={"min": 40})])

# ---------- NO ----------
FD = "https://www.fiskeridir.no/fritidsfiske/freda-og-delvis-freda-artar"
KV = "https://www.fiskeridir.no/fritidsfiske/kveite-for-fritidsfiskarar"
ANAD = "https://www.statsforvalteren.no/contentassets/3c41e79e65bf476f848a939282444765/for-2026-05-18-859-forskrift-om-utoving-av-fiske-etter-anadrome-laksefisk.pdf"
ICE = {"months": [12, 1, 2, 3, 4], "firstInSeason": False}
pack("NO", [], {"country": "NO", "sub": None}, ["el", "en", "no"],
 {"order": ["boat", "shore", "river", "lake", "ice", "spear"], "hide": [], "seasonal": {"ice": ICE}},
 {"boat": [C("vert", "Jigging", "t.softjig", "Βυθού", "Τσαπαρί", "Drifting", "Καθετή βαθιά"), C("cast", "Spinning", "Light / ultralight"), C("troll", "Συρτή αφρού")],
  "shore": [C("cast", "Spinning", "Fly fishing", "Light / ultralight", "t.softjig"), C("surf", "Βυθού"), C("apiko", "Με πλωτήρα", "Τσαπαρί")],
  "river": [C("fly", "t.fly_spey", "t.fly_wet", "t.fly_streamer", "t.fly_dry", "t.fly_nymph"), C("cast", "Spinning"), C("bottom", "Βυθού με δόλωμα")],
  "lake": [C("cast", "Spinning"), C("fly", "Fly fishing", *FLY), C("float", "Με πλωτήρα"), C("troll", "Τρόλινγκ", "Συρτή με downrigger")],
  "ice": [C("ice", "Jigging", "t.ice_bait", "t.tipup")], "spear": [SPEAR]},
 [], {"el": {}, "en": {"b-bloodworm": "Ragworm", "Jigging": "Pirk / jigging", "Τσαπαρί": "Mackerel feathers (sabiki)"},
  "local": {"Jigging": "pilk / pilkfiske", "t.softjig": "gummifisk / jigg", "Βυθού": "bunnfiske (agn)", "Τσαπαρί": "makrellslo", "Drifting": "drivfiske",
   "Με πλωτήρα": "dupp / mark og dupp", "Καθετή βαθιά": "dypvannsfiske", "spoon": "sluk", "minnow": "wobbler", "jig": "pilk",
   "b-herring": "sild", "b-bloodworm": "fjæremark", "b-worm": "mark", "t.ice_bait": "isfiske (blink og mark)", "t.fly_spey": "fluefiske etter laks (tohånd)"}},
 {"B": ["b-herring", "b-mackerel", "b-mackstrip", "b-squid", "b-prawn", "b-mussel", "b-bloodworm"], "V": ["b-herring", "b-mackerel"], "L": ["b-worm", "b-maggot", "b-corn", "b-dough"]},
 {"B": ["multi", "single", "sinker", "float"]}, ["jig", "soft", "spoon", "sabiki", "spin", "minnow", "fly", "bal", "mormy"],
 {"show": ["rod", "handline", "longline", "net", "trap"]},
 [R("no-tourist-gear", "hide", {"resident": False, "gear": ["net", "longline", "trap"]}, "Foreign tourists may only use hand-held tackle",
    "Ξένοι τουρίστες: μόνο εργαλεία χειρός", "https://fiskeridir.no/English/Fishing-in-Norway/Minimum-sizes", "Fiskeridirektoratet (tourist rules)", True),
  R("no-export", "info", {"resident": False}, "Export quota 18 kg fish, max twice a year, only via a registered tourist fishing business",
    "Εξαγωγή 18 kg, 2 φορές/έτος, μόνο από εγγεγραμμένη επιχείρηση", "https://www.regjeringen.no/no/tema/mat-fiske-og-landbruk/fiskeri-og-havbruk/1/fiskeri/turistfiske/id2601773/",
    "Regjeringen turistfiske (page 2022)", True, reviewBy="2027-06-01"),
  R("no-halibut-south", "forceRelease", {"species": ["Hippoglossus hippoglossus"], "geo": "lat<62"}, "Halibut: fishing banned all year south of Stad (62°N)",
    "Ιππόγλωσσα: απαγόρευση όλο το χρόνο νότια του Stad", KV, "Høstingsforskrifta 2021-12-23-3910", True),
  R("no-halibut-north", "forceRelease", {"species": ["Hippoglossus hippoglossus"], "geo": "lat>=62", "date": {"from": "12-20", "to": "04-20", "recurring": True}},
    "Halibut north of Stad: closed 20 Dec-20 Apr", "Ιππόγλωσσα βόρεια: κλειστή 20/12-20/4", KV, "Høstingsforskrifta 2021-12-23-3910", True),
  R("no-halibut-size", "limit", {"species": ["Hippoglossus hippoglossus"]}, "Halibut: min 84 cm; release over 2 m (1.6 m headless)",
    "Ιππόγλωσσα: 84 cm - 2 m", KV, "Høstingsforskrifta 2021-12-23-3910", True, size={"min": 84, "max": 200}),
  R("no-line-hooks", "validate", {"gear": "longline", "hooks": {"gt": 100}}, "Line: max 100 hooks per person; nets max 210 m total",
    "Παραγάδι: έως 100 αγκίστρια/άτομο", KV, "Høstingsforskrifta 2021-12-23-3910", True),
  R("no-protected", "forceRelease", {"species": ["Squalus acanthias", "Lamna nasus", "Cetorhinus maximus", "Carcharhinus falciformis", "Molva dypterygia", "Anguilla anguilla"]},
    "Fully protected species: release", "Πλήρως προστατευόμενο είδος: απελευθέρωση", FD, "Fiskeridirektoratet: freda artar (2026)", True),
  R("no-oslofjord-cod", "forceRelease", {"species": ["Gadus morhua"], "geo": "no-oslofjord"}, "Oslofjord (Telemark to Swedish border, inside baseline): cod fishing banned all year",
    "Όσλοφιορδ: μπακαλιάρος απαγορεύεται όλο το χρόνο", FD, "Fiskeridirektoratet: freda artar (2026)", True),
  R("no-spawn-areas", "warn", {"geo": "no-skagerrak-cod-spawning", "date": {"from": "01-01", "to": "04-30", "recurring": True}},
    "Cod spawning areas (Skagerrak coast): all fishing banned 1 Jan-30 Apr (spearfishing allowed)", "Περιοχές ωοτοκίας: κάθε αλιεία απαγορεύεται 1/1-30/4",
    FD, "Fiskeridirektoratet: freda artar (2026)", True),
  R("no-redfish-north", "warn", {"species": ["Sebastes norvegicus"], "geo": "lat>=62"}, "Redfish (uer) north of Stad: banned all year, except jig/hand-line (jukse) 1 Jun-31 Aug",
    "Κοκκινόψαρο βόρεια του Stad: απαγόρευση εκτός jukse 1/6-31/8", FD, "Fiskeridirektoratet: freda artar (2026)", True),
  R("no-oslofjord-salmon", "forceRelease", {"species": ["Salmo salar", "Salmo trutta"], "geo": "no-oslofjord-zero-zones"},
    "Oslofjord zero-fishing zones: salmon and sea trout rod fishing banned all year (from 2026)", "Όσλοφιορδ: απαγόρευση σολομού/θαλ. πέστροφας",
    "https://www.miljodirektoratet.no/aktuelt/fagmeldinger/2026/januar-2026/forbud-mot-fiske-etter-laks-og-sjoorret-i-oslofjorden/", "Forskrift om fiske etter anadrome laksefisk i sjøen (2026 change)", True),
  R("no-anad-gear", "hide", {"card": "spear", "species": ["Salmo salar", "Salmo trutta", "Salvelinus alpinus"]}, "Salmon, sea trout, sea char: rod and hand line only",
    "Σολομοειδή: μόνο καλάμι και πετονιά", ANAD, "FOR-2026-05-18-859 § 4", True),
  R("no-anad-bait", "warn", {"type": "river", "species": ["Salmo salar", "Salmo trutta", "Salvelinus alpinus"], "tab": "bait", "notBait": ["b-worm"]},
    "Salmonids in rivers: only worm, spoon, spinner, wobbler or fly allowed", "Σολομοειδή σε ποτάμι: μόνο σκουλήκι ή τεχνητά", ANAD, "FOR-2026-05-18-859 § 5", True),
  R("no-live-fresh", "hide", {"type": ["lake", "river", "ice"], "live": True}, *LIVEMSG,
    "https://www.statsforvalteren.no/contentassets/73222a9967e64228be74848e67c1d375/stop-spredning-av-fremmed-arter-2025.pdf", "Statsforvalteren Agder 2025 ('forbudt og straffbart'); statute § not identified", True),
  R("no-fiskeravgift", "info", {"type": "river", "species": ["Salmo salar", "Salmo trutta", "Salvelinus alpinus"]}, "Anadromous salmonids in rivers: state fishing fee (18+) and local permit",
    "Σολομοειδή σε ποτάμι: κρατικό τέλος + τοπική άδεια", "https://www.miljodirektoratet.no/ansvarsomrader/arter-naturtyper/fiske/nar-kan-jeg-fiske-laks-sjoorret-og-sjoroye/betale-fiskeravgift/", "not re-read 15/12/2026", False)])

# ---------- SE ----------
VG = "https://www.lansstyrelsen.se/download/18.531e1a571a0865dff191113a/1789111606066/Fiskeregler%20i%20havet%20Lst%20VG%202026.pdf"
HAL = "https://www.lansstyrelsen.se/halland/djur/fiske/fiskeregler-i-havet-i-halland.html"
F37 = "https://www.havochvatten.se/download/18.4cae583b19e984866166e392/1781258119883/HVMFS-FIFS-2004-37-keu-260612.pdf"
F36 = "https://www.havochvatten.se/download/18.4cae583b19e9848661670440/1784123969462/HVMFS-FIFS%202004-36%20keu%20260701.pdf"
pack("SE", ["EU-BALTIC"], {"country": "SE", "sub": None}, ["el", "en", "sv"],
 {"order": ["lake", "ice", "boat", "shore", "river", "spear"], "hide": [], "seasonal": {"ice": {"months": [12, 1, 2, 3, 4], "firstInSeason": True}}},
 {"lake": [C("pred", "Spinning", "t.softjig", "Drop shot", "Texas / Carolina / Ned", "t.deadbait", "Fly fishing"), C("troll", "Τρόλινγκ", "Συρτή με downrigger"), C("float", "Με πλωτήρα"), C("fly", "Fly fishing", *FLY)],
  "ice": [C("ice", "Jigging", "t.ice_bait", "t.tipup")],
  "boat": [C("vert", "Τσαπαρί", "Jigging", "Βυθού", "t.softjig"), C("cast", "Spinning", "t.softjig"), C("troll", "Συρτή αφρού")],
  "shore": [C("cast", "Spinning", "Fly fishing", "Light / ultralight"), C("apiko", "Τσαπαρί", "Με πλωτήρα"), C("surf", "Βυθού")],
  "river": [C("fly", *FLY, "t.fly_spey"), C("cast", "Spinning")], "spear": [SPEAR]},
 [{"id": "se-kustfiske", "label": {"en": "Coastal sea trout (spoon)", "el": "Θαλ. πέστροφα από ακτή"}, "set": {"tech": "Spinning", "lure": "spoon"}}],
 {"el": {}, "en": {"b-bloodworm": "Ragworm", "Τσαπαρί": "Herring / mackerel feathers"},
  "local": {"Spinning": "spinnfiske", "Με πλωτήρα": "mete", "Jigging": "pilk (hav) / pimpel (is)", "t.ice_bait": "pimpelfiske", "t.tipup": "angelfiske / ismete", "t.softjig": "jiggfiske / vertikalfiske",
   "Τσαπαρί": "sillpaternoster / makrillhäckla", "Τρόλινγκ": "trolling", "spoon": "skeddrag / kustwobbler", "minnow": "wobbler", "bal": "balanspirk", "b-worm": "mask", "b-herring": "sill / strömming"}},
 {"B": ["b-herring", "b-bloodworm", "b-mussel", "b-prawn"], "V": [], "L": ["b-worm", "b-maggot", "b-chiro", "b-sardine", "b-corn", "b-bread"]},
 {"B": ["float", "single", "multi", "r-snap"]}, ["soft", "jerk", "spoon", "spin", "crank", "minnow", "troll", "fly", "bal", "mormy", "head"],
 {"show": ["rod", "handline", "net", "trap"]},
 [R("se-live", "hide", {"live": True}, "Live fish as bait is prohibited (Animal Welfare Act); use dead baitfish", "Ζωντανό ψάρι ως δόλωμα απαγορεύεται· μόνο νεκρό",
    VG, "Länsstyrelsen VG 'Fiskeregler i havet' Sept 2026 (Djurskyddslagen 2018:1192)", True),
  R("se-handgear", "validate", {"type": ["shore", "boat"], "hooks": {"gt": 10}}, "Hand gear: line with max 10 hooks", "Εργαλείο χειρός: έως 10 αγκίστρια",
    HAL, "Länsstyrelsen Halland / VG 2026", True),
  R("se-tourist-gear", "hide", {"resident": False, "gear": ["net", "longline", "trap"]}, "Foreign non-residents may only fish with hand gear at sea",
    "Μη μόνιμοι κάτοικοι: μόνο εργαλεία χειρός", HAL, "Länsstyrelsen Halland", True),
  R("se-west-salmonid", "warn", {"geo": "se-west-coast", "species": ["Salmo salar", "Salmo trutta"], "date": {"from": "10-01", "to": "03-31", "recurring": True}},
    "West coast: salmon and sea trout closed 1 Oct-31 Mar in coastal waters", "Δυτ. ακτή: σολομός/πέστροφα κλειστά 1/10-31/3", VG, "FIFS 2004:36 via Länsstyrelsen VG 2026", True),
  R("se-west-salmonid-limit", "limit", {"geo": "se-west-coast", "species": ["Salmo salar", "Salmo trutta"]}, "West coast: min 45 cm; max 2 salmon/sea trout per angler per day",
    "Δυτ. ακτή: ελάχ. 45 cm· έως 2/ημέρα", F36, "FIFS 2004:36 3 kap. 18 §", True, bag=2, size={"min": 45}),
  R("se-west-cod", "warn", {"geo": "se-west-coast", "species": ["Gadus morhua", "Pollachius pollachius", "Melanogrammus aeglefinus"], "date": {"from": "01-01", "to": "03-31", "recurring": True}},
    "West coast inside trawl limit: cod, pollack, haddock closed 1 Jan-31 Mar; cod min 30 cm", "Δυτ. ακτή: μπακαλιάρος κλειστός 1/1-31/3", VG, "Länsstyrelsen VG 2026", True),
  R("se-eel", "forceRelease", {"species": ["Anguilla anguilla"]}, "Eel is protected: release immediately", "Χέλι προστατευόμενο: απελευθέρωση",
    F37, "FIFS 2004:37 1 kap. 8 §; FIFS 2004:36 3 kap. 1 §", True),
  R("se-vg-spear", "hide", {"geo": "se-vastra-gotaland", "type": "spear"}, "Västra Götaland sea: harpoon guns and fish spears prohibited",
    "Västra Götaland: απαγορεύεται το ψαροντούφεκο", VG, "Länsstyrelsen VG 2026 'Förbjudna fiskeredskap'", True),
  R("se-spear-other", "warn", {"type": "spear"}, "Spearfishing rules vary by county; check Länsstyrelsen", "Ψαροντούφεκο: έλεγξε κανόνες νομού", F36, "national rule not located", False),
  R("se-vanern", "forceRelease", {"geo": "se-vanern", "species": ["Salmo salar", "Salmo trutta"], "fishState": {"adipose": True}},
    "Vänern: salmon/trout with intact adipose fin must be released; max 3 per day", "Vänern: άκοπο λιπώδες πτερύγιο → απελευθέρωση", F37, "FIFS 2004:37 2 kap. 17 §, 23 §", True)])

# ---------- FI ----------
ERA = "https://eraluvat.fi/en/fishing/fisheries-management/minimum-catch-sizes-and-protection-periods.html"
FAO_FI = "https://faolex.fao.org/docs/pdf/fin169562.pdf"
pack("FI", ["EU-BALTIC"], {"country": "FI", "sub": None}, ["el", "en", "fi"],
 {"order": ["lake", "ice", "boat", "river", "shore"], "hide": ["spear"], "seasonal": {"ice": {"months": [12, 1, 2, 3, 4], "firstInSeason": True}}},
 {"lake": [C("troll", "Τρόλινγκ", "Συρτή με downrigger"), C("cast", "Spinning", "t.softjig", "Drop shot"), C("float", "Με πλωτήρα"), C("fly", "Fly fishing", *FLY)],
  "ice": [C("ice", "t.ice_bait", "Jigging", "t.tipup")],
  "boat": [C("cast", "Spinning", "t.softjig"), C("troll", "Συρτή αφρού", "Συρτή με downrigger"), C("vert", "t.softjig", "Τσαπαρί")],
  "river": [C("fly", *FLY, "t.fly_spey"), C("cast", "Spinning")],
  "shore": [C("cast", "Spinning", "Fly fishing"), C("apiko", "Με πλωτήρα", "Τσαπαρί")]},
 [], {"el": {}, "en": {"Τσαπαρί": "Herring rig (silakkalitka)"},
  "local": {"t.ice_bait": "pilkkiminen (mormuska)", "Jigging": "jigaus / pilkki jäällä", "t.tipup": "syöttikoukku / pilkkionki", "Τρόλινγκ": "vetouistelu",
   "Spinning": "heittokalastus / virvelöinti", "Με πλωτήρα": "onginta", "Τσαπαρί": "silakkalitka", "minnow": "vaappu", "spoon": "lusikka", "spin": "lippa", "bal": "tasapainopilkki", "mormy": "mormuska", "b-worm": "mato", "b-maggot": "toukka", "b-chiro": "surviaissääsken toukka"}},
 {"B": ["b-worm", "b-herring"], "V": [], "L": ["b-worm", "b-maggot", "b-chiro", "b-sardine", "b-bread", "b-corn"]},
 {"B": ["float", "single"]}, ["minnow", "spoon", "spin", "soft", "troll", "bal", "mormy", "fly", "head"], {"show": ["rod", "handline"]},
 [R("fi-spear", "hide", {"type": "spear"}, "Harpoons, fish spears and similar pointed gear are prohibited", "Απαγορεύονται καμάκι και ψαροντούφεκο",
    FAO_FI, "Fishing Act 379/2015 § 46(1)(6)", True),
  R("fi-free-right", "info", {"tech": ["Με πλωτήρα", "t.ice_bait", "Jigging", "Τσαπαρί"]}, "Angling, ice fishing and herring jigging (one rod) are free public rights",
    "Πλωτήρας, πάγος και ρέγγα: ελεύθερο δικαίωμα", FAO_FI, "Fishing Act 379/2015 § 7(1)", True),
  R("fi-fee", "info", {"tab": "lure"}, "Lure fishing ages 18-69: fisheries management fee (exempt if 65+ by 31 Dec 2023)", "Τεχνητά 18-69 ετών: τέλος διαχείρισης",
    "https://www.eraluvat.fi/en/fishing", "Fishing Act § 7(2), § 79; eraluvat.fi", True),
  R("fi-rapids", "info", {"type": "river"}, "Rapids and flowing water: owner's permit needed; general rights do not apply in migratory-fish rapids",
    "Ορμητικά νερά: άδεια ιδιοκτήτη", FAO_FI, "Fishing Act § 7(3), § 46(1)(7)", True),
  R("fi-wild-trout", "forceRelease", {"species": ["Salmo trutta"], "fishState": {"adipose": True}, "geo": "fi-sea-or-inland-south-64"},
    "Wild trout (adipose fin intact): fully protected at sea and inland south of 64°N", "Άγρια πέστροφα (με λιπώδες): πλήρως προστατευόμενη",
    ERA, "Fishing Decree via eraluvat.fi", True),
  R("fi-trout-clipped", "limit", {"species": ["Salmo trutta"], "fishState": {"adipose": False}}, "Clipped trout: min 50 cm; protected 1 Sep-30 Nov in rivers",
    "Πέστροφα κομμένο πτερύγιο: ελάχ. 50 cm", ERA, "Fishing Decree via eraluvat.fi", True, size={"min": 50}),
  R("fi-zander", "limit", {"species": ["Sander lucioperca"]}, "Zander: min 42 cm", "Ποταμολάβρακο: ελάχ. 42 cm", ERA, "Fishing Decree via eraluvat.fi", True, size={"min": 42}),
  R("fi-salmon", "limit", {"species": ["Salmo salar"]}, "Salmon: min 60 cm (50 cm Bay of Bothnia N of 63°30'); 2 per day", "Σολομός: 60 cm· 2/ημέρα",
    ERA, "Fishing Decree via eraluvat.fi", True, bag=2, size={"min": 60}),
  R("fi-grayling", "warn", {"species": ["Thymallus thymallus"]}, "Grayling: protected in the Baltic Sea; inland S of 67°N closed 1 Apr-31 May; min 35 cm S / 30 cm N",
    "Θύμαλλος: προστασία στη Βαλτική", ERA, "Fishing Decree via eraluvat.fi", True)])

# ---------- DK ----------
DK24 = "https://cdn2.gopublic.dk/fvstfisk/Media/638618188005114033/Fredning_og_mindstemaal_i_saltvand_2024.pdf"
UV = "https://www.fiskepleje.dk/-/media/sites/fiskepleje/kyst/fiskeriregulering/uv-jagt.pdf"
pack("DK", ["EU-BALTIC"], {"country": "DK", "sub": None}, ["el", "en", "da"],
 {"order": ["shore", "boat", "lake", "river", "spear"], "hide": ["ice"]},
 {"shore": [C("cast", "Spinning", "Fly fishing", "Light / ultralight"), C("apiko", "Με πλωτήρα"), C("surf", "Βυθού", "Surf casting")],
  "boat": [C("vert", "Jigging", "Βυθού", "Τσαπαρί", "Drifting", "t.softjig"), C("cast", "Spinning", "t.softjig"), C("troll", "Συρτή αφρού")],
  "lake": [C("float", "Με πλωτήρα"), C("cast", "Spinning", "t.softjig"), C("fly", "Fly fishing", *FLY)],
  "river": [C("fly", *FLY, "t.fly_spey"), C("cast", "Spinning"), C("bottom", "Βυθού με δόλωμα")], "spear": [SPEAR]},
 [{"id": "dk-bombarda-flue", "label": {"en": "Bombarda + fly", "el": "Μπομπάρδα με μύγα"}, "set": {"tech": "Με πλωτήρα", "rig": "bomb", "lure": "fly"}},
  {"id": "dk-put-take", "label": {"en": "Put & take (trout dough)", "el": "Put & take (ζύμη πέστροφας)"}, "set": {"tech": "Με πλωτήρα", "bait": "b-dough"}}],
 {"el": {}, "en": {"b-bloodworm": "Ragworm", "Jigging": "Pirk"},
  "local": {"Spinning": "kystfiskeri / spinnefiskeri", "Jigging": "pirkfiskeri", "Βυθού": "bundfiskeri / medefiskeri", "Τσαπαρί": "sildeforfang", "Με πλωτήρα": "flådfiskeri",
   "spoon": "blink / kystwobbler", "jig": "pirk", "bomb": "bombarda / spirolino", "b-bloodworm": "børsteorm", "b-lug": "sandorm", "b-herring": "sild"}},
 {"B": ["b-bloodworm", "b-lug", "b-herring", "b-mussel", "b-prawn", "b-mackstrip"], "V": [], "L": ["b-dough", "b-worm", "b-maggot", "b-corn"]},
 {"B": ["bomb", "float", "multi", "bcast"]}, ["spoon", "soft", "jig", "sabiki", "minnow", "fly", "head"], {"show": ["rod", "handline", "net", "trap"]},
 [R("dk-licence", "info", {}, "Lystfisketegn needed age 18 to state pension age (also for spearfishing); nets/traps need fritidsfisketegn",
    "Απαιτείται lystfisketegn (18+)", "https://www.borger.dk/kultur-og-fritid/ud-i-naturen/fisketegn", "borger.dk 2026", True),
  R("dk-seatrout-colour", "forceRelease", {"species": ["Salmo trutta", "Salmo salar"], "fishState": {"coloured": True}, "date": {"from": "11-16", "to": "01-15", "recurring": True}},
    "Salmon/sea trout in spawning colours: protected 16 Nov-15 Jan (sea)", "Σολομοειδή σε χρώματα ωοτοκίας: προστασία 16/11-15/1",
    DK24, "Fiskeristyrelsen list 2024 (BEK 1473/2016); 2026 edition not found", True, reviewBy="2027-03-01"),
  R("dk-wadden-seatrout", "forceRelease", {"geo": "dk-wadden-sea", "species": ["Salmo trutta"], "date": {"from": "09-16", "to": "02-28", "recurring": True}},
    "Wadden Sea: all sea trout protected 16 Sep-end Feb", "Wadden: θαλ. πέστροφα προστατεύεται 16/9-28/2", DK24, "Fiskeristyrelsen list 2024", True, reviewBy="2027-03-01"),
  R("dk-seatrout-min", "limit", {"species": ["Salmo trutta"]}, "Sea trout: min 40 cm", "Θαλ. πέστροφα: ελάχ. 40 cm", "https://www.retsinformation.dk/eli/lta/2018/791/pdf", "BEK 791/2018 bilag 1; fresh: BEK 1198/2021 § 3", True, size={"min": 40}),
  R("dk-salmon", "limit", {"species": ["Salmo salar"]}, "Salmon: min 60 cm (sea); max 1 adipose-clipped salmon per person per day", "Σολομός: 60 cm· 1/ημέρα",
    DK24, "BEK 791/2018; Fiskeristyrelsen list 2024", True, bag=1, size={"min": 60}),
  R("dk-bass-min", "limit", {"species": ["Dicentrarchus labrax"]}, "Sea bass: min 42 cm (bag/C&R zones change yearly)", "Λαβράκι: ελάχ. 42 cm",
    "https://www.retsinformation.dk/eli/lta/2018/791/pdf", "BEK 791/2018 bilag 1", True, size={"min": 42}),
  R("dk-eel-salt", "forceRelease", {"type": ["shore", "boat", "spear"], "species": ["Anguilla anguilla"]}, "Recreational eel fishing in salt water is not allowed: release",
    "Χέλι σε αλμυρό νερό: απαγορεύεται· απελευθέρωση", "https://www.retsinformation.dk/eli/lta/2025/486/pdf", "BEK 486/2025 §§ 6-8", True),
  R("dk-spear-rules", "warn", {"type": "spear"}, "Spearfishing: salt water only, single-point spear, snorkel only (no scuba), sunrise to sunset, 300 m from others' gear",
    "Ψαροντούφεκο: μόνο θάλασσα, χωρίς αναπνευστική, ημέρα", UV, "Fiskeristyrelsen UV-jagt folder (Jan 2023)", True, reviewBy="2027-06-01"),
  R("dk-spear-scuba", "hide", {"type": "spear", "scuba": True}, "Spear with breathing apparatus prohibited", "Απαγορεύεται με αναπνευστική συσκευή", UV, "Fiskeristyrelsen UV-jagt folder", True),
  R("dk-spear-night", "hide", {"type": "spear", "time": "night"}, "Spearfishing only sunrise to sunset", "Ψαροντούφεκο μόνο ημέρα", UV, "Fiskeristyrelsen UV-jagt folder", True),
  R("dk-pike-sj", "forceRelease", {"geo": "dk-sydsjaelland-lolland-falster", "species": ["Esox lucius"]}, "Pike may not be landed in listed South Zealand / Møn / Lolland-Falster waters",
    "Λούτσος: όχι διατήρηση στις περιοχές της Ν. Ζηλανδίας", "https://www.retsinformation.dk/api/pdf/253718", "BEK 1673/2025 § 3 (from 1 Jan 2026)", True),
  R("dk-perch-sj", "limit", {"geo": "dk-sydsjaelland-lolland-falster", "species": ["Perca fluviatilis"]}, "Perch in listed waters: keep only 24-30 cm, max 3/day",
    "Πέρκα: 24-30 cm, έως 3/ημέρα", "https://www.retsinformation.dk/api/pdf/253718", "BEK 1673/2025 §§ 5-7", True, bag=3, size={"min": 24, "max": 30}),
  R("dk-mouth-zones", "warn", {"geo": "dk-stream-mouths"}, "Stream-mouth protection zones (fredningsbælter) may apply", "Ζώνες προστασίας εκβολών", "https://fiskeristyrelsen.dk/fileadmin/user_upload/Fiskeristyrelsen/Lyst-_og_fritidsfiskeri/Saerlig_lokale_regler/Kolding_Fjord.pdf", "BEK 769/2004 (not read)", False)])

# ---------- DE ----------
DE_LAKE = [C("pred", "Spinning", "t.softjig", "Drop shot", "Texas / Carolina / Ned", "t.deadbait", "Fly fishing"), C("bottom", "Feeder / κυπρίνος", "Method feeder", "Βυθού με δόλωμα", "Hair rig"),
           C("float", "Με πλωτήρα", "Απίκο", "Waggler", "Ψωμί στην επιφάνεια (κυπρίνος)"), C("fly", "Fly fishing", *FLY)]
DE_LOC = {"t.softjig": "Gufieren / Faulenzen / Jiggen", "Drop shot": "Dropshot", "t.deadbait": "Köderfischangeln (tot)", "Feeder / κυπρίνος": "Feederangeln", "Βυθού με δόλωμα": "Grundangeln",
          "Hair rig": "Karpfenangeln", "Με πλωτήρα": "Posenangeln", "Απίκο": "Stippen", "Jigging": "Pilken", "Drifting": "Driftangeln", "Τσαπαρί": "Heringsvorfach / Paternoster",
          "Surf casting": "Brandungsangeln", "Τρόλινγκ": "Schleppangeln", "bomb": "Sbirolino / Spirolino", "soft": "Gummifisch / Shad", "head": "Jigkopf", "spoon": "Blinker",
          "minnow": "Wobbler", "jig": "Pilker", "b-lug": "Wattwurm", "b-bloodworm": "Seeringelwurm", "b-chiro": "Zuckmückenlarve", "b-dough": "Forellenteig", "b-maggot": "Maden"}
pack("DE", ["EU-BALTIC"], {"country": "DE", "sub": None}, ["el", "en", "de"],
 {"order": ["lake", "river", "boat", "shore", "spear"], "hide": ["ice"]},
 {"lake": DE_LAKE,
  "river": [C("pred", "Spinning", "t.softjig", "Drop shot", "Texas / Carolina / Ned", "t.deadbait"), C("bottom", "Feeder / κυπρίνος", "Βυθού με δόλωμα", "Method feeder"), C("fly", *FLY), C("coarse", "t.trot", "Απίκο", "Waggler", "Με πλωτήρα")],
  "boat": [C("vert", "Jigging", "Drifting", "Τσαπαρί", "t.softjig", "Βυθού"), C("troll", "Συρτή αφρού", "Τρόλινγκ"), C("cast", "Spinning", "t.softjig")],
  "shore": [C("surf", "Surf casting", "Βυθού"), C("cast", "Spinning", "Fly fishing")], "spear": [SPEAR]},
 [{"id": "de-sbirolino", "label": {"en": "Trout lake: Sbirolino", "el": "Λίμνη πέστροφας: sbirolino"}, "set": {"tech": "Με πλωτήρα", "rig": "bomb", "bait": "b-dough"}}],
 {"el": {}, "en": {"b-bloodworm": "Ragworm", "Jigging": "Pilk (sea jigging)"}, "local": DE_LOC},
 {"B": ["b-lug", "b-bloodworm", "b-mussel", "b-herring"], "V": [], "L": ["b-maggot", "b-caster", "b-worm", "b-corn", "b-boilie", "b-pellet", "b-bread", "b-chiro", "b-dough", "b-sardine"]},
 {"B": ["float", "feeder", "bcast", "bomb", "multi", "r-leadclip", "r-snap", "r-pulley"]}, ["soft", "head", "spin", "spoon", "minnow", "jerk", "jig", "sabiki", "fly"],
 {"show": ["rod", "handline"]},
 [R("de-live", "warn", {"type": FRESH, "live": True}, "Live baitfish is banned in most German states (verified: BY, NW, BB)", "Ζωντανό ψάρι-δόλωμα απαγορεύεται στα περισσότερα κρατίδια",
    "https://recht.nrw.de/lrgv/rechtsverordnung/03072026-landesfischereiverordnung-lfischvo/", "per-Land rules; other Länder not read", False),
  R("de-spear", "warn", {"type": "spear"}, "Spears and harpoons are banned in several states (BY, BB); coastal rules not confirmed", "Ψαροντούφεκο: απαγορεύεται σε πολλά κρατίδια",
    "https://faolex.fao.org/docs/pdf/ger108420.pdf", "SH KüFVO § 9 (expired 31.12.2023); successor not read", False),
  R("de-cr", "info", {"fate": "released"}, "Germany: releasing fish without a reasonable reason can be an animal-welfare issue; record why (undersize, closed season, protected)",
    "Γερμανία: κατέγραψε λόγο επιστροφής", "https://www.dafv.de/images/dafv/Angeln_und_Fischen/AKA-Veroeffentlichungen/Ver%C3%B6ffentlichung_Nr._6_AKA_-_Catch_and_Release.pdf", "DAFV paper (not law)", False),
  R("de-sh-seatrout", "warn", {"geo": "de-sh-coast", "species": ["Salmo trutta"], "date": {"from": "10-01", "to": "12-31", "recurring": True}},
    "SH coast: sea trout in spawning colours protected 1 Oct-31 Dec (min 40 cm) - rule from expired 2019 ordinance, check current", "SH: πέστροφα σε χρώματα ωοτοκίας 1/10-31/12",
    "https://faolex.fao.org/docs/pdf/ger108420.pdf", "KüFVO SH 2018 Anlage 1 Nr. 4 (expired 31.12.2023)", False)])
BY = "https://www.gesetze-bayern.de/Content/Document/BayAVFiG-15"
sub("DE-BY", ["DE"], {"country": "DE", "sub": "BY"}, [
 R("by-live", "hide", {"type": FRESH, "live": True}, *LIVEMSG, BY, "AVBayFiG § 15 Abs. 1 Nr. 3", True),
 R("by-spear", "hide", {"type": "spear"}, "Fish forks, harpoons, spears and arrows are banned", "Απαγορεύονται καμάκια και ψαροντούφεκα", BY, "AVBayFiG § 15 Abs. 1 Nr. 1", True),
 R("by-drone", "hide", {"deploy": "drone"}, "Drones are banned for fishing", "Απαγορεύονται τα drones", BY, "AVBayFiG § 15 Abs. 1 Nr. 1", True),
 R("by-light", "hide", {"light": True}, "Electric light sources are banned", "Απαγορεύονται ηλεκτρικά φώτα", BY, "AVBayFiG § 15 Abs. 1 Nr. 1", True),
 R("by-rods", "validate", {"lines": {"gt": 2}, "hooks": {"gt": 6}}, "Max 2 hand rods, together max 6 hook points", "Έως 2 καλάμια, 6 αιχμές συνολικά", BY, "AVBayFiG § 15 Abs. 1 Nr. 6", True)])
sub("DE-NW", ["DE"], {"country": "DE", "sub": "NW"}, [
 R("nw-live", "hide", {"type": FRESH, "live": True}, *LIVEMSG, "https://recht.nrw.de/lrgv/rechtsverordnung/03072026-landesfischereiverordnung-lfischvo/", "LFischVO NRW § 6 Abs. 2 (Fassung 03.07.2026)", True)])
BB = "https://bravors.brandenburg.de/de/verordnungen-213998"
sub("DE-BB", ["DE"], {"country": "DE", "sub": "BB"}, [
 R("bb-live", "hide", {"type": FRESH, "live": True}, "Live fish as bait is prohibited (authority may allow exceptions for named waters)", "Ζωντανό ψάρι-δόλωμα απαγορεύεται (εκτός ειδικής άδειας)", BB, "BbgFischO § 6 Abs. 1 (as amended 2009)", True),
 R("bb-spear", "hide", {"type": "spear"}, "Harpoons and spears are banned", "Απαγορεύονται καμάκια", BB, "BbgFischO § 4 Abs. 1 Nr. 3", True),
 R("bb-rods", "validate", {"lines": {"gt": 2}}, "Max 2 rods; only 1 when spinning or fly fishing", "Έως 2 καλάμια· 1 με spinning/μύγα", BB, "BbgFischO § 7 Abs. 3", True)])

# ---------- NL ----------
pack("NL", [], {"country": "NL", "sub": None}, ["el", "en", "nl"],
 {"order": ["lake", "river", "shore", "boat", "spear"], "hide": ["ice"]},
 {"lake": [C("pred", "Spinning", "t.softjig", "Drop shot", "t.deadbait", "Fly fishing", "Texas / Carolina / Ned"), C("coarse", "Feeder / κυπρίνος", "Method feeder", "Απίκο", "Waggler", "Με πλωτήρα"),
           C("bottom", "Hair rig", "Βυθού με δόλωμα", "Feeder / κυπρίνος"), C("float", "Ψωμί στην επιφάνεια (κυπρίνος)", "Με πλωτήρα")],
  "river": [C("pred", "Spinning", "t.softjig", "Drop shot", "t.deadbait"), C("coarse", "Feeder / κυπρίνος", "Waggler", "Απίκο", "t.trot"), C("bottom", "Hair rig", "Βυθού με δόλωμα")],
  "shore": [C("surf", "Surf casting", "Βυθού"), C("cast", "Spinning", "Light / ultralight")],
  "boat": [C("vert", "Jigging", "Βυθού", "Τσαπαρί", "t.softjig"), C("cast", "Spinning")], "spear": [SPEAR]},
 [], {"el": {}, "en": {"b-bloodworm": "Ragworm", "b-lug": "Lugworm"},
  "local": {"Spinning": "roofvissen / spinnen", "t.softjig": "verticalen / jiggen", "t.deadbait": "dood aas", "Feeder / κυπρίνος": "feederen", "Απίκο": "vaste stok",
   "Με πλωτήρα": "dobberen", "Hair rig": "karpervissen", "Surf casting": "strandvissen", "Jigging": "wrakvissen / pilken", "Τσαπαρί": "makreelvissen (paternoster)",
   "b-lug": "pier", "b-bloodworm": "zager", "b-maggot": "maden", "b-chiro": "muggenlarve", "b-worm": "worm / dauwpier"}},
 {"B": ["b-lug", "b-bloodworm", "b-mussel", "b-squid", "b-herring"], "V": [], "L": ["b-maggot", "b-caster", "b-worm", "b-corn", "b-boilie", "b-pellet", "b-bread", "b-chiro", "b-sardine"]},
 {"B": ["float", "feeder", "bcast", "multi", "r-leadclip", "r-snap", "apiko"]}, ["soft", "head", "spin", "spoon", "minnow", "jerk", "jig", "fly"],
 {"show": ["rod", "handline"]},
 [R("nl-live", "hide", {"type": ["lake", "river", "shore", "boat"], "live": True}, "Live fish, amphibians, reptiles, birds or mammals may not be used as bait",
    "Ζωντανά σπονδυλωτά απαγορεύονται ως δόλωμα", "https://zoek.officielebekendmakingen.nl/stb-2014-210.html", "Besluit houders van dieren art. 1.18 (Stb. 2014, 210)", True),
  R("nl-spring-bait", "warn", {"type": FRESH, "date": {"from": "04-01", "to": "05-31", "recurring": True}},
    "1 Apr to last Saturday of May: no fishing with fish/dead fish, meat or most lures (flies up to 2.5 cm allowed); IJsselmeer 16 Mar-1 Jul; some Zeeland waters exempt",
    "1/4 έως τελευταίο Σάββατο Μαΐου: απαγόρευση ψαριού-δολώματος και τεχνητών", "https://faolex.fao.org/docs/pdf/net17576.PDF",
    "Reglement voor de binnenvisserij 1985 art. 6; end date per Uitvoeringsregeling visserij art. 61 (not read)", True),
  R("nl-release", "forceRelease", {"type": FRESH, "species": ["Anguilla anguilla", "Cyprinus carpio", "Ctenopharyngodon idella"]}, "Eel and carp must be released immediately (VISpas conditions)",
    "Χέλι και κυπρίνος επιστρέφονται", "https://a.storyblok.com/f/287388201423845/x/33768665d0/veldgids-controle-visdocumenten-sportvisunie-2026.pdf", "VISpas conditions 2026 (federation document)", False),
  R("nl-slots", "limit", {"type": FRESH, "species": ["Esox lucius", "Sander lucioperca", "Perca fluviatilis"]}, "Take-home: pike 1 (45-80 cm), zander 2 (42-70), perch 3 (22-45); max 15 fish",
    "Λούτσος 1 (45-80), ποταμολάβρακο 2 (42-70), πέρκα 3 (22-45)", "https://a.storyblok.com/f/287388201423845/x/33768665d0/veldgids-controle-visdocumenten-sportvisunie-2026.pdf", "VISpas conditions 2026 (federation document)", False),
  R("nl-spear", "warn", {"type": "spear"}, "Spearfishing legality not confirmed", "Νομιμότητα ψαροντούφεκου ανεπιβεβαίωτη", "https://faolex.fao.org/docs/pdf/net17576.PDF", "not found", False)])

# ---------- AT / CH ----------
ALP_CARDS = {
 "lake": [C("vert", "t.hegene", "t.softjig", "Drop shot"), C("troll", "Τρόλινγκ", "Συρτή με downrigger"), C("cast", "Spinning", "Drop shot", "t.softjig", "Μικρό spinner (πέρκα)"),
          C("float", "Με πλωτήρα", "Βυθού με δόλωμα", "Feeder / κυπρίνος"), C("fly", "Fly fishing", *FLY)],
 "river": [C("fly", "t.fly_nymph", "t.fly_dry", "t.fly_streamer", "t.fly_wet"), C("cast", "Spinning", "Μικρό spinner (πέρκα)"), C("bottom", "Βυθού με δόλωμα")],
 "boat": [C("vert", "t.hegene", "t.softjig"), C("troll", "Τρόλινγκ", "Συρτή με downrigger"), C("cast", "Spinning")],
 "shore": [C("cast", "Spinning")], "spear": [SPEAR]}
ALP_LAB = {"el": {}, "en": {}, "local": {"t.hegene": "Hegene / Gambe (Felchen, Renken)", "Τρόλινγκ": "Schleppangeln", "bomb": "Sbirolino", "spoon": "Löffel / Blinker", "minnow": "Wobbler", "b-dough": "Forellenteig", "Με πλωτήρα": "Posenangeln"}}
ALP_PRE = [{"id": "alp-sbirolino", "label": {"en": "Trout pond: Sbirolino", "el": "Λίμνη πέστροφας: sbirolino"}, "set": {"tech": "Με πλωτήρα", "rig": "bomb", "bait": "b-dough"}}]
ALP_B = {"B": [], "V": [], "L": ["b-worm", "b-maggot", "b-dough", "b-corn", "b-chiro", "b-sardine", "b-bread"]}
pack("AT", [], {"country": "AT", "sub": None}, ["el", "en", "de"], {"order": ["lake", "river", "boat", "shore", "spear"], "hide": ["ice"]},
 ALP_CARDS, ALP_PRE, ALP_LAB, ALP_B, {"B": ["r-hegene", "bomb", "float", "bcast"]}, ["spoon", "spin", "minnow", "soft", "fly", "head"], {"show": ["rod"]},
 [R("at-licence", "info", {}, "Fishing law is per state: Fischerkarte plus permit of the water owner", "Νόμος ανά κρατίδιο: κάρτα + άδεια ιδιοκτήτη",
    "https://www.oesterreich.gv.at/themen/reisen_und_freizeit/freizeit-in-der-natur/fischen.html", "not re-read 15/12/2026", False),
  R("at-spear", "warn", {"type": "spear"}, "Harpoons/stabbing banned in several states (verified: Salzburg, Tirol)", "Καμάκι απαγορεύεται σε πολλά κρατίδια",
    "https://www.oesterreich.gv.at/themen/reisen_und_freizeit/freizeit-in-der-natur/fischen/7/Seite3170060.html", "other states not read", False),
  R("at-live", "warn", {"type": FRESH, "live": True}, "Live baitfish may be banned (verified: Salzburg)", "Ζωντανό ψάρι-δόλωμα ίσως απαγορεύεται",
    "https://www.oesterreich.gv.at/themen/reisen_und_freizeit/freizeit-in-der-natur/fischen/5/Seite.3170048.html", "other states not read", False)])
SBG = "https://www.oesterreich.gv.at/themen/reisen_und_freizeit/freizeit-in-der-natur/fischen/5/Seite.3170048.html"
TIR = "https://www.oesterreich.gv.at/themen/reisen_und_freizeit/freizeit-in-der-natur/fischen/7/Seite3170060.html"
sub("AT-5", ["AT"], {"country": "AT", "sub": "5"}, [
 R("at5-live", "hide", {"live": True}, "Live vertebrates as bait prohibited (unless the state government permits)", "Ζωντανά σπονδυλωτά ως δόλωμα απαγορεύονται", SBG, "Salzburger Fischereigesetz 2002 §§ 22, 23, 51 (page updated 23.04.2026)", True),
 R("at5-spear", "hide", {"type": "spear"}, "Harpoons, fish spears and stabbing are banned", "Απαγορεύεται καμάκι/ψαροντούφεκο", SBG, "Salzburger Fischereigesetz 2002 §§ 22, 23", True),
 R("at5-light", "hide", {"light": True}, "Artificial light sources banned", "Απαγορεύεται τεχνητό φως", SBG, "Salzburger Fischereigesetz 2002", True)])
sub("AT-7", ["AT"], {"country": "AT", "sub": "7"}, [
 R("at7-spear", "hide", {"type": "spear"}, "Harpoons and stabbing are banned", "Απαγορεύεται καμάκι/ψαροντούφεκο", TIR, "Tiroler Fischereigesetz (page updated 24.03.2026)", True),
 R("at7-light", "hide", {"light": True}, "Artificial light sources banned", "Απαγορεύεται τεχνητό φως", TIR, "Tiroler Fischereigesetz", True)])
CHU = "https://app.omnilex.ai/de/sources/commentaries/ch-fedlex--455.1--23"
pack("CH", [], {"country": "CH", "sub": None}, ["el", "en", "de", "fr", "it"], {"order": ["lake", "river", "boat", "shore", "spear"], "hide": ["ice"]},
 ALP_CARDS, ALP_PRE, ALP_LAB, ALP_B, {"B": ["r-hegene", "bomb", "float", "bcast"]}, ["spoon", "spin", "minnow", "soft", "fly", "head"], {"show": ["rod"]},
 [R("ch-live", "hide", {"live": True}, "Live baitfish prohibited (cantons may allow native species, mouth-hooked)", "Ζωντανό ψάρι-δόλωμα απαγορεύεται",
    CHU, "TSchV Art. 23; VBGF Art. 5b (not re-read 15/12/2026)", False),
  R("ch-cr", "info", {"fate": "released"}, "Angling with the intention to release is prohibited; record the reason for returning a fish", "Απαγορεύεται ψάρεμα με σκοπό την απελευθέρωση",
    CHU, "TSchV Art. 23 Abs. 1 (not re-read 15/12/2026)", False),
  R("ch-barbless", "info", {}, "Barbed hooks only where the canton allows; default barbless", "Αγκίστρια χωρίς σκαλίδι εκτός αν επιτρέπει το καντόνι",
    "https://juriup.ch/de/gesetze/vbgf/vbgf-2021-01-01.pdf", "VBGF Art. 5b (not re-read)", False),
  R("ch-spear", "warn", {"type": "spear"}, "Spearfishing in Swiss lakes: not confirmed", "Ψαροντούφεκο: ανεπιβεβαίωτο", CHU, "not found", False)])

# ---------- PL ----------
PLU = "https://api.sejm.gov.pl/eli/acts/DU/2023/1373/text.html"
pack("PL", ["EU-BALTIC"], {"country": "PL", "sub": None}, ["el", "en", "pl"],
 {"order": ["lake", "river", "ice", "boat", "shore", "spear"], "hide": [], "seasonal": {"ice": {"months": [12, 1, 2, 3], "firstInSeason": False}}},
 {"lake": [C("pred", "Spinning", "t.softjig", "Drop shot", "Texas / Carolina / Ned", "t.deadbait"), C("coarse", "Με πλωτήρα", "Απίκο", "Waggler", "Feeder / κυπρίνος", "Method feeder"),
           C("bottom", "Hair rig", "Feeder / κυπρίνος", "Βυθού με δόλωμα"), C("fly", "t.fly_nymph", "t.fly_dry", "t.fly_wet", "t.fly_streamer")],
  "river": [C("pred", "Spinning", "t.softjig", "Drop shot", "t.deadbait"), C("coarse", "Feeder / κυπρίνος", "Με πλωτήρα", "t.trot"), C("fly", "t.fly_nymph", "t.fly_dry", "t.fly_wet", "t.fly_streamer")],
  "ice": [C("ice", "t.ice_bait", "Jigging", "t.tipup")],
  "boat": [C("vert", "Jigging", "t.softjig"), C("troll", "Συρτή αφρού")],
  "shore": [C("surf", "Surf casting", "Βυθού"), C("apiko", "Τσαπαρί"), C("cast", "Spinning")], "spear": [SPEAR]},
 [], {"el": {}, "en": {"b-bloodworm": "Ragworm"},
  "local": {"Spinning": "spinning", "t.softjig": "jigowanie / opad", "Με πλωτήρα": "spławik", "Απίκο": "bat / tyczka", "Feeder / κυπρίνος": "feeder / drgająca szczytówka",
   "Hair rig": "karpiowanie", "t.ice_bait": "mormyszka (podlodowe)", "Jigging": "pilkerowanie / błystka podlodowa", "t.tipup": "żywcówka (martwa rybka)", "Τσαπαρί": "śledziówka",
   "t.fly_nymph": "nimfa (polska nimfa)", "soft": "guma / ripper / kopyto", "spin": "obrotówka", "spoon": "wahadłówka", "minnow": "wobler", "jig": "pilker", "mormy": "mormyszka", "bal": "balanser",
   "b-chiro": "ochotka", "b-maggot": "białe robaki", "b-worm": "dżdżownica / rosówka", "b-caster": "kastery"}},
 {"B": ["b-bloodworm", "b-herring"], "V": [], "L": ["b-maggot", "b-chiro", "b-caster", "b-worm", "b-corn", "b-pellet", "b-boilie", "b-bread", "b-sardine"]},
 {"B": ["float", "feeder", "apiko", "bcast", "r-snap", "r-leadclip"]}, ["soft", "head", "spin", "spoon", "minnow", "jig", "mormy", "bal", "fly"], {"show": ["rod"]},
 [R("pl-hooks", "warn", {"type": ["lake", "river", "ice"], "rig": ["multi"]}, "Fresh water: 1 baited hook, or max 2 flies, or 1 lure with max 3 hooks (ice: max 2)",
    "Γλυκά νερά: 1 αγκίστρι με δόλωμα ή 1 τεχνητό ≤3 αγκίστρια", PLU, "Dz.U. 2023 poz. 1373 (not re-read 15/12/2026)", False),
  R("pl-light", "warn", {"light": True}, "Artificial light for fishing banned in fresh water", "Απαγορεύεται τεχνητό φως", PLU, "Dz.U. 2023 poz. 1373 (not re-read)", False),
  R("pl-pike-season", "warn", {"species": ["Esox lucius"], "date": {"from": "01-01", "to": "04-30", "recurring": True}}, "Pike closed 1 Jan-30 Apr (min 45 cm)", "Λούτσος κλειστός 1/1-30/4",
    PLU, "Dz.U. 2023 poz. 1373 (not re-read)", False),
  R("pl-zander-season", "warn", {"species": ["Sander lucioperca"], "date": {"from": "03-01", "to": "05-31", "recurring": True}}, "Zander closed 1 Mar-31 May (min 45 cm)", "Ποταμολάβρακο κλειστό 1/3-31/5",
    PLU, "Dz.U. 2023 poz. 1373 (not re-read)", False),
  R("pl-spear", "warn", {"type": "spear"}, "Underwater fishing: daytime only (1 h after sunrise to 1 h before sunset), buoy required", "Υποβρύχια αλιεία μόνο ημέρα",
    PLU, "Dz.U. 2023 poz. 1373 § 3 (not re-read)", False),
  R("pl-trolling", "warn", {"type": ["lake", "river"], "card": "troll"}, "Trolling is banned on many Wody Polskie waters (e.g. Lublin district 2026); check the water's rules",
    "Η συρτή απαγορεύεται σε πολλά νερά", "https://www.gov.pl/web/wody-polskie-lublin/regulamin-amatorskiego-polowu-ryb-na-2026-r", "RZGW Lublin regulamin 2026 (not re-read)", False)])
print("ok")

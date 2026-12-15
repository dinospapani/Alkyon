import json, os
OUT='/home/claude/rev/world/packs'
C='2026-12-15'
def R(id,action,when,en,el,url,ref,verified=True,expires=None,reviewBy='2027-12-15'):
    return {"id":id,"action":action,"when":when,"msg":{"el":el,"en":en},"source":{"url":url,"ref":ref},
            "verified":verified,"checked":C,"checkedBy":"verify-asia-pacific","expires":expires,"reviewBy":reviewBy}
def P(id,ext,match,langs,types,cards,presets=None,labels=None,bait=None,rigs=None,lures=None,gear=None,rules=None,nrb=False):
    p={"id":id,"extends":ext,"version":1,"checked":C,"match":match,"langs":langs,"types":types,"cards":cards,
       "presets":presets or [],"labels":labels or {"el":{},"en":{},"local":{}},"bait":bait or {},"rigs":rigs or {},
       "lures":lures or [],"gear":gear or {},"rules":rules or [],"noRulesBanner":nrb}
    json.dump(p,open(os.path.join(OUT,id+'.json'),'w',encoding='utf-8'),ensure_ascii=False,indent=1)
def card(c,*t): return {"card":c,"tech":list(t)}
SPEAR=[card('spear','Αναμονή','Περιπλάνηση','Τρύπες και φωλιές','Βαθιά κατάδυση','Στην επιφάνεια','Χταπόδι με το χέρι')]
GUNS=["band","pneumatic","roller"]

# ---------------- JAPAN ----------------
JFA='https://www.jfa.maff.go.jp/j/kanri/attach/pdf/gaikokujin_yugyo-4.pdf'
AOM='https://www.pref.aomori.lg.jp/soshiki/nourin/sshinko/suisan_yugyo_umituri.html'
AOMK='https://www.pref.aomori.lg.jp/soshiki/nourin/sshinko/files/tyouseikisoku.pdf'
FUK='https://www.pref.fukuoka.lg.jp/contents/yugyo-rule.html'
FUKQ='https://www.pref.fukuoka.lg.jp/contents/yugyo-qanda.html'
KAG='https://www.pref.kagawa.lg.jp/suisan/yugyo/rule/yuuryou.html'
AIC='https://www.pref.aichi.jp/soshiki/suisan/0000003320.html'
SHI='https://www.pref.shiga.lg.jp/dk00/2908.html'
TOT='https://www.pref.tottori.lg.jp/305482.htm'
EGOV='https://laws.e-gov.go.jp/law/324AC0000000267'
BASS=["Micropterus","Lepomis macrochirus"]
P('JP',[],{"country":"JP","sub":None},["el","en","ja"],
  {"order":["shore","boat","river","lake","ice","spear"],"hide":[]},
  {"shore":[card('apiko','Τσαπαρί','Με πλωτήρα','Ζωντανό δόλωμα','Απίκο'),
            card('surf','Surf casting','Βυθού'),
            card('cast','Light / ultralight','Καλαμαριέρα','Jigging','Spinning','Texas / Carolina','Popping / stickbait'),
            card('octo','Χταποδιέρα από ακτή')],
   "boat":[card('vert','Βυθού','Tai Rubber','Light jigging (LJ)','Slow jigging','Καθετή με ζωντανό','Tenya'),
           card('cast','Popping / stickbait','Spinning','Καλαμαριέρα','Light / ultralight'),
           card('octo','Σαλαγκιά'),
           card('troll','Συρτή αφρού')],
   "river":[card('drift','t.ayu','t.driftbait'),card('fly','t.tenkara','t.fly_dry','t.fly_nymph','Fly fishing'),
            card('cast','Μικρό spinner (πέρκα)','Spinning')],
   "lake":[card('bass','Soft plastic (black bass)','Texas / Carolina / Ned','t.wacky','Drop shot','Επιφάνειας (topwater)','Spinning'),
           card('float','Με πλωτήρα','Απίκο'),card('cast','Μικρό spinner (πέρκα)','Spinning','Fly fishing')],
   "ice":[card('ice','t.ice_bait')],
   "spear":[card('spear','Αναμονή','Περιπλάνηση','Τρύπες και φωλιές','t.handspear','Χταπόδι με το χέρι')]},
  [{"id":"jp-komase","label":{"el":"Κομασέ (κοφίνι μαλάγρας)","en":"Komase / bishi (chum basket)","local":"コマセ釣り / ビシ釣り"},"set":{"tech":"Βυθού","rig":"r-bishi","chum":True}},
   {"id":"jp-kago","label":{"el":"Κάγκο (φελλός με κοφίνι)","en":"Kago (float + chum basket)","local":"カゴ釣り"},"set":{"tech":"Με πλωτήρα","rig":"r-bishi","chum":True}},
   {"id":"jp-fukase","label":{"el":"Φουκασέ (ελεύθερος φελλός με μαλάγρα)","en":"Fukase (free float + chum)","local":"フカセ釣り"},"set":{"tech":"Με πλωτήρα","rig":"r-freefloat","chum":True}},
   {"id":"jp-herabuna","label":{"el":"Χεραμπούνα (απίκο με ζύμη)","en":"Herabuna (pole + dough)","local":"ヘラブナ釣り"},"set":{"tech":"Απίκο","bait":"b-bread"}},
   {"id":"jp-areatrout","label":{"el":"Area trout (μικρό κουτάλι)","en":"Area trout (micro spoon)","local":"エリアトラウト"},"set":{"tech":"Spinning","lure":"spoon"}},
   {"id":"jp-wakasagi","label":{"el":"Ουακασάγκι (πολυάγκιστρο στον πάγο)","en":"Wakasagi (ice, multi-hook)","local":"ワカサギ釣り"},"set":{"tech":"t.ice_bait","rig":"multi"}}],
  {"el":{},"en":{"Surf casting":"Nage / choi-nage (beach casting)","Light / ultralight":"Light game (ajing / mebaring)","b-worm":"Ragworm (aoisome)","Τσαπαρί":"Sabiki"},
   "local":{"Τσαπαρί":"サビキ釣り","Με πλωτήρα":"ウキ釣り","Ζωντανό δόλωμα":"泳がせ釣り","Καθετή με ζωντανό":"泳がせ釣り","Surf casting":"投げ釣り / ちょい投げ",
            "Βυθού":"胴突き / 底釣り","Light / ultralight":"ライトゲーム","Καλαμαριέρα":"エギング","Jigging":"ジギング","Spinning":"ルアー（スピニング）",
            "Texas / Carolina":"テキサスリグ","Popping / stickbait":"キャスティング（トップ）","Tai Rubber":"タイラバ","Tenya":"ひとつテンヤ","Slow jigging":"スロージギング",
            "Light jigging (LJ)":"ライトジギング","Inchiku":"インチク","Ika Metal":"イカメタル","Tip run":"ティップラン","Drifting":"ドテラ流し","Συρτή αφρού":"ひき縄釣り",
            "Χταποδιέρα από ακτή":"岸タコ","t.ayu":"鮎の友釣り","t.tenkara":"テンカラ","t.driftbait":"脈釣り","Soft plastic (black bass)":"ワーム","Drop shot":"ダウンショット",
            "t.wacky":"ネコリグ / ワッキー","Επιφάνειας (topwater)":"トップウォーター","Απίκο":"のべ竿","Μικρό spinner (πέρκα)":"スピナー（渓流ルアー）",
            "b-krill":"オキアミ","b-mysid":"アミエビ","b-worm":"青イソメ","b-bloodworm":"岩イソメ","b-sardine":"イワシ","b-horsemack":"アジ","b-insect":"川虫","b-ayu":"おとり鮎","b-bread":"練り餌",
            "r-bishi":"ビシ / コマセカゴ","r-freefloat":"フカセ仕掛け","r-ayu":"友釣り仕掛け","multi":"胴突き仕掛け","egi":"エギ","sutte":"スッテ","tai":"タイラバ / テンヤ","sabiki":"サビキ","fly":"毛鉤 / フライ"}},
  {"B":["b-krill","b-worm","b-mysid","b-squid","b-prawn","b-bloodworm","b-sardine","b-mussel","b-crab","b-bread"],
   "V":["b-horsemack","b-sardine","b-prawn","b-squid"],
   "L":["b-worm","b-bread","b-insect","b-maggot","b-ayu"]},
  {"B":["multi","r-bishi","float","r-freefloat","surf","single","tenya","sinker","free"],"V":["sinker","float","free","r-ayu"]},
  ["egi","tai","slow","jig","micro","head","soft","sutte","sabiki","minnow","pencil","popper","vib","spoon","inch","octo","fly"],
  {"show":["rod","handline"],"hide":["longline"]},
  [R('jp-longline','hide',{"type":["boat","shore"],"gear":"longline"},"Longlines are banned for recreational anglers in Japan","Το παραγάδι απαγορεύεται στους ερασιτέχνες στην Ιαπωνία",JFA,"Fisheries Agency, 遊漁のルール: 「はえ縄づり等は禁止です」"),
   R('jp-boat-castnet','warn',{"type":"boat","gear":"net"},"Cast nets from a boat are banned","Απαγορεύεται το πεζόβολο από σκάφος",JFA,"Fisheries Agency, 遊漁のルール: 「船からの投網は禁止です」"),
   R('jp-troll','warn',{"card":"troll"},"Trolling is allowed only in some waters and periods; banned in several prefectures","Η συρτή επιτρέπεται μόνο σε ορισμένα νερά/περιόδους· απαγορεύεται σε αρκετούς νομούς",JFA,"Fisheries Agency: 「ひき縄づり（トローリング）は実施できる水域と期間が限られます」"),
   R('jp-spear','warn',{"type":"spear","gear":GUNS},"Spearguns are banned in many prefectures (hand spear usually allowed); check the prefecture rules","Το ψαροτούφεκο απαγορεύεται σε πολλούς νομούς· ελέγξτε τους κανόνες του νομού","https://www.pref.fukuoka.lg.jp/contents/yugyo-rule.html","Prefectural 漁業調整規則 vary; verified only for Aomori, Fukuoka, Aichi",False),
   R('jp-specified-species','warn',{"species":["Haliotis","Apostichopus","Holothuroidea","Anguilla japonica"]},"Abalone, sea cucumber and glass eels may not be taken by non-fishers","Αυτί της θάλασσας, αγγούρι και γυαλόχελα απαγορεύονται σε μη αλιείς",EGOV,"漁業法 第132条 (特定水産動植物の採捕の禁止); species named on Fukuoka/Kagawa/Aichi pages"),
   R('jp-bass-alive','warn',{"species":BASS},"Invasive species: do not carry black bass / bluegill away alive","Χωροκατακτητικό είδος: μην μεταφέρετε ζωντανό black bass / bluegill",TOT,"特定外来生物法 (平成16年法律第78号), as stated by Tottori Pref."),
   R('jp-river-ticket','info',{"type":["river","lake"]},"Rivers with fishery rights need a day ticket (遊漁券)","Σε ποτάμια με αλιευτικά δικαιώματα χρειάζεται εισιτήριο (遊漁券)",FUK,"福岡県漁業調整規則 第34条 (inland: rod, landing net, hand; ticket where fishery rights exist)")])

def jpsub(code,name,rules,extra_types=None):
    P(code,["JP"],{"country":"JP","sub":code.split('-')[1]},["el","en","ja"],{"order":["shore","boat","river","lake","ice","spear"],"hide":[]},{},rules=rules)
jpsub('JP-02','Aomori',[
   R('jp02-troll','hide',{"card":"troll"},"Trolling is banned for anglers in Aomori","Η συρτή απαγορεύεται στους ερασιτέχνες στο Αομόρι",AOM,"青森県漁業調整規則 第44条; pref. page: ひき釣（トローリング） not allowed"),
   R('jp02-speargun','hide',{"type":"spear","gear":GUNS},"Spearguns banned in Aomori (hand spear without launcher allowed)","Απαγορεύεται το ψαροτούφεκο στο Αομόρι (επιτρέπεται καμάκι χωρίς μηχανισμό)",AOMK,"青森県漁業調整規則 (令和2年規則第59号) 第44条: 「やす（発射装置を有するものを除く。）」"),
   R('jp02-scuba','hide',{"type":"spear","scuba":True},"Diving apparatus (incl. aqualung) banned for anglers in Aomori","Απαγορεύονται συσκευές κατάδυσης στο Αομόρι",AOMK,"青森県漁業調整規則 第44条: 「徒手採捕（潜水器により行うものを除く。）」"),
   R('jp02-chum','warn',{"chum":True},"Chum fishing is banned in some Aomori sea areas","Η μαλάγρα απαγορεύεται σε ορισμένες περιοχές του Αομόρι",AOM,"Pref. page: 「一部海域ではまき餌釣りが禁止されています」"),
   R('jp02-inland-light','warn',{"type":["river","lake"],"light":True},"Fishing with lights is banned in inland waters","Απαγορεύεται το ψάρεμα με φως σε εσωτερικά νερά",AOMK,"青森県漁業調整規則 第36条第2項第6号 (光力を利用してする漁法)")])
jpsub('JP-40','Fukuoka',[
   R('jp40-troll','hide',{"card":"troll"},"Trolling is banned for anglers in Fukuoka","Η συρτή απαγορεύεται στους ερασιτέχνες στη Φουκουόκα",FUK,"福岡県漁業調整規則 第43条: 「遊漁者はトローリング（曳き縄）はできません」"),
   R('jp40-speargun','hide',{"type":"spear","gear":GUNS},"Spearguns (with launcher) banned in Fukuoka","Απαγορεύεται το ψαροτούφεκο στη Φουκουόκα",FUK,"福岡県漁業調整規則 第34条: 水中鉄砲（発射装置を有する漁具）禁止"),
   R('jp40-light-ariake','warn',{"light":True,"geo":"jp-ariake-sea"},"Lights banned in the Ariake Sea (elsewhere rod anglers may use up to 10 kW)","Απαγορεύεται το φως στη θάλασσα Αριάκε",FUKQ,"福岡県漁業調整規則 第43条第1項第1号 (Q&A Q6)"),
   R('jp40-octopus','warn',{"species":["Octopus"]},"Anglers may take octopus only in some Kanmon areas","Χταπόδι μόνο σε ορισμένες περιοχές Kanmon",FUKQ,"Fukuoka Q&A Q2 (規則第43条)")])
jpsub('JP-23','Aichi',[
   R('jp23-troll','warn',{"card":"troll"},"Trolling needs Aichi Sea-Area Committee approval (outer Atsumi only)","Η συρτή χρειάζεται έγκριση της επιτροπής (μόνο έξω από Atsumi)",AIC,"愛知海区漁業調整委員会 承認 (pref. page 2023-09-01)"),
   R('jp23-speargun','hide',{"type":"spear","gear":GUNS},"Spearguns banned in Aichi","Απαγορεύεται το ψαροτούφεκο στο Άιτσι",AIC,"Pref. page: 水中銃（発射装置を有する刺突具類…）禁止")])
jpsub('JP-37','Kagawa',[
   R('jp37-troll','hide',{"card":"troll"},"Trolling is banned for anglers in Kagawa","Η συρτή απαγορεύεται στους ερασιτέχνες στην Καγκάουα",KAG,"香川県 遊漁ルール: 「ひき釣りは禁止されている」"),
   R('jp37-boat-chum','warn',{"type":"boat","chum":True},"Chum fishing from a boat is not allowed in Kagawa","Μαλάγρα από σκάφος δεν επιτρέπεται στην Καγκάουα",KAG,"香川県 遊漁ルール: 「船を使ったまき餌釣りとまだこ釣りを除く」"),
   R('jp37-boat-octo','hide',{"type":"boat","card":"octo"},"Octopus fishing from a boat is not allowed in Kagawa","Χταπόδι από σκάφος δεν επιτρέπεται στην Καγκάουα",KAG,"香川県 遊漁ルール: まだこ釣り（船）除外"),
   R('jp37-light','warn',{"light":True},"Fishing with lights is banned in Kagawa","Απαγορεύεται το ψάρεμα με φως στην Καγκάουα",KAG,"香川県 遊漁ルール: 「火光を利用してする漁法は禁止」"),
   R('jp37-ayu-closed','warn',{"species":["Plecoglossus altivelis"],"date":{"from":"01-01","to":"05-31","recurring":True}},"Ayu closed season 1 Jan–31 May","Κλειστή περίοδος αγιού 1/1–31/5",KAG,"香川県漁業調整規則 (pref. page)")])
jpsub('JP-25','Shiga',[
   R('jp25-biwa-norelease','mustKill',{"species":BASS,"geo":"jp-lake-biwa"},"Lake Biwa: releasing black bass / bluegill is banned","Λίμνη Μπίβα: απαγορεύεται η απελευθέρωση black bass / bluegill",SHI,"滋賀県琵琶湖のレジャー利用の適正化に関する条例 (リリース禁止)")])
jpsub('JP-31','Tottori',[
   R('jp31-norelease','mustKill',{"species":BASS,"type":["lake","river"]},"Tottori: releasing black bass / bluegill is banned in all public inland waters","Τοτόρι: απαγορεύεται η απελευθέρωση black bass / bluegill",TOT,"鳥取県内水面漁場管理委員会指示 (since 2007-11-01, no end date since 2012)")])

# ---------------- AUSTRALIA ----------------
AU_CARDS={"shore":[card('surf','Βυθού','Surf casting','Πεταχτάρι (πετονιά χειρός)'),
                   card('cast','t.softjig','Spinning','Jigging','Καλαμαριέρα','Popping / stickbait','Fly fishing'),
                   card('apiko','Με πλωτήρα','Ζωντανό δόλωμα','Τσαπαρί'),
                   card('chum','t.chum_drift')],
          "boat":[card('vert','Βυθού','Jigging','Slow jigging','Micro jigging','Τσαπαρί','Tai Rubber'),
                  card('cast','t.softjig','Spinning','Popping / stickbait','Light / ultralight','Fly fishing','Καλαμαριέρα'),
                  card('chum','t.chum_drift','Καθετή με ζωντανό','Ζωντανό δόλωμα'),
                  card('troll','Συρτή βυθού','Συρτή αφρού','t.biggame','Συρτή με ζωντανό')],
          "river":[card('pred','Spinning','Επιφάνειας (topwater)','t.softjig','Τρόλινγκ'),card('bottom','Βυθού με δόλωμα','Ζωντανό δόλωμα'),
                   card('fly','Fly fishing','t.fly_nymph','t.fly_dry','t.fly_streamer')],
          "lake":[card('pred','Spinning','Τρόλινγκ','Επιφάνειας (topwater)','t.softjig'),card('bottom','Βυθού με δόλωμα','Ζωντανό δόλωμα'),
                  card('float','Με πλωτήρα'),card('fly','Fly fishing','t.fly_nymph','t.fly_dry')],
          "spear":SPEAR}
AU_LAB={"el":{},"en":{"t.chum_drift":"Floatlining / berley trail","b-sardine":"Pilchard (sardine)","b-horsemack":"Yakka / jack mackerel","b-chub":"Slimy mackerel","b-prawn":"Prawn","b-clam":"Pipi","b-yabby":"Yabby / nipper","b-beachworm":"Beach worm","Βυθού":"Bottom bait fishing","Τσαπαρί":"Bait jig (sabiki)","Συρτή με ζωντανό":"Slow-trolled live bait","pred":"Natives (barra, cod, bass)","sabiki":"Bait jig","head":"Jig head"},"local":{}}
P('AU',[],{"country":"AU","sub":None},["el","en"],{"order":["shore","boat","river","lake","spear"],"hide":["ice"]},AU_CARDS,
  [{"id":"au-lbg","label":{"el":"Ζωντανό με μπαλόνι (LBG)","en":"Balloon live bait (land-based game)"},"set":{"tech":"Ζωντανό δόλωμα","deploy":"balloon"}},
   {"id":"au-drone","label":{"el":"Δόλωμα με drone","en":"Drone-dropped bait"},"set":{"tech":"Βυθού","deploy":"drone"}},
   {"id":"au-codlure","label":{"el":"Spinnerbait για Murray cod","en":"Murray cod spinnerbait"},"set":{"tech":"Spinning","lure":"spin"}}],
  AU_LAB,
  {"B":["b-sardine","b-squid","b-prawn","b-mullet","b-fishstrip","b-beachworm","b-clam","b-yabby","b-garfish","b-crab"],
   "V":["b-horsemack","b-chub","b-prawn","b-squid","b-mullet","b-garfish","b-yabby"],
   "L":["b-yabby","b-prawn","b-worm","b-maggot","b-sardine"]},
  {"B":["sinker","free","single","multi","r-gang","float","surf"],"V":["sinker","free","float","r-gang"]},
  ["soft","head","vib","minnow","crank","jerk","popper","pencil","spoon","jig","slow","micro","egi","skirt","spin","swim","fly"],
  {"show":["rod","handline","trap"]},[],nrb=True)

NSWR='https://www.legislation.nsw.gov.au/regulations/2019-407.pdf'
NSWG='https://dpird-web.matrix.squiz.cloud/__data/assets/pdf_file/0008/711890/18842-NSW-Rec-Fishing-Guide-DL-Saltwater-20250813v1.pdf'
NSWS='https://www.dpi.nsw.gov.au/fishing/recreational/resources/spearfishing'
P('AU-NSW',["AU"],{"country":"AU","sub":"NSW"},["el","en"],{"order":["shore","boat","river","lake","spear"],"hide":["ice"]},{},rules=[
  R('nsw-lines','validate',{"type":["boat","shore"],"lines":{"gt":4}},"Max 4 lines per person (coastal waters)","Μέχρι 4 πετονιές ανά άτομο",NSWR,"Fisheries Management (General) Regulation 2019 cl 43(1)"),
  R('nsw-hooks','validate',{"type":["boat","shore"],"hooks":{"gt":3}},"Max 3 hooks (or gangs of ≤5) per line; one hand-held jig line may carry 6 hook-lures","Μέχρι 3 αγκίστρια (ή σειρές ≤5) ανά πετονιά",NSWR,"cl 43(1)-(2)"),
  R('nsw-inland-lines','validate',{"type":["lake","river"],"lines":{"gt":2}},"Inland waters: max 2 lines, 2 hooks each","Εσωτερικά νερά: μέχρι 2 πετονιές με 2 αγκίστρια",NSWR,"cl 43(4)"),
  R('nsw-driftline','warn',{"gear":"longline"},"Drift lines (float-borne lines not held or secured) are banned","Απαγορεύονται οι ελεύθερες πετονιές σε σημαδούρα",NSWR,"cl 44(2)-(3)"),
  R('nsw-spear-scuba','hide',{"type":"spear","scuba":True},"Spearfishing: snorkel only (scuba only for scallops and sea urchins)","Ψαροτούφεκο: μόνο με αναπνευστήρα",NSWR,"cl 51"),
  R('nsw-spear-inland','hide',{"type":["lake","river"],"card":"spear"},"All inland waters are closed to spearfishing","Όλα τα εσωτερικά νερά κλειστά για ψαροτούφεκο",NSWR,"cl 52(1)(a)"),
  R('nsw-spear-light','warn',{"type":"spear","light":True},"Spear guns aided by lights are banned","Απαγορεύεται ψαροτούφεκο με φως",NSWR,"cl 52(1)"),
  R('nsw-spear-groper','warn',{"type":"spear","species":["Achoerodus viridis","Achoerodus gouldii"]},"Groper may not be speared","Ο groper δεν επιτρέπεται με ψαροτούφεκο",NSWS,"NSW DPI spearfishing rules"),
  R('nsw-bass-closed','warn',{"species":["Percalates novemaculeata","Percalates colonorum"],"type":["river","shore","boat"],"date":{"from":"05-01","to":"08-31","recurring":True}},"Australian bass / estuary perch: zero bag 1 May–31 Aug in rivers and estuaries","Μηδενικό όριο 1/5–31/8",NSWG,"NSW Rec Fishing Guide Oct 2025"),
  R('nsw-fee','info',{},"NSW Recreational Fishing Fee required (incl. spearfishing and bait collecting)","Απαιτείται τέλος ερασιτεχνικής αλιείας NSW",NSWG,"NSW Rec Fishing Guide Oct 2025")],nrb=False)

QE='https://www.qld.gov.au/recreation/activities/boating-fishing/rec-fishing/rules/equipment'
QC='https://www.dpi.qld.gov.au/services/fisheries/closures/tidal-seasons'
def dr(f,t,rec=True): return {"from":f,"to":t,"recurring":rec}
P('AU-QLD',["AU"],{"country":"AU","sub":"QLD"},["el","en"],{"order":["shore","boat","river","lake","spear"],"hide":["ice"]},{},rules=[
  R('qld-drone','info',{"deploy":"drone"},"Drones may be used to deploy fishing gear in Queensland","Επιτρέπεται drone για ρίψη αρματωσιάς στο Κουίνσλαντ",QE,"qld.gov.au equipment rules (updated 11 Dec 2026)"),
  R('qld-spear-scuba','hide',{"type":"spear","scuba":True},"No underwater breathing apparatus other than a snorkel to catch fish","Μόνο αναπνευστήρας στο ψαροτούφεκο",QE,"qld.gov.au equipment rules"),
  R('qld-fresh-spear','hide',{"type":["lake","river"],"card":"spear"},"No spears or spear guns in fresh water","Όχι ψαροτούφεκο σε γλυκά νερά",QE,"qld.gov.au equipment rules (fresh waters)"),
  R('qld-lines','warn',{"lines":{"gt":3}},"Line and hook limits apply (commonly 3 lines / 6 hooks): check","Ισχύουν όρια πετονιών/αγκιστριών",QE,"not read today (section collapsed)",False),
  R('qld-barra-east','warn',{"species":["Lates calcarifer"],"geo":"qld-east-coast","date":dr("11-01","01-31")},"Barramundi closed season 1 Nov–31 Jan (east coast)","Κλειστή περίοδος barramundi 1/11–31/1",QC,"QLD tidal closed seasons"),
  R('qld-barra-gulf','warn',{"species":["Lates calcarifer"],"geo":"qld-gulf","date":dr("10-07","01-31")},"Barramundi closed season 7 Oct–31 Jan (Gulf)","Κλειστή περίοδος barramundi 7/10–31/1 (Κόλπος)",QC,"QLD tidal closed seasons"),
  R('qld-snapper','warn',{"species":["Chrysophrys auratus","Glaucosoma scapulare"],"date":dr("07-15","08-15")},"Snapper and pearl perch closed 15 Jul–15 Aug","Κλειστή περίοδος 15/7–15/8",QC,"QLD tidal closed seasons"),
  R('qld-spanish-s','warn',{"species":["Scomberomorus commerson"],"geo":"qld-south-22S","date":dr("02-01","02-21")},"Spanish mackerel closed 1–21 Feb (south of 22°S)","Κλειστή 1–21/2",QC,"QLD tidal closed seasons"),
  R('qld-spanish-s2','warn',{"species":["Scomberomorus commerson"],"geo":"qld-south-22S","date":dr("03-01","03-21")},"Spanish mackerel closed 1–21 Mar (south of 22°S)","Κλειστή 1–21/3",QC,"QLD tidal closed seasons"),
  R('qld-spanish-n-2027a','warn',{"species":["Scomberomorus commerson"],"geo":"qld-north-22S","date":{"from":"2027-10-26","to":"2027-11-16","recurring":False}},"Spanish mackerel closed 26 Oct–16 Nov 2027 (north of 22°S)","Κλειστή 26/10–16/11/2027",QC,"QLD tidal closed seasons",expires="2027-11-17"),
  R('qld-spanish-n-2027b','warn',{"species":["Scomberomorus commerson"],"geo":"qld-north-22S","date":{"from":"2027-11-25","to":"2027-12-16","recurring":False}},"Spanish mackerel closed 25 Nov–16 Dec 2027 (north of 22°S)","Κλειστή 25/11–16/12/2027",QC,"QLD tidal closed seasons",expires="2027-12-17"),
  R('qld-crff-2027a','warn',{"species":["Plectropomus","Lutjanus","Lethrinus","Epinephelinae"],"date":{"from":"2027-10-26","to":"2027-10-30","recurring":False}},"Coral reef fin fish closed 26–30 Oct 2027","Κλειστή 26–30/10/2027",QC,"QLD tidal closed seasons",expires="2027-10-31"),
  R('qld-crff-2027b','warn',{"species":["Plectropomus","Lutjanus","Lethrinus","Epinephelinae"],"date":{"from":"2027-11-25","to":"2027-11-29","recurring":False}},"Coral reef fin fish closed 25–29 Nov 2027","Κλειστή 25–29/11/2027",QC,"QLD tidal closed seasons",expires="2027-11-30"),
  R('qld-bass','warn',{"species":["Percalates novemaculeata"],"date":dr("06-01","08-31")},"Australian bass closed 1 Jun–31 Aug (tidal waters)","Κλειστή 1/6–31/8",QC,"QLD tidal closed seasons"),
  R('qld-jewfish','warn',{"species":["Protonibea diacanthus"],"date":dr("11-01","01-31")},"Black jewfish closed 1 Nov–31 Jan (east coast)","Κλειστή 1/11–31/1",QC,"QLD tidal closed seasons")])

WAO='https://www.wa.gov.au/system/files/2025-12/prohibition_on_fishing_for_demersal_scalefish_order_2025.pdf'
WAG='https://www.designsystem.dpird.wa.gov.au/siteassets/documents/fisheries/recreational/guides-and-infographics/recreational-fishing-guide.pdf'
WAR='https://dpird.wa.gov.au/individuals/recreational-fishing/recreational-fishing-rules'
WAA='https://www.wa.gov.au/government/announcements/reminder-demersal-fishing-closures-remain-protect-stocks'
DEM=["Glaucosoma hebraicum","Chrysophrys auratus","Choerodon","Epinephelidae","Serranidae","Lethrinidae","Lutjanidae","Berycidae","Centrolophidae","Polyprion","Bodianus","Plectropomus","Achoerodus gouldii","Nemadactylus valenciennesi","Glaucosoma"]
P('AU-WA',["AU"],{"country":"AU","sub":"WA"},["el","en"],{"order":["shore","boat","river","lake","spear"],"hide":["ice"]},{},rules=[
  R('wa-wc-demersal-boat','forceRelease',{"type":"boat","geo":"wa-west-coast-region","species":DEM},"West Coast: recreational demersal fishing closed from 16 Dec 2025 (boat line and boat spear); only shore fishing, or a charter outside the Metro area","Δυτική Ακτή: κλειστό το ψάρεμα βυθού από σκάφος από 16/12/2025",WAO,"Prohibition on Fishing for Demersal Scalefish Order 2025 cl 4 (FRMA s 43; GG 150, 15 Dec 2025); reopening 'Spring 2027' is policy, no expiry in the order",reviewBy="2027-09-01"),
  R('wa-wc-dhufish-spear','forceRelease',{"type":"spear","geo":"wa-west-coast-region","species":["Glaucosoma hebraicum"]},"West Coast: dhufish may not be speared (any platform)","Δυτική Ακτή: απαγορεύεται dhufish με ψαροτούφεκο",WAO,"Order 2025 cl 4(2)(b)",reviewBy="2027-09-01"),
  R('wa-wc-boat-spear','forceRelease',{"type":"spear","platform":"boat","geo":"wa-west-coast-region","species":DEM},"West Coast: demersal spearfishing only from the shore","Δυτική Ακτή: ψαροτούφεκο βυθού μόνο από ακτή",WAO,"Order 2025 cl 4(2)(b)",reviewBy="2027-09-01"),
  R('wa-cockburn-snapper','forceRelease',{"species":["Chrysophrys auratus"],"geo":"wa-cockburn-warnbro","date":{"from":None,"to":"2027-02-01","recurring":False}},"Cockburn & Warnbro Sounds: pink snapper spawning closure until 1 Feb 2027 (shore too)","Κλειστή περίοδος pink snapper ως 1/2/2027",WAA,"WA Gov announcement 1 Dec 2026",expires="2027-02-02"),
  R('wa-shore-lines','validate',{"type":"shore","lines":{"gt":2}},"Shore: max 2 lines, rods must be attended","Από ακτή: μέχρι 2 πετονιές, υπό επίβλεψη",WAG,"WA Rec Fishing Guide June 2026"),
  R('wa-wc-demersal-1hook','validate',{"geo":"wa-west-coast-region","species":DEM,"hooks":{"gt":1}},"West Coast demersals: 1 bait or lure per line (3 elsewhere)","1 δόλωμα ανά πετονιά για ψάρια βυθού",WAG,"WA Rec Fishing Guide June 2026"),
  R('wa-sabiki','validate',{"lure":"sabiki","hooks":{"gt":3}},"Bait jigs with more than 3 hooks are illegal in WA","Τσαπαρί με >3 αγκίστρια παράνομο",WAG,"WA Rec Fishing Guide June 2026"),
  R('wa-setline','hide',{"gear":"longline"},"Set lines are banned","Απαγορεύονται τα παραγάδια",WAG,"WA Rec Fishing Guide June 2026"),
  R('wa-berley','warn',{"chum":True},"Berley may not contain blood, flesh, offal or skin of mammals or birds","Η μαλάγρα δεν επιτρέπεται με αίμα/σάρκα θηλαστικών ή πουλιών",WAG,"WA Rec Fishing Guide June 2026"),
  R('wa-release-weight','info',{"type":"boat","species":DEM},"Boat fishing for demersals anywhere in WA: release weight on board; RFBL for powered boats","Βαρίδι απελευθέρωσης υποχρεωτικό· άδεια RFBL",WAG,"WA Rec Fishing Guide June 2026"),
  R('wa-spear-inland','hide',{"type":["lake","river"],"card":"spear"},"All inland waters closed to spearfishing","Εσωτερικά νερά κλειστά για ψαροτούφεκο",WAG,"WA Rec Fishing Guide June 2026"),
  R('wa-spear-scuba-parks','hide',{"type":"spear","scuba":True,"geo":["wa-ningaloo-mp","wa-sharkbay-mp"]},"Scuba spearfishing banned in some marine parks (Ningaloo, Shark Bay)","Ψαροτούφεκο με scuba απαγορεύεται σε θαλάσσια πάρκα",WAG,"WA Rec Fishing Guide June 2026"),
  R('wa-barra-spear','warn',{"type":"spear","species":["Lates calcarifer"]},"Barramundi may be speared in oceanic waters only","Barramundi με ψαροτούφεκο μόνο σε ανοιχτή θάλασσα",WAR,"DPIRD recreational fishing rules")])

VE='https://vfa.vic.gov.au/recreational-fishing/recreational-fishing-guide/marine-fishing-equipment/using-equipment-in-marine-waters'
P('AU-VIC',["AU"],{"country":"AU","sub":"VIC"},["el","en"],{"order":["shore","boat","river","lake","spear"],"hide":["ice"]},{},rules=[
  R('vic-lines','validate',{"type":["boat","shore"],"lines":{"gt":4}},"Marine: max 4 lines per person","Μέχρι 4 πετονιές",VE,"VFA marine equipment (updated 21 May 2026)"),
  R('vic-hooks','validate',{"type":["boat","shore"],"hooks":{"gt":2}},"Max 2 hooks or 1 bait jig (≤6 unbaited lures, hooks <2 cm) per line","Μέχρι 2 αγκίστρια ή 1 τσαπαρί ανά πετονιά",VE,"VFA marine equipment"),
  R('vic-attended','info',{"type":["boat","shore"]},"Lines must be in sight and within 50 m","Οι πετονιές σε οπτική επαφή και εντός 50 μ.",VE,"VFA marine equipment"),
  R('vic-spear-zones','warn',{"type":"spear","geo":["vic-jetty-30m","vic-rivermouth-30m","vic-marine-np"]},"Spear guns banned within 30 m of jetties and creek/river mouths, and in marine national parks/sanctuaries","Απαγορεύεται ψαροτούφεκο εντός 30 μ. από προβλήτες/εκβολές",VE,"VFA marine equipment")])

SAG='https://pir.sa.gov.au/fishing-and-aquaculture/recreational-fishing/rules/gear-bait-and-berley/permitted-gear-combinations'
SAS='https://pir.sa.gov.au/fishing/fishing_gear/permitted_devices/devices/fish_spear_or_hand_spear'
P('AU-SA',["AU"],{"country":"AU","sub":"SA"},["el","en"],{"order":["shore","boat","river","lake","spear"],"hide":["ice"]},{},rules=[
  R('sa-lines','validate',{"lines":{"gt":2}},"Max 2 rods or 2 handlines (or one of each)","Μέχρι 2 καλάμια ή 2 πετονιές",SAG,"PIRSA gear combinations (updated 29 Jan 2026)"),
  R('sa-hooks','validate',{"hooks":{"gt":3}},"Max 3 hooks per line (a gang of ≤5 counts as 1)","Μέχρι 3 αγκίστρια ανά πετονιά",SAG,"PIRSA gear combinations"),
  R('sa-spear-scuba','hide',{"type":"spear","scuba":True},"No spear or spear gun while using hookah or scuba","Όχι ψαροτούφεκο με scuba/hookah",SAS,"PIRSA fish spear rules"),
  R('sa-spear-fresh','hide',{"type":["lake","river"],"card":"spear"},"Spears banned in the River Murray and all SA fresh rivers/streams","Όχι ψαροτούφεκο σε γλυκά νερά",SAS,"PIRSA fish spear rules"),
  R('sa-spear-jetty','warn',{"type":"spear","geo":"sa-jetty-100m"},"No spearing within 100 m of jetties, landings or wharves","Όχι ψαροτούφεκο εντός 100 μ. από προβλήτες",SAS,"PIRSA fish spear rules")])

TG='https://fishing.tas.gov.au/recreational-fishing/rules/gear/scalefish-and-bait-fishing-gear'
P('AU-TAS',["AU"],{"country":"AU","sub":"TAS"},["el","en"],{"order":["shore","boat","river","lake","spear"],"hide":["ice"]},{},
  gear={"show":["rod","handline","longline","trap"]},rules=[
  R('tas-hooks','validate',{"type":["boat","shore"],"hooks":{"gt":5}},"Rod and line: up to 5 hooks per line","Μέχρι 5 αγκίστρια ανά πετονιά",TG,"Tas. scalefish gear rules"),
  R('tas-setline','validate',{"gear":"longline","hooks":{"gt":15}},"Set line (licence): max 15 hooks, max 4 per boat, not at night","Παραγάδι (με άδεια): μέχρι 15 αγκίστρια, όχι νύχτα",TG,"Tas. scalefish gear rules"),
  R('tas-setline-night','warn',{"gear":"longline","time":"night"},"Set lines cannot be set at night","Όχι παραγάδι τη νύχτα",TG,"Tas. scalefish gear rules"),
  R('tas-spear-species','warn',{"type":"spear","species":["Acanthopagrus butcheri","Pentacerotidae"]},"Bream and boarfish may not be speared","Όχι ψαροτούφεκο σε bream και boarfish",TG,"Tas. scalefish gear rules")])

# ---------------- NEW ZEALAND ----------------
NZR='https://www.legislation.govt.nz/secondary-legislation/pco-drafted/2013/482/en/latest/'
MPI='https://www.mpi.govt.nz/fishing-aquaculture/recreational-fishing/fishing-rules-for-gear-methods-and-species/rules-for-fishing-gear-methods-and-measuring/'
P('NZ',[],{"country":"NZ","sub":None},["el","en"],{"order":["boat","shore","river","lake","spear"],"hide":["ice"]},
  {"boat":[card('vert','Βυθού','t.softjig','Tai Rubber','Slow jigging','Micro jigging','Jigging'),
           card('chum','t.chum_drift','Καθετή με ζωντανό','Ζωντανό δόλωμα'),
           card('troll','Συρτή αφρού','t.biggame','Συρτή με ζωντανό','Συρτή βυθού'),
           card('cast','Popping / stickbait','t.softjig','Spinning','Fly fishing')],
   "shore":[card('surf','Surf casting','Βυθού','Παραγάδι'),card('cast','t.softjig','Spinning','Jigging','Popping / stickbait'),
            card('apiko','Ζωντανό δόλωμα','Με πλωτήρα','Τσαπαρί')],
   "river":[card('fly','t.fly_nymph','t.fly_dry','t.fly_wet','t.fly_streamer','Fly fishing'),card('cast','Μικρό spinner (πέρκα)','Spinning')],
   "lake":[card('fly','t.fly_nymph','t.fly_streamer','t.fly_dry','Fly fishing'),card('cast','Τρόλινγκ','Συρτή με downrigger','Μικρό spinner (πέρκα)','Spinning')],
   "spear":SPEAR},
  [{"id":"nz-kontiki","label":{"el":"Παραγάδι με kontiki","en":"Kontiki longline"},"set":{"tech":"Παραγάδι","gear":"longline","deploy":"kontiki"}},
   {"id":"nz-drone","label":{"el":"Παραγάδι με drone","en":"Drone longline"},"set":{"tech":"Παραγάδι","gear":"longline","deploy":"drone"}},
   {"id":"nz-kite","label":{"el":"Παραγάδι με χαρταετό","en":"Kite longline"},"set":{"tech":"Παραγάδι","gear":"longline","deploy":"kite"}},
   {"id":"nz-harling","label":{"el":"Harling (συρτή με μύγα)","en":"Harling (trolled fly)"},"set":{"tech":"Τρόλινγκ","lure":"fly"}}],
  {"el":{},"en":{"t.chum_drift":"Stray-lining (burley trail)","t.softjig":"Softbaiting","Tai Rubber":"Slider / kabura","b-sardine":"Pilchard","b-horsemack":"Jack mackerel","b-chub":"Blue / slimy mackerel","b-clam":"Pipi / tuatua","Παραγάδι":"Longline (set line)","Τσαπαρί":"Sabiki"},"local":{}},
  {"B":["b-sardine","b-squid","b-fishstrip","b-mullet","b-clam","b-crab","b-mussel","b-prawn"],"V":["b-horsemack","b-chub","b-mullet","b-squid"],"L":["b-worm","b-insect"]},
  {"B":["sinker","free","single","multi","r-gang","surf","float"],"V":["sinker","free","float"]},
  ["soft","head","tai","slow","micro","jig","pencil","popper","skirt","troll","fly","minnow","spoon","spin"],
  {"show":["rod","handline","longline","net"]},
  [R('nz-setline-hooks','validate',{"gear":"longline","hooks":{"gt":25}},"Set line (incl. kontiki): max 25 hooks","Παραγάδι (και kontiki): μέχρι 25 αγκίστρια",NZR,"Fisheries (Amateur Fishing) Regulations 2013 reg 42(2) (as at 5 Apr 2026)"),
   R('nz-setline-person','validate',{"gear":"longline","lines":{"gt":1}},"Max 1 set line per person; max 2 per vessel","1 παραγάδι ανά άτομο· 2 ανά σκάφος",NZR,"reg 42(3)-(4); MPI: kontikis are set lines"),
   R('nz-setline-float','info',{"gear":"longline"},"Surface float marked with initials and surname; no set lines in marine reserves","Σημαδούρα με όνομα· όχι σε θαλάσσια καταφύγια",MPI,"MPI gear rules (reviewed 25.09.24); reg 42(1A)"),
   R('nz-deploy-drone','info',{"deploy":["drone","kite"]},"Drones and kites are not named in the amateur rules; set-line limits apply","Drone/χαρταετός δεν αναφέρονται· ισχύουν τα όρια παραγαδιού",NZR,"No mention in regs or MPI page",False),
   R('nz-spear-crays','warn',{"type":"spear","species":["Jasus","Sagmariasus verreauxi"]},"Rock lobster may not be speared","Ο αστακός δεν επιτρέπεται με ψαροτούφεκο",NZR,"reg 29(2)"),
   R('nz-spear-salmonids','warn',{"type":"spear","species":["Salmo","Oncorhynchus"]},"Salmon and trout may not be speared","Σολομός και πέστροφα όχι με ψαροτούφεκο",MPI,"MPI gear rules"),
   R('nz-paua-scuba','warn',{"scuba":True,"species":["Haliotis iris","Haliotis australis"]},"No underwater breathing apparatus while taking pāua","Όχι scuba για pāua",NZR,"reg 48(1)(a)"),
   R('nz-setnet','info',{"gear":"net"},"Set net ≤60 m, unbaited, one per person","Δίχτυ ≤60 μ., χωρίς δόλωμα, ένα ανά άτομο",MPI,"MPI gear rules"),
   R('nz-fresh-licence','info',{"type":["river","lake"]},"Freshwater sports fishing needs a Fish & Game licence (Taupō: DOC licence)","Χρειάζεται άδεια Fish & Game",MPI,"not read today",False)])

DOC='https://www.doc.govt.nz/parks-and-recreation/places-to-go/central-north-island/places/taupo-trout-fishery/other-pages/rules-and-regulation---what-you-need-to-know/'
P('NZ-TAUPO',["NZ"],{"country":"NZ","sub":"TAUPO","geo":"nz-taupo-district"},["el","en"],{"order":["river","lake","boat","shore"],"hide":["ice"]},
  {"river":[card('fly','t.fly_nymph','t.fly_dry','t.fly_wet','t.fly_streamer','Fly fishing')],
   "lake":[card('fly','t.fly_nymph','t.fly_streamer','Fly fishing'),card('cast','Τρόλινγκ','Συρτή με downrigger','Jigging','Spinning')]},
  bait={"L":[]},rules=[
  R('taupo-nobait','hide',{"type":["river","lake"],"bait":"*"},"Taupō: no bait, only artificial flies or lures","Taupō: όχι δόλωμα, μόνο μύγες ή τεχνητά",DOC,"Taupō Fishery Regulations 2004 / Anglers Notice 2026 No.2 (DOC page)"),
   R('taupo-flyonly','warn',{"type":"river","card":"cast"},"Most Taupō rivers are fly fishing only","Τα περισσότερα ποτάμια Taupō μόνο με μύγα",DOC,"DOC Taupō rules"),
   R('taupo-hooks','validate',{"hooks":{"gt":3}},"Max 3 flies or lures; hook gap ≤14 mm","Μέχρι 3 μύγες/τεχνητά· άνοιγμα ≤14 χιλ.",DOC,"DOC Taupō rules"),
   R('taupo-onerod','validate',{"lines":{"gt":1}},"Only one rod at a time","Μόνο ένα καλάμι",DOC,"DOC Taupō rules"),
   R('taupo-hours','warn',{"time":{"from":"00:00","to":"05:00"}},"Fishing only 05:00–24:00","Ψάρεμα μόνο 05:00–24:00",DOC,"DOC Taupō rules"),
   R('taupo-size','limit',{"species":["Oncorhynchus mykiss","Salmo trutta"],"size":{"min":35}},"Min 35 cm (snout to fork); bag 8 trout/day in most waters","Ελάχ. 35 εκ.· 8 πέστροφες/ημέρα",DOC,"DOC Taupō rules"),
   R('taupo-mouth','warn',{"geo":"nz-taupo-stream-mouth-200m","card":"cast"},"No trolling or jigging within 200 m of stream-mouth posts","Όχι συρτή/jigging εντός 200 μ. από εκβολές",DOC,"DOC Taupō rules"),
   R('taupo-licence','info',{},"Taupō fishing licence required","Απαιτείται άδεια Taupō",DOC,"DOC Taupō rules")])

# ---------------- SOUTH AFRICA ----------------
FAO='https://faolex.fao.org/docs/pdf/saf77701.pdf'
ORI='https://www.oritag.org.za/Content/UserContent/documents/Linefishing-regs-for-the-smart-phone-interactive.pdf'
GOVZA='https://www.gov.za/news/media-statements/forestry-fisheries-and-environment-clarifies-seasonal-closure-shad-south'
P('ZA',[],{"country":"ZA","sub":None},["el","en"],{"order":["shore","boat","spear","lake","river"],"hide":["ice"]},
  {"shore":[card('surf','Surf casting','Βυθού'),card('cast','Spinning','Popping / stickbait','t.softjig'),card('apiko','Ζωντανό δόλωμα','Με πλωτήρα')],
   "boat":[card('vert','Βυθού','Jigging','Καθετή με ζωντανό','Slow jigging'),card('troll','Συρτή αφρού','Συρτή με ζωντανό','t.biggame','Συρτή βυθού'),
           card('cast','Popping / stickbait','Spinning')],
   "lake":[card('bass','Soft plastic (black bass)','Texas / Carolina / Ned','Επιφάνειας (topwater)','Drop shot','Spinning'),
           card('bottom','Βυθού με δόλωμα','Feeder / κυπρίνος','Hair rig','Method feeder'),card('fly','Fly fishing','t.fly_nymph')],
   "spear":SPEAR},
  [{"id":"za-couta","label":{"el":"Συρτή με ζωντανό (couta)","en":"Bridled live bait (couta)"},"set":{"tech":"Συρτή με ζωντανό","rig":"r-gang"}}],
  {"el":{},"en":{"Surf casting":"Rock & surf angling","Βυθού":"Bottom fishing","Καθετή με καλαμαριέρες":"Chokka jigging","b-sardine":"Sardine / pilchard","b-squid":"Squid (chokka)","b-horsemack":"Maasbanker","b-mullet":"Mullet (harder)","b-yabby":"Sand / mud prawn"},"local":{}},
  {"B":["b-sardine","b-squid","b-redbait","b-mussel","b-bloodworm","b-yabby","b-octopus","b-mackerel","b-fishstrip"],"V":["b-mackerel","b-horsemack","b-mullet"],"L":["b-worm","b-bread","b-corn","b-pellet","b-boilie"]},
  {"B":["surf","sinker","single","multi","r-gang","float"],"V":["sinker","free","r-gang"]},
  ["spoon","minnow","popper","pencil","jig","skirt","egi","soft","head","slow"],
  {"show":["rod","handline"]},
  [R('za-hooks','validate',{"hooks":{"gt":10}},"Angling: max 10 hooks per line","Μέχρι 10 αγκίστρια ανά πετονιά",FAO,"MLRA Regs GNR 1111 (1998) reg 1 'angling'"),
   R('za-scuba','hide',{"scuba":True},"No breathing apparatus other than a snorkel","Μόνο αναπνευστήρας",FAO,"GNR 1111 reg 22(4)"),
   R('za-spear-estuary','hide',{"type":"spear","geo":"za-estuary"},"No spearfishing in estuaries","Όχι ψαροτούφεκο σε εκβολές",FAO,"GNR 1111 reg 22(14), 23(g)"),
   R('za-shad-closed','warn',{"species":["Pomatomus saltatrix"],"date":dr("10-01","11-30")},"Shad (elf) closed season 1 Oct–30 Nov","Κλειστή περίοδος shad 1/10–30/11",GOVZA,"DFFE statement 12 Sep 2025"),
   R('za-bag10','warn',{},"Overall bag limit 10 fish per person per day (species limits apply)","Συνολικό όριο 10 ψάρια/ημέρα",ORI,"ORI summary of linefish regs",False),
   R('za-galjoen','warn',{"species":["Dichistius capensis"],"date":dr("10-15","02-28")},"Galjoen closed 15 Oct–end Feb; 35 cm; 2/day","Galjoen κλειστή 15/10–τέλος Φεβ.",ORI,"ORI summary",False),
   R('za-prohibited','warn',{"species":["Polysteganus undulosus","Epinephelus lanceolatus","Epinephelus tukula","Cheilinus trilobatus","Latimeria chalumnae","Carcharodon carcharias","Rhincodon typus","Cetorhinus maximus","Pristidae","Syngnathidae","Polyprion americanus"]},"Prohibited species: release","Προστατευόμενο είδος: απελευθέρωση",ORI,"ORI summary",False),
   R('za-permit','info',{},"Recreational fishing permit required","Απαιτείται άδεια ερασιτεχνικής αλιείας",FAO,"GNR 1111 reg 22 (permit holders)",False)])

# ---------------- KOREA ----------------
KRM='https://www.nepla.ai/law/%EC%88%98%EC%82%B0%EC%9E%90%EC%9B%90%EA%B4%80%EB%A6%AC%EB%B2%95-%EC%8B%9C%ED%96%89%EB%A0%B9'
P('KR',[],{"country":"KR","sub":None},["el","en","ko"],{"order":["shore","boat","lake","ice","spear"],"hide":[]},
  {"shore":[card('apiko','Με πλωτήρα','Τσαπαρί'),card('cast','Καλαμαριέρα','Light / ultralight','Spinning'),card('surf','Surf casting','Βυθού')],
   "boat":[card('vert','Βυθού','Slow jigging','Tai Rubber','Drop shot','Τσαπαρί','Jigging'),card('cast','Καλαμαριέρα','Tip run'),card('octo','Σαλαγκιά')],
   "lake":[card('float','Με πλωτήρα','Απίκο'),card('bass','Soft plastic (black bass)','Drop shot','Texas / Carolina / Ned')],
   "ice":[card('ice','t.ice_bait')],"spear":SPEAR},
  [{"id":"kr-fukase","label":{"el":"Φουκασέ (ελεύθερος φελλός με μαλάγρα)","en":"Fukase (free float + chum)","local":"갯바위 찌낚시"},"set":{"tech":"Με πλωτήρα","rig":"r-freefloat","chum":True}},
   {"id":"kr-bungeo","label":{"el":"Κυπρίνος με απίκο και ζύμη","en":"Crucian pole + dough","local":"붕어 낚시 (떡밥)"},"set":{"tech":"Απίκο","bait":"b-bread"}}],
  {"el":{},"en":{"b-worm":"Ragworm"},"local":{"Με πλωτήρα":"찌낚시","Καλαμαριέρα":"에깅","Tip run":"팁런","Ika Metal":"이카메탈","Slow jigging":"슬로우 지깅","Tai Rubber":"타이라바","Drop shot":"다운샷","Βυθού":"바닥 낚시","Surf casting":"원투 낚시","Τσαπαρί":"카드채비 (사비키)","b-krill":"크릴","b-worm":"청갯지렁이","b-bread":"떡밥","r-freefloat":"전유동 채비"}},
  {"B":["b-krill","b-worm","b-prawn","b-squid","b-bread"],"V":["b-prawn","b-horsemack"],"L":["b-bread","b-worm","b-corn"]},
  {"B":["float","r-freefloat","multi","single","sinker"]},["egi","sutte","tai","slow","jig","soft","head","sabiki"],{"show":["rod","handline"]},
  [R('kr-nonfisher-gear','warn',{"gear":["net","trap","longline"]},"Non-fishers: only listed small gear, one of each kind; no powered gear or fish-attracting lights","Μη αλιείς: μόνο μικρά εργαλεία, ένα από κάθε είδος",KRM,"수산자원관리법 시행령 제7조의2 (mirror text, 시행 2026-07-01; law.go.kr not readable)",False),
   R('kr-scuba','warn',{"scuba":True},"Diving gear beyond mask, snorkel, suit and fins is not allowed for non-fishers","Μόνο μάσκα, αναπνευστήρας, στολή, βατραχοπέδιλα",KRM,"시행령 제7조의2 제1항제2호 (mirror)",False)],nrb=True)

# ---------------- SEA ----------------
for cc,lang,extra in [('TH','th',{"lake":[card('bottom','Βυθού με δόλωμα','Feeder / κυπρίνος'),card('bass','Επιφάνειας (topwater)','Spinning','Soft plastic (black bass)')]}),
                      ('PH','tl',{}),('ID','id',{})]:
    cards={"boat":[card('cast','Popping / stickbait','Spinning'),card('vert','Jigging','Slow jigging','Βυθού','Τσαπαρί'),card('troll','Συρτή αφρού','t.biggame')],
           "shore":[card('cast','Spinning','Popping / stickbait'),card('surf','Βυθού','Πεταχτάρι (πετονιά χειρός)')],"spear":SPEAR}
    cards.update(extra)
    order=["boat","lake","shore","spear"] if cc=='TH' else ["boat","shore","spear","lake"]
    P(cc,[],{"country":cc,"sub":None},["el","en"],{"order":order,"hide":["ice"]},cards,
      labels={"el":{},"en":{"Popping / stickbait":"GT popping"},"local":{}},
      bait={"B":["b-squid","b-sardine","b-prawn","b-fishstrip"],"V":["b-horsemack","b-sardine"],"L":["b-bread","b-pellet","b-worm"]},
      lures=["popper","pencil","jig","slow","minnow","skirt","soft","spoon"],gear={"show":["rod","handline"]},rules=[],nrb=True)
print('ok')

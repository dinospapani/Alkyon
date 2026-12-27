/* Alkyon · m-fishctx-data (19/12/2026): πλαίσιο ψαρέματος (ΠΟΥ · ΑΠΟ ΠΟΥ · ΠΩΣ) δίπλα στο παλιό `prof`.
   Συμβόλαιο Σ1: το `prof` μένει με τις 4 τιμές (boat/shore/lake/spear) παντού — έξοδος, ψάρι, payload ασφαλείας, ρολόγια.
   Τα νέα πεδία (env, water, platform, how, vesselId, ctxSource) είναι ΠΡΟΑΙΡΕΤΙΚΑ και γράφονται μόνο σε νέες εγγραφές.
   Καθαρή λογική (χωρίς DOM): φορτώνεται στον browser (window.AK.fishCtx) και στα unit tests (module.exports). Καμία οθόνη δεν αλλάζει εδώ. */
(function(root,factory){ var F=factory(); if(typeof module==='object'&&module.exports) module.exports=F; else { root.AKFishCtx=F; if(root.AK) root.AK.fishCtx=F; } })(this,function(){
'use strict';
var FRESH={lake:1,river:1,stream:1,reservoir:1,canal:1,ice:1,fresh:1,'fresh-unknown':1};
var AFLOAT={boat:1,rib:1,kayak:1,float:1};
var ASHORE={shore:1,bank:1,wade:1,rocks:1,beach:1};
var GEAR={net:1,ll:1,trap:1};
var HOWS=['rod','spear','net','ll','trap'];
/* ίδια τιμή σε όλες τις γλώσσες (όπως το nc262): το «Κλουβί» αντικαθιστά το «Ζεμπίλι / παγίδα» σε νέες εγγραφές */
var TECH={net:'Δίχτυ',ll:'Παραγάδι',trap:'Κλουβί'};
/* όλες οι παλιές τιμές του tech που σημαίνουν παθητικό εργαλείο (διαβάζονται πάντα) */
var TECH_IN={'δίχτυ':'net','δίχτυα':'net','net':'net','nets':'net','παραγάδι':'ll','παραγάδια':'ll','longline':'ll','κλουβί':'trap','κλουβιά':'trap','ζεμπίλι / παγίδα':'trap','ζεμπίλι':'trap','παγίδα':'trap','trap / pot':'trap','trap':'trap','pot':'trap','pots':'trap'};
function techType(t){ if(t==null) return null; return TECH_IN[String(t).trim().toLowerCase()]||null; }
function isFresh(w){ return !!FRESH[w]; }
/* Σ1: ο ΕΝΑΣ μεταφραστής προς το παλιό prof */
function legacyProf(water,platform,how){
  if(how==='spear') return 'spear';
  if(water&&isFresh(water)) return 'lake';
  if(water==='sea'){ if(AFLOAT[platform]) return 'boat'; if(ASHORE[platform]) return 'shore'; if(GEAR[how]) return 'boat'; if(platform==='spear') return 'spear'; return null; }
  return null; }
var PROF_CTX={boat:{env:'sea',water:'sea',platform:'boat'},shore:{env:'sea',water:'sea',platform:'shore'},lake:{env:'fresh',water:'fresh-unknown',platform:'unknown'},spear:{env:'sea',water:'sea',platform:'unknown'}};
function howOf(rec){ if(!rec) return null; if(HOWS.indexOf(rec.how)>=0) return rec.how; if(rec.gt&&GEAR[rec.gt]) return rec.gt; if(rec.gear){ var t=techType(rec.tech); return t||'net'; } if(rec.prof==='spear') return 'spear'; var tt=techType(rec.tech); if(tt) return tt; return rec.prof?'rod':null; }
/* resolve: τα νέα πεδία αν υπάρχουν· αλλιώς από το prof (παλιές εγγραφές). Ποτέ δεν αλλάζει την εγγραφή. */
function resolve(rec){ rec=rec||{}; var p=rec.prof, base=PROF_CTX[p]||null, how=howOf(rec);
  var water=rec.water||(base&&base.water)||null, platform=rec.platform||(base&&base.platform)||'unknown';
  var env=rec.env||(water?(isFresh(water)?'fresh':'sea'):null);
  var prof=p&&PROF_CTX[p]?p:legacyProf(water,platform,how);
  return {env:env,water:water,platform:platform,how:how,vesselId:rec.vesselId||null,ctxSource:rec.ctxSource||(rec.water||rec.platform||rec.how?'rec':'legacy'),prof:prof}; }
/* νέα εγγραφή: γράφει τα πεδία που λείπουν, από το prof της (που γράφεται όπως σήμερα). Δεν αγγίζει ό,τι υπάρχει ήδη. */
function stamp(rec,o){ if(!rec||typeof rec!=='object'||!PROF_CTX[rec.prof]) return rec; o=o||{};
  var r=resolve(rec); ['env','water','platform'].forEach(function(k){ if(rec[k]==null&&r[k]!=null) rec[k]=r[k]; });
  if(rec.how==null&&r.how) rec.how=r.how;
  if(rec.vesselId==null&&o.vesselId) rec.vesselId=o.vesselId;
  if(rec.ctxSource==null) rec.ctxSource=o.src||'prof';
  return rec; }
var L={
  sea:['Θάλασσα','Sea'],lake:['Λίμνη / φράγμα','Lake / reservoir','Λίμνη','Lake'],river:['Ποτάμι / κανάλι','River / canal','Ποτάμι','River'],ice:['Πάγος','Ice'],
  boat:['Σκάφος','Boat'],boatFresh:['Βάρκα','Boat'],rib:['Φουσκωτό (RIB)','RIB'],kayak:['Καγιάκ','Kayak'],float:['Float tube','Float tube'],shore:['Ακτή','Shore'],bank:['Όχθη','Bank'],wade:['Μέσα στο νερό','Wading'],
  rod:['Καλάμι','Rod'],spear:['Ψαροντούφεκο','Spearfishing'],net:['Δίχτυ','Net'],ll:['Παραγάδι','Longline'],trap:['Κλουβί','Pot'],gearAll:['Δίχτυ / παραγάδι / κλουβί','Net / longline / pot'],
  where:['ΠΟΥ','WHERE'],fromWhere:['ΑΠΟ ΠΟΥ','FROM WHERE'],how:['ΠΩΣ','HOW'],entry:['Μπαίνεις από','You enter from'],buoy:['Σημαδούρα','Buoy'],buddy:['Με ζευγάρι','With a buddy'],
  myBoats:['Τα σκάφη μου','My boats'],boatsN:['Σκάφη ({n})','Boats ({n})'],inLimits:['Μέσα στα όριά σου · {boat}','Within your limits · {boat}'],
  firstTime:['Πρώτη φορά με {what} · όρια …','First time on a {what} · limits …'],pick:['Διάλεξε από πού θα ψαρέψεις · αλλάζει τα όρια ασφαλείας','Choose where you fish from · it changes the safety limits'],
  offshore:['Άνεμος από τη στεριά: σε τραβά προς τα ανοιχτά','Offshore wind: it pushes you out to sea'],soloSpear:['Η ειδοποίηση δεν αποτρέπει τη λιποθυμία. Μην καταδύεσαι μόνος.','The alert cannot prevent a blackout. Don\u2019t dive alone.'],
  daylight:['Μόνο με φως ημέρας · τη νύχτα απαγορεύεται','Daylight only · not allowed at night'],damClosed:['Απαγορεύεται η αλιεία · {dam} κλειστό {range}','Fishing not allowed · {dam} closed {range}'],
  indicative:['Ενδεικτικά όρια — η απόφαση να βγεις είναι πάντα δική σου','Indicative limits — the decision to go out is always yours'],
  gearLaw:['Η καταγραφή δεν νομιμοποιεί το εργαλείο· έλεγξε την ισχύουσα νομοθεσία.','Logging does not make the gear legal; check the regulations in force.']
};
function label(key,en,short,vars){ var a=L[key]; if(!a) return key; var s=en?(short&&a[3]?a[3]:a[1]):(short&&a[2]?a[2]:a[0]); if(vars) Object.keys(vars).forEach(function(k){ s=s.replace('{'+k+'}',vars[k]); }); return s; }
return {legacyProf:legacyProf,resolve:resolve,stamp:stamp,howOf:howOf,techType:techType,TECH:TECH,LABELS:L,label:label,HOWS:HOWS.slice(),isFresh:isFresh};
});

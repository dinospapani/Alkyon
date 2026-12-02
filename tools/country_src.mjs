/* Alkyon 1.14.118 · βλ. tools/country_build.py. Natural Earth 1:10m (world-atlas) → ctry.json με ISO alpha-2. Περιοχές χωρίς κωδικό ISO: στη χώρα που ανήκουν (X). Το Κόσσοβο και οι ύφαλοι χωρίς κωδικό παραλείπονται. */
import fs from 'fs'; import {feature} from 'topojson-client'; import c from 'i18n-iso-countries';
const t=JSON.parse(fs.readFileSync('node_modules/world-atlas/countries-10m.json'));
const fc=feature(t,t.objects.countries); const out=[]; const miss=[];
for(const f of fc.features){ const X={'Dhekelia':'CY','Akrotiri':'CY','N. Cyprus':'CY','Cyprus U.N. Buffer Zone':'CY','Somaliland':'SO','USNB Guantanamo Bay':'CU','Siachen Glacier':'IN','Baikonur':'KZ','Indian Ocean Ter.':'AU','Coral Sea Is.':'AU','Clipperton I.':'FR'}; let a2=f.id?c.numericToAlpha2(f.id):X[f.properties.name]||null; if(!a2){ miss.push(f.properties.name+':'+f.id); continue; } out.push({c:a2.toLowerCase(),g:f.geometry}); }
fs.writeFileSync('ctry.json',JSON.stringify(out)); console.log(out.length,'missing',miss.join(', '));

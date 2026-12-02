/* Alkyon 1.14.118 · χώρα από τη θέση, για όλο τον κόσμο, χωρίς internet (worldwide, audit §2.4).
   country.bin (~100 KB): πλέγμα 0,1° με τον κωδικό χώρας (ISO 3166-1) από τα σύνορα του Natural Earth 1:10m (δημόσιο κτήμα, μέσω world-atlas).
   Στη θάλασσα: η πλησιέστερη στεριά ως ~200 ναυτικά μίλια (χοντρική προσέγγιση της ΑΟΖ). Πιο μακριά: '' (ανοιχτή θάλασσα).
   Η Κύπρος και η Ελλάδα μένουν με τον λεπτομερή κώδικα του AK.region (core.js)· αυτό το αρχείο απαντά μόνο για τις άλλες χώρες.
   Φορτώνεται μόνο την πρώτη φορά που χρειάζεται. at(): κωδικός, '' (ανοιχτή θάλασσα) ή null (δεν φορτώθηκε ακόμα). Χτίζεται με tools/country_build.py. */
(function(){
'use strict';
var R=0, W=0, H=0, codes=null, rows=null, st=0; /* st: 0 όχι ακόμα, 1 φορτώνει, 2 έτοιμο, 3 απέτυχε */
function parse(buf){ var u=new Uint8Array(buf); if(u[0]!==65||u[1]!==75||u[2]!==67||u[3]!==84) throw new Error('bad country.bin');
  R=u[4]|(u[5]<<8); var n=u[6], p=7; W=360*R; H=180*R; codes=['']; for(var i=0;i<n;i++){ codes.push(String.fromCharCode(u[p],u[p+1])); p+=2; }
  function vi(){ var x=0, s=0, b; do{ b=u[p++]; x+=(b&127)*Math.pow(2,s); s+=7; }while(b&128); return x; }
  rows=new Array(H);
  for(var y=0;y<H;y++){ var k=vi(), ends=new Int32Array(k), val=new Uint8Array(k), acc=0; for(var j=0;j<k;j++){ acc+=vi(); ends[j]=acc; val[j]=u[p++]; } rows[y]=[ends,val]; }
  st=2; }
function load(){ if(st===1||st===2) return; st=1;
  fetch('country.bin').then(function(r){ if(!r.ok) throw 0; return r.arrayBuffer(); }).then(function(b){ parse(b); try{ window.dispatchEvent(new Event('alkyon-country')); }catch(e){} })
  .catch(function(){ st=3; setTimeout(function(){ if(st===3) st=0; },60000); }); }
function at(lat,lon){ if(lat==null||lon==null||isNaN(lat)||isNaN(lon)) return null; if(st!==2){ load(); return null; }
  lat=+lat; lon=((+lon+180)%360+360)%360-180; if(!(lat>=-90&&lat<=90)) return null;
  var y=Math.min(H-1,Math.max(0,Math.floor((90-lat)*R))), x=Math.min(W-1,Math.floor((lon+180)*R)), r=rows[y], e=r[0], lo=0, hi=e.length-1;
  while(lo<hi){ var m=(lo+hi)>>1; if(e[m]<=x) lo=m+1; else hi=m; }
  return codes[r[1][lo]]||''; }
window.AlkyonCountry={at:at,load:load,ready:function(){ return st===2; },_parse:parse};
})();

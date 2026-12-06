/* Alkyon 4 · cond-turns (6/12/2026, 1.14.152, Dinos 12:51 «Ναι όλα»): ίδιος τρόπος με την πίεση (καμπές, αλλαγή 24 ωρών) και για τις άλλες συνθήκες.
   - Άνεμος: καμπή έντασης (πριν άλλαξε ≥ 4 kn μέσα σε 6 ώρες, μετά γύρισε ≥ 2 kn), γύρισμα κατεύθυνσης ≥ 45° τις 3 ώρες πριν (με άνεμο ≥ 4 kn), αλλαγή 3 ωρών.
   - Θερμοκρασία νερού: αλλαγή 24 και 3 ωρών, καμπή (≥ 0,3 °C πριν, ≥ 0,1 °C μετά).
   - Ρεύμα (όπου υπάρχει, Open-Meteo Marine): ένταση σε κόμβους, καμπή (≥ 0,2 kn / 0,1 kn), γύρισμα κατεύθυνσης ≥ 45° (με ρεύμα ≥ 0,2 kn).
   - Η παλίρροια μένει πληροφορία (στη Μεσόγειο εύρος ~0,3 m).
   Κρατιέται στο ψάρι ως b.cdyn = {v, wind, sst, cur, at}. Μόνο ένδειξη και στατιστικά· ο Δείκτης δεν αλλάζει. Τιμές ως τη στιγμή του ψαριού. */
(function(G){
'use strict';
var H=3600000, MIN=60000, V=1, PD=G.AlkyonPdyn;
function num(v){ return (typeof v==='number'&&isFinite(v))?v:null; }
function r1(v){ return v==null?null:(Math.round(v*10)/10)||0; }
function turnDeg(a,b){ return ((b-a+540)%360)-180; }
/* S = {t:[ms], key:[τιμές]} → [[ms,v]] ως τη στιγμή ms (με πολλαπλασιαστή k, π.χ. km/h → kn) */
function ser(S,key,ms,k){ var a=S&&S[key], out=[]; if(!a||!S.t) return out; S.t.forEach(function(t,i){ var v=num(a[i]); if(v!=null&&t<=ms+1) out.push([t,v*(k||1)]); }); return out.sort(function(x,y){ return x[0]-y[0]; }); }
/* στη στιγμή ms· ανάμεσα σε δύο ώρες, όταν η επόμενη ώρα είναι μετά το ψάρι (κόβεται), μένει η τελευταία τιμή (≤ 1 ώρα πριν) */
function at(s,ms){ var v=PD?PD.valAt(s,ms):null; if(v==null&&s.length){ var l=s[s.length-1]; if(ms>=l[0]&&ms-l[0]<=H) v=l[1]; } return v; }
function lastTurn(s,ms,prom,rev){ if(!PD||s.length<3) return null; var tt=PD.turns(s,{prom:prom,rev:rev,win:2*H}).filter(function(x){ return x.t<ms&&ms-x.t<=6*H; }); if(!tt.length) return null;
  var x=tt[tt.length-1], v=at(s,ms); return {k:x.k,t:x.t,ago:Math.round((ms-x.t)/MIN),d:v==null?null:r1(v-x.v)}; }
/* γύρισμα κατεύθυνσης: η πρώτη ώρα των 3 ωρών πριν όπου η κατεύθυνση απέχει ≥ 45° από την αρχή (και ο άνεμος/ρεύμα ήταν ≥ min) */
function shift(S,sk,dk,ms,k,min){ var sp=ser(S,sk,ms,k), dr=ser(S,dk,ms,1); if(dr.length<2) return null; var a=dr.filter(function(q){ return q[0]>=ms-3*H-1; }); if(a.length<2) return null;
  var d0=a[0][1], s0=at(sp,a[0][0]); if(s0==null||s0<min) return null;
  for(var i=1;i<a.length;i++){ var dd=turnDeg(d0,a[i][1]), si=at(sp,a[i][0]); if(si!=null&&si>=min&&Math.abs(dd)>=45) return {from:Math.round(d0),to:Math.round(a[i][1]),deg:Math.round(dd),t:a[i][0],ago:Math.round((ms-a[i][0])/MIN)}; }
  return null; }
function wind(S,ms){ var s=ser(S,'wind_speed_10m',ms); if(s.length<4) return null; var v=at(s,ms), v3=at(s,ms-3*H);
  return {w:r1(v),d3:v!=null&&v3!=null?r1(v-v3):null,turn:lastTurn(s,ms,4,2),shift:shift(S,'wind_speed_10m','wind_direction_10m',ms,1,4)}; }
function sst(S,ms){ var s=ser(S,'sea_surface_temperature',ms); if(s.length<4) return null; var v=at(s,ms), v3=at(s,ms-3*H), v24=at(s,ms-24*H);
  return {c:r1(v),d3:v!=null&&v3!=null?r1(v-v3):null,d24:v!=null&&v24!=null?r1(v-v24):null,turn:lastTurn(s,ms,0.3,0.1)}; }
var KMH=1/1.852;
function cur(S,ms){ var s=ser(S,'ocean_current_velocity',ms,KMH); if(s.length<4) return null; var v=at(s,ms), v3=at(s,ms-3*H);
  return {kn:r1(v),d3:v!=null&&v3!=null?r1(v-v3):null,turn:lastTurn(s,ms,0.2,0.1),shift:shift(S,'ocean_current_velocity','ocean_current_direction',ms,KMH,0.2)}; }
function cdynOf(S,ms){ var o={v:V,wind:wind(S,ms),sst:sst(S,ms),cur:cur(S,ms),at:Date.now()}; if(!o.wind&&!o.sst&&!o.cur) o.na=1; return o; }

/* ---------- κείμενα ---------- */
function T(el,en){ return (G.AK&&G.AK.EN)||G.LANG==='en'?en:el; }
function nm(x,d){ return String(Math.abs(d!=null?Math.round(x*Math.pow(10,d))/Math.pow(10,d):x)).replace('.',T(',','.')); }
function sg(x){ return x>0?'+':x<0?'−':'±'; }
var COMP_EL=['Β','ΒΑ','Α','ΝΑ','Ν','ΝΔ','Δ','ΒΔ'], COMP_EN=['N','NE','E','SE','S','SW','W','NW'];
function dn(d){ return (T('el','en')==='en'?COMP_EN:COMP_EL)[Math.round((((d%360)+360)%360)/45)%8]; }
function hm(t,tz){ return new Date(t+(tz||0)*MIN).toISOString().slice(11,16); }
function ago(m){ return PD&&PD.agoTxt?PD.agoTxt(m):m+'′'; }
function turnTxt(tn,unit,tz,word){ if(!tn) return ''; return (tn.k==='peak'?T('μετά από κορυφή ','after a peak ')+word[0]:T('μετά από πάτο ','after a low ')+word[1])+' '+hm(tn.t,tz)+(tn.d!=null?' ('+sg(tn.d)+nm(tn.d,1)+' '+unit+')':''); }
function shiftTxt(sh,tz){ if(!sh) return ''; return T('γύρισε ','turned ')+Math.abs(sh.deg)+'° '+dn(sh.from)+' → '+dn(sh.to)+' '+T('στις ','at ')+hm(sh.t,tz)+' ('+T('πριν ','')+ago(sh.ago)+T(')',' ago)'); }
function windTxt(w,tz){ if(!w) return ''; var s=[]; if(w.shift) s.push(shiftTxt(w.shift,tz)); if(w.turn) s.push(turnTxt(w.turn,'kn',tz,[T('έντασης','in strength'),T('έντασης','in strength')])); if(w.d3!=null&&Math.abs(w.d3)>=2) s.push((w.d3>0?T('δυνάμωσε ','built ')+nm(w.d3,1):T('έπεσε ','dropped ')+nm(w.d3,1))+T(' kn σε 3 ώρες',' kn in 3 h')); return s.join(' · ')||T('χωρίς αλλαγή','no change'); }
function sstTxt(x,tz){ if(!x) return ''; var s=[]; if(x.d24!=null) s.push(T('24 ώρες ','24 h ')+sg(x.d24)+nm(x.d24,1)+' °C'); if(x.d3!=null&&Math.abs(x.d3)>=0.2) s.push(T('3 ώρες ','3 h ')+sg(x.d3)+nm(x.d3,1)+' °C'); if(x.turn) s.push(turnTxt(x.turn,'°C',tz,['','']).replace('  ',' ')); return s.join(' · ')||T('σταθερή','steady'); }
function curTxt(x,tz){ if(!x) return ''; var s=[]; if(x.kn!=null) s.push(nm(x.kn,1)+' kn'); if(x.shift) s.push(shiftTxt(x.shift,tz)); if(x.turn) s.push(turnTxt(x.turn,'kn',tz,[T('έντασης','in strength'),T('έντασης','in strength')])); return s.join(' · '); }

/* ---------- Πρόγνωση: ανά ώρα, μόνο μοντέλο (πληροφορία) ---------- */
var memo=typeof WeakMap!=='undefined'?new WeakMap():null;
function fcCond(fc){ if(!fc||!fc.days) return {}; if(memo&&memo.has(fc)) return memo.get(fc); var tz=fc.tz||0, S={t:[],wind_speed_10m:[],wind_direction_10m:[],sea_surface_temperature:[]};
  fc.days.forEach(function(d){ (d.hours||[]).forEach(function(q){ if(!q.t) return; S.t.push(Date.parse(q.t+':00Z')-tz*MIN); S.wind_speed_10m.push(num(q.wind)); S.wind_direction_10m.push(num(q.dir)); S.sea_surface_temperature.push(num(q.sst)); }); });
  var out={}; S.t.forEach(function(t){ out[t]={wind:wind(S,t),sst:sst(S,t)}; }); if(memo) memo.set(fc,out); return out; }

var API={V:V,wind:wind,sst:sst,cur:cur,cdynOf:cdynOf,windTxt:windTxt,sstTxt:sstTxt,curTxt:curTxt,shiftTxt:shiftTxt,fcCond:fcCond,dn:dn};
G.AlkyonCdyn=API;
if(!G.document||!G.AK) return;
var B=G.AK; B.cdyn=API;
/* ξαναϋπολογισμός: με την ίδια κλήση της πίεσης (pdyn.js), και θάλασσα (νερό, ρεύμα) */
if(B.pdynVars){ B.pdynVars(['wind_speed_10m','wind_direction_10m'],['sea_surface_temperature','ocean_current_velocity','ocean_current_direction']);
  B.pdynHook(function(b,S,ms){ return {cdyn:S?cdynOf(S,ms):{v:V,na:1,at:Date.now()}}; });
  B.pdynNeed(function(b){ return !(b.cdyn&&b.cdyn.v===V); }); }
})(typeof window!=='undefined'?window:globalThis);

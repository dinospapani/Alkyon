"""Κοινά βοηθητικά των νέων ενοτήτων κάρτας καιρού (m-wxcard-on, m-trip-wxcard, m-map-declutter): ίδια με τα _wb* του m-map-wxcard β,
σε δικό τους αρχείο ώστε κάθε ενότητα να τρέχει μόνη της και το CI να τις μοιράζει (ci-shards)."""
import datetime as _wfd, urllib.parse as _wfu
from fakeom import val as _wfval
def _wfv(v,i,off):   # καταιγίδα στις ώρες +30/+31, ήπιος άνεμος / κύμα αλλού
    vl=v.lower()
    if 'code' in vl: return 95 if off in (30,31) else 1
    if 'precip' in vl or vl=='rain': return 6.0 if off in (30,31) else 0
    if 'gust' in vl: return 9+((off//5)%4)
    if 'wind_speed' in vl: return 4+((off//6)%4)
    if 'wave_height' in vl: return round(0.2+((off//8)%3)*0.1,2)
    return _wfval(v,i,off)
# Μ13.37: σταθερή ώρα (σήμερα 08:03 UTC) για tests που κρίνουν «τώρα» ή «την ίδια μέρα». Μετακινείται ΚΑΙ το ρολόι της σελίδας ΚΑΙ των ψεύτικων απαντήσεων· τα χρονόμετρα μένουν αληθινά
_wfOff=[0.0]
def _wfClock(c,on=True,hh=8):
    _r=_wfd.datetime.now(_wfd.timezone.utc); _wfOff[0]=(_r.replace(hour=hh,minute=3,second=0,microsecond=0)-_r).total_seconds() if on else 0.0
    if on: c.add_init_script("{ const D=Date, R=D.now.bind(D), O=%d; window.Date=class Date extends D{ constructor(...a){ if(a.length) super(...a); else super(R()+O); } static now(){ return R()+O; } }; }"%round(_wfOff[0]*1000))
def _wfUtc(): return _wfd.datetime.now(_wfd.timezone.utc)+_wfd.timedelta(seconds=_wfOff[0])
def _wfresp(route):
    q=dict(_wfu.parse_qsl(_wfu.urlparse(route.request.url).query)); lats=str(q.get('latitude','34.7')).split(','); lons=str(q.get('longitude','32.5')).split(',')
    hv=[x for x in q.get('hourly','').split(',') if x]; cv=[x for x in q.get('current','').split(',') if x]
    now=_wfUtc().replace(minute=0,second=0,microsecond=0); ph=int(q.get('past_hours',0) or 0)+24*int(q.get('past_days',0) or 0); st=now-_wfd.timedelta(hours=ph)
    n=(int(q.get('forecast_hours',0) or 0) or 24*int(q.get('forecast_days',3) or 3))+ph; ts=[(st+_wfd.timedelta(hours=k)).strftime('%Y-%m-%dT%H:%M') for k in range(n)]; out=[]
    for i,(la,lo) in enumerate(zip(lats,lons)):
        o={'latitude':float(la),'longitude':float(lo),'utc_offset_seconds':0,'timezone':'GMT'}
        if hv: o['hourly']=dict([('time',ts)]+[(v,[_wfv(v,i,k-ph) for k in range(n)]) for v in hv])
        if cv: o['current']=dict([('time',now.strftime('%Y-%m-%dT%H:%M'))]+[(v,_wfv(v,i,0)) for v in cv])
        out.append(o)
    route.fulfill(json=out if len(out)>1 else out[0])
_wfI="localStorage.setItem('alkyon-v4-mapui',JSON.stringify('clean'));localStorage.setItem('alkyon-v4-limtip','true');localStorage.setItem('alkyon-pin-hint','true');if(!sessionStorage.__wf){sessionStorage.__wf=1;localStorage.setItem('alkyon-limits',JSON.stringify({wind:9,wave:0.5,gust:14}));}"
_wfK="if(!sessionStorage.__wfk){sessionStorage.__wfk=1;localStorage.setItem('alkyon-v4-wxcard','true');}"
# ΔΗΛΩΜΕΝΗ ΑΛΛΑΓΗ m-own-zone: η ετικέτα των τελειών πατιέται και έπεφτε σε σημεία που πατούν παλιά tests· εκεί κλειστή, δοκιμάζεται στη δική της ενότητα (window.__ozOn)
_wfON="""async()=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)); if(!window.__ozOn&&AK.flag&&!AK.__oz0){ const f=AK.flag; AK.__oz0=1; AK.flag=k=>k==='ownzone'?false:f(k); } const b=[...document.querySelectorAll('.mchips .mchip')]; b[0].click(); await W(400); b[1].click(); for(let k=0;k<60;k++){ await W(250); const w=window.AlkyonWindMap; if(document.body.classList.contains('wxtopon')&&w&&w.hours().length&&AK.wxTop.series()) break; } await W(900); return true; }"""
_wfGO="async(ll)=>{ const W=ms=>new Promise(z=>setTimeout(z,ms)), m=AlkyonCore.map(); AK.depthAt=()=>Promise.resolve(42.4); m.setView(ll,ll[2],{animate:false}); await W(700); for(let k=0;k<3;k++){ const x=AK.crossLL||AK.crossAt(), c=m.getCenter(); m.setView([c.lat+ll[0]-x.lat,c.lng+ll[1]-x.lng],ll[2],{animate:false}); await W(500); } await W(1500); AK.wxCard.sync(); AK.ownZone.sync(); return 1; }"

"""Alkyon · m-ci-speed-a (Dinos 19/12, σημείο 1): κοινή επανάληψη του page.goto για tests/run.py και tests/run_env.py."""

# m-ci-speed-a (Dinos 19/12, σημείο 1): ΜΙΑ αυτόματη επανάληψη του page.goto ΜΟΝΟ όταν λήγει ο χρόνος ή πέφτει το δίκτυο
# (TimeoutError / net::ERR_*). Ποτέ σε assert ή σε σφάλμα JS της σελίδας (αυτά δεν περνούν από το goto). Κάθε επανάληψη
# γράφεται στο log («goto retry») και μετριέται στη σύνοψη («goto retries: N»). Οι έλεγχοι δεν αλλάζουν.
GOTO_RETRY=[]
def goto_net(e):
    n=type(e).__name__; m=str(e)
    return n=='TimeoutError' or ('Timeout' in m and 'exceeded' in m) or 'net::ERR_' in m
def _track(pg):
    pend=getattr(pg,'_alkpend',None)
    if pend is None:
        pend={}
        try:   # ποια αιτήματα έμειναν ανοιχτά όταν λήγει ο χρόνος (διάγνωση, όπως το _goto_diag του m-timeline)
            pg.on('request',lambda r: pend.__setitem__(id(r),(r.url,r.resource_type,__import__('time').time()))); pg.on('requestfinished',lambda r: pend.pop(id(r),None)); pg.on('requestfailed',lambda r: pend.pop(id(r),None))
        except Exception: pass
        try: pg._alkpend=pend
        except Exception: pass
    return pend
def _retry(pg,orig,url,a,kw):
    try: return orig(url,*a,**kw)
    except Exception as e:
        if not goto_net(e): raise
        _now=__import__('time').time(); _pv=list(_track(pg).values())
        op=['%s %s %.0f″'%(rt,u.split('/')[-1][:40],_now-t0) for (u,rt,t0) in _pv[:40]]+(['… +%d'%(len(_pv)-40)] if len(_pv)>40 else [])
        try:   # διάγνωση: απαντά ο τοπικός server έξω από τον browser; (αν ναι, το κόλλημα είναι στον browser/στη δρομολόγηση)
            import urllib.request, urllib.parse, time as _t; t0=_t.time(); pu=urllib.parse.urlsplit(str(url))
            with urllib.request.urlopen('%s://%s/version.js'%(pu.scheme,pu.netloc),timeout=5) as rr: probe='server %d σε %.1f″'%(rr.status,_t.time()-t0)
        except Exception as pe: probe='server ΔΕΝ απαντά: '+type(pe).__name__
        op.append(probe)
        op.append('js: '+_js_where(pg))
        GOTO_RETRY.append(str(url)[:120]); print('  goto retry ('+type(e).__name__+'): '+str(url)[:120]+' · '+str(e).splitlines()[0][:120]+' · ανοιχτά: '+repr(op))
        # CI 50512903552: ξανά με «load» κόλλησε πάλι στο ίδιο ανοιχτό αίτημα → η επανάληψη περιμένει το DOM (όπως το _goto_diag)·
        # οι έλεγχοι από κάτω έχουν ούτως ή άλλως τη δική τους αναμονή
        kw=dict(kw); kw['wait_until']='domcontentloaded'
        return orig(url,*a,**kw)
import os as _os
JSDIAG=_os.environ.get('ALK_NETLOG')=='1'
def _js_arm(pg):
    """Με [netlog]: ο Debugger ενεργός από πριν (το Debugger.enable δεν περνά όσο το JS είναι απασχολημένο)."""
    if not JSDIAG or getattr(pg,'_alkcdp',None) is not None: return
    try:
        cdp=pg.context.new_cdp_session(pg); got=[]
        cdp.on('Debugger.paused',lambda ev: got.append(ev))
        cdp.send('Debugger.enable'); pg._alkcdp=(cdp,got)
    except Exception: pg._alkcdp=False
def _js_where(pg):
    """m-ci-speed-c: το net-log έδειξε ότι κανένα τοπικό αίτημα δεν άργησε → μάλλον η σελίδα (JS) είναι απασχολημένη.
    Παύση του JS μέσω CDP και οι πρώτες γραμμές της στοίβας: πού βρίσκεται ο κώδικας τη στιγμή του κολλήματος."""
    a=getattr(pg,'_alkcdp',None)
    if not a: return 'χωρίς διάγνωση JS (μόνο με [netlog])'
    cdp,got=a
    try:
        del got[:]; cdp.send('Debugger.pause')
        for _ in range(10):
            if got: break
            pg.wait_for_timeout(300)
        if not got: return 'δεν σταμάτησε σε 3″ (δεν τρέχει JS)'
        fr=got[0].get('callFrames') or []
        out=' ← '.join('%s@%s:%s'%(f.get('functionName') or '(anon)',(f.get('url') or '?').split('/')[-1],f.get('location',{}).get('lineNumber','?')) for f in fr[:8])
        try: cdp.send('Debugger.resume')
        except Exception: pass
        return out or 'χωρίς στοίβα'
    except Exception as ee:
        return 'CDP: '+type(ee).__name__+' '+str(ee)[:80]
INSTALLED=[False]
def install():
    """m-ci-speed-c: η επανάληψη σε ΚΑΘΕ σελίδα (και όσες φτιάχνει ένα test με c.new_page() χωρίς το page() — CI 50528003680, stage3)."""
    if INSTALLED[0]: return
    try:
        from playwright.sync_api._generated import Page as _P
    except Exception:
        return
    _orig=_P.goto
    def goto(self,url,*a,**kw):
        _track(self); _js_arm(self)
        return _retry(self,lambda u,*aa,**kk: _orig(self,u,*aa,**kk),url,a,kw)
    _P.goto=goto; INSTALLED[0]=True
def goto_wrap(pg):
    if INSTALLED[0] and type(pg).__name__=='Page':   # η κλάση έχει ήδη την επανάληψη
        _track(pg); return pg
    orig=pg.goto
    _track(pg)
    def goto(url,*a,**kw): return _retry(pg,orig,url,a,kw)
    pg.goto=goto; return pg
install()

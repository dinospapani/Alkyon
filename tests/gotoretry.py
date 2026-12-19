"""Alkyon · m-ci-speed-a (Dinos 19/12, σημείο 1): κοινή επανάληψη του page.goto για tests/run.py και tests/run_env.py."""

# m-ci-speed-a (Dinos 19/12, σημείο 1): ΜΙΑ αυτόματη επανάληψη του page.goto ΜΟΝΟ όταν λήγει ο χρόνος ή πέφτει το δίκτυο
# (TimeoutError / net::ERR_*). Ποτέ σε assert ή σε σφάλμα JS της σελίδας (αυτά δεν περνούν από το goto). Κάθε επανάληψη
# γράφεται στο log («goto retry») και μετριέται στη σύνοψη («goto retries: N»). Οι έλεγχοι δεν αλλάζουν.
GOTO_RETRY=[]
def goto_net(e):
    n=type(e).__name__; m=str(e)
    return n=='TimeoutError' or ('Timeout' in m and 'exceeded' in m) or 'net::ERR_' in m
def goto_wrap(pg):
    orig=pg.goto
    pend={}
    try:   # ποια αιτήματα έμειναν ανοιχτά όταν λήγει ο χρόνος (διάγνωση, όπως το _goto_diag του m-timeline)
        pg.on('request',lambda r: pend.__setitem__(id(r),r.url)); pg.on('requestfinished',lambda r: pend.pop(id(r),None)); pg.on('requestfailed',lambda r: pend.pop(id(r),None))
    except Exception: pass
    def goto(url,*a,**kw):
        try: return orig(url,*a,**kw)
        except Exception as e:
            if not goto_net(e): raise
            op=[u[-70:] for u in list(pend.values())[:8]]
            try:   # διάγνωση: απαντά ο τοπικός server έξω από τον browser; (αν ναι, το κόλλημα είναι στον browser/στη δρομολόγηση)
                import urllib.request, urllib.parse, time as _t; t0=_t.time(); pu=urllib.parse.urlsplit(str(url))
                with urllib.request.urlopen('%s://%s/version.js'%(pu.scheme,pu.netloc),timeout=5) as rr: probe='server %d σε %.1f″'%(rr.status,_t.time()-t0)
            except Exception as pe: probe='server ΔΕΝ απαντά: '+type(pe).__name__
            op.append(probe)
            GOTO_RETRY.append(str(url)[:120]); print('  goto retry ('+type(e).__name__+'): '+str(url)[:120]+' · '+str(e).splitlines()[0][:120]+' · ανοιχτά: '+repr(op))
            # CI 50512903552: ξανά με «load» κόλλησε πάλι στο ίδιο ανοιχτό αίτημα → η επανάληψη περιμένει το DOM (όπως το _goto_diag)·
            # οι έλεγχοι από κάτω έχουν ούτως ή άλλως τη δική τους αναμονή
            kw=dict(kw); kw['wait_until']='domcontentloaded'
            return orig(url,*a,**kw)
    pg.goto=goto; return pg

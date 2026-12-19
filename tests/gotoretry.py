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
    def goto(url,*a,**kw):
        try: return orig(url,*a,**kw)
        except Exception as e:
            if not goto_net(e): raise
            GOTO_RETRY.append(str(url)[:120]); print('  goto retry ('+type(e).__name__+'): '+str(url)[:120]+' · '+str(e).splitlines()[0][:120])
            return orig(url,*a,**kw)
    pg.goto=goto; return pg

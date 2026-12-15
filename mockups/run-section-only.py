"""Τοπικός runner: τρέχει μόνο τις ενότητες του tests/run.py που ταιριάζουν σε regex (μαζί με την ομάδα τους). Δεν μπαίνει στο repo."""
import sys, re, importlib
sys.path.insert(0, '/home/claude/alkyon/tests')
import shard
pat = re.compile(sys.argv[1], re.I)
lines, common, secs, summary, bins, gs, pre = shard.plan(1)
want = {k for k, s in enumerate(secs) if pat.search(s['title'])}
mine = sorted({k for g in gs if want & set(g) for k in g})
keep = set(common) | set(summary)
for i in mine: keep |= set(secs[i]['lines'])
src = [l if i in keep else '' for i, l in enumerate(lines)]
print('# only: %d ενότητες: %s' % (len(mine), ', '.join(secs[i]['title'][:30] for i in mine)))
g = {'__file__': shard.RUN, '__name__': '__main__'}
for nm, (mod, attr) in pre.items():
    m = importlib.import_module(mod); g[nm] = getattr(m, attr) if attr else m
sys.argv = [shard.RUN]
exec(compile('\n'.join(src), shard.RUN, 'exec'), g)

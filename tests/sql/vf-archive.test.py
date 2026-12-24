#!/usr/bin/env python3
"""m-vf-archive · δοκιμή του tools/vf_archive.py πάνω σε ΑΛΗΘΙΝΟ (τοπικό, προσωρινό) Postgres, από το tests/sql/run.sh.
Ο κάδος είναι ψεύτικος (μνήμη). Τυπώνει «ok …» ή «FAIL …». Περιβάλλον: VF_SOCK, VF_PORT, VF_PSQL, VF_SU (χρήστης-διαχειριστής της δοκιμής)."""
import sys, os, json, gzip, shutil, tempfile, subprocess, datetime as dt
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'tools'))
import vf_archive as S  # noqa: E402

SOCK, PORT, PSQL, SU = os.environ['VF_SOCK'], os.environ['VF_PORT'], os.environ['VF_PSQL'], os.environ['VF_SU']
ENV = {'PATH': os.environ.get('PATH', ''), 'VF_LOCAL': '1', 'VF_PGHOST': SOCK, 'VF_PGPORT': PORT, 'VF_PGUSER': 'vf_reader', 'VF_PSQL': PSQL, 'GITHUB_RUN_ID': '777'}
BAD = [0]


def say(ok, msg):
    BAD[0] += 0 if ok else 1
    print(('ok   ' if ok else 'FAIL: ') + msg)


def su(sql, copy=False):
    r = subprocess.run([PSQL, '-h', SOCK, '-p', PORT, '-U', SU, '-d', 'postgres', '-X', '-q', '-t', '-A', '-v', 'ON_ERROR_STOP=1', '-c', sql], stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    if r.returncode:
        raise SystemExit('FAIL: su sql (%d)' % r.returncode)
    return r.stdout if copy else r.stdout.decode().strip()


class Bucket:
    """Ψεύτικος κάδος: ό,τι έχει ο αληθινός (γράψε-αν-δεν-υπάρχει, διάβασε, νεότερο μητρώο). locked: απαντά «υπάρχει» όπως ο κλειδωμένος κάδος."""

    def __init__(self):
        self.o, self.puts = {}, 0

    def put_new(self, key, body):
        if key in self.o:
            return False
        self.o[key] = bytes(body)
        self.puts += 1
        return True

    def get(self, key):
        return self.o[key]

    def latest_manifest(self):
        k = [x for x in self.o if x.startswith('v1/manifest/')]
        return max(k) if k else None


def export(scope='recent'):
    d = tempfile.mkdtemp(prefix='vfa-')
    os.rmdir(d)
    plan = S.do_export(d, scope, dict(ENV), dt.datetime.now(S.UTC))
    return d, plan


def rd(d):
    return lambda name: open(os.path.join(d, name), 'rb').read()


def raw(d, plan, pid):
    it = [x for x in plan['items'] if x['pid'] == pid][0]
    return gzip.decompress(rd(d)(it['file'])), it


tmp = []
try:
    # η τοπική βάση της δοκιμής έχει συναρτήσεις security definer που εκτελούνται από «όλους» (στην παραγωγή: καμία, μετρήθηκε 24/12/2026).
    # Πρώτα: με αυτές ανοιχτές το εργαλείο ΔΕΝ διαβάζει. Μετά κλείνουν, όπως είναι στην παραγωγή.
    n_sd = int(su("select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace where p.prosecdef and n.nspname in ('public','auth','storage','vault') and has_schema_privilege('vf_reader', n.oid, 'USAGE') and has_function_privilege('vf_reader', p.oid, 'EXECUTE')"))
    if n_sd:
        d0 = tempfile.mkdtemp(prefix='vfa-')
        os.rmdir(d0)
        try:
            S.do_export(d0, 'recent', dict(ENV), dt.datetime.now(S.UTC))
            say(False, 'export must stop while security definer functions are open to everyone')
        except S.VfErr as ex:
            say('secdef_exec=%d' % n_sd in str(ex) and not os.path.exists(d0), 'export stops while the role can run security definer functions (through PUBLIC)')
        su("do $$ declare f regprocedure; begin for f in select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid = p.pronamespace where p.prosecdef and n.nspname in ('public','auth','storage','vault') "
           "and has_schema_privilege('vf_reader', n.oid, 'USAGE') and has_function_privilege('vf_reader', p.oid, 'EXECUTE') loop execute format('revoke execute on function %s from public', f); end loop; end $$")
    d1, p1 = export()
    tmp.append(d1)
    kinds = sorted({x['kind'] for x in p1['items']})
    say(kinds == ['fc', 'obs', 'ref', 'runs'] and p1['other_read'] == 0, 'export reads fc, runs, obs and reference tables in one snapshot; the role passes the privilege check')
    say(sorted(os.listdir(d1)) == sorted([x['file'] for x in p1['items']] + ['plan.json', 'schema.json']), 'the stage holds only the parts, the plan and the schema (no dump, no script)')
    ref = sorted(x['pid'] for x in p1['items'] if x['kind'] == 'ref')
    say(ref == ['ref/cat-columns', 'ref/cat-constraints', 'ref/cat-indexes', 'ref/vf_models', 'ref/vf_points', 'ref/vf_stations'], 'reference: three small tables and the catalogue (columns, constraints, indexes)')
    day5 = (dt.datetime.now(S.UTC).date() - dt.timedelta(days=5)).isoformat()
    day40 = (dt.datetime.now(S.UTC).date() - dt.timedelta(days=40)).isoformat()
    b, it = raw(d1, p1, 'obs/%s/DoM' % day5)
    say(it['rows'] == 3 and it['key'].startswith('v1/obs-tm/%s/obs.%s' % (day5.replace('-', '/'), it['sha256'])) and it['provisional'] is False and it['checks'] == {'sum': 125, 'n': 2, 'lo': None, 'hi': None},
        'DoM observations go to their own folder; a 5-day-old day is closed; sum and count come from the records')
    txt = b.decode('utf-8')
    say(',\\N,90,' in txt and ',"\\N",' in txt and '"γραμμή 1\nγραμμή ""2"", με κόμμα"' in txt and ',125,360,' in txt and ',0,\\N,' in txt,
        'NULL is \\N, the text \\N is quoted, 0 stays 0; newline, quotes, comma and Greek survive')
    # τα bytes είναι ΑΚΡΙΒΩΣ όσα δίνει η βάση για το ίδιο κομμάτι (το κόψιμο σε κομμάτια δεν αγγίζει τίποτα)
    direct = su("begin; set local timezone = 'UTC'; set local datestyle = 'ISO, YMD'; set local extra_float_digits = 1; copy (select o.* from public.vf_obs o where o.src = 'DoM' and (o.t at time zone 'UTC')::date = '%s' "
                "order by o.station collate \"C\", o.t, o.sensor collate \"C\") to stdout with (format csv, header, null '\\N'); commit;" % day5, copy=True)
    say(direct == b and S.sha(direct) == it['sha256'], 'a part is byte-for-byte what COPY gives for the same rows')
    say(not any(x['pid'] == 'obs/%s/DoM' % day40 for x in p1['items']) and p1['scan_from'] is not None, 'scope recent leaves out a 40-day-old day')
    today = dt.datetime.now(S.UTC).date().isoformat()
    prov = [x for x in p1['items'] if x['kind'] in ('fc', 'runs') and x.get('day') == today]
    say(bool(prov) and all(x['provisional'] for x in prov), "today's runs are copied from day one, marked provisional")
    fc = [x for x in p1['items'] if x['kind'] == 'fc']
    say(all(x['checks']['lo'] is not None and x['checks']['sum'] > 0 for x in fc) and any('@' in x['model'] for x in fc) and not any('@' in x['key'] or 'grid' in x['key'] for x in fc),
        'forecast parts carry sum(n_valid) and run id range; the model name is in the plan, not in the key')

    d2, p2 = export()
    tmp.append(d2)
    same = {x['pid']: (x['sha256'], x['gz_sha256'], x['key']) for x in p1['items']} == {x['pid']: (x['sha256'], x['gz_sha256'], x['key']) for x in p2['items']}
    say(same and p1['snapshot_utc'] <= p2['snapshot_utc'], 'a second export of unchanged data gives the same bytes, gzip and keys')

    cl = Bucket()
    now = dt.datetime.now(S.UTC)
    try:
        S.publish(p1, rd(d1), cl, now, init=False, gh_run='777')
        say(False, 'publish without a previous manifest and without init must stop')
    except S.VfErr:
        say(cl.puts == 0, 'no previous manifest and no init: nothing is written')
    try:
        S.publish(p1, rd(d1), cl, now, init=True, gh_run='777')
        say(False, 'init with scope recent must stop')
    except S.VfErr:
        say(cl.puts == 0, 'init with scope recent is refused: the first catalogue must hold everything')
    d0, p0 = export('full')
    tmp.append(d0)
    p0['run']['id'] = S.run_id(now - dt.timedelta(seconds=5), '777', '1')
    m1, md1 = S.publish(p0, rd(d0), cl, now, init=True, gh_run='777')
    n1 = cl.puts
    say(n1 == len(p0['items']) + 2 and len(m1['entries']) == len(p0['items']) + 1 and m1['prev'] is None and m1['height'] == 1 and list(cl.o)[-1] == 'v1/manifest/h00000001.json.gz'
        and 'obs/%s/DoM' % day40 in m1['entries'], 'first publish (full) writes every part, the schema and, last, manifest 1')
    say('ZZT1' not in md1 and 'DoM' not in md1 and 'γραμμή' not in md1, 'the public summary has counts only')
    p2['run']['id'] = S.run_id(now + dt.timedelta(seconds=5), '777', '1')
    m2, _ = S.publish(p2, rd(d2), cl, now + dt.timedelta(seconds=5), gh_run='777')
    say(cl.puts == n1 + 1 and m2['stats']['new'] == 0 and m2['stats']['unchanged'] == len(p2['items']) + 1 and m2['stats']['changed'] == 0 and m2['stats']['carried'] >= 1
        and m2['prev']['key'] == S.manifest_key(1) and m2['height'] == 2, 'a recent publish of the same data writes only manifest 2, chained to manifest 1, and carries the old day forward')

    # αλλαγή εκ των υστέρων σε ΚΛΕΙΣΤΟ κομμάτι (διόρθωση μέτρησης) → νέο αντικείμενο, το παλιό μένει
    su("update public.vf_obs set ws = 130, is_cor = true, updated_utc = now() where station = 'ZZT1' and ws = 125")
    d3, p3 = export()
    tmp.append(d3)
    diff = sorted(x['pid'] for x in p3['items'] if (x['pid'], x['sha256']) not in {(y['pid'], y['sha256']) for y in p1['items']})
    p3['run']['id'] = S.run_id(now + dt.timedelta(seconds=10), '777', '1')
    old_key = m2['entries']['obs/%s/DoM' % day5]['key']
    m3, md3 = S.publish(p3, rd(d3), cl, now + dt.timedelta(seconds=10), gh_run='777')
    e = m3['entries']['obs/%s/DoM' % day5]
    say(diff == ['obs/%s/DoM' % day5] and m3['stats']['changed'] == 1 and m3['stats']['changed_closed'] == 1 and e['key'] != old_key and e['older'][0]['key'] == old_key and old_key in cl.o and e['checks']['sum'] == 130,
        'a late correction in a closed part gives a new object; the old one stays and is listed under older')

    # scope full βλέπει και την παλιά μέρα· η recent που ακολουθεί τη μεταφέρει χωρίς να τη χάσει
    d4, p4 = export('full')
    tmp.append(d4)
    p4['run']['id'] = S.run_id(now + dt.timedelta(seconds=15), '777', '1')
    m4, _ = S.publish(p4, rd(d4), cl, now + dt.timedelta(seconds=15), gh_run='777')
    d5, p5 = export()
    tmp.append(d5)
    p5['run']['id'] = S.run_id(now + dt.timedelta(seconds=20), '777', '1')
    m5, _ = S.publish(p5, rd(d5), cl, now + dt.timedelta(seconds=20), gh_run='777')
    say(p4['scan_from'] is None and m4['stats']['new'] == 0 and m4['stats']['carried'] == 0 and m4['stats']['gone'] == 0 and 'obs/%s/DoM' % day40 in m5['entries'] and m5['stats']['carried'] >= 1
        and m5['stats']['gone'] == 0 and m5['height'] == 5, 'scope full re-checks everything, old day included; the next recent run carries it forward untouched')

    md, rc = S.verify(cl, 0, 'seed')
    k = m5['entries']['ref/vf_points']['key']
    keep = cl.o[k]
    cl.o[k] = S.gz(b'id,code\n1,X\n')
    md_bad, rc_bad = S.verify(cl, 0, 'seed')
    cl.o[k] = keep
    say(rc == 0 and rc_bad == 1 and 'vf_points' not in md_bad, 'verify re-reads every object of the catalogue (current and older) and catches a damaged one')

    # ο ρόλος μπορεί περισσότερα από όσα πρέπει → η ανάγνωση σταματά ΜΕΣΑ στη βάση, πριν από το πρώτο δεδομένο, και δεν μένει τίποτα
    for grant, revoke, what in [('grant insert on public.vf_obs to vf_reader', 'revoke insert on public.vf_obs from vf_reader', 'writable=1'),
                                ('grant select on public.records to vf_reader', 'revoke select on public.records from vf_reader', 'extra_read=1'),
                                ('grant select (kind) on public.records to vf_reader', 'revoke select (kind) on public.records from vf_reader', 'extra_read=1'),
                                ('create sequence if not exists public.vf_tseq; grant update on sequence public.vf_tseq to vf_reader', 'drop sequence public.vf_tseq', 'writable=1'),
                                ('grant service_role to vf_reader', 'revoke service_role from vf_reader', 'memberships=1'),
                                ('revoke select on public.vf_points from vf_reader', 'grant select on public.vf_points to vf_reader', 'vf_read=5')]:
        su(grant)
        d = tempfile.mkdtemp(prefix='vfa-')
        os.rmdir(d)
        try:
            S.do_export(d, 'recent', dict(ENV), dt.datetime.now(S.UTC))
            say(False, 'export must stop: ' + grant)
        except S.VfErr as ex:
            say(what in str(ex) and not os.path.exists(d), 'export stops inside the database and leaves nothing behind after: ' + grant)
        finally:
            su(revoke)
    # σύνολο ανά πίνακα: γραμμή που ο έλεγχος ανά κομμάτι δεν θα έβλεπε ποτέ δεν υπάρχει εδώ· ελέγχεται ότι το σύνολο υπολογίζεται και συμφωνεί
    say(sum(x['rows'] for x in p5['items'] if x['kind'] == 'obs') == int(su("select count(*) from public.vf_obs where t >= '%s 00:00:00+00'" % p5['scan_from'])), 'the parts of a table add up to an independent count of the table in the same window')
    d6, p6 = export()
    tmp.append(d6)
    say(len(p6['items']) == len(p5['items']), 'with the rights back in place the export runs again')
    # m-vf-archive-2 · η περιγραφή εξηγεί ΚΑΘΕ στήλη που έχει πραγματικά η βάση, και καμία που δεν έχει
    have = set(su("select table_name || '.' || column_name from information_schema.columns where table_schema = 'public' and table_name in (%s)" % ', '.join("'%s'" % t for t in S.TABLES)).split())
    doc = set(S.SCHEMA_DOC['columns'])
    say(have == doc and all(len(v) > 8 for v in S.SCHEMA_DOC['columns'].values()), 'the schema text explains every column of the 6 tables and nothing else (%d columns; missing %s; extra %s)' % (len(have), sorted(have - doc)[:5], sorted(doc - have)[:5]))
    # m-vf-archive-2 · το SQL του ρόλου πάνω σε εγγραφή του συλλέκτη: σταματά γρήγορα και δεν αφήνει τίποτα μισό
    ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
    HOLD = []

    def run_file(name):
        t0 = dt.datetime.now()
        r = subprocess.run([PSQL, '-h', SOCK, '-p', PORT, '-U', SU, '-d', 'postgres', '-X', '-q', '-v', 'ON_ERROR_STOP=1', '-v', 'VERBOSITY=verbose', '-f', os.path.join(ROOT, 'sql', name)], stdout=subprocess.PIPE, stderr=subprocess.PIPE)
        return r.returncode, r.stderr.decode('utf-8', 'replace'), (dt.datetime.now() - t0).total_seconds()

    def state():
        return su("select (select count(*) from pg_roles where rolname = 'vf_reader') || ' ' || (select count(*) from pg_policies where policyname = 'vf_reader_read')")

    def holder(mode, secs):
        h = subprocess.Popen([PSQL, '-h', SOCK, '-p', PORT, '-U', SU, '-d', 'postgres', '-X', '-q', '-c', 'begin; lock table public.vf_obs in %s mode; select pg_sleep(%d); commit;' % (mode, secs)],
                             stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, env=dict(os.environ, PGAPPNAME='vf-test-holder'))
        HOLD.append(h)
        return h

    def wait_lock():
        for _ in range(50):
            if su("select count(*) from pg_locks l join pg_class c on c.oid = l.relation join pg_stat_activity a on a.pid = l.pid where c.relname = 'vf_obs' and l.granted and a.application_name = 'vf-test-holder'") != '0':
                return True
            subprocess.run(['sleep', '0.1'])
        return False

    rc, err, _ = run_file('2026-12-24-vf-reader-rollback.sql')
    say(rc == 0 and state() == '0 0', 'the rollback runs inside its own transaction with the time limits')
    h = holder('row exclusive', 6)           # ό,τι κρατά ο συλλέκτης όσο γράφει, στον ΤΕΛΕΥΤΑΙΟ από τους 6 πίνακες
    okl = wait_lock()
    rc, err, secs = run_file('2026-12-24-vf-reader.sql')
    say(okl and rc != 0 and '55P03' in err and secs < 3 and state() == '0 0', 'the role SQL meeting a writer stops at once (55P03) and leaves no role and no policy behind (%.1fs)' % secs)
    h.wait()
    rc, err, _ = run_file('2026-12-24-vf-reader.sql')
    say(rc == 0 and state() == '1 6', 'and applies cleanly once the writer is gone')
    h = holder('access share', 6)           # ένας απλός αναγνώστης αρκεί για να κρατήσει και την αναίρεση
    okl = wait_lock()
    rc, err, secs = run_file('2026-12-24-vf-reader-rollback.sql')
    say(okl and rc != 0 and '55P03' in err and secs < 3 and state() == '1 6', 'the rollback meeting a reader stops the same way and removes nothing (%.1fs)' % secs)
    h.wait()
except S.VfErr as ex:
    say(False, 'VfErr: %s' % ex)
finally:
    for h in globals().get('HOLD', []):
        if h.poll() is None:
            h.kill()
    for d in tmp:
        shutil.rmtree(d, ignore_errors=True)
sys.exit(1 if BAD[0] else 0)

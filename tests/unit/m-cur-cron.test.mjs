// m-cur-cron (Dinos 24/12/2026 03:20 «ναι» στο cron, 03:34 «Α, ναι, ναι, ναι»): μία προγραμματισμένη εγγραφή ρεύματος τη μέρα, χωρίς «Approve».
// Ελέγχει ΜΟΝΟ κείμενο και καθαρή λογική: το χρονοδιάγραμμα, ποια jobs τρέχουν σε αυτό, το Environment χωρίς εγκρίνοντα, την ειδοποίηση,
// και ότι το «κλειδωμένο» του Bucket Lock (409 ObjectLockedByBucketPolicy) διαβάζεται ως «υπάρχει ήδη» και ΜΟΝΟ αυτό.
import test from 'node:test'; import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process'; import { fileURLToPath } from 'node:url'; import path from 'node:path'; import fs from 'node:fs';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const DIR = path.join(ROOT, '.github/workflows');
const strip = s => s.replace(/^\s*#.*$/gm, '');
const WF = strip(fs.readFileSync(path.join(DIR, 'cur-fc-sync.yml'), 'utf8'));
const job = n => { const i = WF.indexOf(`\n  ${n}:\n`); assert.ok(i > 0, n); const m = WF.slice(i + 1).search(/\n  [a-z]+:\n/); return WF.slice(i, m < 0 ? undefined : i + 1 + m); };
const SCHED = "github.event_name == 'schedule'", HAND = "github.event_name == 'workflow_dispatch'", MAIN = "github.ref == 'refs/heads/main'";

test('χρονοδιάγραμμα: ΜΙΑ γραμμή, 17:17 UTC κάθε μέρα· το χειροκίνητο μένει με προεπιλογή probe', () => {
  assert.match(WF, /\non:\n  schedule:\n    - cron: '17 17 \* \* \*'\n  workflow_dispatch:\n/);
  assert.equal((WF.match(/cron:/g) || []).length, 1);
  assert.match(WF, /mode:\n[\s\S]*?default: probe\n/);
});

test('στο χρονοδιάγραμμα τρέχουν μόνο fetch → publish· probe και check μόνο με το χέρι· όλα μόνο από το main', () => {
  for (const n of ['probe', 'fetch', 'check', 'publish', 'alert']) assert.ok(job(n).includes(MAIN), n + ': μόνο main');
  assert.ok(job('probe').includes(`if: ${MAIN} && ${HAND} && inputs.mode == 'probe'\n`));
  assert.ok(job('check').includes(`if: ${MAIN} && ${HAND} && inputs.mode == 'dry'\n`));
  assert.ok(job('fetch').includes(`if: ${MAIN} && (${SCHED} || (${HAND} && (inputs.mode == 'dry' || inputs.mode == 'write')))\n`));
  assert.ok(job('publish').includes(`if: ${MAIN} && (${SCHED} || (${HAND} && inputs.mode == 'write'))\n`));
  for (const l of WF.split('\n')) if (/^\s+if: /.test(l) && l.includes('inputs.')) assert.ok(l.includes(HAND + ' && '), 'if με inputs χωρίς έλεγχο workflow_dispatch (στο χρονοδιάγραμμα τα inputs είναι κενά): ' + l);
  assert.doesNotMatch(job('publish'), /--dry/); assert.match(job('publish'), /publish --stage stage --out pub\n/);
});

test('Environment: χρονοδιάγραμμα → r2-cur-cron (χωρίς εγκρίνοντα), με το χέρι → r2-cur-write (με «Approve»)· μόνο το publish έχει Environment', () => {
  assert.ok(job('publish').includes(`environment: \${{ ${SCHED} && 'r2-cur-cron' || 'r2-cur-write' }}\n`));
  assert.equal((WF.match(/environment:/g) || []).length, 1);
  assert.equal((WF.match(/r2-cur-cron/g) || []).length, 1, 'το r2-cur-cron γράφεται ΜΙΑ φορά, δεμένο με το schedule');
  for (const n of ['probe', 'fetch', 'check', 'alert']) assert.doesNotMatch(job(n), /R2_|CLOUDFLARE|environment:/, n);
});

test('κανένα ΑΛΛΟ workflow δεν αγγίζει το Environment ή τα κλειδιά του κάδου ρεύματος· το δικό μας δεν ξεκινά από pull request / push', () => {
  const files = fs.readdirSync(DIR).filter(f => /\.ya?ml$/.test(f));
  assert.ok(files.length > 10 && files.includes('cur-fc-sync.yml'));
  for (const f of files) { if (f === 'cur-fc-sync.yml') continue;
    assert.doesNotMatch(fs.readFileSync(path.join(DIR, f), 'utf8'), /r2-cur-cron|r2-cur-write|R2_CUR_|alkyon-cur-fc/, f); }
  const on = WF.slice(WF.indexOf('\non:\n'), WF.indexOf('\npermissions:'));
  assert.doesNotMatch(on, /pull_request|push:|workflow_run|workflow_call|repository_dispatch/);
  assert.match(WF, /\npermissions: \{\}\n/);
});

test('ουρά: το cron έχει δική του, ώστε χειροκίνητο write σε αναμονή έγκρισης ή probe ωρών να μην το μπλοκάρει· τίποτα δεν ακυρώνεται', () => {
  assert.ok(WF.includes(`concurrency:\n  group: \${{ ${SCHED} && 'cur-fc-cron' || 'cur-fc-sync' }}\n  cancel-in-progress: false\n`));
});

test('ειδοποίηση: μόνο στο χρονοδιάγραμμα, όταν fetch ή publish ΔΕΝ βγήκε success (και ακύρωση / λήξη χρόνου)· χωρίς checkout, χωρίς δικαιώματα, μόνο το κλειδί email, σταθερό κείμενο', () => {
  const a = job('alert');
  assert.ok(a.includes(`needs: [fetch, publish]\n    if: always() && ${MAIN} && ${SCHED} && (needs.fetch.result != 'success' || needs.publish.result != 'success')\n`));
  assert.match(a, /permissions: \{\}\n/); assert.doesNotMatch(a, /uses:|checkout|download-artifact|cat |\$GITHUB_STEP_SUMMARY/);
  assert.deepEqual(a.match(/secrets\.[A-Z0-9_]+/g), ['secrets.RESEND_API_KEY']);
  assert.match(a, /"to":\["info@alkyonfishing\.com"\]/); assert.match(a, /https:\/\/api\.resend\.com\/emails/);
  assert.match(a, /case "\$R_FETCH\$R_PUBLISH" in \*\[!a-z\]\*\)/, 'η κατάσταση των jobs μπαίνει στο κείμενο μόνο αν είναι σκέτα πεζά λατινικά');
  const exprs = a.match(/\$\{\{[^}]*\}\}/g) || [];
  for (const e of exprs) assert.match(e, /secrets\.RESEND_API_KEY|github\.repository|github\.run_id|needs\.(fetch|publish)\.result/, e);
  assert.doesNotMatch(a.slice(a.indexOf('run: |')), /\$\{\{/, 'καμία έκφραση μέσα στο script: όλα περνούν από env');
});

test('Bucket Lock: 409 ObjectLockedByBucketPolicy = «υπάρχει ήδη» (ο καλών το επαληθεύει)· κανένα άλλο 409 δεν γίνεται δεκτό', () => {
  const src = strip(fs.readFileSync(path.join(ROOT, 'tools/cur_store.py'), 'utf8'));
  const r2 = src.slice(src.indexOf('\nclass R2:')); const put = r2.slice(r2.indexOf('    def put_new(self, key, body, meta):'), r2.indexOf('    def head(self, key):'));
  assert.match(put, /if st == 412 or code == 'PreconditionFailed':\n\s+return False\n\s+if st == 409 and code == 'ObjectLockedByBucketPolicy':\n\s+return False\n\s+raise\n/);
  assert.equal((src.match(/409/g) || []).length, 1); assert.equal((src.match(/ObjectLockedByBucketPolicy/g) || []).length, 1);
  assert.match(src, /if cl\.put_new\(s\['key'\], body, meta\):[\s\S]*?else:\n\s+h = cl\.head\(s\['key'\]\)\n\s+if h is None:\n\s+raise/, 'μετά το «υπάρχει»: head, και αν δεν υπάρχει αντικείμενο → σφάλμα');
});

test('«υπάρχει ήδη» μόνο αφού ξαναδιαβαστεί: αντικείμενο με σωστά metadata αλλά άλλα bytes στον κάδο → FAILED, όχι «existing»', () => {
  const code = `import sys,json,datetime as dt; sys.path.insert(0, ${JSON.stringify(path.join(ROOT, 'tools'))}); import cur_store as S
NOW=dt.datetime(2026,12,24,21,30,tzinfo=dt.timezone.utc)
class R2:
    dry=False
    def __init__(s): s.o={}
    def put_new(s,k,b,m):
        if k in s.o: return False
        s.o[k]=(bytes(b),dict(m)); return True
    def head(s,k): return dict(s.o[k][1]) if k in s.o else None
    def get(s,k): return s.o[k][0]
body=b'data of med2d-cy'; fp=S.sha(b'fp'+body); key=S.data_key('2026-12-24','med2d-cy',fp,'nc')
def plan(rid): return {'schema':S.SCHEMA,'run':{'id':rid,'utc':'2026-12-24T21:30:00Z','day':'2026-12-24','sha':'abc'},'notes':[],'om_meta':None,
  'sources':{'med2d-cy':{'status':'OK','file':'med2d-cy.nc','bytes':len(body),'file_sha256':S.sha(body),'data_fingerprint':fp,'key':key,'meta':{},'availability':None}}}
meta={'sha256':S.sha(body),'fp':fp,'schema':S.SCHEMA}
a=R2(); a.o[key]=(body,dict(meta)); m1,rc1=S.publish(plan('20261224T213000Z-1-1'),lambda n: body,a,NOW,'1')
b=R2(); b.o[key]=(b'junk',dict(meta)); m2,rc2=S.publish(plan('20261224T213000Z-2-1'),lambda n: body,b,NOW,'2')
print(json.dumps([m1['sources']['med2d-cy']['stored'],rc1,m2['sources']['med2d-cy']['stored'],m2['sources']['med2d-cy']['status'],rc2,m2['complete']]))`;
  const r = JSON.parse(execFileSync('python3', ['-c', code], { encoding: 'utf8' }).trim().split('\n').pop());
  assert.deepEqual(r, ['existing', 0, 'no', 'FAILED', 1, false]);
});

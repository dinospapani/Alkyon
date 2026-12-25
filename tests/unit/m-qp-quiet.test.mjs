/* m-qp-quiet (εύρημα pg_net 24/12/2026, σημείο 2 για την Κύρια): η απάντηση του quick-processor προς το pg_cron μένει ως 6 ώρες στο net._http_response,
   που το σχήμα net του Supabase αφήνει αναγνώσιμο σε κάθε ρόλο της βάσης. Γι' αυτό ο κύκλος του cron απαντά ΜΟΝΟ { ok }· stats και γραμμές μένουν στα logs της function. */
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
const R=p=>fs.readFileSync(new URL('../../'+p,import.meta.url),'utf8');
for(const f of ['edge-handler.ts','quick-processor-index.ts']) test(f+': ο κύκλος του cron απαντά μόνο { ok } (ούτε stats, ούτε logs, ούτε μήνυμα σφάλματος)', ()=>{ const s=R(f), i=s.indexOf('const logs = [];'), t=s.slice(i); assert.ok(i>0);
  assert.match(t,/JSON\.stringify\(\{ ok: r\.ok \}\)/); assert.match(t,/JSON\.stringify\(\{ ok: false \}\), \{ status: 500/); assert.ok(!/JSON\.stringify\(\{[^}]*(stats|logs|error)/.test(t));
  /* τίποτα δεν χάνεται: γραμμές και stats γράφονται στα logs της function */
  assert.match(t,/log: m => \{ logs\.push\(String\(m\)\); console\.log\(m\); \}/); assert.match(t,/console\.log\('cron stats: ' \+ JSON\.stringify\(r\.stats\)\)/); assert.match(t,/console\.log\('cron error: ' \+ e\.message\)/); });
test('οι κλήσεις της εφαρμογής (ext, only, build) απαντούν όπως πριν', ()=>{ const s=R('edge-handler.ts'); assert.match(s,/return J\(\{ ok: true, stats: r\.stats \}\);/); assert.match(s,/searchParams\.has\('build'\)\) return J\(\{ ok: true, build:/); });

-- Alkyon · m-wave-1b: τα jobs του pg_cron για τον συλλέκτη «vf-collect». ΔΕΝ ΕΧΕΙ ΤΡΕΞΕΙ. Θέλει ΧΩΡΙΣΤΟ «ναι» του Dinos,
-- ΜΕΤΑ το migration (sql/2026-12-20-wave-verif.sql) και ΜΕΤΑ το deploy της function. Ίδιο μυστικό με το bitecast-cron (Vault «cron_secret»).
-- Άμεσο σταμάτημα:  select cron.unschedule(jobid) from cron.job where jobname like 'alkyon-vf-%';
-- Δεν σβήνει ποτέ δεδομένα επαλήθευσης (βλ. migration). Το τρίτο job καθαρίζει μόνο το ιστορικό εκτελέσεων των δύο πρώτων.
select cron.schedule('alkyon-vf-fc', '4-59/15 * * * *', $cmd$
  select net.http_post(
    url := 'https://sgfohmqwdwtkhtrebnix.supabase.co/functions/v1/vf-collect?task=fc',
    headers := jsonb_build_object('Content-Type', 'application/json',
      'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'cron_secret')),
    body := '{}'::jsonb, timeout_milliseconds := 60000);
$cmd$);
select cron.schedule('alkyon-vf-obs', '2-59/10 * * * *', $cmd$
  select net.http_post(
    url := 'https://sgfohmqwdwtkhtrebnix.supabase.co/functions/v1/vf-collect?task=obs',
    headers := jsonb_build_object('Content-Type', 'application/json',
      'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'cron_secret')),
    body := '{}'::jsonb, timeout_milliseconds := 60000);
$cmd$);
select cron.schedule('alkyon-vf-log', '33 3 * * *', $cmd$
  delete from cron.job_run_details where end_time < now() - interval '7 days'
    and jobid in (select jobid from cron.job where jobname like 'alkyon-vf-%');
$cmd$);
select jobname, schedule, active from cron.job where jobname like 'alkyon-vf-%' order by jobname;

-- Alkyon · m-wave-grid: το job του pg_cron για το task «grid» του συλλέκτη «vf-collect». ΔΕΝ ΕΧΕΙ ΤΡΕΞΕΙ. Θέλει ΧΩΡΙΣΤΟ «ναι» του Dinos,
-- ΜΕΤΑ το migration (sql/2026-12-21-wave-grid.sql) και ΜΕΤΑ το deploy του vf7. Ίδιο μυστικό με τα άλλα (Vault «cron_secret»).
-- Ανά 15′, μετατοπισμένο από το alkyon-vf-fc (λεπτά 4/19/34/49) και το alkyon-vf-obs (2/12/…): λεπτά 9/24/39/54.
-- Άμεσο σταμάτημα μόνο του πλέγματος:  select cron.unschedule(jobid) from cron.job where jobname = 'alkyon-vf-grid';
-- Το ιστορικό εκτελέσεών του καθαρίζεται από το υπάρχον alkyon-vf-log (πιάνει κάθε job «alkyon-vf-%»).
select cron.schedule('alkyon-vf-grid', '9-59/15 * * * *', $cmd$
  select net.http_post(
    url := 'https://sgfohmqwdwtkhtrebnix.supabase.co/functions/v1/vf-collect?task=grid',
    headers := jsonb_build_object('Content-Type', 'application/json',
      'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'cron_secret')),
    body := '{}'::jsonb, timeout_milliseconds := 60000);
$cmd$);
select jobname, schedule, active from cron.job where jobname like 'alkyon-vf-%' order by jobname;

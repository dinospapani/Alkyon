-- Alkyon · αναίρεση του sql/2026-12-20-wave-verif.sql (m-wave-1b). Σβήνει ΜΟΝΟ τα δεδομένα επαλήθευσης (vf_*)· τίποτα άλλο δεν τα διαβάζει.
-- Πρώτα σταματούν τα jobs (αν υπάρχει pg_cron και έχουν οριστεί), μετά οι πίνακες. Τρέχει με ασφάλεια και δεύτερη φορά.
do $$ begin
  if to_regclass('cron.job') is not null then
    perform cron.unschedule(jobid) from cron.job where jobname in ('alkyon-vf-fc', 'alkyon-vf-obs', 'alkyon-vf-clean');
  end if;
end $$;
drop function if exists public.vf_clean();
drop function if exists public.vf_db_mb();
drop table if exists public.vf_obs;
drop table if exists public.vf_stations;
drop table if exists public.vf_fc;
drop table if exists public.vf_runs;
drop table if exists public.vf_models;
drop table if exists public.vf_points;

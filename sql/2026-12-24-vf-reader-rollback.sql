-- Alkyon · m-vf-archive: ΑΝΑΙΡΕΣΗ του sql/2026-12-24-vf-reader.sql. Σβήνει ΜΟΝΟ τον ρόλο vf_reader, τα δικαιώματά του και τις 6 πολιτικές του.
-- ΔΕΝ αγγίζει καμία γραμμή και καμία στήλη των vf_*. Τρέχει με ασφάλεια και δεύτερη φορά.
-- Σε ΜΙΑ συναλλαγή, με τα ίδια όρια χρόνου και τα ίδια παράθυρα ώρας με το sql/2026-12-24-vf-reader.sql (το drop policy παίρνει το ίδιο κλείδωμα).
begin;
set local lock_timeout = '3s';
set local statement_timeout = '15s';
set local idle_in_transaction_session_timeout = '10s';
-- όλα τα κλειδώματα ΜΑΖΙ και ΧΩΡΙΣ αναμονή: αν οποιοσδήποτε διαβάζει ή γράφει έναν από τους 6 πίνακες, σταματά αμέσως (55P03) και δεν στέκεται μπροστά από τον συλλέκτη. Ξανατρέχει.
lock table public.vf_points, public.vf_models, public.vf_runs, public.vf_fc, public.vf_stations, public.vf_obs in access exclusive mode nowait;
do $$ declare t text; begin
  foreach t in array array['vf_points', 'vf_models', 'vf_runs', 'vf_fc', 'vf_stations', 'vf_obs'] loop
    if exists (select 1 from pg_policies where schemaname = 'public' and tablename = t and policyname = 'vf_reader_read') then execute format('drop policy vf_reader_read on public.%I', t); end if;
  end loop;
  if exists (select 1 from pg_roles where rolname = 'vf_reader') then
    revoke all on all tables in schema public from vf_reader;
    revoke all on all sequences in schema public from vf_reader;
    revoke all on all functions in schema public from vf_reader;
    revoke all on schema public from vf_reader;
    drop role vf_reader;
  end if;
end $$;
commit;

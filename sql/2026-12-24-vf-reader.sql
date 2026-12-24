-- Alkyon · m-vf-archive (24/12/2026): ρόλος ΜΟΝΟ ΓΙΑ ΑΝΑΓΝΩΣΗ των 6 πινάκων vf_*, για το καθημερινό αντίγραφο σε ιδιωτικό κάδο.
-- ΔΕΝ ΕΧΕΙ ΕΦΑΡΜΟΣΤΕΙ ΣΤΗΝ ΠΑΡΑΓΩΓΗ. Θέλει χωριστό «ναι» του Dinos. Αναίρεση: sql/2026-12-24-vf-reader-rollback.sql.
-- Δεν αλλάζει καμία γραμμή και καμία στήλη των vf_*: προσθέτει έναν ρόλο, SELECT σε 6 πίνακες και 6 πολιτικές ανάγνωσης ΜΟΝΟ για αυτόν.
-- Οι πολιτικές χρειάζονται επειδή οι πίνακες έχουν RLS χωρίς καμία πολιτική· ΔΕΝ δίνεται BYPASSRLS (θα ίσχυε για κάθε πίνακα).
-- Ο ρόλος φτιάχνεται ΧΩΡΙΣ κωδικό: δεν μπορεί να συνδεθεί ώσπου ο Dinos να του βάλει κωδικό με το χέρι (βλ. τέλος). Ο κωδικός δεν
-- γράφεται ποτέ σε αρχείο, συνομιλία ή log. Τρέχει με ασφάλεια και δεύτερη φορά (δεν αγγίζει τον κωδικό αν ο ρόλος υπάρχει).

-- Όλο το αρχείο σε ΜΙΑ συναλλαγή: αν κάτι αποτύχει, δεν μένει μισός ρόλος.
-- Οι ιδιότητες superuser / createdb / createrole / replication / bypassrls ΔΕΝ γράφονται: η προεπιλογή είναι «όχι», και ο χρήστης του
-- Supabase (όχι superuser) δεν επιτρέπεται καν να τις αναφέρει. Το tests/sql/vf-reader.test.sql ελέγχει ότι είναι όλες «όχι».
-- ΟΡΙΑ ΧΡΟΝΟΥ (m-vf-archive-2, πρόταση «Κύμα» 24/12): το create policy παίρνει αποκλειστικό κλείδωμα σε κάθε πίνακα και το κρατά ως το commit.
-- Γι' αυτό παίρνει πρώτα ΟΛΑ τα κλειδώματα μαζί, χωρίς αναμονή: αν πέσει πάνω σε αναγνώστη ή σε εγγραφή του συλλέκτη, σταματά αμέσως και ΟΛΗ η συναλλαγή
-- γυρίζει πίσω (ξανατρέχει). Τα τρία όρια είναι δίχτυ ασφαλείας. Στέλνεται ολόκληρο μαζί: εντολή-εντολή με κενά πάνω από 10″ η σύνδεση κόβεται (ασφαλές, αλλά δεν γίνεται τίποτα).
-- ΠΟΤΕ ΤΡΕΧΕΙ: ολόκληρο το αρχείο σε ΕΝΑ κάλεσμα, σε παράθυρο χωρίς εργασία του συλλέκτη. Εργασίες (sql/*-cron.sql): μετρήσεις στα λεπτά 2/12/22/32/42/52,
-- προγνώσεις 4/19/34/49, πλέγμα 9/24/39/54. Ελεύθερα παράθυρα: :14–:17, :27–:30, :44–:47, :57–:00. Πρώτα μια ματιά στο pg_stat_activity.
begin;
set local lock_timeout = '3s';
set local statement_timeout = '15s';
set local idle_in_transaction_session_timeout = '10s';
-- όλα τα κλειδώματα ΜΑΖΙ και ΧΩΡΙΣ αναμονή: αν οποιοσδήποτε διαβάζει ή γράφει έναν από τους 6 πίνακες, σταματά αμέσως (55P03) και δεν στέκεται μπροστά από τον συλλέκτη. Ξανατρέχει.
lock table public.vf_points, public.vf_models, public.vf_runs, public.vf_fc, public.vf_stations, public.vf_obs in access exclusive mode nowait;
do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'vf_reader') then
    create role vf_reader login noinherit connection limit 2;
  end if;
end $$;
alter role vf_reader login noinherit connection limit 2;
-- προεπιλογές της σύνδεσής του: μόνο ανάγνωση, σύντομα όρια (το εργαλείο ανεβάζει το όριο εντολής μόνο για την εβδομαδιαία πλήρη ανάγνωση)
alter role vf_reader set default_transaction_read_only = on;
alter role vf_reader set statement_timeout = '60s';
alter role vf_reader set idle_in_transaction_session_timeout = '120s';
alter role vf_reader set lock_timeout = '5s';

-- τίποτα από «όλους» στο public πέρα από τη χρήση του σχήματος· μετά ΡΗΤΑ μόνο SELECT στους 6
revoke all on all tables in schema public from vf_reader;
revoke all on all sequences in schema public from vf_reader;
revoke all on all functions in schema public from vf_reader;
revoke create on schema public from vf_reader;
grant usage on schema public to vf_reader;

do $$ declare t text; begin
  foreach t in array array['vf_points', 'vf_models', 'vf_runs', 'vf_fc', 'vf_stations', 'vf_obs'] loop
    execute format('grant select on public.%I to vf_reader', t);
    if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = t and policyname = 'vf_reader_read') then
      execute format('create policy vf_reader_read on public.%I for select to vf_reader using (true)', t);
    end if;
  end loop;
end $$;
commit;

-- ΕΛΕΓΧΟΣ μετά την εφαρμογή (μόνο ανάγνωση· πρέπει να δώσει 6 γραμμές, όλες με privilege_type = SELECT):
--   select table_schema, table_name, privilege_type from information_schema.role_table_grants where grantee = 'vf_reader' order by 1, 2, 3;
-- Το εργαλείο (tools/vf_archive.py) ξαναελέγχει σε ΚΑΘΕ εκτέλεση τι μπορεί πραγματικά ο ρόλος (και όσα παίρνει μέσω «όλων») και σταματά
-- πριν διαβάσει οτιδήποτε αν βρει: εγγραφή οπουδήποτε, ανάγνωση άλλου πίνακα σε public / auth / storage / vault, συνάρτηση security definer.

-- Αν το εργαλείο σταματήσει με «ο ρόλος μπορεί περισσότερα» (π.χ. extra_read=1, secdef_exec=1), ποια αντικείμενα φταίνε (μόνο ανάγνωση):
--   select n.nspname, c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname in ('public','auth','storage','vault')
--     and c.relkind in ('r','p','v','m','f') and has_any_column_privilege('vf_reader', c.oid, 'SELECT') and c.relname not like 'vf\_%';
--   select p.oid::regprocedure from pg_proc p join pg_namespace n on n.oid = p.pronamespace where p.prosecdef and n.nspname in ('public','auth','storage','vault')
--     and has_schema_privilege('vf_reader', n.oid, 'USAGE') and has_function_privilege('vf_reader', p.oid, 'EXECUTE');

-- ΚΩΔΙΚΟΣ — τον βάζει ΜΟΝΟ ο Dinos, στο SQL editor του Supabase, και τον ίδιο στο GitHub Environment (secret VF_READER_PASSWORD):
--   alter role vf_reader password '<τυχαίος, 40+ χαρακτήρες, από διαχειριστή κωδικών>';

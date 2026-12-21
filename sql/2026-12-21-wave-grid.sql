-- Alkyon · Κύμα · m-wave-grid (21/12/2026, συλλέκτης vf7): πλέγμα θάλασσας 0,25° γύρω από την Κύπρο, ΜΟΝΟ ύψος κύματος, για σύγκριση με τον
-- δορυφόρο. Brief: claude/alkyon-m-wave-grid-brief-2026-12-21.md (Dinos 21/12 18:51 «όποιο είναι καλύτερο»).
-- ΔΕΝ ΕΧΕΙ ΕΦΑΡΜΟΣΤΕΙ ΣΤΗΝ ΠΑΡΑΓΩΓΗ. Θέλει χωριστό «ναι» του Dinos. Αναίρεση: sql/2026-12-21-wave-grid-rollback.sql.
-- ΣΕΙΡΑ: μετά το sql/2026-12-21-wave-verif-p2.sql, ΠΡΙΝ από το deploy του vf7 και πριν από το cron του πλέγματος (…-wave-grid-cron.sql).
-- Μόνο προσθήκες: δεν αλλάζει και δεν σβήνει καμία υπάρχουσα γραμμή. Τρέχει με ασφάλεια και δεύτερη φορά. Ο vf6 δουλεύει κανονικά και μετά από αυτό.
--
-- 1) Νέο είδος σημείου «grid» (κόμβος πλέγματος). Τα σημεία και τα μοντέλα τα γράφει ο ίδιος ο συλλέκτης (ο κώδικας είναι η μία πηγή).
alter table public.vf_points drop constraint if exists vf_points_kind_check;
alter table public.vf_points add constraint vf_points_kind_check check (kind in ('station', 'sea', 'grid'));
-- 2) Ψευδο-μοντέλο πλέγματος → το πραγματικό μοντέλο από το οποίο προέρχεται (NULL για τα κανονικά μοντέλα). Τα runs του πλέγματος είναι
--    χωριστές γραμμές του vf_runs, ώστε η πληρότητα των 10 σημείων να μη μπερδεύεται με του πλέγματος.
alter table public.vf_models add column if not exists parent_id smallint references public.vf_models(id);

-- Κόμβοι πλέγματος που έχουν ΠΟΤΕ αποθηκευμένη τιμή για ένα ψευδο-μοντέλο (όλα τα runs του, χωρίς όριο). Ο συλλέκτης το καλεί πριν από κάθε
-- λήψη νέου run, ώστε κόμβος που έχει τιμή στη βάση να μη δηλωθεί ποτέ «χωρίς κάλυψη» (χαμένη εγγραφή κατάστασης, παράλληλη εκτέλεση).
-- Σειρά στο vf_fc υπάρχει μόνο με έγκυρη τιμή (n_valid > 0). ΠΡΟΣΟΧΗ: πριν σβηστούν / εξαχθούν παλιά runs του πλέγματος (Φάση Β), η γνώση
-- αυτή πρέπει να κρατηθεί αλλού (μικρός πίνακας κάλυψης).
create or replace function public.vf_grid_wet(p_model smallint) returns jsonb language sql stable security definer set search_path = pg_catalog as
$$ select coalesce(jsonb_agg(x.point_id order by x.point_id), '[]'::jsonb) from (
     select distinct f.point_id from public.vf_fc f join public.vf_runs r on r.id = f.run_id
     where r.model_id = p_model and f.point_id in (select p.id from public.vf_points p where p.kind = 'grid')) x $$;
revoke all on function public.vf_grid_wet(smallint) from public, anon, authenticated;
grant execute on function public.vf_grid_wet(smallint) to service_role;

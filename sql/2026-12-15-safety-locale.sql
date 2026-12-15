-- r-sos (Φάση 2.2, 15/12/2026): μηνύματα ασφαλείας στη γλώσσα / ώρα / αριθμό έκτακτης ανάγκης / τύπο εξόδου του ψαρά,
-- και δεύτερη ειδοποίηση (κλιμάκωση) 30′ μετά την πρώτη. Μόνο νέες, προαιρετικές στήλες: τίποτα δεν αλλάζει σε όσες υπάρχουν.
-- Η εφαρμογή στέλνει τις στήλες· αν δεν υπάρχουν ακόμα, ξαναστέλνει χωρίς αυτές (v4/trip.js, locOK). Ο server (safety-job.mjs) τις διαβάζει με εφεδρεία.
-- Εφαρμογή ΜΟΝΟ με εντολή του Dinos. Αναίρεση: sql/2026-12-15-safety-locale-rollback.sql
alter table public.safety_trips add column if not exists lang text;
alter table public.safety_trips add column if not exists tz text;
alter table public.safety_trips add column if not exists em text;
alter table public.safety_trips add column if not exists prof text;
alter table public.safety_trips add column if not exists alert2_at timestamptz;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'safety_trips_locale_ok') then
    alter table public.safety_trips add constraint safety_trips_locale_ok check (
      (lang is null or lang in ('el', 'en')) and (tz is null or length(tz) <= 64) and (em is null or em ~ '^\+?[0-9]{2,15}$')
      and (prof is null or prof in ('boat', 'shore', 'lake', 'spear')));
  end if;
end $$;

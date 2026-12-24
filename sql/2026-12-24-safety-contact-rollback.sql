-- Alkyon · m-safety-contact · rollback. Πρώτα rollback του quick-processor και της εφαρμογής, μετά αυτό.
-- Οι στήλες name / phone / rev / closed_other ΜΕΝΟΥΝ (έχουν δεδομένα χρηστών· ο παλιός κώδικας τις αγνοεί). Φεύγουν μόνο οι κανόνες.
drop trigger if exists safety_contacts_guard on public.safety_contacts;
drop function if exists public.safety_contacts_guard();
drop function if exists public.safety_contact_set(jsonb, integer);
drop trigger if exists safety_trips_closed_guard on public.safety_trips;
drop function if exists public.safety_trips_closed_guard();
alter table public.safety_contacts drop constraint if exists safety_contacts_len;
drop table if exists public.safety_quiet;
grant truncate on table public.safety_contacts to anon, authenticated;   -- όπως πριν

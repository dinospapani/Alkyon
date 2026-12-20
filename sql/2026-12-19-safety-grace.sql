-- Alkyon · m-fishctx-grace (19/12/2026): περιθώριο ειδοποίησης ανά έξοδο. ΕΦΑΡΜΟΣΤΗΚΕ 20/12 ~02:35 UTC (Dinos 04:26 «Ναι σε όλα»), migration safety_grace_2026_12_19.
-- Νέα ΠΡΟΑΙΡΕΤΙΚΗ στήλη safety_trips.grace_min (λεπτά μετά την ώρα επιστροφής, 5–60). Κενή = 15′ όπως σήμερα.
-- Τα παλιά κινητά δεν τη στέλνουν και δεν απορρίπτονται (το check δέχεται null). Το job διαβάζει COALESCE(grace_min, 15).
-- Αναίρεση: sql/2026-12-19-safety-grace-rollback.sql. Τρέχει πολλές φορές χωρίς πρόβλημα.
alter table public.safety_trips add column if not exists grace_min smallint;
alter table public.safety_trips drop constraint if exists safety_trips_grace_ok;
alter table public.safety_trips add constraint safety_trips_grace_ok check (grace_min is null or grace_min between 5 and 60);

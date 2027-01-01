-- Alkyon · m-wave-send: ΑΝΟΙΓΜΑ των αναφορών κύματος. Χωριστό βήμα, με δικό του «ναι» Dinos, μαζί με το privacy.html και την εφαρμογή.
-- Ως τότε κανείς απ' έξω δεν μπορεί να καλέσει ούτε την προσθήκη ούτε τη διαγραφή. Κλείσιμο: sql/2027-01-01-wave-reports-rollback.sql (η διαγραφή μένει).
begin;
grant execute on function public.wave_report_add(jsonb), public.wave_report_delete(text) to anon, authenticated;
update public.wave_cfg set open = true;
commit;

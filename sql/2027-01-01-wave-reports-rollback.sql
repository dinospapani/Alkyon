-- Αναίρεση του 2027-01-01-wave-reports.sql: κλείνει την αποστολή. Κρατά τους πίνακες, τη διαγραφή και τον καθαρισμό, γιατί το κείμενο
-- απορρήτου τα υπόσχεται όσο υπάρχουν αναφορές. Για πλήρη αφαίρεση (σβήνει και τις αναφορές, θέλει δικό του «ναι»): οι γραμμές στο τέλος.
begin;
update public.wave_cfg set open = false;
drop function if exists public.wave_report_add(jsonb);
commit;
-- select cron.unschedule('alkyon-wave-reports-clean');
-- drop function if exists public.wave_report_delete(text), public.wave_reports_clean(), public.wave_tick(text, int), public.wave_hash(text);
-- drop table if exists public.wave_reports, public.wave_gone, public.wave_cnt, public.wave_cfg;

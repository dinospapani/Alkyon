-- Αναίρεση του sql/2026-12-15-safety-locale.sql (η εφαρμογή ξαναστέλνει χωρίς τις στήλες, ο server γυρίζει σε ελληνικά / ώρα Κύπρου / 112).
alter table public.safety_trips drop constraint if exists safety_trips_locale_ok;
alter table public.safety_trips drop column if exists alert2_at;
alter table public.safety_trips drop column if exists prof;
alter table public.safety_trips drop column if exists em;
alter table public.safety_trips drop column if exists tz;
alter table public.safety_trips drop column if exists lang;

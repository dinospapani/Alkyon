-- Alkyon · αναίρεση του sql/2026-12-19-safety-grace.sql. Το job (με graceOf) συνεχίζει με 15′ χωρίς τη στήλη. Τρέχει πολλές φορές χωρίς πρόβλημα.
alter table public.safety_trips drop constraint if exists safety_trips_grace_ok;
alter table public.safety_trips drop column if exists grace_min;

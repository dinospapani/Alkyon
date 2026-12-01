-- Αναίρεση του 2026-12-01-tackle-suggest.sql (σβήνει και τις προτάσεις). Ασφαλές να ξανατρέξει.
drop trigger if exists tackle_suggest_before on public.tackle_suggest;
drop table if exists public.tackle_suggest;
drop function if exists public.tackle_suggest_before();

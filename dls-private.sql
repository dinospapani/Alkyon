-- cyzones 1.14.265 (Dinos 12/12 10:02, 2): τα δεδομένα ΤΚΧ ΜΟΝΟ για admin + testers μέχρι τη γραπτή άδεια του ΤΚΧ.
-- ΔΕΝ έχει τρέξει. Τρέχει μόνο με εντολή Dinos (deploy). Σειρά: (1) αυτό το SQL (2) ανέβασμα των αρχείων στο bucket «dls»
-- (3) merge του κλάδου cyzones, που σταματά να έχει τα αρχεία στο web.
-- Ιδιωτικό bucket: κανένα δημόσιο URL· ανάγνωση μόνο με σύνδεση, από admin (app_admins) ή tester (πρόθεμα κωδικού λογαριασμού).
insert into storage.buckets (id, name, public) values ('dls','dls',false) on conflict (id) do update set public=false;

create table if not exists public.dls_testers (prefix text primary key check (length(prefix) >= 4));
alter table public.dls_testers enable row level security;  -- καμία πολιτική: δεν διαβάζεται από τον client

create or replace function public.dls_ok() returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.app_admins a where a.user_id = auth.uid())
      or exists (select 1 from public.dls_testers t where left(replace(auth.uid()::text,'-',''), length(t.prefix)) = lower(t.prefix));
$$;
revoke all on function public.dls_ok() from public;
grant execute on function public.dls_ok() to authenticated;

drop policy if exists "dls read admin testers" on storage.objects;
create policy "dls read admin testers" on storage.objects for select to authenticated
  using (bucket_id = 'dls' and public.dls_ok());
-- Ανέβασμα μόνο από admin (π.χ. από το Supabase Studio)· καμία πολιτική insert/update/delete για τους χρήστες.

-- Testers (από το v4/data/dls-testers.json, πριν σβηστεί): συμπληρώνεται στο deploy.
-- insert into public.dls_testers(prefix) values ('xxxx…'), … on conflict do nothing;

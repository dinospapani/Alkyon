-- hab-viewers 1.14.323 (Dinos 18/12/2026 16:35): λίστα όσων βλέπουν τη στρώση «Βιότοπος βυθού» εκτός από τον διαχειριστή.
-- ΕΦΑΡΜΟΣΤΗΚΕ στην παραγωγή 18/12/2026 (migration hab_viewers). Η λίστα δεν διαβάζεται από την εφαρμογή· μόνο το rpc hab_ok().
create table if not exists public.hab_viewers (
  user_id uuid primary key references auth.users(id) on delete cascade,
  added_at timestamptz not null default now()
);
alter table public.hab_viewers enable row level security;
revoke all on public.hab_viewers from anon, authenticated;
create or replace function public.hab_ok()
 returns boolean language sql stable security definer set search_path to 'public'
as $$ select exists (select 1 from public.app_admins a where a.user_id = auth.uid())
       or exists (select 1 from public.hab_viewers v where v.user_id = auth.uid()); $$;
revoke all on function public.hab_ok() from public, anon;
grant execute on function public.hab_ok() to authenticated;
-- Προσθήκη χρήστη: insert into public.hab_viewers(user_id) select id from auth.users where lower(email)='...' on conflict do nothing;
-- Αφαίρεση: delete from public.hab_viewers where user_id=(select id from auth.users where lower(email)='...');

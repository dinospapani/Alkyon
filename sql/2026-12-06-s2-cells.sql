-- Alkyon · s2-all (6/12/2026, 1.14.166, Dinos 17:26 «(β) όλοι οι testers μαζί»): το καθημερινό κύμα πίεσης κουρδίζεται από τις μετρήσεις ΟΛΩΝ.
-- ΘΕΛΕΙ ΕΓΚΡΙΣΗ ΚΑΙ ΕΚΤΕΛΕΣΗ ΑΠΟ ΤΟΝ DINOS (Supabase › SQL Editor). Χωρίς αυτό η εφαρμογή κουρδίζει μόνο από τις μετρήσεις του κινητού (όπως 1.14.160).
-- 1. admin_s2_series(): ΜΟΝΟ διαχειριστές, μόνο ανάγνωση: οι σειρές βαρόμετρου (📱 pbaro / ⌚ wbaro) των ψαριών, με χρήστη = 6 χαρακτήρες hash
--    και θέση 0,01°. Τίποτα άλλο από το ψάρι (όχι είδος, σημειώσεις, φωτογραφίες, ονόματα σημείων, εξοπλισμό).
-- 2. s2_cells: ανά κελί 1° μόνο πλάτος/ώρα κορυφής/πλήθος. Διαβάζεται από όλους (και χωρίς λογαριασμό): δεν έχει τίποτα προσωπικό.
--    Γράφεται ΜΟΝΟ από τη admin_s2_publish() (διαχειριστής), και μόνο κελιά με ≥ 3 διαφορετικούς testers και ≥ 6 μετρήσεις.
-- Αναίρεση: sql/2026-12-06-s2-cells-rollback.sql
create table if not exists public.s2_cells (
  cell text primary key check (cell ~ '^-?[0-9]{1,2}\|-?[0-9]{1,3}$'),
  n int not null check (n >= 6), users int not null check (users >= 3),
  amp real not null check (amp > 0 and amp < 3), pk real not null check (pk >= 0 and pk < 12),
  base real, updated_at timestamptz not null default now());
alter table public.s2_cells enable row level security;
drop policy if exists "s2 cells readable" on public.s2_cells;
create policy "s2 cells readable" on public.s2_cells for select to anon, authenticated using (true);
revoke insert, update, delete on public.s2_cells from anon, authenticated;
grant select on public.s2_cells to anon, authenticated;

create or replace function public.admin_s2_series()
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_app_admin() then raise exception 'not admin' using errcode = '42501'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object(
      'u', left(md5(r.user_id::text), 6), 'src', s.src,
      'lat', round((r.data->>'lat')::numeric, 2), 'lon', round((r.data->>'lon')::numeric, 2), 'pts', s.pts))
    from public.records r
    cross join lateral (values ('phone', r.data->'pbaro'->'pts'), ('garmin', r.data->'wbaro'->'pts')) as s(src, pts)
    where r.kind = 'bites' and not r.deleted and jsonb_typeof(r.data->'lat') = 'number' and jsonb_typeof(r.data->'lon') = 'number'
      and jsonb_typeof(s.pts) = 'array' and jsonb_array_length(s.pts) >= 12), '[]'::jsonb);
end $$;
revoke all on function public.admin_s2_series() from public, anon;
grant execute on function public.admin_s2_series() to authenticated;

create or replace function public.admin_s2_publish(p_cells jsonb)
returns int language plpgsql volatile security definer set search_path = public as $$
declare k int := 0;
begin
  if not public.is_app_admin() then raise exception 'not admin' using errcode = '42501'; end if;
  if jsonb_typeof(p_cells) <> 'array' then raise exception 'bad input' using errcode = '22023'; end if;
  delete from public.s2_cells where true;   -- «where true»: το Supabase (safeupdate) δεν δέχεται DELETE χωρίς WHERE
  insert into public.s2_cells (cell, n, users, amp, pk, base)
    select c->>'cell', (c->>'n')::int, (c->>'users')::int, (c->>'amp')::real, (c->>'pk')::real, (c->>'base')::real
    from jsonb_array_elements(p_cells) c
    where (c->>'n')::int >= 6 and (c->>'users')::int >= 3;
  get diagnostics k = row_count; return k;
end $$;
revoke all on function public.admin_s2_publish(jsonb) from public, anon;
grant execute on function public.admin_s2_publish(jsonb) to authenticated;

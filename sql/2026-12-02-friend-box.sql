-- Alkyon B8 · κοινό κουτί τεχνητών με φίλους (2/12/2026, ΠΡΟΣΧΕΔΙΟ για έγκριση Dinos πριν τρέξει στην παραγωγή).
-- Μέσα στους κανόνες φίλων (stage2): B = μόνο λίγα πεδία, C = όχι αυτόματα αμοιβαίο.
--   friends.box: ο owner ανοίγει (ανά φίλο) «να βλέπει το κουτί τεχνητών μου». Εξ ορισμού κλειστό.
--   friend_box(owner): μόνο τα τεχνητά (records kind='tackle', type='lure'), μόνο τα πεδία της λίστας παρακάτω.
--   ΠΟΤΕ: ποσότητες, χαμένα, σημειώσεις, φωτογραφίες, ιστορικό, ψάρια, θέσεις, άλλα είδη εξοπλισμού.
-- Αναίρεση: sql/2026-12-02-friend-box-rollback.sql · Idempotent.
alter table public.friends add column if not exists box boolean not null default false;
grant update (share, box) on public.friends to authenticated;
create or replace function public.friend_box(p_owner uuid)
returns json language plpgsql stable security definer set search_path = public as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'Χρειάζεται σύνδεση.'; end if;
  if p_owner is null or not exists (select 1 from public.friends f where f.owner = p_owner and f.viewer = me and f.box) then
    return '[]'::json;
  end if;
  return coalesce((
    select json_agg(json_strip_nulls(json_build_object(
      'name', left(r.data ->> 'name', 60),
      'brand', left(r.data ->> 'brand', 40),
      'kind', case when (r.data ->> 'kind') ~ '^[a-z]{2,12}$' then r.data ->> 'kind' end,
      'color', left(r.data ->> 'color', 40),
      'cloth', left(r.data ->> 'cloth', 24), 'foil', left(r.data ->> 'foil', 24), 'back', left(r.data ->> 'back', 24), 'belly', left(r.data ->> 'belly', 24),
      'cl', left(r.data ->> 'cl', 24), 'cl2', left(r.data ->> 'cl2', 24),
      'glow', case when (r.data ->> 'glow') in ('true','false') then (r.data ->> 'glow')::boolean end,
      'sizeEgi', case when (r.data ->> 'sizeEgi') ~ '^[0-9]{1,2}([.][0-9])?$' then (r.data ->> 'sizeEgi')::numeric end,
      'len', case when (r.data ->> 'len') ~ '^[0-9]{1,3}([.][0-9])?$' then (r.data ->> 'len')::numeric end,
      'w', case when jsonb_typeof(r.data -> 'w') = 'array' then (select json_agg(x::numeric) from jsonb_array_elements_text(r.data -> 'w') x where x ~ '^[0-9]{1,4}([.][0-9]{1,2})?$') end
    )) order by r.data ->> 'name')
    from public.records r
    where r.user_id = p_owner and r.kind = 'tackle' and not coalesce(r.deleted, false)
      and r.data ->> 'type' = 'lure' and coalesce((r.data ->> 'priv')::boolean, false) = false), '[]'::json);
end $$;
revoke all on function public.friend_box(uuid) from public, anon;
grant execute on function public.friend_box(uuid) to authenticated;

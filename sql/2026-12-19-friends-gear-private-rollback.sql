-- Alkyon · αναίρεση του sql/2026-12-19-friends-gear-private.sql: το friend_view όπως στο stage2 (28/11/2026), χωρίς το πεδίο 'gt'.
-- Τρέχει πολλές φορές χωρίς πρόβλημα.

create or replace function public.friend_view(p_owner uuid)
returns json language plpgsql stable security definer set search_path = public as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'Χρειάζεται σύνδεση.'; end if;
  if p_owner is null or not exists (select 1 from public.friends f where f.owner = p_owner and f.viewer = me and f.share) then
    return json_build_object('bites', '[]'::json, 'trips', 0, 'spots', 0);
  end if;
  return json_build_object(
    'bites', coalesce((
      select json_agg(json_strip_nulls(json_build_object(
        'species', left(r.data ->> 'species', 60),
        'cnt', case when (r.data ->> 'cnt') ~ '^[0-9]{1,4}$' then (r.data ->> 'cnt')::int end,
        'kg', case when (r.data ->> 'kg') ~ '^[0-9]{1,4}([.][0-9]{1,3})?$' then (r.data ->> 'kg')::numeric end,
        'len', case when (r.data ->> 'len') ~ '^[0-9]{1,4}([.][0-9]{1,2})?$' then (r.data ->> 'len')::numeric end,
        'date', case when (r.data ->> 'date') ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' then r.data ->> 'date' end,
        'time', case when (r.data ->> 'time') ~ '^[0-9]{2}:[0-9]{2}$' then r.data ->> 'time' end
      )) order by r.data ->> 'date' desc, r.data ->> 'time' desc)
      from public.records r
      where r.user_id = p_owner and r.kind = 'bites' and not coalesce(r.deleted, false)
        and coalesce((r.data ->> 'priv')::boolean, false) = false
        and coalesce((r.data ->> 'miss')::boolean, false) = false), '[]'::json),
    'trips', (select count(*) from public.records r where r.user_id = p_owner and r.kind = 'trips' and not coalesce(r.deleted, false) and coalesce((r.data ->> 'priv')::boolean, false) = false),
    'spots', (select count(*) from public.records r where r.user_id = p_owner and r.kind = 'spots' and not coalesce(r.deleted, false) and coalesce((r.data ->> 'priv')::boolean, false) = false)
  );
end $$;
revoke all on function public.friend_view(uuid) from public, anon;
grant execute on function public.friend_view(uuid) to authenticated;

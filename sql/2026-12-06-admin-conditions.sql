-- Alkyon · admin-conditions (6/12/2026, 1.14.155, Dinos 12:48 (ε) / 12:51 «Ναι όλα»): μόνιμη σελίδα Admin «Συνθήκες ψαριών (όλοι οι testers)».
-- ΘΕΛΕΙ ΕΓΚΡΙΣΗ ΚΑΙ ΕΚΤΕΛΕΣΗ ΑΠΟ ΤΟΝ DINOS (Supabase › SQL Editor). Δεν τρέχει μόνο του· χωρίς αυτό η σελίδα λέει «χρειάζεται το SQL».
-- Μόνο για διαχειριστές (public.is_app_admin(), πίνακας app_admins). Μόνο ανάγνωση. Δεν αλλάζει πίνακες, πολιτικές ή δεδομένα.
-- Επιστρέφει ψάρια/τσιμπήματα και εξόδους όλων των χρηστών με ΜΟΝΟ τα πεδία συνθηκών (όχι σημειώσεις, φωτογραφίες, ονόματα σημείων,
-- εξοπλισμό, διαδρομές). Χρήστης = 6 χαρακτήρες από hash (όχι email/όνομα). Θέση στρογγυλεμένη στα 0,01° (~1 km).
-- Αναίρεση: sql/2026-12-06-admin-conditions-rollback.sql
create or replace function public.admin_conditions(p_since date default null)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare out jsonb;
begin
  if not public.is_app_admin() then raise exception 'not admin' using errcode = '42501'; end if;
  select jsonb_build_object(
    'at', now(),
    'users', (select count(distinct r.user_id) from public.records r where r.kind = 'bites' and not r.deleted),
    'bites', coalesce((select jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
        'u', left(md5(r.user_id::text), 6), 'id', r.id,
        'date', r.data->>'date', 'time', r.data->>'time', 'tz', r.data->'tz',
        'lat', case when jsonb_typeof(r.data->'lat') = 'number' then round((r.data->>'lat')::numeric, 2) end,
        'lon', case when jsonb_typeof(r.data->'lon') = 'number' then round((r.data->>'lon')::numeric, 2) end,
        'species', r.data->>'species', 'cnt', r.data->'cnt', 'miss', r.data->'miss', 'gear', case when r.data ? 'gear' then true end,
        'trip', r.data->>'trip', 'prof', r.data->>'prof',
        'press', r.data->'press', 'ptrend', r.data->>'ptrend', 'wind', r.data->'wind', 'wdeg', r.data->'wdeg', 'sst', r.data->'sst', 'tide', r.data->'tide',
        'pdyn', r.data->'pdyn', 'cdyn', r.data->'cdyn', 'ptm', r.data->'ptm',
        'wbaro', case when r.data ? 'wbaro' then true end, 'pbaro', case when r.data ? 'pbaro' then true end
      )) order by r.data->>'date', r.data->>'time')
      from public.records r where r.kind = 'bites' and not r.deleted and (p_since is null or (r.data->>'date') >= p_since::text)), '[]'::jsonb),
    'trips', coalesce((select jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
        'u', left(md5(r.user_id::text), 6), 'id', r.id, 'sid', r.data->>'sid', 'date', r.data->>'date',
        'startMs', r.data->'startMs', 'endMs', r.data->'endMs', 'pauseMs', r.data->'pauseMs', 'count', r.data->'count',
        'fish0', r.data->>'fish0', 'gear', case when r.data ? 'gear' then true end, 'hc', r.data->'hc',
        'snag', case when jsonb_typeof(r.data->'tkLoss') = 'array' then jsonb_array_length(r.data->'tkLoss') end
      )))
      from public.records r where r.kind = 'trips' and not r.deleted and (p_since is null or (r.data->>'date') >= p_since::text)), '[]'::jsonb)
  ) into out;
  return out;
end $$;
revoke all on function public.admin_conditions(date) from public, anon;
grant execute on function public.admin_conditions(date) to authenticated;

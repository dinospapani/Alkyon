-- Alkyon · αναίρεση του sql/2026-12-21-wave-verif-p2.sql (m-wave-p2). ΠΡΩΤΑ γύρισε τον συλλέκτη στο vf5 (edge-deploy, sha b5b4788).
-- Επαναφέρει τη vf_store_obs ΑΚΡΙΒΩΣ όπως είναι στο sql/2026-12-20-wave-verif.sql και μετά σβήνει τις τέσσερις νέες στήλες
-- (χάνονται μόνο receipt_utc / rep / cor_n / hist· καμία μέτρηση δεν σβήνεται). Τρέχει με ασφάλεια και δεύτερη φορά.
create or replace function public.vf_store_obs(p jsonb) returns jsonb language plpgsql security definer set search_path = public, pg_catalog as $$
declare ins int := 0; cor int := 0; locs jsonb := '{}'::jsonb; moved jsonb := '[]'::jsonb; s record; l smallint;
begin
  for s in select distinct on (r->>'code', r->>'src') r->>'code' as code, r->>'src' as src, r->>'name' as name,
      (r->>'lat')::double precision as lat, (r->>'lon')::double precision as lon, (r->>'elev')::real as elev
    from jsonb_array_elements(coalesce(p->'stations', '[]'::jsonb)) r
    where r->>'code' is not null and r->>'src' is not null and (r->>'lat') is not null and (r->>'lon') is not null order by r->>'code', r->>'src' loop
    select v.loc into l from public.vf_stations v where v.code = s.code and v.src = s.src and abs(v.lat - s.lat) <= 0.003 and abs(v.lon - s.lon) <= 0.003 order by v.loc limit 1;
    if l is null then
      select coalesce(max(v.loc), 0) + 1 into l from public.vf_stations v where v.code = s.code and v.src = s.src;
      insert into public.vf_stations (code, src, loc, name, lat, lon, elev, first_seen_utc) values (s.code, s.src, l, s.name, s.lat, s.lon, s.elev, coalesce((p->>'at')::timestamptz, now()));
    end if;
    locs := locs || jsonb_build_object(s.code || '|' || s.src, l);
    if l > 1 then moved := moved || to_jsonb(s.code || '|' || s.src); end if;
  end loop;
  with x as (
    select r->>'station' as station, (r->>'t')::timestamptz as t, r->>'src' as src, coalesce(r->>'sensor', '') as sensor, r->>'rtype' as rtype,
      (r->>'ws')::smallint as ws, (r->>'wd')::smallint as wd, coalesce((r->>'wd_vrb')::boolean, false) as wd_vrb, (r->>'wg')::smallint as wg,
      (r->>'pres')::smallint as pres, r->>'pres_type' as pres_type, (r->>'report_utc')::timestamptz as report_utc, r->>'raw' as raw,
      coalesce((r->>'is_cor')::boolean, false) as is_cor, (r->>'retrieved_utc')::timestamptz as retrieved_utc,
      (locs->>((r->>'station') || '|' || (r->>'src')))::smallint as loc
    from jsonb_array_elements(coalesce(p->'rows', '[]'::jsonb)) r),
  u as (update public.vf_obs o set rtype = x.rtype, ws = x.ws, wd = x.wd, wd_vrb = x.wd_vrb, wg = x.wg, pres = x.pres, pres_type = x.pres_type,
      report_utc = x.report_utc, raw = x.raw, is_cor = true, updated_utc = x.retrieved_utc, loc = coalesce(x.loc, o.loc)
    from x where o.station = x.station and o.t = x.t and o.src = x.src and o.sensor = x.sensor and x.is_cor and not o.is_cor returning 1),
  i as (insert into public.vf_obs (station, t, src, sensor, rtype, ws, wd, wd_vrb, wg, pres, pres_type, report_utc, raw, is_cor, retrieved_utc, loc)
    select distinct on (station, t, src, sensor) station, t, src, sensor, rtype, ws, wd, wd_vrb, wg, pres, pres_type, report_utc, raw, is_cor, retrieved_utc, loc from x order by station, t, src, sensor, is_cor desc
    on conflict (station, t, src, sensor) do nothing returning 1)
  select (select count(*) from i), (select count(*) from u) into ins, cor;
  return jsonb_build_object('inserted', ins, 'corrected', cor, 'moved', moved);
end $$;

revoke all on function public.vf_store_obs(jsonb) from public, anon, authenticated;
do $$ begin if exists (select 1 from pg_roles where rolname = 'service_role') then grant execute on function public.vf_store_obs(jsonb) to service_role; end if; end $$;
alter table if exists public.vf_obs drop column if exists hist;
alter table if exists public.vf_obs drop column if exists cor_n;
alter table if exists public.vf_obs drop column if exists rep;
alter table if exists public.vf_obs drop column if exists receipt_utc;

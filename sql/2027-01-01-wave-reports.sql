-- Alkyon · m-wave-send (Μ8.41): αναφορές κύματος που στέλνει ο χρήστης με πάτημα. ΔΕΝ έχει τρέξει στην παραγωγή (θέλει δικό του «ναι» Dinos).
-- Ασφαλές να ξανατρέξει. Καμία στήλη λογαριασμού, συσκευής ή IP. Ο κωδικός δεν γράφεται πουθενά, μόνο το SHA-256 του.
-- Ξεκινά ΚΛΕΙΣΤΟ: wave_cfg.open=false και κανένα δικαίωμα κλήσης απ' έξω. Άνοιγμα, με δικό του «ναι»: sql/2027-01-01-wave-reports-open.sql
-- ⚠ ΜΕΤΑ ΑΠΟ ΕΠΑΝΑΦΟΡΑ ΤΗΣ ΒΑΣΗΣ ΑΠΟ ΑΝΤΙΓΡΑΦΟ: delete from public.wave_reports; (αλλιώς θα γύριζαν αναφορές που έχουν διαγραφεί)
begin;

create table if not exists public.wave_reports (
  h text primary key check (h ~ '^[0-9a-f]{64}$'),                                   -- SHA-256 του κωδικού
  got timestamptz not null default date_trunc('hour', now()),                         -- πότε έφτασε, στην ώρα
  pic smallint not null check (pic between 0 and 4),
  ht smallint not null check (ht between 0 and 3),
  at timestamptz not null, ans timestamptz not null,                                  -- ώρα που αφορά, ώρα που απάντησε
  lat numeric(3,1) not null check (lat between -90 and 90),                           -- κουτί 0,1°
  lon numeric(4,1) not null check (lon between -180 and 180),
  open numeric(3,1) not null check (open between 0 and 30),
  sw numeric(3,1) check (sw between 0 and 30),
  per smallint check (per between 0 and 40),
  wind smallint check (wind between 0 and 200),
  dwv smallint check (dwv between 0 and 7), dsw smallint check (dsw between 0 and 7), dwd smallint check (dwd between 0 and 7),
  age smallint not null check (age between 0 and 1000),
  seen boolean not null,
  src text not null check (src in ('trip','fish','map')),
  fac numeric(3,1) not null check (fac between 0.1 and 5),
  ver text not null check (ver ~ '^[0-9.]{1,16}$'),
  alg text not null check (alg ~ '^[a-z0-9_.-]{0,16}$'),
  here smallint check (here between 0 and 2),
  res text check (res in ('low','same','high'))
);
create index if not exists wave_reports_got on public.wave_reports (got);
-- κωδικοί που διαγράφηκαν: μια αναφορά που καθυστέρησε στον δρόμο δεν ξαναμπαίνει. 7 μέρες, μόνο SHA-256.
create table if not exists public.wave_gone (h text primary key check (h ~ '^[0-9a-f]{64}$'), at timestamptz not null default now());
create index if not exists wave_gone_at on public.wave_gone (at);
create table if not exists public.wave_cnt (d date not null, k text not null check (k in ('add','gone')), n int not null, primary key (d, k));
create table if not exists public.wave_cfg (one boolean primary key default true check (one), open boolean not null default false);
insert into public.wave_cfg (one) values (true) on conflict do nothing;

alter table public.wave_reports enable row level security;
alter table public.wave_gone enable row level security;
alter table public.wave_cnt enable row level security;
alter table public.wave_cfg enable row level security;
revoke all on public.wave_reports, public.wave_gone, public.wave_cnt, public.wave_cfg from public, anon, authenticated;
grant select on public.wave_reports to authenticated;                                 -- και μετά ο κανόνας: μόνο ο διαχειριστής
drop policy if exists wave_reports_admin on public.wave_reports;
create policy wave_reports_admin on public.wave_reports for select to authenticated using (public.is_app_admin());

-- κωδικός όπως τον γράφει άνθρωπος → SHA-256 (ή null). Crockford base32: O=0, I=L=1.
create or replace function public.wave_hash(p_code text) returns text language sql immutable set search_path = pg_catalog as $$
  select case when c ~ '^[0-9A-HJKMNP-TV-Z]{16}$' then encode(sha256(convert_to(c, 'UTF8')), 'hex') end
  from (select translate(upper(regexp_replace(left(coalesce(p_code, ''), 64), '[\s-]', '', 'g')), 'OIL', '011') as c) x
$$;
-- ατομικός μετρητής ημέρας· false = γέμισε
create or replace function public.wave_tick(p_k text, p_max int) returns boolean language plpgsql security definer set search_path = pg_catalog as $$
begin
  insert into public.wave_cnt as w (d, k, n) values ((now() at time zone 'utc')::date, p_k, 1)
    on conflict (d, k) do update set n = w.n + 1 where w.n < p_max;
  return found;
end $$;
-- έως 24 μήνες: 725 μέρες, ώστε να ισχύει και αν χαθούν εκτελέσεις
create or replace function public.wave_reports_clean() returns int language plpgsql security definer set search_path = pg_catalog as $$
declare n int;
begin
  delete from public.wave_reports where got < now() - interval '725 days'; get diagnostics n = row_count;
  delete from public.wave_gone where at < now() - interval '7 days';
  delete from public.wave_cnt where d < (now() at time zone 'utc')::date - 3;
  return n;
end $$;

-- Απαντά πάντα {ok, why}, ποτέ σφάλμα: τίποτα από το αίτημα δεν καταλήγει σε log σφαλμάτων.
create or replace function public.wave_report_add(p jsonb) returns jsonb language plpgsql security definer set search_path = pg_catalog as $$
declare hh text; t0 timestamptz; t1 timestamptz;
  ok constant text[] := array['v','id','pic','ht','at','ans','area','open','sw','per','wind','dir','age','seen','from','fac','ver','alg','here','res'];
begin
  if not coalesce((select c.open from public.wave_cfg c), false) then return '{"ok":false,"why":"closed"}'; end if;
  if p is null or jsonb_typeof(p) <> 'object' or pg_column_size(p) > 2000 then return '{"ok":false,"why":"bad"}'; end if;
  if exists (select 1 from jsonb_object_keys(p) k where k <> all (ok)) or p->>'v' is distinct from '1' then return '{"ok":false,"why":"bad"}'; end if;
  hh := public.wave_hash(p->>'id'); if hh is null then return '{"ok":false,"why":"bad"}'; end if;
  perform pg_advisory_xact_lock(hashtextextended(hh, 8041));
  if exists (select 1 from public.wave_gone g where g.h = hh) then return '{"ok":false,"why":"gone"}'; end if;
  if exists (select 1 from public.wave_reports r where r.h = hh) then return '{"ok":true}'; end if;   -- ξανά η ίδια: μία γραμμή
  begin
    if p->>'at' !~ '^\d{4}-\d\d-\d\dT\d\d$' or p->>'ans' !~ '^\d{4}-\d\d-\d\dT\d\d$' or jsonb_array_length(p->'area') is distinct from 2 or jsonb_array_length(p->'dir') is distinct from 3 or coalesce(p->>'seen', '') not in ('0', '1') then return '{"ok":false,"why":"bad"}'; end if;
    t0 := ((p->>'at') || ':00:00+00')::timestamptz; t1 := ((p->>'ans') || ':00:00+00')::timestamptz;
    -- ως 6 μέρες πίσω: λιγότερο από τις 7 που θυμόμαστε μια διαγραφή, άρα διαγραμμένη αναφορά δεν ξαναμπαίνει ποτέ
    if t0 is null or t1 is null or t0 < now() - interval '6 days' or t1 < t0 or t1 > now() + interval '2 hours' then return '{"ok":false,"why":"bad"}'; end if;
    insert into public.wave_reports (h, pic, ht, at, ans, lat, lon, open, sw, per, wind, dwv, dsw, dwd, age, seen, src, fac, ver, alg, here, res) values (
      hh, (p->>'pic')::smallint, (p->>'ht')::smallint, t0, t1,
      floor((p->'area'->>0)::numeric * 10 + 0.000001) / 10, floor((p->'area'->>1)::numeric * 10 + 0.000001) / 10,   -- ποτέ πιο ακριβές από 0,1°
      (p->>'open')::numeric, (p->>'sw')::numeric, (p->>'per')::smallint, (p->>'wind')::smallint,
      (p->'dir'->>0)::smallint, (p->'dir'->>1)::smallint, (p->'dir'->>2)::smallint,
      (p->>'age')::smallint, p->>'seen' = '1', p->>'from', (p->>'fac')::numeric, p->>'ver', p->>'alg', (p->>'here')::smallint, p->>'res');
    if not public.wave_tick('add', 500) then raise exception using errcode = 'P8041'; end if;
  exception
    when sqlstate 'P8041' then return '{"ok":false,"why":"later"}';
    when data_exception or integrity_constraint_violation or invalid_parameter_value then return '{"ok":false,"why":"bad"}';
  end;
  perform public.wave_reports_clean();
  return '{"ok":true}';
end $$;

-- Ίδια απάντηση είτε υπήρχε είτε όχι. Υπαρκτή αναφορά σβήνεται πάντα, και με κλειστή αποστολή.
create or replace function public.wave_report_delete(p_code text) returns jsonb language plpgsql security definer set search_path = pg_catalog as $$
declare hh text := public.wave_hash(p_code);
begin
  if hh is null then return '{"ok":false,"why":"bad"}'; end if;
  perform pg_advisory_xact_lock(hashtextextended(hh, 8041));
  delete from public.wave_reports r where r.h = hh;
  if found then insert into public.wave_gone (h) values (hh) on conflict (h) do update set at = now(); return '{"ok":true}'; end if;
  if exists (select 1 from public.wave_gone g where g.h = hh) then return '{"ok":true}'; end if;
  if not public.wave_tick('gone', 2000) then return '{"ok":false,"why":"later"}'; end if;
  insert into public.wave_gone (h) values (hh) on conflict do nothing;
  return '{"ok":true}';
end $$;

revoke all on function public.wave_hash(text), public.wave_tick(text, int), public.wave_reports_clean(), public.wave_report_add(jsonb), public.wave_report_delete(text) from public, anon, authenticated;
-- δεύτερη εκτέλεση αφού έχει ανοίξει: να μη χαθεί η αποστολή, και ποτέ η διαγραφή όσο υπάρχουν αναφορές
do $$ begin
  if (select c.open from public.wave_cfg c) then grant execute on function public.wave_report_add(jsonb) to anon, authenticated; end if;
  if (select c.open from public.wave_cfg c) or exists (select 1 from public.wave_reports) then grant execute on function public.wave_report_delete(text) to anon, authenticated; end if;
end $$;

do $$ begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobid) from cron.job where jobname = 'alkyon-wave-reports-clean';
    perform cron.schedule('alkyon-wave-reports-clean', '23 3 * * *', 'select public.wave_reports_clean()');
  end if;
end $$;
commit;

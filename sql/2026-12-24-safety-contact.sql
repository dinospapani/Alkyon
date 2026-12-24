-- Alkyon · m-safety-contact (24/12/2026) · ΘΕΛΕΙ «ναι» Dinos πριν τρέξει στην παραγωγή.
-- Η επαφή ασφαλείας ανήκει στον λογαριασμό· ο server είναι η αλήθεια. Brief: claude/alkyon-m-safety-contact-brief-2026-12-24.md
-- Αφορμή (24/12 07:47): δεύτερη συσκευή με άδεια επαφή ξεκίνησε έξοδο και έσβησε το email της επαφής στον server.
--   1) safety_contacts: name, phone (για να φαίνονται σε κάθε συσκευή), rev (αριθμός αλλαγής).
--   2) safety_contact_set(): ο μόνος τρόπος που η ΝΕΑ εφαρμογή γράφει επαφή (μόνο τα πεδία που δίνονται, έλεγχος rev,
--      άρνηση να σβηστεί το τελευταίο κανάλι όσο υπάρχει έξοδος active / alerted).
--   3) trigger safety_contacts_guard: ΑΜΕΣΗ εγγραφή από εφαρμογή (παλιές εκδόσεις) δεν αλλάζει πεδίο που έχει τιμή, και συμπληρώνει
--      κενό μόνο όσο rev = 0. Ποτέ δεν γράφει tg_chat_id / tg_name / self_chat_id / rev. Ο server (service_role) περνά.
--      Κάθε πραγματική αλλαγή επαφής, από όποιον κι αν γίνει, ανεβάζει το rev.
--   4) safety_trips.closed_other + trigger: έξοδος που έκλεισε από ΑΛΛΗ συσκευή («Εκείνη τελείωσε») δεν ξαναγίνεται active
--      από το upsert της συσκευής που την ξεκίνησε. (Η «Αναίρεση» από το ρολόι, done → active χωρίς closed_other, δουλεύει όπως πριν.)
--   5) safety_quiet: λογαριασμοί ελέγχου (Play)· τον διαβάζει μόνο ο server. Μένει ΑΔΕΙΟΣ· γραμμή μπαίνει με χωριστό «ναι».
-- Παλιά εφαρμογή + αυτό το SQL: δουλεύει, η επαφή μένει «παγωμένη». Server χωρίς αυτό το SQL: όπως πριν.
alter table public.safety_contacts
  add column if not exists name text,
  add column if not exists phone text,
  add column if not exists rev integer not null default 0;
alter table public.safety_contacts drop constraint if exists safety_contacts_len;
alter table public.safety_contacts add constraint safety_contacts_len check (char_length(coalesce(name, '')) <= 40 and char_length(coalesce(phone, '')) <= 24);   -- μόνο οι ΝΕΕΣ στήλες (άδειες σήμερα)· το μήκος του email ελέγχεται στη συνάρτηση, ώστε καμία υπάρχουσα γραμμή να μην μπλοκάρει PATCH του server

create or replace function public.safety_contacts_guard() returns trigger language plpgsql as $$
declare app boolean := current_user in ('authenticated', 'anon');
begin
  if tg_op = 'DELETE' then
    -- η εφαρμογή σβήνει τη γραμμή της μόνο χωρίς ανοιχτή έξοδο (η διαγραφή λογαριασμού σβήνει πρώτα τις εξόδους). Αλλιώς DELETE + INSERT θα παρέκαμπτε rev και «τελευταίο κανάλι».
    if app and exists (select 1 from public.safety_trips t where t.user_id = old.user_id and t.status in ('active', 'alerted')) then
      raise exception 'safety contact: open trip' using errcode = '23514';
    end if;
    return old;
  end if;
  new.email := nullif(btrim(new.email), ''); new.name := nullif(btrim(new.name), ''); new.phone := nullif(btrim(new.phone), '');
  new.tg_code := nullif(btrim(new.tg_code), ''); new.self_code := nullif(btrim(new.self_code), '');
  if tg_op = 'INSERT' then
    if app then new.tg_chat_id := null; new.tg_name := null; new.self_chat_id := null; new.rev := 0; end if;
    return new;
  end if;
  if app then
    new.user_id := old.user_id; new.tg_chat_id := old.tg_chat_id; new.tg_name := old.tg_name; new.self_chat_id := old.self_chat_id; new.rev := old.rev;
    if old.rev > 0 or nullif(btrim(old.email), '') is not null then new.email := old.email; end if;
    if old.rev > 0 or nullif(btrim(old.name), '') is not null then new.name := old.name; end if;
    if old.rev > 0 or nullif(btrim(old.phone), '') is not null then new.phone := old.phone; end if;
    if old.rev > 0 or nullif(btrim(old.tg_code), '') is not null then new.tg_code := old.tg_code; end if;
    if old.rev > 0 or nullif(btrim(old.self_code), '') is not null then new.self_code := old.self_code; end if;
  end if;
  if (new.email, new.name, new.phone, new.tg_code, new.self_code, new.tg_chat_id, new.tg_name, new.self_chat_id)
     is distinct from (old.email, old.name, old.phone, old.tg_code, old.self_code, old.tg_chat_id, old.tg_name, old.self_chat_id) then
    new.rev := old.rev + 1; new.updated_at := now();
  else new.rev := old.rev;
  end if;
  return new;
end $$;
drop trigger if exists safety_contacts_guard on public.safety_contacts;
create trigger safety_contacts_guard before insert or update or delete on public.safety_contacts for each row execute function public.safety_contacts_guard();

-- p: μόνο τα κλειδιά που αλλάζουν (email, name, phone, tg_code, self_code)· τιμή null ή κενή = σβήσιμο. p_rev: το rev που είδε η συσκευή, ΥΠΟΧΡΕΩΤΙΚΟ (0 όταν δεν υπάρχει ακόμη επαφή).
-- Απάντηση: {ok:true, contact:{…}} ή {ok:false, why:'rev'|'open_trip'|'bad', contact:{…}}. Δεν πετά σφάλμα για αυτά, ώστε η εφαρμογή να δείχνει τι έγινε.
create or replace function public.safety_contact_set(p jsonb, p_rev integer) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare uid uuid := auth.uid(); c public.safety_contacts; n public.safety_contacts; k text;
begin
  if uid is null then raise exception 'not signed in' using errcode = '28000'; end if;
  if p_rev is null or p is null or jsonb_typeof(p) <> 'object' then return jsonb_build_object('ok', false, 'why', 'bad'); end if;
  for k in select jsonb_object_keys(p) loop
    if k not in ('email', 'name', 'phone', 'tg_code', 'self_code') or jsonb_typeof(p -> k) not in ('string', 'null') then return jsonb_build_object('ok', false, 'why', 'bad'); end if;
  end loop;
  if char_length(coalesce(p ->> 'name', '')) > 40 or char_length(coalesce(p ->> 'phone', '')) > 24 or char_length(coalesce(p ->> 'email', '')) > 120
     or char_length(coalesce(p ->> 'tg_code', '')) > 24 or char_length(coalesce(p ->> 'self_code', '')) > 24 then return jsonb_build_object('ok', false, 'why', 'bad'); end if;
  if nullif(btrim(p ->> 'email'), '') is not null and btrim(p ->> 'email') !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' then return jsonb_build_object('ok', false, 'why', 'bad'); end if;
  insert into public.safety_contacts (user_id) values (uid) on conflict (user_id) do nothing;
  select * into c from public.safety_contacts where user_id = uid for update;
  if p_rev <> c.rev then return jsonb_build_object('ok', false, 'why', 'rev', 'contact', to_jsonb(c) - 'user_id'); end if;
  n := c;
  if p ? 'email' then n.email := nullif(btrim(p ->> 'email'), ''); end if;
  if p ? 'name' then n.name := nullif(btrim(p ->> 'name'), ''); end if;
  if p ? 'phone' then n.phone := nullif(btrim(p ->> 'phone'), ''); end if;
  if p ? 'tg_code' then n.tg_code := nullif(btrim(p ->> 'tg_code'), ''); end if;
  if p ? 'self_code' then n.self_code := nullif(btrim(p ->> 'self_code'), ''); end if;
  if (c.email is not null or c.tg_chat_id is not null) and n.email is null and c.tg_chat_id is null
     and exists (select 1 from public.safety_trips t where t.user_id = uid and t.status in ('active', 'alerted')) then
    return jsonb_build_object('ok', false, 'why', 'open_trip', 'contact', to_jsonb(c) - 'user_id');
  end if;
  update public.safety_contacts set email = n.email, name = n.name, phone = n.phone, tg_code = n.tg_code, self_code = n.self_code where user_id = uid returning * into c;
  return jsonb_build_object('ok', true, 'contact', to_jsonb(c) - 'user_id');
end $$;
revoke truncate on table public.safety_contacts from anon, authenticated;
revoke all on function public.safety_contact_set(jsonb, integer) from public, anon;
grant execute on function public.safety_contact_set(jsonb, integer) to authenticated;

alter table public.safety_trips add column if not exists closed_other timestamptz;
comment on column public.safety_trips.closed_other is 'm-safety-contact: η έξοδος έκλεισε από άλλη συσκευή του ίδιου λογαριασμού· δεν ξανανοίγει από upsert εφαρμογής';
create or replace function public.safety_trips_closed_guard() returns trigger language plpgsql as $$
begin
  if current_user not in ('authenticated', 'anon') then return new; end if;
  if tg_op = 'INSERT' then if new.status in ('active', 'alerted') then new.closed_other := null; end if; return new; end if;   -- κλείσιμο με upsert: το closed_other πρέπει να φτάσει στο EXCLUDED
  if old.closed_other is not null then new.status := old.status; new.closed_other := old.closed_other;
  elsif new.closed_other is not null and new.status in ('active', 'alerted') then new.closed_other := null;   -- μόνο μαζί με κλείσιμο
  end if;
  return new;
end $$;
drop trigger if exists safety_trips_closed_guard on public.safety_trips;
create trigger safety_trips_closed_guard before insert or update on public.safety_trips for each row execute function public.safety_trips_closed_guard();

create table if not exists public.safety_quiet (user_id uuid primary key references auth.users on delete cascade, note text, created_at timestamptz not null default now());
alter table public.safety_quiet enable row level security;   -- καμία πολιτική: μόνο ο server (service_role)
revoke all on table public.safety_quiet from anon, authenticated;
grant select, insert, update, delete on table public.safety_quiet to service_role;

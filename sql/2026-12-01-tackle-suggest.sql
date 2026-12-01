-- Alkyon 1.14.115 · «Πρότεινέ το για τη βιβλιοθήκη»: ο χρήστης προτείνει ένα κομμάτι εξοπλισμού που έγραψε μόνος του (δεν υπάρχει στη βιβλιοθήκη).
-- Κάθε πρόταση μένει «σε αναμονή». Δεν μπαίνει ποτέ αυτόματα στη βιβλιοθήκη: την εγκρίνει ο διαχειριστής (Προφίλ › Διαχείριση) και μετά
-- προστίθεται με το tools/tackle-data/src/user_suggest.mjs στην επόμενη έκδοση. Ο χρήστης βλέπει μόνο τις δικές του· κανείς άλλος (εκτός διαχειριστή).
-- Χρειάζεται τα app_admins / is_admin() (port-notes.sql, υπάρχουν ήδη στην παραγωγή). Ασφαλές να ξανατρέξει. Αναίρεση: 2026-12-01-tackle-suggest-rollback.sql
create extension if not exists pgcrypto;

create table if not exists public.tackle_suggest (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  kind text not null check (kind in ('rod','reel','line','leader','hook','lure','acc')),
  brand text check (brand is null or char_length(brand) <= 60),
  name text not null check (char_length(name) between 2 and 120),
  spec text check (spec is null or char_length(spec) <= 200),
  data jsonb not null default '{}'::jsonb check (jsonb_typeof(data) = 'object' and pg_column_size(data) <= 2000),
  note text check (note is null or char_length(note) <= 240),
  lang text check (lang is null or lang in ('el','en')),
  status text not null default 'pending' check (status in ('pending','ok','rejected','added')),
  decided_at timestamptz,
  created_at timestamptz not null default now()
);
create unique index if not exists tackle_suggest_once on public.tackle_suggest (user_id, kind, lower(name));
create index if not exists tackle_suggest_status on public.tackle_suggest (status, created_at);

alter table public.tackle_suggest enable row level security;
drop policy if exists "ts read" on public.tackle_suggest;
create policy "ts read" on public.tackle_suggest for select to authenticated using (user_id = auth.uid() or public.is_admin());
drop policy if exists "ts insert" on public.tackle_suggest;
create policy "ts insert" on public.tackle_suggest for insert to authenticated with check (user_id = auth.uid());
drop policy if exists "ts delete" on public.tackle_suggest;
create policy "ts delete" on public.tackle_suggest for delete to authenticated using (user_id = auth.uid() or public.is_admin());
drop policy if exists "ts decide" on public.tackle_suggest;
create policy "ts decide" on public.tackle_suggest for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- νέα πρόταση: πάντα «σε αναμονή», χωρίς κενά, έως 20 τη μέρα ανά χρήστη· ο διαχειριστής αλλάζει μόνο την κατάσταση
create or replace function public.tackle_suggest_before() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    new.status := 'pending'; new.decided_at := null; new.created_at := now();
    new.name := btrim(new.name); new.brand := nullif(btrim(new.brand), ''); new.spec := nullif(btrim(new.spec), ''); new.note := nullif(btrim(new.note), '');
    if (select count(*) from public.tackle_suggest where user_id = new.user_id and created_at > now() - interval '1 day') >= 20 then
      raise exception 'rate: too many suggestions today';
    end if;
  elsif tg_op = 'UPDATE' then
    if (new.user_id, new.kind, new.brand, new.name, new.spec, new.data, new.note, new.created_at) is distinct from
       (old.user_id, old.kind, old.brand, old.name, old.spec, old.data, old.note, old.created_at) then
      raise exception 'only the status can change';
    end if;
    if new.status is distinct from old.status then new.decided_at := now(); end if;
  end if;
  return new;
end $$;
drop trigger if exists tackle_suggest_before on public.tackle_suggest;
create trigger tackle_suggest_before before insert or update on public.tackle_suggest for each row execute function public.tackle_suggest_before();
revoke execute on function public.tackle_suggest_before() from public, anon, authenticated;

revoke all on public.tackle_suggest from anon, authenticated;  -- το Supabase δίνει από προεπιλογή όλα τα δικαιώματα στους νέους πίνακες
grant select, insert, delete on public.tackle_suggest to authenticated;
grant update (status) on public.tackle_suggest to authenticated;

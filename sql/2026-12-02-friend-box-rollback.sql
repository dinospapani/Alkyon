-- Alkyon B8 · αναίρεση του κοινού κουτιού: σβήνει τη συνάρτηση και τη στήλη, και η εφαρμογή αλλάζει ξανά μόνο το «share». Idempotent.
drop function if exists public.friend_box(uuid);
revoke update on public.friends from authenticated;
alter table public.friends drop column if exists box;
grant update (share) on public.friends to authenticated;

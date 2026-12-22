-- Alkyon · m-safety-srv-1 · rollback. Πρώτα rollback του quick-processor στο προηγούμενο sha, μετά αυτό.
update public.safety_trips set status = 'done', done_sent = true where status = 'superseded';
alter table public.safety_trips drop column if exists fail_at, drop column if exists fail_due, drop column if exists undeliv_at, drop column if exists nochan;

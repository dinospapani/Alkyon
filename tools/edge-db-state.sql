-- Alkyon · m-deploy-gate: κωδικός κατάστασης της βάσης, για το πεδίο «db_state» πριν από ΚΑΘΕ επιστροφή του server.
-- ΜΟΝΟ ΑΝΑΓΝΩΣΗ του καταλόγου: καμία γραμμή χρήστη, καμία εγγραφή. Τρέχει ολόκληρο στο Supabase › SQL Editor και δίνει μία γραμμή,
-- «db-<ώρα UTC>-<αποτύπωμα>», που ισχύει 60 λεπτά. Αλλάζει όταν αλλάξει στήλη, τύπος, προεπιλογή, constraint, index, trigger,
-- rpc (παράμετροι, σώμα, ιδιοκτήτης), δικαίωμα, ιδιοκτήτης, συμμετοχή σε ρόλους, δικαιώματα του schema public, κανόνας RLS ή migration, ακόμη και αν η αλλαγή έγινε εκτός Git.
-- ΠΑΝΤΑ τρέξε το τη στιγμή του rollback. Μη χρησιμοποιήσεις παλιό κωδικό, μην αλλάξεις την ώρα του, και καμία αλλαγή στη βάση ως το τέλος του deploy.
-- Είναι βεβαίωση ανθρώπου, όχι αυτόματη απόδειξη. Δεν καλύπτει άλλα schemas, cron, vault ή storage.
begin read only;
set local search_path = '';
with o as (
  select c.oid, c.relname::text t, c.relkind::text k, c.relacl, c.relowner, c.relrowsecurity r, c.relforcerowsecurity f, c.reloptions::text op
  from pg_catalog.pg_class c where c.relnamespace = 'public'::pg_catalog.regnamespace and c.relkind in ('r','p','v','m','S','f')
), w as (   -- οι τρεις ρόλοι της εφαρμογής και όσοι είναι ιδιοκτήτες στο public
  select * from pg_catalog.pg_roles where rolname in ('anon','authenticated','service_role') or oid in (select relowner from o) or oid in (select proowner from pg_catalog.pg_proc where pronamespace = 'public'::pg_catalog.regnamespace)
), x(l) as (
  select pg_catalog.concat_ws('|', 'rel', t, k, r, f, op, pg_catalog.pg_get_userbyid(relowner)) from o
  union all select pg_catalog.concat_ws('|', 'view', t, pg_catalog.pg_get_viewdef(oid)) from o where k in ('v','m')
  union all select pg_catalog.concat_ws('|', 'col', o.t, a.attname, pg_catalog.format_type(a.atttypid, a.atttypmod), a.attnotnull, a.attidentity, a.attgenerated, pg_catalog.pg_get_expr(d.adbin, d.adrelid), a.attacl::text)
    from o join pg_catalog.pg_attribute a on a.attrelid = o.oid and a.attnum > 0 and not a.attisdropped left join pg_catalog.pg_attrdef d on d.adrelid = a.attrelid and d.adnum = a.attnum where o.k <> 'S'
  union all select pg_catalog.concat_ws('|', 'acl', o.t, coalesce(g.rolname::text, 'PUBLIC'), e.privilege_type, e.is_grantable)
    from o cross join lateral pg_catalog.aclexplode(coalesce(o.relacl, pg_catalog.acldefault(case when o.k = 'S' then 's'::"char" else 'r'::"char" end, o.relowner))) e left join pg_catalog.pg_roles g on g.oid = e.grantee
  union all select pg_catalog.concat_ws('|', 'con', o.t, n.conname, n.convalidated, pg_catalog.pg_get_constraintdef(n.oid)) from o join pg_catalog.pg_constraint n on n.conrelid = o.oid
  union all select pg_catalog.concat_ws('|', 'idx', o.t, i.indisvalid, pg_catalog.pg_get_indexdef(i.indexrelid)) from o join pg_catalog.pg_index i on i.indrelid = o.oid
  union all select pg_catalog.concat_ws('|', 'trg', o.t, g.tgenabled, pg_catalog.pg_get_triggerdef(g.oid)) from o join pg_catalog.pg_trigger g on g.tgrelid = o.oid and not g.tgisinternal
  union all select pg_catalog.concat_ws('|', 'pol', tablename, policyname, permissive, roles::text, cmd, qual, with_check) from pg_catalog.pg_policies where schemaname = 'public'
  union all select pg_catalog.concat_ws('|', 'fn', p.proname, pg_catalog.pg_get_function_arguments(p.oid), pg_catalog.pg_get_function_result(p.oid), pg_catalog.pg_get_userbyid(p.proowner), p.prosecdef, p.provolatile, p.proconfig::text, pg_catalog.md5(p.prosrc), pg_catalog.md5(coalesce(pg_catalog.pg_get_function_sqlbody(p.oid), '')), pg_catalog.md5(coalesce(pg_catalog.pg_get_expr(p.proargdefaults, 0), '')))
    from pg_catalog.pg_proc p where p.pronamespace = 'public'::pg_catalog.regnamespace
  union all select pg_catalog.concat_ws('|', 'fnacl', p.proname, pg_catalog.pg_get_function_identity_arguments(p.oid), coalesce(g.rolname::text, 'PUBLIC'), e.privilege_type)
    from pg_catalog.pg_proc p cross join lateral pg_catalog.aclexplode(coalesce(p.proacl, pg_catalog.acldefault('f', p.proowner))) e left join pg_catalog.pg_roles g on g.oid = e.grantee where p.pronamespace = 'public'::pg_catalog.regnamespace
  union all select pg_catalog.concat_ws('|', 'enum', t.typname, e.enumsortorder, e.enumlabel) from pg_catalog.pg_type t join pg_catalog.pg_enum e on e.enumtypid = t.oid where t.typnamespace = 'public'::pg_catalog.regnamespace
  union all select pg_catalog.concat_ws('|', 'role', rolname, rolsuper, rolbypassrls, rolinherit, rolconfig::text) from w
  union all select pg_catalog.concat_ws('|', 'member', pg_catalog.pg_get_userbyid(m.member), pg_catalog.pg_get_userbyid(m.roleid), pg_catalog.to_jsonb(m) ->> 'admin_option', pg_catalog.to_jsonb(m) ->> 'inherit_option', pg_catalog.to_jsonb(m) ->> 'set_option') from pg_catalog.pg_auth_members m
  union all select pg_catalog.concat_ws('|', 'schema', n.nspname, pg_catalog.pg_get_userbyid(n.nspowner), coalesce(g.rolname::text, 'PUBLIC'), e.privilege_type, e.is_grantable)
    from pg_catalog.pg_namespace n cross join lateral pg_catalog.aclexplode(coalesce(n.nspacl, pg_catalog.acldefault('n', n.nspowner))) e left join pg_catalog.pg_roles g on g.oid = e.grantee where n.nspname = 'public'
  union all select pg_catalog.concat_ws('|', 'defacl', pg_catalog.pg_get_userbyid(d.defaclrole), d.defaclobjtype, coalesce(g.rolname::text, 'PUBLIC'), e.privilege_type) from pg_catalog.pg_default_acl d cross join lateral pg_catalog.aclexplode(d.defaclacl) e left join pg_catalog.pg_roles g on g.oid = e.grantee where d.defaclnamespace = 'public'::pg_catalog.regnamespace
  union all select pg_catalog.concat_ws('|', 'mig', pg_catalog.query_to_xml(case when pg_catalog.to_regclass('supabase_migrations.schema_migrations') is null then 'select 0 as n' else 'select version from supabase_migrations.schema_migrations order by 1' end, true, false, '')::text)
)
select 'db-' || pg_catalog.to_char(pg_catalog.now() at time zone 'utc', 'YYYYMMDDHH24MI') || '-' || pg_catalog.left(pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(pg_catalog.string_agg(l, E'\n' order by l collate pg_catalog."C"), 'UTF8')), 'hex'), 24) as db_state, pg_catalog.count(*) as n from x;
commit;

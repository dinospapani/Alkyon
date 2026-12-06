-- Αναίρεση του sql/2026-12-06-admin-conditions.sql (admin-conditions, 1.14.155): σβήνει μόνο τη συνάρτηση ανάγνωσης.
drop function if exists public.admin_conditions(date);

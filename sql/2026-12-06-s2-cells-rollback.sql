-- Αναίρεση του sql/2026-12-06-s2-cells.sql (s2-all, 1.14.166): οι εφαρμογές γυρίζουν στο κούρδισμα από το δικό τους κινητό.
drop function if exists public.admin_s2_publish(jsonb);
drop function if exists public.admin_s2_series();
drop table if exists public.s2_cells;

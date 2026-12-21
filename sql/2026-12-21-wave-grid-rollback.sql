-- Alkyon · Κύμα · m-wave-grid: αναίρεση. ΠΡΩΤΑ σταματά το cron του πλέγματος και γυρίζει η function στον vf6 (edge-deploy, rollback).
-- ΔΕΝ σβήνει δεδομένα: τα σημεία, τα ψευδο-μοντέλα, τα runs και οι προγνώσεις του πλέγματος μένουν (ο vf6 τα αγνοεί). Το είδος «grid» και
-- η στήλη parent_id μένουν επίσης, γιατί υπάρχουν γραμμές που τα χρησιμοποιούν. Οριστική αφαίρεση = χωριστό αρχείο, μόνο μετά από εξαγωγή
-- των δεδομένων και ρητό «ναι».
do $$ begin
  if to_regclass('cron.job') is not null then execute $q$select cron.unschedule(jobid) from cron.job where jobname = 'alkyon-vf-grid'$q$; end if;
end $$;

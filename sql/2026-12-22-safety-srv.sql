-- Alkyon · m-safety-srv-1 (22/12/2026) · ΘΕΛΕΙ «ναι» Dinos πριν τρέξει στην παραγωγή.
-- Τρεις νέες στήλες στο safety_trips. Καμία αλλαγή σε υπάρχουσες γραμμές, πολιτικές ή συναρτήσεις.
-- Ο server (safety-job.mjs) δουλεύει και ΧΩΡΙΣ αυτές (συμπεριφορά όπως πριν)· με αυτές ενεργοποιείται το όριο επαναλήψεων.
--   fail_at     : πρώτη αποτυχία παράδοσης της ειδοποίησης καθυστέρησης για την τρέχουσα ώρα επιστροφής
--   undeliv_at  : «δεν παραδίδεται»: 30′ μετά το fail_at ή αμέσως χωρίς κανάλι· ένα τελικό μήνυμα διαχειριστή, όχι άλλες προσπάθειες
--   nochan      : η έξοδος ξεκίνησε με ρητή επιλογή «χωρίς αυτόματη ειδοποίηση» (θα το γράφει η εφαρμογή σε ΕΠΟΜΕΝΗ έκδοση, μετά από αυτό το SQL)
-- Το status παίρνει και την τιμή 'superseded' (ορφανή έξοδος που έκλεισε με νέα Έναρξη)· το status είναι ελεύθερο κείμενο, δεν έχει CHECK.
alter table public.safety_trips
  add column if not exists fail_at timestamptz,
  add column if not exists undeliv_at timestamptz,
  add column if not exists nochan boolean not null default false;
comment on column public.safety_trips.undeliv_at is 'm-safety-srv-1: η ειδοποίηση καθυστέρησης δεν παραδόθηκε (όριο 30′ ή χωρίς κανάλι)';

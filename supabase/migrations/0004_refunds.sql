-- Refunds are ledger entries with a negative amount: payments are still never edited or deleted.
alter table public.payments drop constraint if exists payments_amount_check;
alter table public.payments add constraint payments_amount_check check (amount <> 0);

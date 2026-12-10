-- Dátum úhrady faktúry: „Uhradené tento mesiac“ a Financie počítajú podľa neho, nie podľa dátumu vystavenia.
alter table public.invoices add column if not exists paid_on date;

-- Už uhradené faktúry: najlepší dostupný odhad je posledná zmena záznamu.
update public.invoices
   set paid_on = coalesce(updated_at::date, issued_on)
 where status = 'paid' and paid_on is null;

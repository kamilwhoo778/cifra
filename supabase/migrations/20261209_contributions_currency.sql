-- Mena odvodu (EUR pre SK, CZK pre CZ). Staršie záznamy zostávajú v CZK.
alter table public.contributions
  add column if not exists currency text not null default 'CZK'
  check (currency in ('CZK', 'EUR'));

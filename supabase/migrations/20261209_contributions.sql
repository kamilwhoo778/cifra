create table if not exists public.contributions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('social', 'health', 'other')),
  amount numeric(12,2) not null check (amount > 0),
  paid_on date not null,
  note text not null default '' check (char_length(note) <= 200),
  created_at timestamptz not null default now()
);

alter table public.contributions enable row level security;
revoke all on public.contributions from public, anon;
grant select, insert, update, delete on public.contributions to authenticated;

drop policy if exists contributions_owner on public.contributions;
create policy contributions_owner on public.contributions
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create index if not exists contributions_owner_date_idx
  on public.contributions (user_id, paid_on desc);

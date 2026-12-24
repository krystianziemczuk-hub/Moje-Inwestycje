-- MOJE INWESTYCJE: schemat bazy danych Supabase
-- Uruchom cały plik w Supabase -> SQL Editor -> New query.
-- Włączone RLS oznacza, że użytkownik widzi wyłącznie własne rekordy.

create extension if not exists pgcrypto;

create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  type text not null check (type in ('buy','sell','deposit','withdrawal','dividend')),
  asset_name text not null check (char_length(asset_name) between 1 and 80),
  transaction_date date not null,
  amount numeric(18,2) not null check (amount > 0),
  quantity numeric(24,10),
  fee numeric(18,2) not null default 0 check (fee >= 0),
  created_at timestamptz not null default now()
);

create index if not exists transactions_user_date_idx
on public.transactions(user_id, transaction_date desc);

create table if not exists public.goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  target_amount numeric(18,2) not null check (target_amount > 0),
  contribution_amount numeric(18,2) not null check (contribution_amount > 0),
  frequency text not null check (frequency in ('weekly','biweekly','monthly')),
  created_at timestamptz not null default now()
);

alter table public.transactions enable row level security;
alter table public.goals enable row level security;

drop policy if exists "Users manage own transactions" on public.transactions;
create policy "Users manage own transactions"
on public.transactions for all
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

drop policy if exists "Users manage own goal" on public.goals;
create policy "Users manage own goal"
on public.goals for all
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

-- Nie dodawaj service_role key do plików strony internetowej.
-- Klucz service_role omija RLS i musi pozostać wyłącznie po stronie serwera.

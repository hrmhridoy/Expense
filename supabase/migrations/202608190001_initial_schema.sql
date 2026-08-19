create extension if not exists pgcrypto;

create type public.transaction_type as enum ('income', 'expense');
create type public.sync_status as enum ('pending', 'synced', 'failed');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  currency text not null default 'BDT',
  timezone text not null default 'Asia/Dhaka',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (length(trim(name)) > 0),
  type public.transaction_type not null,
  icon text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, type, name)
);

create table public.payment_methods (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (length(trim(name)) > 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, name)
);

create table public.accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (length(trim(name)) > 0),
  account_type text,
  opening_balance numeric(14,2) not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, name)
);

create table public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  transaction_type public.transaction_type not null,
  amount numeric(14,2) not null check (amount > 0),
  category_id uuid references public.categories(id) on delete set null,
  payment_method_id uuid references public.payment_methods(id) on delete set null,
  account_id uuid references public.accounts(id) on delete set null,
  description text,
  notes text,
  transaction_date date not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  sync_status public.sync_status not null default 'pending',
  sync_error text,
  synced_at timestamptz,
  google_sheet_row_id text
);

create index transactions_user_id_idx on public.transactions(user_id);
create index transactions_date_idx on public.transactions(transaction_date desc);
create index transactions_user_date_idx on public.transactions(user_id, transaction_date desc);
create index transactions_type_idx on public.transactions(transaction_type);
create index transactions_category_idx on public.transactions(category_id);
create index transactions_sync_idx on public.transactions(sync_status) where deleted_at is null;
create index categories_user_id_idx on public.categories(user_id);
create index payment_methods_user_id_idx on public.payment_methods(user_id);
create index accounts_user_id_idx on public.accounts(user_id);

create or replace function public.set_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end;
$$;
create trigger profiles_updated_at before update on public.profiles for each row execute function public.set_updated_at();
create trigger categories_updated_at before update on public.categories for each row execute function public.set_updated_at();
create trigger payment_methods_updated_at before update on public.payment_methods for each row execute function public.set_updated_at();
create trigger accounts_updated_at before update on public.accounts for each row execute function public.set_updated_at();
create trigger transactions_updated_at before update on public.transactions for each row execute function public.set_updated_at();

create or replace function public.seed_user_defaults() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id) values (new.id) on conflict (id) do nothing;
  insert into public.categories (user_id, name, type, icon) values
    (new.id, 'Food', 'expense', 'utensils'), (new.id, 'Transport', 'expense', 'train-front'),
    (new.id, 'Shopping', 'expense', 'shopping-bag'), (new.id, 'Bills', 'expense', 'receipt'),
    (new.id, 'Rent', 'expense', 'house'), (new.id, 'Health', 'expense', 'heart-pulse'),
    (new.id, 'Education', 'expense', 'book-open'), (new.id, 'Entertainment', 'expense', 'clapperboard'),
    (new.id, 'Travel', 'expense', 'plane'), (new.id, 'Family', 'expense', 'users'),
    (new.id, 'Other', 'expense', 'circle-help'), (new.id, 'Salary', 'income', 'briefcase-business'),
    (new.id, 'Freelance', 'income', 'laptop'), (new.id, 'Business', 'income', 'store'),
    (new.id, 'Bonus', 'income', 'gift'), (new.id, 'Gift', 'income', 'hand-coins'),
    (new.id, 'Investment', 'income', 'chart-no-axes-combined'), (new.id, 'Other', 'income', 'circle-help')
  on conflict do nothing;
  insert into public.payment_methods (user_id, name) values
    (new.id, 'Cash'), (new.id, 'Bank'), (new.id, 'bKash'), (new.id, 'Nagad'), (new.id, 'Card')
  on conflict do nothing;
  insert into public.accounts (user_id, name, account_type) values
    (new.id, 'Cash wallet', 'cash'), (new.id, 'Main bank', 'bank')
  on conflict do nothing;
  return new;
end;
$$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.seed_user_defaults();

alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.payment_methods enable row level security;
alter table public.accounts enable row level security;
alter table public.transactions enable row level security;

create policy "Users manage own profile" on public.profiles for all using (auth.uid() = id) with check (auth.uid() = id);
create policy "Users manage own categories" on public.categories for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users manage own payment methods" on public.payment_methods for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users manage own accounts" on public.accounts for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users manage own transactions" on public.transactions for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create or replace function public.get_dashboard_stats(target_month date)
returns json language sql stable security invoker as $$
  select json_build_object(
    'income', coalesce(sum(amount) filter (where transaction_type = 'income'), 0),
    'expense', coalesce(sum(amount) filter (where transaction_type = 'expense'), 0),
    'balance', coalesce(sum(case when transaction_type = 'income' then amount else -amount end), 0),
    'transactionCount', count(*)
  )
  from public.transactions
  where user_id = auth.uid() and deleted_at is null
    and transaction_date >= date_trunc('month', target_month)::date
    and transaction_date < (date_trunc('month', target_month) + interval '1 month')::date;
$$;

create or replace function public.get_category_spending(target_month date)
returns table(category_id uuid, name text, amount numeric) language sql stable security invoker as $$
  select c.id, c.name, coalesce(sum(t.amount), 0)
  from public.categories c left join public.transactions t
    on t.category_id = c.id and t.user_id = auth.uid() and t.deleted_at is null
    and t.transaction_type = 'expense'
    and t.transaction_date >= date_trunc('month', target_month)::date
    and t.transaction_date < (date_trunc('month', target_month) + interval '1 month')::date
  where c.user_id = auth.uid() and c.type = 'expense'
  group by c.id, c.name order by amount desc;
$$;

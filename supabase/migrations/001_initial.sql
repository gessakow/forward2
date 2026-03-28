-- Forward v1 schema — run in Supabase SQL editor or via CLI

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  color_hex text not null,
  border_hex text not null,
  domain text not null check (domain in ('Work', 'Home')),
  created_at timestamptz not null default now(),
  unique (user_id, domain, name)
);

create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  text text not null,
  domain text not null check (domain in ('Work', 'Home')),
  project text not null,
  status text not null default 'none' check (status in ('bigwin', 'focus', 'queue', 'none')),
  done boolean not null default false,
  done_at timestamptz,
  created_at timestamptz not null default now(),
  sort_order integer not null default 0
);

create table if not exists public.daily_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  date date not null,
  big_win_task_id uuid references public.tasks (id) on delete set null,
  created_at timestamptz default now(),
  unique (user_id, date)
);

create table if not exists public.daily_reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  date date not null,
  reflection text,
  tasks_planned integer,
  tasks_completed integer,
  big_win_done boolean,
  created_at timestamptz default now()
);

create table if not exists public.user_memory (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade unique,
  memory_json jsonb,
  updated_at timestamptz
);

alter table public.categories enable row level security;
alter table public.tasks enable row level security;
alter table public.daily_plans enable row level security;
alter table public.daily_reviews enable row level security;
alter table public.user_memory enable row level security;

create policy "categories_own" on public.categories
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "tasks_own" on public.tasks
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "daily_plans_own" on public.daily_plans
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "daily_reviews_own" on public.daily_reviews
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "user_memory_own" on public.user_memory
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

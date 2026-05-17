create extension if not exists pgcrypto;

create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'Dean',
  created_at timestamptz not null default now()
);

create table if not exists calendar_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  starts_at timestamptz not null,
  ends_at timestamptz,
  recurrence text not null default 'none',
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists todos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  reminder_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists context_notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  encrypted_body text not null,
  search_summary text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  user_agent text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists notification_deliveries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  source_type text not null check (source_type in ('todo', 'calendar')),
  source_id uuid not null,
  notify_at timestamptz not null,
  delivered_at timestamptz not null default now(),
  unique (source_type, source_id, notify_at)
);

alter table profiles enable row level security;
alter table calendar_events enable row level security;
alter table todos enable row level security;
alter table context_notes enable row level security;
alter table push_subscriptions enable row level security;
alter table notification_deliveries enable row level security;

drop policy if exists "own profile" on profiles;
drop policy if exists "own events" on calendar_events;
drop policy if exists "own todos" on todos;
drop policy if exists "own notes" on context_notes;
drop policy if exists "own push subscriptions" on push_subscriptions;
drop policy if exists "own deliveries" on notification_deliveries;

create policy "own profile" on profiles for all using (auth.uid() = id) with check (auth.uid() = id);
create policy "own events" on calendar_events for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own todos" on todos for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own notes" on context_notes for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own push subscriptions" on push_subscriptions for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own deliveries" on notification_deliveries for select using (auth.uid() = user_id);

create index if not exists calendar_events_user_starts_idx on calendar_events (user_id, starts_at);
create index if not exists todos_user_reminder_idx on todos (user_id, reminder_at) where completed_at is null;
create index if not exists context_notes_user_summary_idx on context_notes (user_id, search_summary);

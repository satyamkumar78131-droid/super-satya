-- ============================================================
-- SUPER SATYA (PUBLIC) — Supabase setup
-- Run this ONCE in your Supabase project: Dashboard → SQL Editor
-- → paste → Run.
--
-- Pattern: same as the user's ireel app — tables are open with
-- the anon (publishable) key, because this is a PUBLIC business
-- app that anyone can open and use. Anyone with the link can
-- read/write these tables, so do NOT put private or sensitive
-- data (passwords, personal phone numbers you want hidden) here.
-- ============================================================

-- ---------- Customers (CRM) ----------
create table if not exists public.ss_customers (
  id text primary key,
  name text not null,
  phone text default '',
  channel text not null default 'whatsapp',
  source text default '',
  notes text default '',
  created_at timestamptz not null default now()
);

-- ---------- Orders & Sales ----------
create table if not exists public.ss_orders (
  id text primary key,
  customer_id text default '',
  customer_name text not null default '',
  product text not null,
  amount numeric not null default 0,
  status text not null default 'placed',
  channel text not null default 'whatsapp',
  payment text not null default 'pending',
  created_at timestamptz not null default now()
);

-- ---------- Unified Inbox (messages) ----------
create table if not exists public.ss_messages (
  id text primary key,
  channel text not null default 'whatsapp',
  sender text not null default '',
  text text not null default '',
  direction text not null default 'in',
  status text not null default 'unread',
  assigned_to text default '',
  created_at timestamptz not null default now()
);

-- ---------- Comments (moderation) ----------
create table if not exists public.ss_comments (
  id text primary key,
  platform text not null default 'instagram',
  post_ref text default '',
  author text not null default '',
  text text not null default '',
  status text not null default 'visible',
  created_at timestamptz not null default now()
);

-- ---------- Social posts / Reels / Stories ----------
create table if not exists public.ss_social_posts (
  id text primary key,
  platform text not null default 'instagram',
  kind text not null default 'post',
  caption text default '',
  hashtags text default '',
  location text default '',
  media_url text default '',
  status text not null default 'draft',
  scheduled_at timestamptz,
  likes integer not null default 0,
  comments_count integer not null default 0,
  shares integer not null default 0,
  reach integer not null default 0,
  created_at timestamptz not null default now()
);

-- ---------- Campaigns (ads + marketing) ----------
create table if not exists public.ss_campaigns (
  id text primary key,
  name text not null,
  kind text not null default 'ad',
  platform text not null default 'facebook',
  objective text default '',
  audience text default '',
  budget numeric not null default 0,
  spend numeric not null default 0,
  status text not null default 'draft',
  reach integer not null default 0,
  conversions integer not null default 0,
  start_date date,
  end_date date,
  created_at timestamptz not null default now()
);

-- ---------- Leads ----------
create table if not exists public.ss_leads (
  id text primary key,
  name text not null,
  contact text default '',
  source text default '',
  status text not null default 'new',
  assigned_to text default '',
  notes text default '',
  created_at timestamptz not null default now()
);

-- ---------- Employees ----------
create table if not exists public.ss_employees (
  id text primary key,
  name text not null,
  role text not null default 'support',
  phone text default '',
  shift text default '',
  created_at timestamptz not null default now()
);

-- ---------- Tasks ----------
create table if not exists public.ss_tasks (
  id text primary key,
  title text not null,
  assigned_to text default '',
  status text not null default 'todo',
  due_date date,
  created_at timestamptz not null default now()
);

-- ---------- Automations (Trigger → Condition → Action) ----------
create table if not exists public.ss_automations (
  id text primary key,
  name text not null,
  trigger_text text not null default '',
  condition_text text default '',
  action_text text not null default '',
  enabled boolean not null default true,
  created_at timestamptz not null default now()
);

-- ---------- Auto replies (welcome / instant / away / FAQ / keyword / saved) ----------
create table if not exists public.ss_auto_replies (
  id text primary key,
  kind text not null default 'instant',
  trigger_text text default '',
  reply_text text not null default '',
  enabled boolean not null default true,
  created_at timestamptz not null default now()
);

-- ---------- Notifications ----------
create table if not exists public.ss_notifications (
  id text primary key,
  title text not null,
  body text default '',
  kind text default 'info',
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

-- ---------- Connected accounts (record only — real Meta sync needs Meta) ----------
create table if not exists public.ss_accounts (
  id text primary key,
  platform text not null default 'facebook',
  name text not null default '',
  handle text default '',
  followers integer not null default 0,
  status text not null default 'recorded',
  created_at timestamptz not null default now()
);

-- ---------- Follow-up messages ----------
create table if not exists public.ss_followups (
  id text primary key,
  trigger_text text not null default '',
  message_text text not null default '',
  delay_minutes integer not null default 0,
  enabled boolean not null default true,
  created_at timestamptz not null default now()
);

-- ---------- Business settings (single row, id = 'main') ----------
create table if not exists public.ss_settings (
  id text primary key,
  business_name text default 'SUPER SATYA',
  phone text default '',
  email text default '',
  address text default '',
  working_hours text default '',
  away_active boolean not null default false,
  created_at timestamptz not null default now()
);

-- ---------- Activity log (dashboard "automation activity" feed) ----------
create table if not exists public.ss_activity (
  id text primary key,
  text text not null,
  created_at timestamptz not null default now()
);

-- ---------- Row Level Security: open policies (public shared app) ----------
alter table public.ss_customers enable row level security;
alter table public.ss_orders enable row level security;
alter table public.ss_messages enable row level security;
alter table public.ss_comments enable row level security;
alter table public.ss_social_posts enable row level security;
alter table public.ss_campaigns enable row level security;
alter table public.ss_leads enable row level security;
alter table public.ss_employees enable row level security;
alter table public.ss_tasks enable row level security;
alter table public.ss_automations enable row level security;
alter table public.ss_auto_replies enable row level security;
alter table public.ss_followups enable row level security;
alter table public.ss_notifications enable row level security;
alter table public.ss_accounts enable row level security;
alter table public.ss_settings enable row level security;
alter table public.ss_activity enable row level security;

drop policy if exists "ss public customers" on public.ss_customers;
create policy "ss public customers" on public.ss_customers
  for all using (true) with check (true);
drop policy if exists "ss public orders" on public.ss_orders;
create policy "ss public orders" on public.ss_orders
  for all using (true) with check (true);
drop policy if exists "ss public messages" on public.ss_messages;
create policy "ss public messages" on public.ss_messages
  for all using (true) with check (true);
drop policy if exists "ss public comments" on public.ss_comments;
create policy "ss public comments" on public.ss_comments
  for all using (true) with check (true);
drop policy if exists "ss public social_posts" on public.ss_social_posts;
create policy "ss public social_posts" on public.ss_social_posts
  for all using (true) with check (true);
drop policy if exists "ss public campaigns" on public.ss_campaigns;
create policy "ss public campaigns" on public.ss_campaigns
  for all using (true) with check (true);
drop policy if exists "ss public leads" on public.ss_leads;
create policy "ss public leads" on public.ss_leads
  for all using (true) with check (true);
drop policy if exists "ss public employees" on public.ss_employees;
create policy "ss public employees" on public.ss_employees
  for all using (true) with check (true);
drop policy if exists "ss public tasks" on public.ss_tasks;
create policy "ss public tasks" on public.ss_tasks
  for all using (true) with check (true);
drop policy if exists "ss public automations" on public.ss_automations;
create policy "ss public automations" on public.ss_automations
  for all using (true) with check (true);
drop policy if exists "ss public auto_replies" on public.ss_auto_replies;
create policy "ss public auto_replies" on public.ss_auto_replies
  for all using (true) with check (true);
drop policy if exists "ss public followups" on public.ss_followups;
create policy "ss public followups" on public.ss_followups
  for all using (true) with check (true);
drop policy if exists "ss public notifications" on public.ss_notifications;
create policy "ss public notifications" on public.ss_notifications
  for all using (true) with check (true);
drop policy if exists "ss public accounts" on public.ss_accounts;
create policy "ss public accounts" on public.ss_accounts
  for all using (true) with check (true);
drop policy if exists "ss public settings" on public.ss_settings;
create policy "ss public settings" on public.ss_settings
  for all using (true) with check (true);
drop policy if exists "ss public activity" on public.ss_activity;
create policy "ss public activity" on public.ss_activity
  for all using (true) with check (true);

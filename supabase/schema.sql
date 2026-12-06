-- =====================================================================
--  TEAM HUB — database setup
--  Run this whole file ONCE in Supabase: SQL Editor -> New query -> Run.
--  It is safe to run again (it skips things that already exist).
--
--  It creates every table the app needs (for all 4 stages), turns on
--  Row Level Security (RLS) on every table, and only lets the two people
--  listed in "team_members" read or write anything.
--
--  Your two email addresses are NOT stored in this file (the repo may be
--  public). You add them in a separate step: see supabase/add-team.sql.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. The allowlist: exactly who is allowed in.
-- ---------------------------------------------------------------------
create table if not exists public.team_members (
  email         text primary key check (email = lower(email)),
  display_name  text not null,
  timezone      text not null default 'UTC',
  created_at    timestamptz not null default now()
);

-- Helper: "is the logged-in user on the allowlist?"
-- SECURITY DEFINER lets it read team_members even though RLS is on.
create or replace function public.is_team_member()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.team_members
    where email = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

-- Helper: the logged-in user's email (lowercase).
create or replace function public.current_email()
returns text
language sql
stable
as $$
  select lower(coalesce(auth.jwt() ->> 'email', ''));
$$;

-- Keeps "updated_at" current on every edit.
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------
-- 2. Projects
-- ---------------------------------------------------------------------
create table if not exists public.projects (
  id           uuid primary key default gen_random_uuid(),
  name         text not null,
  status       text not null default 'active'
               check (status in ('idea', 'active', 'paused', 'done')),
  description  text not null default '',
  notes        text not null default '',
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 3. Tasks
-- ---------------------------------------------------------------------
create table if not exists public.tasks (
  id           uuid primary key default gen_random_uuid(),
  title        text not null,
  description  text not null default '',
  assignee     text references public.team_members(email) on update cascade on delete set null,
  project_id   uuid references public.projects(id) on delete set null,
  due_date     date,
  priority     text not null default 'medium' check (priority in ('low', 'medium', 'high')),
  status       text not null default 'todo'   check (status in ('todo', 'doing', 'done')),
  position     double precision not null default 0,  -- order inside a Kanban column
  created_by   text default public.current_email(),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index if not exists tasks_status_idx  on public.tasks (status, position);
create index if not exists tasks_project_idx on public.tasks (project_id);

-- ---------------------------------------------------------------------
-- 4. Restaurants (sales pipeline / CRM)
-- ---------------------------------------------------------------------
create table if not exists public.restaurants (
  id              uuid primary key default gen_random_uuid(),
  name            text not null,
  city            text not null default '',
  contact_person  text not null default '',
  phone           text not null default '',
  email           text not null default '',
  stage           text not null default 'lead'
                  check (stage in ('lead', 'visited', 'mockup_sent', 'paying', 'lost')),
  monthly_price   numeric(10, 2) not null default 79,
  start_date      date,
  next_step       text not null default '',
  next_step_date  date,
  notes           text not null default '',
  position        double precision not null default 0,
  created_by      text default public.current_email(),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create index if not exists restaurants_stage_idx on public.restaurants (stage, position);

-- ---------------------------------------------------------------------
-- 5. Weekly check-ins (one per person per week)
-- ---------------------------------------------------------------------
create table if not exists public.checkins (
  id            uuid primary key default gen_random_uuid(),
  member_email  text not null default public.current_email()
                references public.team_members(email) on update cascade on delete cascade,
  week_start    date not null,          -- the Monday of that week
  did           text not null default '',
  next          text not null default '',
  blockers      text not null default '',
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  unique (member_email, week_start)
);

-- ---------------------------------------------------------------------
-- 6. Goals (the progress bar on the dashboard)
-- ---------------------------------------------------------------------
create table if not exists public.goals (
  id            uuid primary key default gen_random_uuid(),
  title         text not null,
  target_count  integer not null default 3 check (target_count > 0),
  deadline      date,
  is_active     boolean not null default true,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

-- updated_at triggers
do $$
declare t text;
begin
  foreach t in array array['projects', 'tasks', 'restaurants', 'checkins', 'goals'] loop
    execute format('drop trigger if exists touch_%1$s on public.%1$s', t);
    execute format(
      'create trigger touch_%1$s before update on public.%1$s
       for each row execute function public.touch_updated_at()', t);
  end loop;
end $$;

-- =====================================================================
--  ROW LEVEL SECURITY
--  With RLS on, a table returns NOTHING unless a policy allows it.
-- =====================================================================
alter table public.team_members enable row level security;
alter table public.projects     enable row level security;
alter table public.tasks        enable row level security;
alter table public.restaurants  enable row level security;
alter table public.checkins     enable row level security;
alter table public.goals        enable row level security;

-- Logged-out visitors ("anon") get no table access at all.
revoke all on public.team_members, public.projects, public.tasks,
              public.restaurants, public.checkins, public.goals from anon;

-- Logged-in users need table permissions; RLS (below) then decides which
-- rows they get. Newer Supabase projects don't always grant these by default.
grant usage on schema public to authenticated;
grant select on public.team_members to authenticated;
grant select, insert, update, delete on public.projects, public.tasks,
  public.restaurants, public.checkins, public.goals to authenticated;
grant execute on function public.is_team_member(), public.current_email() to authenticated;

-- team_members: team can READ the list (to show names). Nobody can change
-- it from the app; you edit it only in the Supabase SQL editor.
drop policy if exists "team can read members" on public.team_members;
create policy "team can read members" on public.team_members
  for select to authenticated using (public.is_team_member());

-- Shared tables: the two team members can do everything.
do $$
declare t text;
begin
  foreach t in array array['projects', 'tasks', 'restaurants', 'goals'] loop
    execute format('drop policy if exists "team full access" on public.%I', t);
    execute format(
      'create policy "team full access" on public.%I
       for all to authenticated
       using (public.is_team_member())
       with check (public.is_team_member())', t);
  end loop;
end $$;

-- Check-ins: both can READ all; each person can only WRITE their own.
drop policy if exists "team can read checkins" on public.checkins;
create policy "team can read checkins" on public.checkins
  for select to authenticated using (public.is_team_member());

drop policy if exists "write own checkin" on public.checkins;
create policy "write own checkin" on public.checkins
  for insert to authenticated
  with check (public.is_team_member() and member_email = public.current_email());

drop policy if exists "update own checkin" on public.checkins;
create policy "update own checkin" on public.checkins
  for update to authenticated
  using (public.is_team_member() and member_email = public.current_email())
  with check (public.is_team_member() and member_email = public.current_email());

drop policy if exists "delete own checkin" on public.checkins;
create policy "delete own checkin" on public.checkins
  for delete to authenticated
  using (public.is_team_member() and member_email = public.current_email());

-- =====================================================================
--  REALTIME: push changes to the other person instantly.
--  (Realtime also respects RLS, so outsiders receive nothing.)
-- =====================================================================
do $$
declare t text;
begin
  foreach t in array array['projects', 'tasks', 'restaurants', 'checkins', 'goals', 'team_members'] loop
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t
    ) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;

-- =====================================================================
--  STARTER DATA (only inserted if the tables are empty)
-- =====================================================================
insert into public.projects (name, status, description)
select * from (values
  ('Restaurant Agency', 'active', 'Monthly digital package for restaurants in Germany: website, Google Business profile, online reservations, NFC review cards.'),
  ('Treft test',        'active', 'Testing Treft.'),
  ('NFC review cards',  'active', 'Google review NFC cards for restaurant tables.')
) as v(name, status, description)
where not exists (select 1 from public.projects);

insert into public.goals (title, target_count, deadline)
select '3 paying restaurants by 31 Jan 2027', 3, date '2027-01-31'
where not exists (select 1 from public.goals);


-- =====================================================================
--  FEATURES (same as supabase/upgrade-1-features.sql)
-- =====================================================================
-- ---------------------------------------------------------------------
-- 1. Activity log ("Campfire log"): who did what, when.
--    Filled automatically by triggers, plus manual entries like
--    "Called the owner" on a restaurant.
-- ---------------------------------------------------------------------
create table if not exists public.activity (
  id             uuid primary key default gen_random_uuid(),
  actor          text default public.current_email(),
  kind           text not null,   -- task_created, task_done, restaurant_created, stage_changed, checkin, call, visit, email, note
  title          text not null,
  detail         text not null default '',
  restaurant_id  uuid references public.restaurants(id) on delete cascade,
  task_id        uuid references public.tasks(id) on delete set null,
  created_at     timestamptz not null default now()
);
create index if not exists activity_created_idx on public.activity (created_at desc);
create index if not exists activity_restaurant_idx on public.activity (restaurant_id);

alter table public.activity enable row level security;
revoke all on public.activity from anon;
grant select, insert, delete on public.activity to authenticated;

drop policy if exists "team can read activity" on public.activity;
create policy "team can read activity" on public.activity
  for select to authenticated using (public.is_team_member());

drop policy if exists "team can log activity" on public.activity;
create policy "team can log activity" on public.activity
  for insert to authenticated
  with check (public.is_team_member() and actor = public.current_email());

drop policy if exists "delete own activity" on public.activity;
create policy "delete own activity" on public.activity
  for delete to authenticated
  using (public.is_team_member() and actor = public.current_email());

-- Automatic entries -----------------------------------------------------
create or replace function public.log_task_activity()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    insert into activity (actor, kind, title, task_id)
    values (current_email(), 'task_created', new.title, new.id);
  elsif new.status = 'done' and old.status is distinct from 'done' then
    insert into activity (actor, kind, title, task_id)
    values (current_email(), 'task_done', new.title, new.id);
  end if;
  return new;
end $$;

drop trigger if exists log_task_activity on public.tasks;
create trigger log_task_activity after insert or update of status on public.tasks
  for each row execute function public.log_task_activity();

create or replace function public.log_restaurant_activity()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    insert into activity (actor, kind, title, detail, restaurant_id)
    values (current_email(), 'restaurant_created', new.name, new.stage, new.id);
  elsif new.stage is distinct from old.stage then
    insert into activity (actor, kind, title, detail, restaurant_id)
    values (current_email(), 'stage_changed', new.name, old.stage || '>' || new.stage, new.id);
  end if;
  return new;
end $$;

drop trigger if exists log_restaurant_activity on public.restaurants;
create trigger log_restaurant_activity after insert or update of stage on public.restaurants
  for each row execute function public.log_restaurant_activity();

create or replace function public.log_checkin_activity()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into activity (actor, kind, title)
  values (current_email(), 'checkin', 'Weekly check-in');
  return new;
end $$;

drop trigger if exists log_checkin_activity on public.checkins;
create trigger log_checkin_activity after insert on public.checkins
  for each row execute function public.log_checkin_activity();

-- ---------------------------------------------------------------------
-- 2. Pitch kit: reusable message templates.
--    Placeholders: {{restaurant}} {{contact}} {{city}} {{price}} {{me}}
-- ---------------------------------------------------------------------
create table if not exists public.templates (
  id          uuid primary key default gen_random_uuid(),
  title       text not null,
  channel     text not null default 'email' check (channel in ('email', 'whatsapp', 'call', 'other')),
  language    text not null default 'de',
  body        text not null default '',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

alter table public.templates enable row level security;
revoke all on public.templates from anon;
grant select, insert, update, delete on public.templates to authenticated;

drop policy if exists "team full access" on public.templates;
create policy "team full access" on public.templates
  for all to authenticated
  using (public.is_team_member())
  with check (public.is_team_member());

drop trigger if exists touch_templates on public.templates;
create trigger touch_templates before update on public.templates
  for each row execute function public.touch_updated_at();

-- Starter templates (only if the table is empty)
insert into public.templates (title, channel, language, body)
select * from (values
  ('Erstkontakt nach Besuch', 'email', 'de',
'Hallo {{contact}},

vielen Dank für das nette Gespräch heute im {{restaurant}}!

Wie besprochen kümmern wir uns um Ihren kompletten digitalen Auftritt:
• moderne Website (auch fürs Handy)
• Google-Unternehmensprofil, gepflegt und aktuell
• Online-Reservierungen
• NFC-Karten für mehr Google-Bewertungen

Alles zusammen für {{price}} im Monat, monatlich kündbar.

Ich schicke Ihnen in den nächsten Tagen einen kostenlosen Entwurf Ihrer neuen Website.

Viele Grüße
{{me}}'),
  ('Mockup ist fertig', 'email', 'de',
'Hallo {{contact}},

der Entwurf für die neue Website vom {{restaurant}} ist fertig! Hier können Sie ihn ansehen: [LINK]

Wenn er Ihnen gefällt, sind wir innerhalb einer Woche online – für {{price}} im Monat inklusive Google-Profil, Reservierungen und NFC-Bewertungskarten.

Passt Ihnen ein kurzer Anruf diese Woche?

Viele Grüße
{{me}}'),
  ('Kurz nachfragen (WhatsApp)', 'whatsapp', 'de',
'Hallo {{contact}}, hier ist {{me}} 👋 Haben Sie sich den Entwurf fürs {{restaurant}} schon anschauen können? Ich passe gern noch etwas an. Viele Grüße!'),
  ('Elevator pitch at the door', 'call', 'en',
'Hi, is the owner around? I''m {{me}}. We help restaurants in {{city}} get more guests online: a modern website, an up-to-date Google profile, online reservations and NFC cards that collect Google reviews right at the table. All done for you for {{price}} a month, cancel any time. Can I show you a free mockup for {{restaurant}} next week?')
) as v(title, channel, language, body)
where not exists (select 1 from public.templates);

-- ---------------------------------------------------------------------
-- 3. Live updates for the new tables
-- ---------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array['activity', 'templates'] loop
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t
    ) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;
-- ---------------------------------------------------------------------
-- 4. Private live channel for "who's online" + waves.
--    Only team members can join it (outsiders get nothing).
-- ---------------------------------------------------------------------
drop policy if exists "team can listen on bat-cave" on realtime.messages;
create policy "team can listen on bat-cave" on realtime.messages
  for select to authenticated
  using (realtime.topic() = 'bat-cave' and public.is_team_member());

drop policy if exists "team can talk on bat-cave" on realtime.messages;
create policy "team can talk on bat-cave" on realtime.messages
  for insert to authenticated
  with check (realtime.topic() = 'bat-cave' and public.is_team_member());


-- =====================================================================
--  WEBSITE STUDIO (same as supabase/upgrade-2-website-studio.sql)
-- =====================================================================
-- One row per website you build for a restaurant.
create table if not exists public.site_projects (
  id             uuid primary key default gen_random_uuid(),
  restaurant_id  uuid references public.restaurants(id) on delete set null,
  name           text not null,                       -- e.g. "Café Sonne website"
  style          text not null default 'modern',      -- style preset id
  brief          jsonb not null default '{}'::jsonb,  -- everything filled in the builder
  prompt         text not null default '',            -- the generated prompt
  status         text not null default 'brief'
                 check (status in ('brief', 'building', 'review', 'live', 'paused')),
  preview_url    text not null default '',            -- draft link to show the customer
  live_url       text not null default '',            -- the finished site
  in_portfolio   boolean not null default false,      -- show on the public portfolio later
  notes          text not null default '',
  created_by     text default public.current_email(),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create index if not exists site_projects_restaurant_idx on public.site_projects (restaurant_id);

alter table public.site_projects enable row level security;
revoke all on public.site_projects from anon;
grant select, insert, update, delete on public.site_projects to authenticated;

drop policy if exists "team full access" on public.site_projects;
create policy "team full access" on public.site_projects
  for all to authenticated
  using (public.is_team_member())
  with check (public.is_team_member());

drop trigger if exists touch_site_projects on public.site_projects;
create trigger touch_site_projects before update on public.site_projects
  for each row execute function public.touch_updated_at();

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'site_projects'
  ) then
    alter publication supabase_realtime add table public.site_projects;
  end if;
end $$;


-- =====================================================================
--  CLIENT ONBOARDING (same as supabase/upgrade-3-client-onboarding.sql)
-- =====================================================================
-- Tasks can belong to a client (restaurant), e.g. "Café Sonne: set up Google profile".
alter table public.tasks
  add column if not exists restaurant_id uuid references public.restaurants(id) on delete set null;
create index if not exists tasks_restaurant_idx on public.tasks (restaurant_id);

-- The answers from the onboarding questions ("what does the client want?").
alter table public.restaurants
  add column if not exists intake jsonb;


-- =====================================================================
--  CLIENT PRESENTATION (same as supabase/upgrade-4-pitch.sql)
-- =====================================================================
-- Small shared settings, e.g. id = 'pitch' holds your packages and prices.
create table if not exists public.app_settings (
  id          text primary key,
  value       jsonb not null default '{}'::jsonb,
  updated_at  timestamptz not null default now()
);

alter table public.app_settings enable row level security;
revoke all on public.app_settings from anon;
grant select, insert, update, delete on public.app_settings to authenticated;

drop policy if exists "team full access" on public.app_settings;
create policy "team full access" on public.app_settings
  for all to authenticated
  using (public.is_team_member())
  with check (public.is_team_member());

drop trigger if exists touch_app_settings on public.app_settings;
create trigger touch_app_settings before update on public.app_settings
  for each row execute function public.touch_updated_at();

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'app_settings'
  ) then
    alter publication supabase_realtime add table public.app_settings;
  end if;
end $$;

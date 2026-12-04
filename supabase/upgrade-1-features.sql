-- =====================================================================
--  THE BAT CAVE — upgrade 1: Campfire log + Pitch kit
--  Run this whole file ONCE in Supabase: SQL Editor -> New query -> Run.
--  Safe to run again. (New installs: schema.sql already includes it.)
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

-- =====================================================================
--  THE BAT CAVE — upgrade 2: Website Studio
--  Run this whole file ONCE in Supabase: SQL Editor -> New query -> Run.
--  Safe to run again. (New installs: schema.sql already includes it.)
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

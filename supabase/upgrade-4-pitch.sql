-- =====================================================================
--  THE BAT CAVE — upgrade 4: Client presentation settings
--  Run this whole file ONCE in Supabase: SQL Editor -> New query -> Run.
--  Safe to run again. (New installs: schema.sql already includes it.)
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

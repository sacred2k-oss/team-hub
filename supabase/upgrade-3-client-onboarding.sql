-- =====================================================================
--  THE BAT CAVE — upgrade 3: Client onboarding
--  Run this whole file ONCE in Supabase: SQL Editor -> New query -> Run.
--  Safe to run again. (New installs: schema.sql already includes it.)
-- =====================================================================

-- Tasks can belong to a client (restaurant), e.g. "Café Sonne: set up Google profile".
alter table public.tasks
  add column if not exists restaurant_id uuid references public.restaurants(id) on delete set null;
create index if not exists tasks_restaurant_idx on public.tasks (restaurant_id);

-- The answers from the onboarding questions ("what does the client want?").
alter table public.restaurants
  add column if not exists intake jsonb;

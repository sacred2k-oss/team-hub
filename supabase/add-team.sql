-- =====================================================================
--  ADD THE TWO TEAM MEMBERS (the allowlist)
--
--  1. Copy this into Supabase: SQL Editor -> New query.
--  2. Replace the names and emails below with your real ones.
--     Use lowercase emails.
--  3. Click Run.
--
--  Do NOT commit your real emails back into this file if the repo is
--  public. Edit them only inside the Supabase SQL editor.
-- =====================================================================
insert into public.team_members (email, display_name, timezone) values
  ('your.email@example.com',    'Your Name',    'Asia/Jakarta'),
  ('partner.email@example.com', 'Partner Name', 'Europe/Berlin')
on conflict (email) do update
  set display_name = excluded.display_name,
      timezone     = excluded.timezone;

-- Check it worked: you should see exactly 2 rows.
select * from public.team_members;

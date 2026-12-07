# The Bat Cave

Private workspace for the two co-founders: tasks, projects, restaurant pipeline, revenue and weekly check-ins.

- **Website:** React app, hosted for free on GitHub Pages.
- **Data + login:** Supabase (free tier). Only the two emails on the team list can log in or see data.
- **Live updates:** when one of you changes something, the other sees it right away.

Everything below is free. Follow the steps in order; it takes about 20 minutes.

---

## Step 1 — Create the Supabase project

1. Go to <https://supabase.com>, sign up (free), click **New project**.
2. Name it e.g. `team-hub`. Pick a strong database password and save it in your password manager.
3. **Region:** choose **Frankfurt (eu-central-1)** — closest to your German customers and good for GDPR.
4. Wait ~2 minutes until the project is ready.

## Step 2 — Create the database tables

1. In Supabase, open **SQL Editor** (left menu) → **New query**.
2. Open the file [`supabase/schema.sql`](supabase/schema.sql) from this repo, copy **all** of it, paste it in, click **Run**.
   You should see "Success. No rows returned".
3. New query again. Copy [`supabase/add-team.sql`](supabase/add-team.sql), **replace the two example names and emails with your real ones** (lowercase emails), click **Run**.
   You should see a table with your 2 rows.

> Your emails are typed only into Supabase, never into this repo. That matters if the repo is public.

## Step 2b — Turn on the extra features (one time)

New SQL editor query → paste all of [`supabase/upgrade-1-features.sql`](supabase/upgrade-1-features.sql) → **Run**.
This adds the Campfire log, contact log, Pitch kit templates and the private "who's online" channel.
(If you're setting up from scratch, `schema.sql` already includes it. Running it twice is harmless.)

## Step 2c — Website Studio (one time)

New SQL editor query → paste all of [`supabase/upgrade-2-website-studio.sql`](supabase/upgrade-2-website-studio.sql) → **Run**.
This lets you save website projects. (The prompt builder and style gallery work even without it.)

## Step 2d — Client onboarding (one time)

New SQL editor query → paste all of [`supabase/upgrade-3-client-onboarding.sql`](supabase/upgrade-3-client-onboarding.sql) → **Run**.
This links tasks to a client and stores the client's answers.

## Step 2e — Client presentation (one time)

New SQL editor query → paste all of [`supabase/upgrade-4-pitch.sql`](supabase/upgrade-4-pitch.sql) → **Run**.
This lets you save your own packages and prices for the client presentation (it works with default prices without it).

## Step 3 — Lock down login

You log in with **email + password**. No login emails are sent, so there are no email limits.

1. **Authentication → Sign In / Providers → Email**: make sure Email is **enabled**.
2. On the same page (or under **Authentication → Settings**), turn **OFF** "Allow new users to sign up". Save.
   Now nobody can create an account by themselves.
3. **Authentication → Users → Add user → Create new user**: type **your** email and a **password**, tick **"Auto confirm user"**. Repeat for your partner.
   Tell your partner their password (in person or on a call), and ask them to change it after the first login (**Change password** in the app's menu).

**Already created the users without a password?** Set one in the **SQL Editor** (replace the email and password), then change it in the app after logging in:

```sql
update auth.users
set encrypted_password = extensions.crypt('a-temporary-password', extensions.gen_salt('bf'))
where email = 'you@example.com';
```

**Forgot a password?** The other person runs the same query for your email.

## Step 4 — Copy your Supabase keys

In Supabase go to **Project Settings → API** (sometimes called **API Keys**) and copy:

- **Project URL** — looks like `https://abcdefgh.supabase.co`
- **anon / public key** (also called **publishable key**) — a long string

> Is it OK that this key ends up in the website? **Yes.** It's designed to be public. It can't read anything by itself: the database checks every request with Row Level Security and only answers for the two of you. **Never** use the `service_role` / secret key anywhere in this project.

## Step 5 — Put the code on GitHub

1. On <https://github.com> click **New repository**. Name it e.g. `team-hub`. Public or private both work (GitHub Pages on a private repo needs a paid plan, so **public** is the free option — that's fine, the data is protected by Supabase, not by hiding the code).
2. In a terminal, inside this project folder:

   ```bash
   git init -b main
   git add .
   git commit -m "Stage 1: setup, login, database"
   git remote add origin https://github.com/YOUR-GITHUB-USERNAME/team-hub.git
   git push -u origin main
   ```

## Step 6 — Add the secrets to GitHub

In your GitHub repo: **Settings → Secrets and variables → Actions → New repository secret**. Add two:

| Name | Value |
|---|---|
| `VITE_SUPABASE_URL` | the Project URL from step 4 |
| `VITE_SUPABASE_ANON_KEY` | the anon / publishable key from step 4 |

## Step 7 — Turn on GitHub Pages

1. In your repo: **Settings → Pages**.
2. Under **Build and deployment → Source**, choose **GitHub Actions**.
3. Go to the **Actions** tab. If the first run failed (because the secrets or Pages weren't set yet), open it and click **Re-run all jobs**.
4. When it's green, your site is at `https://YOUR-GITHUB-USERNAME.github.io/team-hub/`.

From now on, **every push to `main` deploys automatically** in about a minute.

## Step 8 — Tell Supabase your website address

Supabase only sends people back to addresses you approve.

**Authentication → URL Configuration**:

- **Site URL:** `https://YOUR-GITHUB-USERNAME.github.io/team-hub/`
- **Redirect URLs → Add URL:** the same address, plus `http://localhost:5173/` (for testing on your computer).

## Step 9 — Test it

1. Open your site, type your email and password, click **Log in**. You should land on the dashboard.
2. The dashboard should show both your names under the clocks and the goal "3 paying restaurants by 31 Jan 2027". The **Projects** page should show the 3 starter projects.
3. Try a wrong password: it should say "Wrong email or password".

---

## Put it on your phone's home screen

It then opens full-screen like a normal app.

- **iPhone (Safari):** open the site → Share button → **Add to Home Screen**.
- **Android (Chrome):** open the site → ⋮ menu → **Add to Home screen** (or **Install app**).

## How to use it

Top bar: **◷ Focus** starts a 25-minute focus timer (hover for 50 min / break; key **F**). The time shows in the browser tab too.

| Page | What it's for |
|---|---|
| **Base** | The command center. Ticker with MRR (+/- vs last month), ARR, paying, forecast, pipeline, win rate, overdue and streak. **Today** panel: tasks due + restaurant follow-ups (tick tasks done, CALL, +2D snooze; switch Mine/Both and Today/7 days). MRR chart, pipeline by stage, **Needs attention** (leads without a next step, quiet for 2+ weeks, paying but not onboarded, tasks without an owner), **This week** scoreboard and **Copy weekly report** (a ready text to paste in WhatsApp). Plus clocks, goal and live activity. |
| **Tasks** | Kanban board. Drag cards between To do / Doing / Done (on a phone: press and hold, then drag). Tap a card to edit. Filter by person or project. |
| **Notes** | Shared notes that save by themselves and update live on both screens. Templates (call notes, weekly sync, idea), pin, search, to-dos with `- [ ]` (⌘↵ ticks a line). Needs upgrade-4 (Step 2e). |
| **Projects** | One card per project. The progress bar = done tasks ÷ all tasks in that project. |
| **Pipeline** | Every restaurant you talk to. Board view (drag between stages) or Table view (sort, quick stage change). Tap a restaurant for Call / Email / Map buttons. MRR = sum of the monthly price of all "Paying" restaurants. |
| **Offers** | Make a price offer in 1 minute: pick a restaurant, package, extras, discount, “first month free”, VAT on/off. You see a real offer document (Angebot, German or English). **Print / PDF**, **Copy as text**, **WhatsApp**, **Email**. **Mark as sent** sets their monthly price, moves them to “Mockup sent” and adds a follow-up in 3 days. Also inside a restaurant: **Offer**. Packages and prices come from Client pitch. |
| **Agenda** | The next 14 days: tasks and restaurant follow-ups per day, plus anything late. Tick tasks off, push follow-ups +1 day / +1 week, or mark them done. |
| **Activity** | Live feed of everything you both do (new tasks, finished tasks, restaurants moving stages, calls, visits, check-ins). You can also post messages to each other there. |
| **Revenue** | MRR, ARR, forecast (pipeline weighted by stage), MRR-over-time chart, sales funnel, milestones and how fast you need to sign to hit the goal. |
| **Pitch kit** | Your outreach messages (German + English). `{{restaurant}}`, `{{contact}}`, `{{city}}`, `{{price}}`, `{{me}}` fill in automatically. Inside a restaurant: **Pitch** → pick a template → Copy / Email / WhatsApp. |
| **Website studio** | **Prompt builder:** fill in the blanks (restaurant, style, fonts, colors, sections, booking, language) → **Copy prompt** and paste it into Claude / Lovable / v0 to build the site. **Style gallery:** 7 example restaurant websites (fine dining, trattoria, modern, street food, Asian, café, German Gasthaus). Pick a restaurant to show it with their own name, then **Present** full-screen on your phone/tablet (arrows flip through styles). **Projects:** every site you build, with status, preview/live links and a “show in portfolio” switch. |
| **Clients** | Every paying restaurant. When a restaurant moves to **Paying**, a card pops up: **Start onboarding** asks what the client wants (website? Google profile? reservations? NFC cards? social? menu? ordering? + details like domain, logo, photos, booking tool, go-live date) and then builds a **to-do list made for that client**, with due dates spread until go-live. You can untick or edit tasks before creating them. Progress shows on the client card and inside the restaurant. |
| **Client pitch** | A full-screen presentation for Zoom / Google Meet calls. Press **▶ PRESENT** in the top bar (or the **P** key), or **▶ Present** inside a restaurant / client to show it with their name. Slides: why online matters → what we do for them → preview of *their* website → styles → our work (projects marked ⭐) → how it works → packages & prices → next steps & contact. German or English (**L** switches). ← → to move, **F** full screen, **Esc** to leave. Edit agency name, contact, packages, prices, extras and promises on the Client pitch page. |
| **Check-in** | Once a week each of you writes: what I did, what's next, what's blocking me. Both shown side by side. Use the arrows to look at earlier weeks. |

**Extras**

- **⌘K / Ctrl+K** (or the search button): search every restaurant, task, project and template, and run actions. Shortcuts: `N` new task, `R` new restaurant, `/` search, `?` list of shortcuts.
- **Who's online:** the menu shows when your partner has the app open and on which page. Tap 👋 to wave: they get a notification and a chime.
- **Contact log:** inside each restaurant, log calls / visits / emails / notes in one tap.
- **Celebrations:** when a restaurant becomes Paying (by either of you), confetti for both. Reaching the goal: bigger confetti.
- **Streaks:** weeks in a row you both wrote the check-in.
- **Campfire sound:** turn on a soft crackling fire in the menu (🔇 icon, or "More" on phones). Generated in the browser, nothing is downloaded.

**Look:** black terminal style with amber accents. The menu items are numbered: press **1–9** or **0** to jump to them, **⌘K** for the command bar.

**Menu:** *Team* (Base, Agenda, All tasks, Activity, Check-in) · *🍽️ Restaurant agency* (Clients, Pipeline, Website studio, Pitch kit, Revenue) · *Other projects* (each project gets its own link automatically).

Everything updates live: when one of you changes something, the other sees it within a second or two.

## Running it on your own computer (optional)

You need [Node.js](https://nodejs.org) 20 or newer.

```bash
cp .env.example .env
```

Put your Project URL and anon key into `.env` (this file is ignored by git, so it's never uploaded). Then:

```bash
npm install
```

```bash
npm run dev
```

Open <http://localhost:5173>.

## Good to know (free tier)

- **Supabase pauses free projects after 7 days with no activity.** If you both go on holiday, open the Supabase dashboard and click **Restore**. Nothing is lost.
- Change the business name in [`src/config.ts`](src/config.ts). The "both awake" window on the dashboard assumes you're each awake 08:00–23:00 in your own time; change `AWAKE_FROM` / `AWAKE_TO` in the same file.

## How the security works (short version)

- Every table has **Row Level Security** on. With RLS, the database returns nothing unless a rule allows it.
- The only rule: "the logged-in email is in the `team_members` table". Only you can edit that table, from the Supabase SQL editor.
- Signups are switched off, so strangers can't even get an account. Even with an account, nobody sees data unless their email is on the team list.
- Weekly check-ins: you can both read each other's, but each person can only write their own.

## Files

```
supabase/schema.sql      all tables + security rules (run once)
supabase/add-team.sql    adds your 2 emails to the allowlist
src/                     the website code
.github/workflows/       automatic deploy to GitHub Pages
```

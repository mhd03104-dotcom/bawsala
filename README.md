# Bawsala

La boussole de votre agence de voyage · بوصلة وكالتك السياحية · The compass for your travel agency.

Back-office software for travel agencies, Umrah first. Next.js + Supabase, built as a **modular monolith**.

## What works now (Phase 1 · Foundation)

- Sign up, log in, log out; email confirmation link
- Create your agency (name, country, currency, licence number); the creator becomes its owner
- French, Arabic and English, switchable from the top bar; Arabic flips the whole layout right-to-left
- App frame: top bar, sidebar (slides in from the menu icon on phones), light and dark theme
- Dashboard: what to fix before departure, % ready, balances, next visa request, departures, Saudi season dates, latest payments
- Groups: list, create (with Makkah/Madinah hotels and guide for Umrah/Hajj), group page with its visa window
- Database with row-level security: an agency only ever sees its own data; payments can't be edited or deleted

Pilgrims, payments, rooming, contracts, sub-agents and returns screens are Phase 2.

## Folder layout

```
src/
  app/                 pages; may combine several modules
  modules/<module>/    index.ts = the only thing other code may import
    domain/            rules (no database)
    db/                queries on the tables this module owns
    actions/           server actions
    ui/                module-specific components
  shared/              ui, i18n, supabase client, events, utils (no business rules)
  messages/            fr.json, ar.json, en.json
supabase/migrations/   database schema
```

Modules: accounts, customers, trips, bookings, finance, subagents, documents, messages (core) and umrah (specialised).
Each table belongs to one module (listed at the top of the migration). Side effects go through events in `src/shared/events`.

## Run it on your computer

1. Install Node.js 20 or newer.
2. Create a free project at supabase.com.
3. In Supabase, open **SQL Editor**, run every file of `supabase/migrations`, one at a time, in number order (paste the whole file, click **Run**).
4. In Supabase, **Authentication → URL Configuration**: set Site URL to `http://localhost:3000` (later `https://bawsala.live`) and add `http://localhost:3000/auth/callback` to Redirect URLs.
5. Copy `.env.example` to `.env.local` and paste your Project URL and anon/publishable key (Project Settings → API).
6. Run:

```
npm install
npm run dev
```

Open http://localhost:3000, create an account, then your agency.

## Put it online

Push to GitHub, import the repository in Vercel, add the same three environment variables (with `NEXT_PUBLIC_SITE_URL=https://bawsala.live`), deploy, then point bawsala.live to Vercel.

# Pocket Ledger

Pocket Ledger is a mobile-first personal income and expense tracker. Supabase PostgreSQL is the source of truth; Google Sheets is an asynchronous reporting and backup destination.

## Architecture

```mermaid
flowchart TD
  A[React PWA] -->|RLS-protected API| B[Supabase PostgreSQL]
  B --> C[Pending sync queue]
  C --> D[Supabase Edge Function]
  D --> E[Google Apps Script]
  E --> F[Transactions Google Sheet]
```

The browser never calls Google Sheets and never contains a service role key, Google credential, or sync secret. When Supabase variables are absent, the app runs in an explicit demo workspace for UI review; it does not claim that demo records are cloud-persisted.

## Stack

React 19, TypeScript, Vite, Supabase JS, PostgreSQL, Auth, RLS, Edge Functions, Recharts, Lucide React, Vite PWA, and Vitest.

## Local development

Install Node.js 20 or newer, copy `.env.example` to `.env.local`, set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`, then run:

```sh
npm install
npm run dev
```

The current development machine did not have Node.js/npm available, so install/build validation must be run after the toolchain is installed.

## Supabase setup

Create a Supabase project, link it with the CLI, and apply the migration:

```sh
supabase db push
```

Migration: `supabase/migrations/202608190001_initial_schema.sql`

The migration creates `profiles`, `categories`, `payment_methods`, `accounts`, and `transactions`; adds constraints and indexes; seeds user-specific defaults after signup; enables RLS; and creates `get_dashboard_stats` and `get_category_spending` RPCs. Enable email/password authentication in Supabase Auth.

## Environment variables

Frontend variables safe to expose through Vite:

```env
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
```

Edge Function secrets, never commit these:

```sh
supabase secrets set SUPABASE_SERVICE_ROLE_KEY=...
supabase secrets set GOOGLE_SYNC_URL=https://script.google.com/macros/s/.../exec
supabase secrets set GOOGLE_SYNC_SECRET=...
```

## Google Sheets setup

Create a spreadsheet and deploy `google-apps-script/Code.gs` as a web app. Set Apps Script Properties `SPREADSHEET_ID` and `SYNC_SECRET`. Deploy it to execute as the owner. The script creates a `Transactions` sheet with the required reporting columns and uses the Supabase transaction UUID as its idempotency key. Existing IDs are updated, new IDs are inserted, and soft-deleted rows retain `deleted_at`.

## Edge Function

Function: `sync-google-sheet`

```sh
supabase functions deploy sync-google-sheet
```

It fetches up to 50 pending or failed transactions using the server-only service role, calls Apps Script, and marks successful rows `synced`. A scheduled job should invoke it periodically; retries can safely resend the same UUIDs.

## Data safety and performance

Money is stored as positive `numeric(14,2)` values. Transactions are soft deleted. RLS uses `auth.uid()` on every user-owned table. Dashboard totals are calculated by PostgreSQL RPC. Transaction queries use limits, indexed dates, server-side filtering, and search fields. Sync status is `pending`, `synced`, or `failed`.

## Testing and deployment

```sh
npm test
npm run build
```

Build with `npm run build` and deploy `dist/` to Vercel, Netlify, or Cloudflare Pages. Configure the two `VITE_` variables in hosting. Deploy the Supabase migration and Edge Function separately. Serve over HTTPS for PWA installation.

## Known limitations

The shell uses demo data until Supabase credentials and an authenticated session are configured. IndexedDB offline replay, auth screens, management drawers for categories/payment methods/accounts, and scheduled sync invocation are the next production hardening steps.

# Jagruti Foods — Private Order Management

A private, mobile-friendly order management workspace for **Jagruti Foods**. It replaces paper order notes with a single staff-only tool for taking Faral orders, tracking preparation and delivery, recording payments, managing customers, and viewing item-wise sales reports.

There is **no public storefront, customer signup, cart or customer login**. Customers are business records; only staff on the workspace allowlist can sign in.

The backend is fully Neon:

- **Neon Postgres** for all business data, totals and reporting functions.
- **Neon Managed Better Auth** for email/password staff sign-in.
- **Neon Object Storage** (S3-compatible, private buckets) for product photos and the business logo.
- Raw parameterised SQL through `@neondatabase/serverless`; no ORM layer.

**Live deployment:** <https://jfood.chiragk.online> (custom domain; the Vercel alias <https://jagruti-foods.vercel.app> also serves the same app). Production environment variables are stored in the Vercel project `jagruti-foods`, and the Neon Auth trusted-origin list contains both domains. The app is private: the login page is public, everything else requires an allowlisted staff session.

## What it does

- **Quick Order** — paste a customer note such as `Besan ladu 1/2kg` / `Karanji 2kg` and the form matches catalogue items, converts kg and gm, and fills the quantities; items can also be added manually. `1/2 kg` follows the shop's note shorthand (1 kg 500 gm); write `0.5 kg` or `500 gm` for half a kilo. Unknown lines such as Rava Laddu are flagged until the product is added to the catalogue. Choose a returning client or add a new one, apply a discount, record part/full payment, and save atomically. Order numbers are generated as `JF-YYYYMMDD-0001`.
- **All Orders** — search by order number, client, mobile, product or staff member; filter by status, payment and product; use Today / This Week / This Month / Custom / All Time ranges; update status inline.
- **Order details** — full item breakdown, live payment summary, kitchen status, editable order date, call/WhatsApp shortcuts, and printable order or payment receipt.
- **Customers** — searchable client book with lifetime value, kilograms, outstanding balance, active orders, full history and item-wise preferences.
- **Products & prices** — seeded with Chakli ₹550/kg, Besan Laddu ₹700/kg, Shankarpali ₹500/kg, Anarse ₹650/kg, Karanji ₹600/kg and Poha Chivda ₹450/kg. Admins can change prices, descriptions, photos and availability.
- **Dashboard** — live database-calculated figures for the selected period, status counts, top items and upcoming deliveries. No placeholder numbers.
- **Reports** — item-wise kilograms, sales, payment collection and per-status breakdown, with CSV export and an A4 print view.
- **Business settings** — business identity, receipt copy, logo, and team access.
- **Responsive design** — works from 320px up, with a desktop sidebar and compact mobile navigation.

## Stack

- Next.js 15.5 (App Router, Server Actions) and React 19
- TypeScript, Tailwind CSS 4
- `@neondatabase/serverless` for Postgres
- `@neondatabase/auth` for Managed Better Auth
- `@aws-sdk/client-s3` + presigner for object storage
- Zod validation, Sonner toasts, Lucide icons

## Setup

### 1. Install dependencies

```bash
npm install
```

The auth SDK declares a `next >=16` peer dependency while this app stays on Next 15.5. If npm refuses the install, use `npm install --legacy-peer-deps`.

### 2. Create the Neon project

Create a project in the [Neon Console](https://console.neon.tech). Object Storage is currently available in AWS US East (Ohio/Virginia), AWS Europe (Frankfurt) and AWS Asia Pacific (Singapore), so pick one of those regions.

Note these values from the console:

- Pooled Postgres connection string (`DATABASE_URL`)
- Managed Auth base URL, including `/auth` (`NEON_AUTH_BASE_URL`)
- Storage endpoint and access keys (`AWS_ENDPOINT_URL_S3`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_REGION`)

### 3. Provision auth and buckets

`neon.ts` describes the branch services: Managed Auth plus private `product-images` and `brand-assets` buckets. Apply it with the Neon CLI:

```bash
neon config apply
```

If you prefer the console, enable **Auth** and create both buckets with **private** access before running the migrations.

### 4. Apply the database migrations

```bash
cp .env.example .env.local
# fill in DATABASE_URL first
npm run db:migrate
```

The runner applies every SQL file in `db/migrations` in filename order, records each file in `public.schema_migrations`, and refuses to continue if an already-applied file has changed. It creates the schema, triggers, `save_order(...)`, reporting functions/views, the staff allowlist and the six seeded products.

Run this **after** Managed Auth exists on the branch: the migration conditionally adds foreign keys from `public.profiles` and `public.orders.created_by` to `neon_auth."user"`.

### 5. Configure the environment

Fill in `.env.local`:

| Variable | Required | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | Yes | Neon pooled Postgres connection string. Server-only. |
| `NEON_AUTH_BASE_URL` | Yes | Managed Auth URL, ending in `/auth`. |
| `NEON_AUTH_COOKIE_SECRET` | Yes | Signs the session data cookie. At least 32 characters. |
| `AWS_ENDPOINT_URL_S3` | For images | Neon Object Storage endpoint. |
| `AWS_ACCESS_KEY_ID` / `AWS_SECRET_ACCESS_KEY` | For images | Storage credentials. Server-only. |
| `AWS_REGION` | For images | Storage region, for example `aws-us-east-2`. |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` / `ADMIN_NAME` / `ADMIN_ROLE` | Optional | Fallbacks for the admin script. |

Generate a cookie secret with `openssl rand -base64 32`. None of these values may use a `NEXT_PUBLIC_` prefix; they are all server secrets.

### 6. Create the first admin

```bash
npm run create-admin -- --email owner@example.com --name "Jagruti Foods Owner"
```

The script:

1. Looks up the email in `neon_auth."user"`.
2. If it does not exist, registers it through the Neon Auth REST API and prompts for a password.
3. Upserts the staff profile and sets the Better Auth role to `admin` or `user`.

To supply everything non-interactively:

```bash
npm run create-admin -- \
  --email owner@example.com \
  --password "a-long-password" \
  --name "Jagruti Foods Owner" \
  --role admin
```

An existing Neon Auth account is allowlisted in place; its password is left unchanged. There is no Supabase project, service-role key or internal signup marker.

### 7. Run the app

```bash
npm run dev
```

Open <http://localhost:3000>. You will be redirected to the private staff login page.

## Team access

Neon Auth has a managed signup endpoint, so an account can technically be created at the auth service. That account is **not** a workspace user: every page, API route and Server Action requires a row in `public.profiles`, and the app's auth proxy blocks `/api/auth/sign-up/*` and `/api/auth/admin/*` from the browser.

Admins add staff from **Business Settings → Team access**:

- A new email creates a Neon Auth account and a staff profile in one step.
- An email that already has a Neon Auth account is looked up and allowlisted instead of duplicated.
- Role changes update both the Neon Auth role and the app profile role.
- The database trigger and the Server Action both prevent removing the last admin, and an admin cannot demote themselves.

| Capability | Admin | Staff |
| --- | --- | --- |
| Sign in, dashboard, orders, customers | Yes | Yes |
| Create/edit orders, update status/payment | Yes | Yes |
| View products, stock history and reports | Yes | Yes |
| Add/edit products, prices, photos, availability | Yes | No |
| Change business identity, logo and receipt copy | Yes | No |
| Add team members and change roles | Yes | No |

## Order pricing model

Order items snapshot `product_name` and `price_per_kg` when they are first inserted. Past orders are therefore frozen:

- Changing Chakli from ₹550/kg to ₹600/kg affects **new** order items only.
- Editing an existing order can change quantities, but the saved item name and rate stay locked.
- Removing an item and re-adding it creates a new snapshot at the current rate.
- Totals are recalculated by database triggers from line amounts, discount and paid amount.
- Payment status (`unpaid`, `partially_paid`, `paid`) is derived from the amounts and cannot be set manually.

`save_order(p_actor_id, ...)` verifies that the actor has a staff profile, then performs the customer upsert, order insert/update, item upserts/deletes and total recalculation in one transaction. The explicit actor ID replaces Supabase's `auth.uid()` because the app connects to Neon directly.

## Reports and printing

- Date ranges use **order date**, not delivery date.
- Cancelled orders remain in the ledger but are excluded from sales, kilograms, order counts and product sales in reports. Cancelled kilograms are shown separately.
- The CSV export includes a period summary plus the item-wise table; it is generated server-side and requires an authenticated staff profile.
- The print view is A4 with a business header, summary, item table and signature lines. Use the browser print dialog; page styles are included.
- Order and receipt print views use the business identity from Settings and the order's frozen item names/rates.

## Project structure

```text
db/migrations/          Neon schema, functions, views and product seed
neon.ts                 Neon project policy (Auth + private buckets)
scripts/
  migrate.mjs           Migration runner with checksums
  create-admin.mjs      First admin bootstrap
src/
  app/
    (app)/              Authenticated workspace (sidebar layout)
      dashboard/        Live figures and recent activity
      orders/           List, new, details, edit
      customers/        List and profile pages
      products/         Catalogue management
      reports/          Item-wise reports
      settings/         Business identity and team access
    (print)/            Standalone A4 print layouts
    api/                Auth proxy, customer search, report CSV
    login/              Staff login
  components/           UI, order form, pickers, print documents
  lib/
    auth/               Neon Auth instance and profile authorization
    actions/            Server Actions (orders, customers, products, settings, team, auth)
    data.ts             Parameterised read queries
    db.ts               Neon HTTP SQL client
    storage.ts          S3 client, signed URLs, uploads/deletes
    validation.ts       Zod schemas shared by actions
    calculations.ts     Client-side live totals
  middleware.ts         Neon Auth session check and route protection
```

## Commands

```bash
npm run dev          # Development server
npm run build        # Production build
npm run start        # Serve the production build
npm run lint         # ESLint
npm run typecheck    # TypeScript without emitting
npm run db:migrate   # Apply pending SQL migrations
npm run create-admin # Create/promote a staff account
```

## Deployment

The current production deployment is <https://jfood.chiragk.online>, with <https://jagruti-foods.vercel.app> as the Vercel-generated alias. Both point at the Vercel project `jagruti-foods`. It builds from this directory with `vercel --prod` (the repo is not connected to a Git provider). All seven server variables are stored in the Vercel project for Production, Preview and Development.

For a fresh deployment:

1. Create the production Neon project and apply `neon.ts` (Auth + private buckets).
2. Add `DATABASE_URL` to the environment and run `npm run db:migrate`.
3. Deploy the Next.js app with all server environment variables from `.env.example`; either set them in the Vercel project or run `vercel env add`.
4. In **Neon Console → Auth → Configuration**, add every production origin to **Trusted origins**. Neon Auth rejects browser auth requests from origins that are not listed. `https://jfood.chiragk.online` and `https://jagruti-foods.vercel.app` are already configured.
5. Create the first admin with `npm run create-admin` against production.
6. Invite staff from **Business Settings → Team access**.

Changing the Vercel domain or adding another custom domain also requires adding that new origin to Neon Auth trusted origins.

This app does not send email. New staff receive a password from the owner and sign in directly. Password resets are performed in the Neon Auth dashboard.

## Security notes

- A Neon Auth session alone grants nothing. `public.profiles` is the workspace allowlist. Sessions without a profile are redirected to `/login?error=profile` before any workspace layout or page renders, and every page, print route, API route and Server Action independently calls `requireProfile()`/`requireAdmin()`.
- A self-signup account can exist in Neon Auth but has no profile, so it sees no customers, orders, reports or settings and cannot use the app even while holding a valid session cookie.
- The app's auth proxy returns 404 for `/api/auth/sign-up/*` and `/api/auth/admin/*`; admin account operations run only inside authenticated Server Actions.
- Database credentials and storage keys are imported only in `server-only` modules and are never sent to the browser.
- All SQL uses parameter placeholders. No user input is concatenated into SQL text.
- Product images and brand assets live in **private** buckets and are displayed through one-hour signed URLs.
- Print routes have their own profile guard, so they do not rely on middleware alone.
- Security headers (`X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`) are set in `next.config.ts`.
- The app is marked `noindex, nofollow` and is intended for private internal use.

## Brand assets

- `public/brand/jagruti-mark.svg` — circular brand mark
- `public/brand/pattern.svg` — subtle background pattern
- `public/brand/jagruti-flyer.png` — source flyer reference
- `public/products/*.webp` — seeded product photos

The seeded products use these bundled images. Admin uploads go to the private `product-images` bucket.

## Troubleshooting

**“Authentication is not configured”** — check `NEON_AUTH_BASE_URL` and that `NEON_AUTH_COOKIE_SECRET` is at least 32 characters, then restart the dev server.

**Login succeeds but the allowlist message appears** — the Neon Auth account has no profile. Add the email under **Business Settings → Team access**, or run `npm run create-admin -- --email <address> --role admin`. The workspace deliberately returns the same allowlist message whether the account is new or has never been approved.

**Team management fails** — the signed-in admin must have the Better Auth `admin` role. Run `npm run create-admin -- --email <address> --role admin` to repair both the profile and auth role.

**Images do not load** — confirm the storage variables are present, both buckets exist with private access, and `neon.ts` was applied.

**Reports are empty** — confirm orders exist in the selected period and that the order date (not delivery date) falls inside it.

**Products are missing from Quick Order** — inactive products are hidden from the picker. Reactivate them on the Products page.

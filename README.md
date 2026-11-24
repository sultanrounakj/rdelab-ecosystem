# Rdelab Ecosystem

Rdelab is an Astro server-rendered application using Supabase authentication and Cloudflare Workers.

## Requirements

- Node.js `>=22.23.4`
- npm
- A Cloudflare account with the `rdelab.in` zone

## Local development

1. Install dependencies:

   ```sh
   npm install
   ```

2. Copy `.env.example` to `.env` and set the Supabase, Groq, Razorpay, and optional SMTP values.
3. Start the development server:

   ```sh
   npm run dev
   ```

4. Verify a production build:

   ```sh
   npm run build
   ```

## Environment variables

| Variable | Purpose |
| --- | --- |
| `PUBLIC_SUPABASE_URL` | Supabase project URL used by authentication and data access. |
| `PUBLIC_SUPABASE_ANON_KEY` | Browser-visible Supabase anon key; protect data with Supabase RLS policies. |
| `GROQ_API_KEY` | Server-side AI Mate chat. |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` | Server-side Razorpay API credentials for creating and verifying checkouts. |
| `RAZORPAY_WEBHOOK_SECRET` | Server-only secret used to authenticate Razorpay webhook requests. |
| `RAZORPAY_PRO_PASS_PLAN_ID` | Razorpay monthly subscription Plan configured for ₹199 INR. |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only Supabase key used by the payment settlement RPC. |
| `LEMONSQUEEZY_API_KEY`, `LEMONSQUEEZY_STORE_ID` | Server-only credentials identifying the Lemon Squeezy Merchant of Record store. |
| `LEMONSQUEEZY_WEBHOOK_SECRET` | Server-only signing secret for Lemon Squeezy webhooks. |
| `LEMONSQUEEZY_VARIANT_GEMS_150`, `LEMONSQUEEZY_VARIANT_GEMS_500`, `LEMONSQUEEZY_VARIANT_GEMS_1200` | Published one-time variant IDs for the USD Gem packs. |
| `LEMONSQUEEZY_VARIANT_PRO_PASS_MONTHLY` | Published monthly Pro Pass variant ID; must have no free trial. |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD` | Optional agreement checklist email delivery. |
| `SMTP_FROM` | Optional sender address; defaults to `SMTP_USER`. |

Set `PUBLIC_*` values in the Cloudflare build environment as well as local `.env`, since Astro uses them in the browser bundle. Configure private keys as Worker secrets. Never expose or use the Supabase service-role key as a `PUBLIC_*` variable, and never commit `.env`.

Apply pending Supabase migrations in timestamp order before deploying code that depends on them. Student signup details require `supabase/migrations/20261123000000_student_signup_profiles.sql`; client, vendor, and Gen-Z details, vendor-role support, and private photo uploads for all account types require `supabase/migrations/20261123000001_role_specific_signup_profiles.sql`.

The TycoonHQ and arcade cloud economy requires `supabase/migrations/001_gaming_economy.sql`. Apply it in the Supabase SQL Editor or with the Supabase CLI before enabling signed-in game sync. Browser sessions keep using localStorage immediately and sync profile, campus, and per-game progress after authentication. Gem balance changes are written through `apply_gem_delta`; direct client writes to the balance and ledger are denied. The RPC makes the 250-Gem welcome bonus one-time, limits a daily reward to 15–30 Gems, and caps client game credits at 300 Gems per UTC day. Payment credits must be issued by trusted server code using the service-role key. Never expose the service-role key in the browser or a `PUBLIC_*` variable. The ledger is append-only and restricts deleting an auth user; add an audited account-offboarding flow before enabling account deletion.

Razorpay checkout requires applying `supabase/migrations/002_razorpay_payments.sql` after the gaming economy migration. Configure the Gem packs in the server catalog (150/₹49, 500/₹149, 1200/₹299) and create a monthly ₹199 INR Razorpay Plan for `RAZORPAY_PRO_PASS_PLAN_ID`. Configure a webhook pointing to `/api/razorpay/webhook` with the same webhook secret; subscribe to `payment.captured` and the subscription events `subscription.authenticated`, `subscription.activated`, and `subscription.charged`. The store at `/store` requires an authenticated user. Checkout signatures are verified server-side and the payment receipt RPC makes settlements idempotent. Local Pro Pass activation requires a captured payment; authorization alone is not enough. Keep all Razorpay and service-role credentials as Cloudflare Worker secrets and never expose them in browser code.

International store checkout uses Lemon Squeezy as Merchant of Record. Apply `supabase/migrations/003_global_payment_settlement.sql` after migrations 001 and 002. Create published, non-subscription variants for 150 Gems, 500 Gems, and 1200 Gems, plus a published monthly Pro Pass subscription variant without a free trial. Configure their variant IDs and the store/API credentials as Worker secrets. The server pins checkout prices to $1.99, $4.99, $9.99, and $5.99/month; the provider calculates applicable taxes. Configure `/api/global/webhook` with the same signing secret and subscribe to `order_created`, `subscription_created`, and `subscription_payment_success`. The currency selector defaults from Cloudflare's country header when available, falls back to browser locale/time zone, and remembers a user's manual INR/USD selection. Fulfillment is webhook-only: each provider transaction is idempotently settled, with Gem transactions written to `gem_ledger` under a unique `lemonsqueezy:` reference. Gems remain virtual items with no cashout or transfer.

## Deploy to Cloudflare Workers

This project uses Astro's Cloudflare adapter and server-side rendering. Deploy it as a Worker, not as a static-only site: the homepage and API routes need the generated Worker entry point.

### Deploy from this machine

From the folder containing `package.json`:

1. Authenticate Wrangler:

   ```sh
   npx wrangler login
   ```

2. Build and deploy:

   ```sh
   npm run deploy:cloudflare
   ```

The build generates `dist/server/wrangler.json`; the deploy script uses it to publish the Worker and its `dist/client` assets.

### Deploy with Cloudflare Workers Builds

Configure the project with:

- **Build command:** `npm run build`
- **Deploy command:** `npx wrangler deploy --config dist/server/wrangler.json`
- **Build root directory:** the directory containing this `package.json`

Add the required environment variables and secrets to the Cloudflare project before deploying.

### Connect `rdelab.in`

First verify the deployment at its `workers.dev` URL. Then, in Cloudflare, open the deployed Worker and add `rdelab.in` under **Settings → Domains & Routes → Add Custom Domain**. Add `www.rdelab.in` separately if you want that hostname too. Ensure the domain is active in the same Cloudflare account.

The local Cloudflare adapter build can succeed while the public domain still returns 404 if no Worker is deployed or the custom domain is not attached to it.

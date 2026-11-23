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

2. Copy `.env.example` to `.env` and set the Supabase, Groq, and optional SMTP values.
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
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD` | Optional agreement checklist email delivery. |
| `SMTP_FROM` | Optional sender address; defaults to `SMTP_USER`. |

Set `PUBLIC_*` values in the Cloudflare build environment as well as local `.env`, since Astro uses them in the browser bundle. Configure private keys as Worker secrets. Never expose or use the Supabase service-role key as a `PUBLIC_*` variable, and never commit `.env`.

Apply pending Supabase migrations in timestamp order before deploying code that depends on them. Student signup details require `supabase/migrations/20261123000000_student_signup_profiles.sql`; client, vendor, and Gen-Z details, vendor-role support, and private photo uploads for all account types require `supabase/migrations/20261123000001_role_specific_signup_profiles.sql`.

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

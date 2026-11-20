# Rdelab Ecosystem

Rdelab is an Astro application with server-rendered pages, Supabase authentication, and server-side AI and email endpoints. It is configured for deployment to Vercel using the Astro Vercel adapter.

## Requirements

- Node.js `>=22.23.4`
- npm

## Local development

1. Install dependencies:

   ```sh
   npm install
   ```

2. Copy `.env.example` to `.env` and add the values for your Supabase, Groq, and SMTP accounts.

3. Start the development server:

   ```sh
   npm run dev
   ```

4. Verify a production build:

   ```sh
   npm run build
   ```

## Environment variables

| Variable | Required for | Notes |
| --- | --- | --- |
| `PUBLIC_SUPABASE_URL` | Supabase auth and data | Supabase project URL. |
| `PUBLIC_SUPABASE_ANON_KEY` | Supabase auth and data | Browser-visible anon key; protect data with Supabase Row Level Security policies. |
| `GROQ_API_KEY` | AI Mate chat | Server-only Groq API key. Do not prefix it with `PUBLIC_`. |
| `SMTP_HOST` | Agreement checklist email | SMTP server hostname. |
| `SMTP_PORT` | Agreement checklist email | SMTP port, commonly `587` or `465`. |
| `SMTP_USER` | Agreement checklist email | SMTP username. |
| `SMTP_PASSWORD` | Agreement checklist email | SMTP password or provider app password. |
| `SMTP_FROM` | Optional email sender | Defaults to `SMTP_USER` when unset. |

Never commit `.env` or paste secret values into source code. `.env.example` contains placeholders only.

## Deploy to Vercel

### Git integration

1. Push this project to a Git provider supported by Vercel.
2. In Vercel, choose **Add New → Project** and import the repository.
3. Keep the Astro framework preset and default install/build settings (`npm install` and `npm run build`).
4. In **Project Settings → Environment Variables**, add the required Supabase variables and `GROQ_API_KEY`. Add the SMTP variables if you want the agreement checklist email endpoint enabled. Apply the variables to the Production, Preview, and Development environments as needed.
5. Deploy the project. Vercel will build and deploy it on subsequent pushes.
6. Add `rdelab.in` in **Project Settings → Domains** and follow Vercel's DNS instructions.

### Vercel CLI

From the project directory, authenticate with Vercel and deploy:

```sh
npx vercel
```

For a production deployment:

```sh
npx vercel --prod
```

Set environment variables in the Vercel project before deploying. The application uses `output: 'server'` and `@astrojs/vercel`, so pages, middleware, and API routes run server-side for Supabase auth and private API keys.

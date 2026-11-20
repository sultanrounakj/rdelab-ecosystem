// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import cloudflare from '@astrojs/cloudflare'; // 👈 Vercel ki jagah Cloudflare import kiya

// https://astro.build/config
export default defineConfig({
  site: 'https://rdelab.in',
  output: 'server',
  adapter: cloudflare(), // 👈 Cloudflare adapter set kiya
  integrations: [
    sitemap({
      filter: (page) => !new URL(page).pathname.startsWith('/dashboard/'),
    }),
  ],
  vite: {
    plugins: [tailwindcss()]
  }
});
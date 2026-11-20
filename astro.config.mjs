// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import cloudflare from '@astrojs/cloudflare';
import preact from '@astrojs/preact';

export default defineConfig({
  site: 'https://rdelab.in',
  output: 'server',
  adapter: cloudflare(),
  trailingSlash: 'never',
  integrations: [
    preact(),
    sitemap({
      filter: (page) => !new URL(page).pathname.startsWith('/dashboard/'),
    }),
  ],
  vite: {
    plugins: [tailwindcss()]
  }
});
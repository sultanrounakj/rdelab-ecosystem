// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import cloudflare from '@astrojs/cloudflare';

export default defineConfig({
  site: 'https://rdelab.in',
  output: 'server',
  adapter: cloudflare(),
  // 👇 Yeh line add karein
  trailingSlash: 'always', 
  integrations: [
    sitemap({
      filter: (page) => !new URL(page).pathname.startsWith('/dashboard/'),
    }),
  ],
  vite: {
    plugins: [tailwindcss()]
  }
});
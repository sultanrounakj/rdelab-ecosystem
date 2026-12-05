// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import cloudflare from '@astrojs/cloudflare';
import preact from '@astrojs/preact';

const nonIndexablePath = /^\/(?:admin|dashboard|workspace|login|signup|forgot-password|reset-password|thank-you)(?:\/|$)|^\/agreement(?:\/|$|-)/;

export default defineConfig({
  site: 'https://rdelab.in',
  output: 'server',
  adapter: cloudflare(),
  trailingSlash: 'never',
  image: {
    remotePatterns: [
      { protocol: 'https', hostname: 'images.unsplash.com' },
    ],
  },
  integrations: [
    preact(),
    sitemap({
      filter: (page) => {
        const pathname = new URL(page).pathname;
        const isUsaLandingPage = pathname === '/usa' || pathname.startsWith('/usa/');
        return isUsaLandingPage || !nonIndexablePath.test(pathname);
      },
      customSitemaps: ['https://rdelab.in/sitemaps/sitemap_1.xml'],
      serialize(item) {
        if (new URL(item.url).pathname === '/seo-site-explorer') {
          return { ...item, changefreq: 'weekly', priority: 0.9 };
        }
        return item;
      },
    }),
  ],
  vite: {
    plugins: [tailwindcss()]
  }
});
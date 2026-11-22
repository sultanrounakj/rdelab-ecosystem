// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import cloudflare from '@astrojs/cloudflare';
import preact from '@astrojs/preact';

const legacyHtmlRedirects = [
  ['/index.html', '/'],
  ['/about.html', '/about'],
  ['/services.html', '/services'],
  ['/services/index.html', '/services'],
  ['/contact.html', '/contact'],
  ['/blog.html', '/blog'],
  ['/blog/index.html', '/blog'],
  ['/pricing.html', '/pricing'],
  ['/careers.html', '/careers'],
  ['/careers/index.html', '/careers'],
  ['/tools.html', '/tools'],
  ['/tools/index.html', '/tools'],
  ['/login.html', '/login'],
  ['/signup.html', '/signup'],
  ['/market.html', '/market'],
  ['/directory.html', '/directory'],
  ['/resources.html', '/resources'],
  ['/website-scanner.html', '/website-scanner'],
  ['/seo-site-explorer.html', '/seo-site-explorer'],
  ['/dashboard.html', '/dashboard'],
  ['/genz.html', '/genz'],
  ['/social.html', '/social'],
  ['/workspace.html', '/workspace'],
  ['/agreement.html', '/agreement'],
  ['/agreement-success.html', '/agreement-success'],
  ['/agreement-thankyou.html', '/agreement-thankyou'],
  ['/forgot-password.html', '/forgot-password'],
  ['/reset-password.html', '/reset-password'],
  ['/thank-you.html', '/thank-you'],
  ['/privacy.html', '/privacy'],
  ['/terms.html', '/terms'],
  ['/disclaimer.html', '/disclaimer'],
  ['/refund-policy.html', '/refund-policy'],
  ['/gdpr-dpdp.html', '/gdpr-dpdp'],
].map(([from, to]) => [from, { status: 301, destination: to }]);

const nonIndexablePath = /^\/(?:admin|dashboard|social|workspace|login|signup|forgot-password|reset-password|thank-you)(?:\/|$)|^\/agreement(?:\/|$|-)/;

export default defineConfig({
  site: 'https://rdelab.in',
  output: 'server',
  adapter: cloudflare(),
  trailingSlash: 'never',
  redirects: Object.fromEntries(legacyHtmlRedirects),
  image: {
    remotePatterns: [
      { protocol: 'https', hostname: 'images.unsplash.com' },
    ],
  },
  integrations: [
    preact(),
    sitemap({
      filter: (page) => !nonIndexablePath.test(new URL(page).pathname),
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
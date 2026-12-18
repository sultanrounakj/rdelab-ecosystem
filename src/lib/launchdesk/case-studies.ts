export interface CaseStudy {
  slug: string;
  title: string;
  client: string;
  liveUrl: string;
  year: number;
  problem: string;
  built: string[];
  result: string;
  stack: string[];
}

export const CASE_STUDIES: CaseStudy[] = [
  {
    slug: 'therounak',
    title: 'Therounak — SEO booking site for a Patna bridal makeup brand',
    client: 'Therounak',
    liveUrl: 'https://therounak.com',
    year: 2025,
    problem: 'A bridal makeup artist in Patna needed a discoverable, premium website after relying on word-of-mouth alone.',
    built: [
      'Next.js site with a booking inquiry form',
      'JSON-LD LocalBusiness, Service, and FAQPage structured data',
      'Google Maps-style location data',
      'Mobile-first gallery',
    ],
    result: 'Live and ranking for “bridal makeup Patna” queries; used as a reference in every LaunchDesk sales call.',
    stack: ['Next.js', 'Google Business Profile', 'JSON-LD', 'Cloudflare'],
  },
  {
    slug: 'iconi',
    title: 'iConi — AI social platform',
    client: 'iConi',
    liveUrl: 'https://iconi.in',
    year: 2025,
    problem: 'The founders wanted to build an AI-first social product with authentication, payments, and an Android app without raising money.',
    built: [
      'Astro + React web application',
      'Supabase Auth + Postgres + RLS',
      'Groq/Gemini AI integrations',
      'Razorpay + Lemon Squeezy idempotent webhook settlement',
      'Capacitor Android app',
      'Playwright end-to-end tests',
    ],
    result: 'Live SaaS with paying users and replay-safe, audited payment settlement.',
    stack: ['Astro', 'React', 'Supabase', 'Razorpay', 'Lemon Squeezy', 'Capacitor'],
  },
  {
    slug: 'rdelab',
    title: 'rdelab.in — agency + SaaS ecosystem',
    client: 'Rdelab Technologies Pvt Ltd',
    liveUrl: 'https://rdelab.in',
    year: 2025,
    problem: 'The agency needed one portal to onboard students, vendors, and clients with distinct permissions.',
    built: [
      'Role-based signup + RLS',
      'Razorpay + Lemon Squeezy settlement',
      'AI automation',
      'is_admin()-guarded dashboards',
    ],
    result: 'The platform powering this LaunchDesk build.',
    stack: ['Astro', 'Supabase', 'Cloudflare Workers', 'Razorpay', 'Lemon Squeezy'],
  },
];

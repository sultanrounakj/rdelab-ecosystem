export type PackageId = 'starter' | 'growth' | 'pro';
export type Currency = 'INR' | 'USD';

export interface PackageDef {
  id: PackageId;
  name: string;
  tagline: string;
  inr: [number, number];
  usd: [number, number];
  features: string[];
  timeline: string;
  popular?: boolean;
}

export const PACKAGES: PackageDef[] = [
  {
    id: 'starter',
    name: 'Starter',
    tagline: 'A polished online presence for your business.',
    inr: [9999, 14999],
    usd: [150, 225],
    features: [
      '1–3 page mobile site',
      'WhatsApp button',
      'Google Business Profile setup',
      'Local SEO Patna',
      '1 revision round',
    ],
    timeline: '7–10 days',
  },
  {
    id: 'growth',
    name: 'Growth',
    tagline: 'A complete website built to turn visitors into customers.',
    inr: [24999, 39999],
    usd: [375, 600],
    features: [
      '5-page site',
      'Booking + calendar',
      'Razorpay/Stripe payments',
      'Local SEO + JSON-LD',
      'WhatsApp + GBP',
      '2 revision rounds',
    ],
    timeline: '14–21 days',
    popular: true,
  },
  {
    id: 'pro',
    name: 'Pro',
    tagline: 'Custom software and automation for ambitious teams.',
    inr: [49999, 79999],
    usd: [750, 1200],
    features: [
      'Custom portal',
      'Admin dashboard',
      'AI assistant',
      'Integrations like Cal.com/email',
      'Priority support',
    ],
    timeline: '4–8 weeks',
  },
];

export const RETAINER = { inr: [1500, 3000], usd: [25, 45] } as const;

export const FOUNDING_OFFER = {
  price: 7999,
  slots: 3,
  note: 'First 3 clients — testimonial + case study in exchange.',
} as const;

export const QUICK_FIX = {
  consult30: { inr: 1500, usd: 50 },
  consult60: { inr: 3000, usd: 100 },
  microFixes: [
    { id: 'webhook', name: 'Webhook', inr: 5000, usd: 75 },
    { id: 'rls', name: 'RLS', inr: 7500, usd: 120 },
    { id: 'nextjs', name: 'Next.js', inr: 4000, usd: 60 },
    { id: 'apikey', name: 'API key', inr: 6000, usd: 90 },
  ],
} as const;

export function formatRange(range: readonly [number, number], currency: Currency): string {
  const locale = currency === 'INR' ? 'en-IN' : 'en-US';
  const formatter = new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  });

  return `${formatter.format(range[0])} – ${formatter.format(range[1])}`;
}

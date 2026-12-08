import type { APIRoute } from 'astro';
import { getServerClient } from '../../lib/supabase';

export const prerender = false;

const response = (body: { error: string } | { success: true }, status: number) => new Response(
  JSON.stringify(body),
  {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  },
);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readText(value: unknown) {
  return typeof value === 'string' ? value.trim() : '';
}

export const POST: APIRoute = async ({ request, cookies }) => {
  let payload: unknown;
  try {
    const contentType = request.headers.get('content-type') ?? '';
    if (contentType.includes('application/json')) {
      payload = await request.json();
    } else if (
      contentType.includes('application/x-www-form-urlencoded')
      || contentType.includes('multipart/form-data')
    ) {
      payload = Object.fromEntries((await request.formData()).entries());
    } else {
      return response({ error: 'Use JSON or form data to submit your request.' }, 415);
    }
  } catch {
    return response({ error: 'Request body could not be parsed.' }, 400);
  }

  if (!isRecord(payload)) {
    return response({ error: 'Request body must be an object.' }, 400);
  }

  const name = readText(payload.name);
  const email = readText(payload.email);
  const phone = readText(payload.phone);
  const city = readText(payload.city);
  const industry = readText(payload.industry);
  const company = readText(payload.company);
  const country = readText(payload.country);
  const service = readText(payload.service);
  const budget = readText(payload.budget);
  const submittedMessage = readText(payload.message);
  const hasPageAttribution = Boolean(city || industry);
  const message = submittedMessage || (city && industry
    ? `Quick quote request for ${industry} in ${city}.`
    : '');
  const websiteUrl = readText(payload.website_url);
  const validBudgets = new Set([
    'under-500',
    '500-1500',
    '1500-5000',
    '5000-15000',
    '15000-plus',
    'not-decided',
    'under-1000',
    '1000-5000',
  ]);
  const validServices = new Set([
    'Custom Software',
    'Web App',
    'SaaS',
    'WordPress',
    'WooCommerce',
    'E-Commerce',
    'Headless CMS',
    'Cloud/DevOps',
    'API',
    'Mobile App',
    'UI/UX',
    'SEO',
    'Performance',
    'Security',
    'Product Support',
    'Tech Advisory',
    'Not Sure Yet',
    'Web App Development',
    'AI & Automation',
    'Cloud & DevOps',
    'Lead Generation',
  ]);

  if (
    websiteUrl
    || name.length < 1
    || name.length > 120
    || email.length > 254
    || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    || (phone.length > 0 && (
      phone.length < 5
      || phone.length > 40
      || !/^[+()\d.\-\sxX]+$/.test(phone)
    ))
    || (hasPageAttribution && (
      !city
      || city.length > 120
      || !industry
      || industry.length > 120
      || phone.length < 5
    ))
    || company.length > 200
    || country.length > 120
    || (service.length > 0 && !validServices.has(service))
    || (budget.length > 0 && !validBudgets.has(budget))
    || message.length < 1
    || message.length > 5000
  ) {
    return response({ error: 'Please provide valid contact details and project information.' }, 400);
  }

  try {
    const supabase = getServerClient(request, cookies);
    const { error } = await supabase.from('leads').insert({
      client_id: null,
      name,
      email,
      phone: phone || null,
      city: city || null,
      industry: industry || null,
      source: 'contact_form',
      company: company || null,
      country: country || null,
      service: service || null,
      budget: budget || null,
      message,
      status: 'new',
    });

    if (error) {
      console.error('Failed to save contact lead:', error);
      return response({ error: 'We could not save your request right now. Please try again.' }, 500);
    }

    return response({ success: true }, 201);
  } catch (error) {
    console.error('Contact lead service unavailable:', error);
    return response({ error: 'The contact service is temporarily unavailable. Please try again.' }, 503);
  }
};

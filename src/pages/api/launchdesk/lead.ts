import { createClient } from '@supabase/supabase-js';
import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';

export const prerender = false;

const allowedPackages = new Set([
  'starter',
  'growth',
  'pro',
  'retainer',
  'quickfix',
  'unsure',
]);

type LeadError = 'missing_fields' | 'invalid_phone' | 'invalid_json';
type LeadResponse = { ok: true; id?: string } | { ok: true } | { error: LeadError | 'server_misconfigured' | 'rate_limit_unavailable' | 'rate_limited' | 'insert_failed' };

function jsonResponse(body: LeadResponse, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readText(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function optionalText(value: unknown): string | null {
  return typeof value === 'string' ? value.trim() || null : null;
}

async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function readRateLimitAllowed(value: unknown): boolean | undefined {
  if (typeof value === 'boolean') return value;
  if (isRecord(value) && typeof value.allowed === 'boolean') return value.allowed;
  return undefined;
}

function emailSubjectPart(value: string): string {
  return value.replace(/[\r\n]+/g, ' ').replace(/\s+/g, ' ').trim();
}

function buildAdminEmailHtml(lead: {
  name: string;
  phone: string;
  city: string;
  package_interest: string;
  message: string | null;
}): string {
  const rows = [
    ['Name', lead.name],
    ['Phone', lead.phone],
    ['City', lead.city],
    ['Package', lead.package_interest],
    ['Message', lead.message ?? '—'],
  ];

  const tableRows = rows
    .map(([label, value]) => `<tr><th align="left">${label}</th><td>${escapeHtml(value)}</td></tr>`)
    .join('');

  return `<h2>New LaunchDesk lead</h2><table>${tableRows}</table><p><a href="https://rdelab.in/admin/launchdesk/leads">View leads</a></p>`;
}

export const POST: APIRoute = async ({ request, clientAddress }) => {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return jsonResponse({ error: 'invalid_json' }, 400);
  }

  if (!isRecord(payload)) {
    return jsonResponse({ error: 'missing_fields' }, 400);
  }

  if (readText(payload.website)) {
    return jsonResponse({ ok: true });
  }

  const name = readText(payload.name);
  const businessName = readText(payload.business_name);
  const phone = readText(payload.phone);
  const city = readText(payload.city);

  if (
    name.length < 1
    || name.length > 120
    || businessName.length < 1
    || businessName.length > 160
    || city.length < 2
    || city.length > 80
  ) {
    return jsonResponse({ error: 'missing_fields' }, 400);
  }

  if (!phone) {
    return jsonResponse({ error: 'missing_fields' }, 400);
  }

  if (!/^[+\d][\d\s\-()]{6,19}$/.test(phone)) {
    return jsonResponse({ error: 'invalid_phone' }, 400);
  }

  const message = payload.message === undefined || payload.message === null
    ? null
    : typeof payload.message === 'string'
      ? payload.message.trim() || null
      : undefined;

  if (message === undefined || (message !== null && message.length > 2000)) {
    return jsonResponse({ error: 'missing_fields' }, 400);
  }

  const packageInterest = typeof payload.package_interest === 'string'
    && allowedPackages.has(payload.package_interest)
    ? payload.package_interest
    : 'unsure';

  const supabaseUrl = readText(env.PUBLIC_SUPABASE_URL) || readText(env.SUPABASE_URL);
  const serviceRoleKey = readText(env['SUPABASE_SERVICE_ROLE_KEY']);
  const ipSalt = readText(env.LAUNCHDESK_IP_SALT);

  if (!supabaseUrl || !serviceRoleKey || !ipSalt) {
    console.error('[api/launchdesk/lead] Supabase or IP hashing configuration is missing');
    return jsonResponse({ error: 'server_misconfigured' }, 500);
  }

  const ip = readText(request.headers.get('cf-connecting-ip'))
    || readText(clientAddress)
    || '0.0.0.0';
  const ipHash = await sha256Hex(`${ip}${ipSalt}`);
  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });

  let rateLimitData: unknown;
  try {
    const { data, error } = await supabase.rpc('check_rate_limit', {
      p_key: `launchdesk_lead:${ipHash}`,
      p_limit: 5,
      p_window_seconds: 600,
    });

    if (error) {
      console.error('[api/launchdesk/lead] Rate limit RPC failed', error);
      return jsonResponse({ error: 'rate_limit_unavailable' }, 500);
    }

    rateLimitData = data;
  } catch (error) {
    console.error('[api/launchdesk/lead] Rate limit RPC request failed', error);
    return jsonResponse({ error: 'rate_limit_unavailable' }, 500);
  }

  const allowed = readRateLimitAllowed(rateLimitData);
  if (allowed === undefined) {
    console.error('[api/launchdesk/lead] Rate limit RPC returned an unexpected result');
    return jsonResponse({ error: 'rate_limit_unavailable' }, 500);
  }
  if (!allowed) {
    return jsonResponse({ error: 'rate_limited' }, 429);
  }

  let lead: {
    id: string;
    name: string;
    business_name: string;
    phone: string;
    city: string;
    package_interest: string;
    message: string | null;
    created_at: string;
  };

  try {
    const { data, error } = await supabase
      .from('launchdesk_leads')
      .insert({
        name,
        business_name: businessName,
        phone,
        city,
        package_interest: packageInterest,
        message,
        ip_hash: ipHash,
        user_agent: request.headers.get('user-agent')?.slice(0, 400) || null,
        utm_source: optionalText(payload.utm_source),
        utm_medium: optionalText(payload.utm_medium),
        utm_campaign: optionalText(payload.utm_campaign),
      })
      .select('id, name, business_name, phone, city, package_interest, message, created_at')
      .single();

    if (error || !data) {
      console.error('[api/launchdesk/lead] Lead insert failed', error);
      return jsonResponse({ error: 'insert_failed' }, 500);
    }
    lead = data;
  } catch (error) {
    console.error('[api/launchdesk/lead] Lead insert request failed', error);
    return jsonResponse({ error: 'insert_failed' }, 500);
  }

  const resendApiKey = readText(env.RESEND_API_KEY);
  const adminEmail = readText(env.LAUNCHDESK_ADMIN_EMAIL);
  const fromEmail = readText(env.LAUNCHDESK_FROM_EMAIL);

  if (resendApiKey && adminEmail && fromEmail) {
    try {
      const emailResponse = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: fromEmail,
          to: [adminEmail],
          subject: `LaunchDesk lead: ${emailSubjectPart(name)} — ${emailSubjectPart(businessName)} (${emailSubjectPart(city)})`,
          html: buildAdminEmailHtml(lead),
        }),
      });

      if (!emailResponse.ok) {
        console.error('[api/launchdesk/lead] Resend rejected the admin notification', {
          status: emailResponse.status,
        });
      }
    } catch (error) {
      console.error('[api/launchdesk/lead] Admin notification request failed', error);
    }
  }

  return jsonResponse({ ok: true, id: lead.id });
};

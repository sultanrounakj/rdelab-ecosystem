import { createBrowserClient, createServerClient, parseCookieHeader } from '@supabase/ssr';
import type { APIContext } from 'astro';
import type { Database } from '../types/supabase';

function getSupabaseCredentials() {
  const url = import.meta.env.PUBLIC_SUPABASE_URL;
  const anonKey = import.meta.env.PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    throw new Error('Missing PUBLIC_SUPABASE_URL or PUBLIC_SUPABASE_ANON_KEY environment variable.');
  }

  return { url, anonKey };
}

export function getBrowserClient() {
  const { url, anonKey } = getSupabaseCredentials();
  return createBrowserClient<Database>(url, anonKey);
}

export function getServerClient(
  request: Request,
  cookies: APIContext['cookies'],
  responseHeaders?: Record<string, string>,
) {
  const { url, anonKey } = getSupabaseCredentials();

  return createServerClient<Database>(url, anonKey, {
    cookies: {
      getAll: () => parseCookieHeader(request.headers.get('cookie') ?? ''),
      setAll: (cookiesToSet, headers) => {
        cookiesToSet.forEach(({ name, value, options }) => {
          cookies.set(name, value, options);
        });

        if (responseHeaders) {
          Object.assign(responseHeaders, headers);
        }
      },
    },
  });
}

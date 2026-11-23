import { env } from 'cloudflare:workers';
import type { APIRoute } from 'astro';
import { getServerClient } from '../../lib/supabase';

export const prerender = false;

function clearSupabaseAuthCookies(cookieHeader: string | null, cookies: Parameters<APIRoute>[0]['cookies']) {
  for (const cookie of cookieHeader?.split(';') ?? []) {
    const separator = cookie.indexOf('=');
    if (separator < 0) continue;

    const name = cookie.slice(0, separator).trim();
    const isSupabaseAuthCookie = name.startsWith('sb-')
      && (name.includes('auth-token') || name === 'sb-access-token' || name === 'sb-refresh-token');
    if (isSupabaseAuthCookie) cookies.delete(name, { path: '/' });
  }
}

export const POST: APIRoute = async ({ request, cookies, redirect }) => {
  const responseHeaders: Record<string, string> = {};

  try {
    const supabase = getServerClient(request, cookies, responseHeaders, env);
    const { error } = await supabase.auth.signOut();
    if (error) console.error('Server-side sign-out failed:', error);
  } catch (error) {
    console.error('Server-side sign-out could not complete:', error);
  }

  clearSupabaseAuthCookies(request.headers.get('cookie'), cookies);
  const returnTo = new URL(request.url).searchParams.get('returnTo') === '/social/auth'
    ? '/social/auth?mode=login&next=%2Fsocial'
    : '/login';
  const response = redirect(returnTo, 303);
  for (const [name, value] of Object.entries(responseHeaders)) {
    if (name.toLowerCase() !== 'set-cookie') response.headers.set(name, value);
  }
  return response;
};

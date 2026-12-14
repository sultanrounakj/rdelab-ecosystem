import { env } from 'cloudflare:workers';
import { defineMiddleware } from 'astro:middleware';
import { getDashboardPath } from '../lib/auth-role';
import { getOrCreateProfileRole } from '../lib/profile';
import { getServerClient } from '../lib/supabase';

const PRIVATE_CACHE_CONTROL = 'private, no-store, max-age=0';
const PUBLIC_CACHE_CONTROL = 'public, max-age=0, s-maxage=60, stale-while-revalidate=300';
const CONFIRMATION_CACHE_CONTROL = 'public, max-age=3600';
const securityHeaders = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'SAMEORIGIN',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
};
const authUnavailableResponse = () => new Response(
  'Authentication is temporarily unavailable. Please try again shortly.',
  {
    status: 503,
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  },
);
const apiAuthRequiredResponse = () => new Response(
  JSON.stringify({ error: 'Authentication is required.' }),
  {
    status: 401,
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  },
);

function getAllowedRoles(pathname: string) {
  if (pathname === '/admin' || pathname.startsWith('/admin/')) return ['admin', 'super_admin'];
  if (pathname === '/dashboard' || pathname === '/dashboard/') return ['student'];
  if (pathname === '/workspace' || pathname.startsWith('/workspace/')) return ['client', 'vendor'];

  const dashboardRole = pathname.match(/^\/dashboard\/(student|client|vendor|admin)(?:\/|$)/)?.[1];
  if (dashboardRole === 'admin') return ['admin', 'super_admin'];
  if (dashboardRole) return [dashboardRole];
  return null;
}

export const onRequest = defineMiddleware(async (context, next) => {
  const { pathname } = context.url;
  const isDashboard = pathname === '/dashboard' || pathname.startsWith('/dashboard/');
  const isProtectedApi = /^\/api\/admin(?:\/|$)/.test(pathname);
  const allowedRoles = getAllowedRoles(pathname);
  const isProtectedAppRoute = isDashboard || isProtectedApi || allowedRoles !== null;
  const isAuthCallback = pathname === '/auth/callback';
  const isMovedProductRoute = /^\/(?:social|genz|arcade|games|tycoon|store)(?:\/|$)/.test(pathname)
    || pathname === '/tools/fitness-ai'
    || /^\/dashboard\/genz(?:\/|$)/.test(pathname)
    || /^\/dashboard\/(?:student|client|vendor)\/(?:ai-mates|fitness)(?:\/|$)/.test(pathname);
  const isPublicConfirmation = pathname === '/agreement-thankyou';
  const isUsaDirectory = /^\/usa(?:\/|$)/.test(pathname);
  const isNewYearOffer = /^\/new-year-offer\/?$/.test(pathname);
  const isPublicTool = /^\/(tools|apps|seo-site-explorer)(?:\/|$)/.test(pathname);
  const isDirectory = /^\/directory(?:\/|$)/.test(pathname);
  const isBlog = context.url.pathname === '/blog' || context.url.pathname.startsWith('/blog/');
  const isCareerListings = /^\/careers\/(?:jobs|scholarships|admissions|institutions)(?:\/|$)/.test(pathname);
  const isPublicContent = isDirectory || isBlog || isCareerListings;
  const agreementId = context.url.pathname === '/agreement-success'
    ? context.url.searchParams.get('id') ?? ''
    : '';
  const hasAgreementAccess = /^RDL-[A-F0-9]{32}$/.test(agreementId)
    && Boolean(context.cookies.get(`agreement_access_${agreementId}`)?.value);
  const isPrivateRoute = !isPublicConfirmation && (
    /^\/(?:account|admin|api|auth\/callback|dashboard|login|signup|workspace)(?:\/|$)/.test(pathname)
    || pathname === '/agreement'
    || pathname.startsWith('/agreement-')
    || pathname.startsWith('/agreement/')
    || pathname === '/thank-you'
  );
  const hasRequestCredentials = context.request.headers.has('authorization')
    || context.request.headers.has('cookie');

  const withResponsePolicy = (response: Response, additionalHeaders: Record<string, string> = {}) => {
    const newResponse = new Response(response.body, response);

    Object.entries(additionalHeaders).forEach(([name, value]) => {
      newResponse.headers.set(name, value);
    });
    Object.entries(securityHeaders).forEach(([name, value]) => {
      newResponse.headers.set(name, value);
    });

    const isPublicHtmlResponse = !isPrivateRoute
      && (!hasRequestCredentials || isPublicConfirmation)
      && !newResponse.headers.has('set-cookie')
      && ['GET', 'HEAD'].includes(context.request.method)
      && newResponse.status >= 200
      && newResponse.status < 300
      && newResponse.headers.get('content-type')?.includes('text/html');
    newResponse.headers.set(
      'Cache-Control',
      isPublicHtmlResponse
        ? isPublicConfirmation ? CONFIRMATION_CACHE_CONTROL : PUBLIC_CACHE_CONTROL
        : PRIVATE_CACHE_CONTROL,
    );
    return newResponse;
  };

  if (isMovedProductRoute) {
    return withResponsePolicy(context.redirect('https://iconi.in', 301));
  }

  if (isUsaDirectory || isNewYearOffer || isPublicTool) {
    return withResponsePolicy(await next());
  }

  if (!isProtectedAppRoute && !isPublicContent && !hasAgreementAccess && !isAuthCallback) {
    return withResponsePolicy(await next());
  }

  const authResponseHeaders: Record<string, string> = {};
  let supabase: ReturnType<typeof getServerClient>;
  try {
    supabase = getServerClient(context.request, context.cookies, authResponseHeaders, env);
  } catch (error) {
    console.error('Unable to initialize Supabase:', error);
    if (isPublicContent) return withResponsePolicy(await next());
    if (hasAgreementAccess) {
      return withResponsePolicy(new Response(
        'Agreement data is temporarily unavailable. Please try again shortly.',
        {
          status: 503,
          headers: { 'Content-Type': 'text/plain; charset=utf-8' },
        },
      ));
    }
    return withResponsePolicy(authUnavailableResponse());
  }
  const withAuthHeaders = (response: Response) => withResponsePolicy(response, authResponseHeaders);

  context.locals.supabase = supabase;

  if (isPublicContent || hasAgreementAccess || isAuthCallback) {
    return withAuthHeaders(await next());
  }

  let user: Awaited<ReturnType<typeof supabase.auth.getUser>>['data']['user'];
  let authError: Awaited<ReturnType<typeof supabase.auth.getUser>>['error'];
  try {
    const result = await supabase.auth.getUser();
    user = result.data.user;
    authError = result.error;
  } catch (error) {
    console.error('Unable to verify dashboard session:', error);
    return withAuthHeaders(authUnavailableResponse());
  }

  if (authError && authError.name !== 'AuthSessionMissingError' && authError.status !== 401) {
    console.error('Dashboard session verification failed:', authError);
    return withAuthHeaders(authUnavailableResponse());
  }

  if (!user) {
    if (isProtectedApi) return withAuthHeaders(apiAuthRequiredResponse());
    return withAuthHeaders(context.redirect('/login'));
  }

  context.locals.user = user;

  if (allowedRoles) {
    let profileRole;
    try {
      profileRole = await getOrCreateProfileRole(supabase, user);
    } catch (error) {
      console.error('Unable to load dashboard profile:', error);
      return withAuthHeaders(context.redirect('/login?authError=profile'));
    }

    context.locals.userRole = profileRole;
    if (!allowedRoles.includes(profileRole)) {
      return withAuthHeaders(context.redirect(getDashboardPath(profileRole, user.user_metadata?.role)));
    }
  }

  return withAuthHeaders(await next());
});

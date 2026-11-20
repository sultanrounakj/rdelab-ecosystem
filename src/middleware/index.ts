import { defineMiddleware } from 'astro:middleware';
import { getServerClient } from '../lib/supabase';

export const onRequest = defineMiddleware(async (context, next) => {
  const isDashboard = context.url.pathname.startsWith('/dashboard/');
  const isDirectory = context.url.pathname === '/directory' || context.url.pathname === '/directory/';
  const isBlog = context.url.pathname === '/blog' || context.url.pathname.startsWith('/blog/');
  const isPublicContent = isDirectory || isBlog;

  if (!isDashboard && !isPublicContent) {
    return next();
  }

  const authResponseHeaders: Record<string, string> = {};
  let supabase: ReturnType<typeof getServerClient>;
  try {
    supabase = getServerClient(context.request, context.cookies, authResponseHeaders);
  } catch (error) {
    if (!isPublicContent) throw error;
    console.error('Unable to initialize Supabase for public content:', error);
    return next();
  }
  const withAuthHeaders = (response: Response) => {
    Object.entries(authResponseHeaders).forEach(([name, value]) => {
      response.headers.set(name, value);
    });
    return response;
  };

  context.locals.supabase = supabase;

  if (isPublicContent) {
    return withAuthHeaders(await next());
  }

  const { data: { user }, error } = await supabase.auth.getUser();

  if (error && error.name !== 'AuthSessionMissingError' && error.status !== 401) {
    throw error;
  }

  if (!user) {
    return withAuthHeaders(context.redirect('/login'));
  }

  context.locals.user = user;

  const requestedRole = context.url.pathname.split('/')[2];
  if (requestedRole === 'admin') {
    const { data: profile, error: roleError } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .maybeSingle();

    if (roleError) {
      console.error('Unable to verify dashboard role:', roleError);
      return withAuthHeaders(context.redirect('/login'));
    }

    if (profile?.role !== 'admin') {
      const dashboardRoles = new Set(['student', 'genz', 'client']);
      const role = profile?.role;
      return withAuthHeaders(context.redirect(role && dashboardRoles.has(role) ? `/dashboard/${role}` : '/login'));
    }
  }

  return withAuthHeaders(await next());
});

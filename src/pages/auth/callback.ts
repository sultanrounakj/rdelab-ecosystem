import type { APIRoute } from 'astro';
import { getDashboardPath } from '../../lib/auth-role';

export const prerender = false;

export const GET: APIRoute = async ({ url, locals, redirect }) => {
  const supabase = locals.supabase;
  if (!supabase) return redirect('/login?authError=callback');

  if (url.searchParams.has('error')) {
    return redirect('/login?authError=provider');
  }

  const code = url.searchParams.get('code');
  if (!code) return redirect('/login?authError=callback');

  try {
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (error || !data.user) {
      if (error) console.error('OAuth callback exchange failed:', error);
      return redirect('/login?authError=provider');
    }

    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', data.user.id)
      .maybeSingle();

    if (profileError) {
      console.error('OAuth profile lookup failed:', profileError);
      return redirect('/login?authError=profile');
    }

    return redirect(getDashboardPath(profile?.role, data.user.user_metadata?.role));
  } catch (error) {
    console.error('OAuth callback failed:', error);
    return redirect('/login?authError=provider');
  }
};

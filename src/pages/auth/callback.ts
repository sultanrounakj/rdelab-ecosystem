import type { APIRoute } from 'astro';
import { getDashboardPath } from '../../lib/auth-role';

export const prerender = false;

export const GET: APIRoute = async ({ url, locals, redirect }) => {
  const supabase = locals.supabase;
  if (!supabase) return redirect('/login?authError=callback');

  const isPasswordRecovery = url.searchParams.get('next') === '/reset-password';
  if (url.searchParams.has('error')) {
    return redirect(isPasswordRecovery ? '/forgot-password?error=link' : '/login?authError=provider');
  }

  const tokenHash = url.searchParams.get('token_hash');
  if (isPasswordRecovery && tokenHash && url.searchParams.get('type') === 'recovery') {
    try {
      const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type: 'recovery' });
      if (error) {
        console.error('Password recovery token verification failed:', error);
        return redirect('/forgot-password?error=link');
      }

      return redirect('/reset-password');
    } catch (error) {
      console.error('Password recovery callback failed:', error);
      return redirect('/forgot-password?error=link');
    }
  }

  const code = url.searchParams.get('code');
  if (!code) return redirect(isPasswordRecovery ? '/forgot-password?error=link' : '/login?authError=callback');

  try {
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (error || !data.user) {
      if (error) console.error('OAuth callback exchange failed:', error);
      return redirect(isPasswordRecovery ? '/forgot-password?error=link' : '/login?authError=provider');
    }

    if (isPasswordRecovery) return redirect('/reset-password');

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
    return redirect(isPasswordRecovery ? '/forgot-password?error=link' : '/login?authError=provider');
  }
};

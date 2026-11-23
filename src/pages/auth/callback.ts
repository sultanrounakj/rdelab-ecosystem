import type { APIRoute } from 'astro';
import { getDashboardPath } from '../../lib/auth-role';
import { getSafeNextPath } from '../../lib/auth-redirect';
import { getOrCreateProfileRole, ProfileLoadError } from '../../lib/profile';

export const prerender = false;

export const GET: APIRoute = async ({ url, locals, redirect }) => {
  const supabase = locals.supabase;
  if (!supabase) return redirect('/login?authError=callback');

  const isPasswordRecovery = url.searchParams.get('next') === '/reset-password';
  const socialNext = url.searchParams.has('next') && !isPasswordRecovery
    ? getSafeNextPath(url.searchParams.get('next'))
    : null;
  const socialErrorPath = (error: 'provider' | 'profile' | 'callback') => socialNext
    ? `/social/auth?mode=login&next=${encodeURIComponent(socialNext)}&authError=${error}`
    : `/login?authError=${error}`;
  if (url.searchParams.has('error')) {
    return redirect(isPasswordRecovery ? '/forgot-password?error=link' : socialErrorPath('provider'));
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
  if (!code) return redirect(isPasswordRecovery ? '/forgot-password?error=link' : socialErrorPath('callback'));

  try {
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (error || !data.user) {
      if (error) console.error('OAuth callback exchange failed:', error);
      return redirect(isPasswordRecovery ? '/forgot-password?error=link' : socialErrorPath('provider'));
    }

    if (isPasswordRecovery) return redirect('/reset-password');

    const { data: sessionData, error: sessionError } = await supabase.auth.getUser();
    if (sessionError || !sessionData.user) {
      if (sessionError) console.error('OAuth session verification failed:', sessionError);
      return redirect(socialErrorPath('provider'));
    }

    const profileRole = await getOrCreateProfileRole(supabase, sessionData.user);
    return redirect(socialNext ?? getDashboardPath(profileRole, sessionData.user.user_metadata?.role));
  } catch (error) {
    if (error instanceof ProfileLoadError) return redirect(socialErrorPath('profile'));
    console.error('OAuth callback failed:', error);
    return redirect(isPasswordRecovery ? '/forgot-password?error=link' : socialErrorPath('provider'));
  }
};

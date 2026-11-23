import type { APIRoute } from 'astro';

export const prerender = false;

const json = (body: Record<string, string>, status: number) => new Response(JSON.stringify(body), {
  status,
  headers: {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'private, no-store, max-age=0',
  },
});

export const GET: APIRoute = async ({ locals, url }) => {
  const supabase = locals.supabase;
  const user = locals.user;
  if (!supabase || !user) return json({ error: 'Sign in to continue.' }, 401);

  const userId = url.searchParams.get('userId') ?? '';
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(userId)) {
    return json({ error: 'A valid account is required.' }, 400);
  }

  try {
    const { data: viewer, error: viewerError } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .maybeSingle();

    if (viewerError) throw viewerError;
    if (viewer?.role !== 'admin' && viewer?.role !== 'super_admin') {
      return json({ error: 'You do not have permission to view this photo.' }, 403);
    }

    const { data: targetProfile, error: targetError } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', userId)
      .maybeSingle();

    if (targetError) throw targetError;
    if (!targetProfile || !['student', 'client', 'vendor', 'genz'].includes(targetProfile.role)) {
      return json({ error: 'The account does not have a profile photo.' }, 404);
    }

    let photoPath: string | null = null;
    if (targetProfile.role === 'student') {
      const { data, error } = await supabase.from('student_profiles').select('profile_photo_path').eq('user_id', userId).maybeSingle();
      if (error) throw error;
      photoPath = data?.profile_photo_path ?? null;
    } else if (targetProfile.role === 'client') {
      const { data, error } = await supabase.from('client_profiles').select('profile_photo_path').eq('user_id', userId).maybeSingle();
      if (error) throw error;
      photoPath = data?.profile_photo_path ?? null;
    } else if (targetProfile.role === 'vendor') {
      const { data, error } = await supabase.from('vendor_profiles').select('profile_photo_path').eq('user_id', userId).maybeSingle();
      if (error) throw error;
      photoPath = data?.profile_photo_path ?? null;
    } else {
      const { data, error } = await supabase.from('genz_profiles').select('profile_photo_path').eq('user_id', userId).maybeSingle();
      if (error) throw error;
      photoPath = data?.profile_photo_path ?? null;
    }

    if (!photoPath) {
      return json({ error: 'No profile photo is available for this account.' }, 404);
    }

    const { data: signedPhoto, error: photoError } = await supabase.storage
      .from('account-photos')
      .createSignedUrl(photoPath, 60);

    if (photoError) throw photoError;
    return json({ url: signedPhoto.signedUrl }, 200);
  } catch (error) {
    console.error('Unable to create an admin account photo link:', error);
    return json({ error: 'The photo is temporarily unavailable. Please try again.' }, 500);
  }
};

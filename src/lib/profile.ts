import type { User } from '@supabase/supabase-js';
import type { getBrowserClient } from './supabase';
import type { ProfileRole } from '../types/supabase';

type ProfileClient = ReturnType<typeof getBrowserClient>;

export class ProfileLoadError extends Error {
  constructor() {
    super('Your account is signed in, but its profile could not be loaded.');
    this.name = 'ProfileLoadError';
  }
}

function getFallbackRole(metadataRole: unknown): Extract<ProfileRole, 'student' | 'genz' | 'client' | 'vendor'> {
  if (metadataRole === 'student' || metadataRole === 'client' || metadataRole === 'genz' || metadataRole === 'vendor') {
    return metadataRole;
  }
  return 'genz';
}

export async function getOrCreateProfileRole(client: ProfileClient, user: User): Promise<ProfileRole> {
  let existingRole: ProfileRole | null = null;

  try {
    const { data: profile, error } = await client
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .maybeSingle();
    if (error && error.code !== 'PGRST116') {
      console.error('Profile lookup failed:', error);
      throw new ProfileLoadError();
    }
    existingRole = profile?.role ?? null;
  } catch (error) {
    if (error instanceof ProfileLoadError) throw error;
    console.error('Profile lookup failed:', error);
    throw new ProfileLoadError();
  }
  if (existingRole) return existingRole;

  const metadata = user.user_metadata;
  const fullName = typeof metadata.full_name === 'string'
    ? metadata.full_name
    : typeof metadata.name === 'string'
      ? metadata.name
      : null;

  try {
    const { data: createdProfile, error: upsertError } = await client
      .from('profiles')
      .upsert({
        id: user.id,
        role: getFallbackRole(metadata.role),
        full_name: fullName,
        email: user.email ?? null,
        avatar_url: typeof metadata.avatar_url === 'string' ? metadata.avatar_url : null,
      }, { onConflict: 'id' })
      .select('role')
      .single();

    if (upsertError) {
      console.error('Fallback profile upsert failed:', upsertError);
      throw new ProfileLoadError();
    }
    if (!createdProfile?.role) {
      console.error('Fallback profile upsert returned no profile role.');
      throw new ProfileLoadError();
    }
    return createdProfile.role;
  } catch (error) {
    if (error instanceof ProfileLoadError) throw error;
    console.error('Fallback profile upsert failed:', error);
    throw new ProfileLoadError();
  }
}

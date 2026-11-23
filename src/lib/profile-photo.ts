import type { getBrowserClient } from './supabase';

type BrowserClient = ReturnType<typeof getBrowserClient>;
export type AccountPhotoRole = 'student' | 'client' | 'vendor' | 'genz';

const MAX_PHOTO_SIZE = 5 * 1024 * 1024;
const photoExtensions: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

async function getCurrentPhotoPath(client: BrowserClient, userId: string, role: AccountPhotoRole) {
  if (role === 'student') {
    const { data, error } = await client.from('student_profiles').select('profile_photo_path').eq('user_id', userId).maybeSingle();
    if (error) throw new Error('Your account profile could not be loaded. Please try again.');
    return data ? { path: data.profile_photo_path } : null;
  }
  if (role === 'client') {
    const { data, error } = await client.from('client_profiles').select('profile_photo_path').eq('user_id', userId).maybeSingle();
    if (error) throw new Error('Your account profile could not be loaded. Please try again.');
    return data ? { path: data.profile_photo_path } : null;
  }
  if (role === 'vendor') {
    const { data, error } = await client.from('vendor_profiles').select('profile_photo_path').eq('user_id', userId).maybeSingle();
    if (error) throw new Error('Your account profile could not be loaded. Please try again.');
    return data ? { path: data.profile_photo_path } : null;
  }
  const { data, error } = await client.from('genz_profiles').select('profile_photo_path').eq('user_id', userId).maybeSingle();
  if (error) throw new Error('Your account profile could not be loaded. Please try again.');
  return data ? { path: data.profile_photo_path } : null;
}

async function setProfilePhotoPath(client: BrowserClient, userId: string, role: AccountPhotoRole, path: string) {
  if (role === 'student') {
    const { data, error } = await client.from('student_profiles').update({ profile_photo_path: path, updated_at: new Date().toISOString() }).eq('user_id', userId).select('user_id').maybeSingle();
    if (error) throw error;
    return Boolean(data);
  }
  if (role === 'client') {
    const { data, error } = await client.from('client_profiles').update({ profile_photo_path: path, updated_at: new Date().toISOString() }).eq('user_id', userId).select('user_id').maybeSingle();
    if (error) throw error;
    return Boolean(data);
  }
  if (role === 'vendor') {
    const { data, error } = await client.from('vendor_profiles').update({ profile_photo_path: path, updated_at: new Date().toISOString() }).eq('user_id', userId).select('user_id').maybeSingle();
    if (error) throw error;
    return Boolean(data);
  }
  const { data, error } = await client.from('genz_profiles').update({ profile_photo_path: path, updated_at: new Date().toISOString() }).eq('user_id', userId).select('user_id').maybeSingle();
  if (error) throw error;
  return Boolean(data);
}

export async function uploadAccountPhoto(client: BrowserClient, userId: string, role: AccountPhotoRole, file: File) {
  const extension = photoExtensions[file.type];
  if (!extension) {
    throw new Error('Choose a JPG, PNG, or WebP photo.');
  }
  if (file.size > MAX_PHOTO_SIZE) {
    throw new Error('Photo must be 5 MB or smaller.');
  }
  if (file.size === 0) {
    throw new Error('The selected photo is empty. Choose another image.');
  }

  const currentProfile = await getCurrentPhotoPath(client, userId, role);
  if (!currentProfile) throw new Error('Your account profile is not ready yet. Please refresh and try again.');

  const path = `${userId}/${crypto.randomUUID()}.${extension}`;
  const { error: uploadError } = await client.storage
    .from('account-photos')
    .upload(path, file, { contentType: file.type, upsert: false });

  if (uploadError) {
    throw new Error('The photo could not be uploaded. Check your connection and try again.');
  }

  let photoSaved: boolean;
  try {
    photoSaved = await setProfilePhotoPath(client, userId, role, path);
  } catch (error) {
    const { error: cleanupError } = await client.storage.from('account-photos').remove([path]);
    if (cleanupError) console.error('Failed to remove an unlinked account photo:', cleanupError);
    console.error('Failed to link an account photo:', error);
    throw new Error('The photo uploaded but could not be linked to your profile. Please try again.');
  }

  if (!photoSaved) {
    const { error: cleanupError } = await client.storage.from('account-photos').remove([path]);
    if (cleanupError) console.error('Failed to remove an unlinked account photo:', cleanupError);
    throw new Error('The photo uploaded but could not be linked to your profile. Please try again.');
  }

  if (currentProfile.path) {
    const { error: removeError } = await client.storage.from('account-photos').remove([currentProfile.path]);
    if (removeError) console.error('Failed to remove the previous account photo:', removeError);
  }
}

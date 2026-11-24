import { getBrowserClient } from '../lib/supabase';

let browserClient;

export function getSupabaseClient() {
  if (typeof window === 'undefined') {
    throw new Error('The Supabase browser client is only available in a browser.');
  }
  browserClient ??= getBrowserClient();
  return browserClient;
}

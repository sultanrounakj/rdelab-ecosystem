/// <reference types="astro/client" />

import type { User } from '@supabase/supabase-js';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from './types/supabase';

declare global {
  interface ImportMetaEnv {
    readonly PUBLIC_ADSENSE_ENABLED?: string;
    readonly PUBLIC_ADSENSE_CLIENT_ID?: string;
    readonly PUBLIC_ADSENSE_CONTENT_SLOT_ID?: string;
  }

  namespace App {
    interface Locals {
      user?: User;
      supabase?: SupabaseClient<Database>;
    }
  }
}

export {};

/// <reference types="astro/client" />

import type { User } from '@supabase/supabase-js';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database, ProfileRole } from './types/supabase';

declare global {
  interface Env {
    PUBLIC_SUPABASE_URL: string;
    PUBLIC_SUPABASE_ANON_KEY: string;
  }

  interface ImportMetaEnv {
    readonly PUBLIC_ADSENSE_ENABLED?: string;
    readonly PUBLIC_ADSENSE_CLIENT_ID?: string;
    readonly PUBLIC_ADSENSE_CONTENT_SLOT_ID?: string;
  }

  namespace App {
    interface Locals {
      user?: User;
      userRole?: ProfileRole;
      supabase?: SupabaseClient<Database>;
    }
  }
}

export {};

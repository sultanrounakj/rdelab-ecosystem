/// <reference types="astro/client" />

import type { User } from '@supabase/supabase-js';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database, ProfileRole } from './types/supabase';

declare global {
  interface Env {
    PUBLIC_SUPABASE_URL: string;
    PUBLIC_SUPABASE_ANON_KEY: string;
    HUNTER_API_KEY?: string;
    RAPIDAPI_KEY?: string;
    SUPABASE_SERVICE_ROLE_KEY?: string;
  }

  interface ImportMetaEnv {
    readonly PUBLIC_SUPABASE_URL?: string;
    readonly PUBLIC_ADSENSE_ENABLED?: string;
    readonly PUBLIC_ADSENSE_CLIENT_ID?: string;
    readonly PUBLIC_ADSENSE_CONTENT_SLOT_ID?: string;
    readonly SUPABASE_SERVICE_ROLE_KEY?: string;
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

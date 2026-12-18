/// <reference types="astro/client" />

import type { User } from '@supabase/supabase-js';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database, ProfileRole } from './types/supabase';

declare global {
  interface Env {
    PUBLIC_SUPABASE_URL: string;
    PUBLIC_SUPABASE_ANON_KEY: string;
    SUPABASE_URL?: string;
    HUNTER_API_KEY?: string;
    RAPIDAPI_KEY?: string;
    RESEND_API_KEY?: string;
    LAUNCHDESK_ADMIN_EMAIL?: string;
    LAUNCHDESK_FROM_EMAIL?: string;
    LAUNCHDESK_IP_SALT?: string;
  }

  interface ImportMetaEnv {
    readonly PUBLIC_SUPABASE_URL?: string;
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

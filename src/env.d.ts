/// <reference types="astro/client" />

import type { User } from '@supabase/supabase-js';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database, ProfileRole } from './types/supabase';

declare global {
  interface Env {
    PUBLIC_SUPABASE_URL: string;
    PUBLIC_SUPABASE_ANON_KEY: string;
    SUPABASE_SERVICE_ROLE_KEY?: string;
    RAZORPAY_KEY_ID?: string;
    RAZORPAY_KEY_SECRET?: string;
    RAZORPAY_WEBHOOK_SECRET?: string;
    RAZORPAY_PRO_PASS_PLAN_ID?: string;
    LEMONSQUEEZY_API_KEY?: string;
    LEMONSQUEEZY_STORE_ID?: string;
    LEMONSQUEEZY_WEBHOOK_SECRET?: string;
    LEMONSQUEEZY_VARIANT_GEMS_150?: string;
    LEMONSQUEEZY_VARIANT_GEMS_500?: string;
    LEMONSQUEEZY_VARIANT_GEMS_1200?: string;
    LEMONSQUEEZY_VARIANT_PRO_PASS_MONTHLY?: string;
  }

  interface ImportMetaEnv {
    readonly PUBLIC_SUPABASE_URL?: string;
    readonly PUBLIC_ADSENSE_ENABLED?: string;
    readonly PUBLIC_ADSENSE_CLIENT_ID?: string;
    readonly PUBLIC_ADSENSE_CONTENT_SLOT_ID?: string;
    readonly SUPABASE_SERVICE_ROLE_KEY?: string;
    readonly RAZORPAY_KEY_ID?: string;
    readonly RAZORPAY_KEY_SECRET?: string;
    readonly RAZORPAY_WEBHOOK_SECRET?: string;
    readonly RAZORPAY_PRO_PASS_PLAN_ID?: string;
    readonly LEMONSQUEEZY_API_KEY?: string;
    readonly LEMONSQUEEZY_STORE_ID?: string;
    readonly LEMONSQUEEZY_WEBHOOK_SECRET?: string;
    readonly LEMONSQUEEZY_VARIANT_GEMS_150?: string;
    readonly LEMONSQUEEZY_VARIANT_GEMS_500?: string;
    readonly LEMONSQUEEZY_VARIANT_GEMS_1200?: string;
    readonly LEMONSQUEEZY_VARIANT_PRO_PASS_MONTHLY?: string;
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

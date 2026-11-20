/// <reference types="astro/client" />

import type { User } from '@supabase/supabase-js';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from './types/supabase';

declare global {
  namespace App {
    interface Locals {
      user?: User;
      supabase?: SupabaseClient<Database>;
    }
  }
}

export {};

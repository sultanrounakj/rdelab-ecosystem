export type ProfileRole = 'student' | 'genz' | 'client' | 'vendor' | 'admin' | 'super_admin';
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

type TableDefinition<Row, Insert, Update, Relationships = []> = {
  Row: Row;
  Insert: Insert;
  Update: Update;
  Relationships: Relationships;
};

type ProfileRow = {
  id: string;
  role: ProfileRole;
  full_name: string | null;
  email: string | null;
  status: string | null;
  avatar_url: string | null;
  country_code: string | null;
  created_at: string;
};

type StudentProfileRow = {
  user_id: string;
  phone: string;
  whatsapp_phone: string | null;
  country: string;
  state_region: string | null;
  city: string;
  postal_code: string | null;
  address: string;
  current_class: string;
  institution: string | null;
  curriculum: string | null;
  guardian_name: string | null;
  guardian_phone: string | null;
  profile_photo_path: string | null;
  created_at: string;
  updated_at: string;
};

type ClientProfileRow = {
  user_id: string;
  phone: string;
  whatsapp_phone: string | null;
  country: string;
  state_region: string | null;
  city: string;
  postal_code: string | null;
  address: string | null;
  company_name: string;
  job_title: string | null;
  industry: string;
  website: string | null;
  company_size: string;
  project_interest: string;
  project_budget: string;
  target_timeline: string;
  profile_photo_path: string | null;
  created_at: string;
  updated_at: string;
};

type VendorProfileRow = {
  user_id: string;
  phone: string;
  whatsapp_phone: string | null;
  country: string;
  state_region: string | null;
  city: string;
  postal_code: string | null;
  address: string | null;
  vendor_type: string;
  business_name: string;
  industry: string;
  services: string;
  portfolio_url: string | null;
  years_experience: string | null;
  team_size: string;
  service_regions: string;
  working_languages: string | null;
  profile_photo_path: string | null;
  created_at: string;
  updated_at: string;
};

type GenzProfileRow = {
  user_id: string;
  phone: string;
  whatsapp_phone: string | null;
  country: string;
  state_region: string | null;
  city: string;
  postal_code: string | null;
  address: string | null;
  age_range: string;
  interests: string;
  learning_goal: string | null;
  guardian_name: string | null;
  guardian_email: string | null;
  profile_photo_path: string | null;
  created_at: string;
  updated_at: string;
};

type ProjectRow = {
  id: string;
  client_id: string;
  title: string;
  status: string;
  progress: number;
  budget: number;
  created_at: string;
};

type DisputeRow = {
  id: string;
  status: string;
};

type LeadRow = {
  id: string;
  client_id: string | null;
  name: string;
  email: string;
  phone?: string | null;
  city?: string | null;
  industry?: string | null;
  source: string | null;
  status: string;
  company: string | null;
  country: string | null;
  service: string | null;
  education?: string | null;
  interested_course?: string | null;
  budget: string | null;
  message: string | null;
  created_at: string;
};

type ContactRequestRow = {
  id: string;
  name: string;
  email: string;
  company: string | null;
  budget: string;
  message: string;
  status: string;
  created_at: string;
};

type JobRow = {
  id: string;
  title: string;
  company: string;
  company_name?: string | null;
  location: string;
  country_code: string | null;
  description: string;
  created_at: string;
};

type ScholarshipRow = {
  id: string;
  title: string;
  provider: string;
  country: string | null;
  amount: string;
  country_code: string | null;
  deadline: string;
  source?: string | null;
  status?: string;
  created_at: string;
};

type InstitutionRow = {
  id: string;
  name: string;
  type: string;
  location?: string | null;
  country: string | null;
  city: string | null;
  source: string | null;
  is_verified: boolean;
  created_at: string;
};

type B2BClientRow = {
  id: string;
  company_name: string;
  email: string;
  subscription_tier: string;
  status: string;
  created_at: string;
};

type AdmissionLeadRow = {
  id: string;
  student_name: string;
  email: string;
  phone: string | null;
  current_education: string | null;
  interested_course: string | null;
  status: string;
  created_at: string;
};

type VerticalRow = {
  id: string;
  name: string;
  icon: string;
  description: string;
  country_code: string;
  created_at: string;
};

type BlogRow = {
  id: string;
  slug: string;
  title: string;
  status: string;
  category?: string | null;
  excerpt?: string | null;
  summary?: string | null;
  description?: string | null;
  content?: string | null;
  body?: string | null;
  markdown?: string | null;
  image?: string | null;
  image_url?: string | null;
  cover_image?: string | null;
  cover_image_url?: string | null;
  image_alt?: string | null;
  author?: string | null;
  author_name?: string | null;
  author_avatar_url?: string | null;
  author_role?: string | null;
  author_title?: string | null;
  published_at?: string | null;
  created_at: string;
};

type WebsitePageRow = {
  slug: string;
  hero_title: string;
  hero_desc: string;
  meta_title: string;
  meta_desc: string;
  meta_keywords: string;
  updated_at: string;
  updated_by: string | null;
};

type AIChatRow = {
  id: string;
  user_id: string;
  role?: string | null;
  sender?: string | null;
  persona?: string | null;
  ai_mate?: string | null;
  content?: string | null;
  message?: string | null;
  created_at: string;
};

type AgreementRow = {
  agreement_id: string;
  access_token_hash: string;
  client: Json;
  project: Json;
  pricing: Json;
  created_at: string;
};

type ScanHistoryRow = {
  id: string;
  user_id: string;
  target_url: string;
  created_at: string;
  status: 'started' | 'success' | 'error';
};

type SocialSettingsRow = {
  user_id: string;
  settings: Json;
  updated_at: string;
};

type SocialConnectionRow = {
  id: string;
  follower_id: string;
  followee_id: string;
  status: 'pending' | 'accepted';
  inner_circle: boolean;
  muted_until: string | null;
  created_at: string;
};

type SocialBlockRow = {
  blocker_id: string;
  blocked_id: string;
  created_at: string;
};

export interface Database {
  public: {
    Tables: {
      profiles: TableDefinition<
        ProfileRow,
        {
          id: string;
          role?: ProfileRole;
          full_name?: string | null;
          email?: string | null;
          status?: string | null;
          avatar_url?: string | null;
          country_code?: string | null;
          created_at?: string;
        },
        Partial<{
          id: string;
          role: ProfileRole;
          full_name: string | null;
          email: string | null;
          status: string | null;
          avatar_url: string | null;
          country_code: string | null;
          created_at: string;
        }>
      >;
      student_profiles: TableDefinition<
        StudentProfileRow,
        Partial<StudentProfileRow> & Pick<StudentProfileRow, 'user_id' | 'phone' | 'country' | 'city' | 'address' | 'current_class'>,
        Partial<StudentProfileRow>
      >;
      client_profiles: TableDefinition<
        ClientProfileRow,
        Partial<ClientProfileRow> & Pick<ClientProfileRow, 'user_id' | 'phone' | 'country' | 'city' | 'company_name' | 'industry' | 'company_size' | 'project_interest' | 'project_budget' | 'target_timeline'>,
        Partial<ClientProfileRow>
      >;
      vendor_profiles: TableDefinition<
        VendorProfileRow,
        Partial<VendorProfileRow> & Pick<VendorProfileRow, 'user_id' | 'phone' | 'country' | 'city' | 'vendor_type' | 'business_name' | 'industry' | 'services' | 'team_size' | 'service_regions'>,
        Partial<VendorProfileRow>
      >;
      genz_profiles: TableDefinition<
        GenzProfileRow,
        Partial<GenzProfileRow> & Pick<GenzProfileRow, 'user_id' | 'phone' | 'country' | 'city' | 'age_range' | 'interests'>,
        Partial<GenzProfileRow>
      >;
      social_settings: TableDefinition<
        SocialSettingsRow,
        { user_id: string; settings?: Json; updated_at?: string },
        Partial<SocialSettingsRow>
      >;
      social_connections: TableDefinition<
        SocialConnectionRow,
        Partial<SocialConnectionRow> & Pick<SocialConnectionRow, 'follower_id' | 'followee_id' | 'status'>,
        Partial<SocialConnectionRow>
      >;
      social_blocks: TableDefinition<
        SocialBlockRow,
        Pick<SocialBlockRow, 'blocker_id' | 'blocked_id'> & Partial<Pick<SocialBlockRow, 'created_at'>>,
        Partial<SocialBlockRow>
      >;
      projects: TableDefinition<
        ProjectRow,
        {
          id?: string;
          client_id: string;
          title: string;
          status?: string;
          progress?: number;
          budget?: number;
          created_at?: string;
        },
        Partial<{
          id: string;
          client_id: string;
          title: string;
          status: string;
          progress: number;
          budget: number;
          created_at: string;
        }>,
        [{
          foreignKeyName: 'projects_client_id_fkey';
          columns: ['client_id'];
          isOneToOne: false;
          referencedRelation: 'profiles';
          referencedColumns: ['id'];
        }]
      >;
      disputes: TableDefinition<
        DisputeRow,
        Partial<DisputeRow>,
        Partial<DisputeRow>
      >;
      b2b_clients: TableDefinition<
        B2BClientRow,
        Partial<B2BClientRow>,
        Partial<B2BClientRow>
      >;
      admission_leads: TableDefinition<
        AdmissionLeadRow,
        Partial<AdmissionLeadRow>,
        Partial<AdmissionLeadRow>
      >;
      leads: TableDefinition<
        LeadRow,
        {
          id?: string;
          client_id: string | null;
          name: string;
          email: string;
          phone?: string | null;
          city?: string | null;
          industry?: string | null;
          source?: string | null;
          status?: string;
          company?: string | null;
          country?: string | null;
          service?: string | null;
          budget?: string | null;
          message?: string | null;
          created_at?: string;
        },
        Partial<{
          id: string;
          client_id: string | null;
          name: string;
          email: string;
          source: string | null;
          status: string;
          company: string | null;
          country: string | null;
          service: string | null;
          budget: string | null;
          message: string | null;
          created_at: string;
        }>,
        [{
          foreignKeyName: 'leads_client_id_fkey';
          columns: ['client_id'];
          isOneToOne: false;
          referencedRelation: 'profiles';
          referencedColumns: ['id'];
        }]
      >;
      contact_requests: TableDefinition<
        ContactRequestRow,
        {
          id?: string;
          name: string;
          email: string;
          company?: string | null;
          budget: string;
          message: string;
          status?: string;
          created_at?: string;
        },
        Partial<{
          id: string;
          name: string;
          email: string;
          company: string | null;
          budget: string;
          message: string;
          status: string;
          created_at: string;
        }>
      >;
      jobs: TableDefinition<
        JobRow,
        {
          id?: string;
          title: string;
          company: string;
          location: string;
          country_code?: string | null;
          description: string;
          created_at?: string;
        },
        Partial<{
          id: string;
          title: string;
          company: string;
          location: string;
          country_code: string | null;
          description: string;
          created_at: string;
        }>
      >;
      scholarships: TableDefinition<
        ScholarshipRow,
        {
          id?: string;
          title: string;
          provider: string;
          amount: string;
          country_code?: string | null;
          deadline: string;
          source?: string | null;
          status?: string;
          created_at?: string;
        },
        Partial<{
          id: string;
          title: string;
          provider: string;
          amount: string;
          country_code: string | null;
          deadline: string;
          source: string | null;
          status: string;
          created_at: string;
        }>
      >;
      institutions: TableDefinition<
        InstitutionRow,
        Partial<InstitutionRow>,
        Partial<InstitutionRow>
      >;
      verticals: TableDefinition<
        VerticalRow,
        {
          id?: string;
          name: string;
          icon: string;
          description: string;
          country_code?: string;
          created_at?: string;
        },
        Partial<{
          id: string;
          name: string;
          icon: string;
          description: string;
          country_code: string;
          created_at: string;
        }>
      >;
      blogs: TableDefinition<BlogRow, Partial<BlogRow>, Partial<BlogRow>>;
      posts: TableDefinition<BlogRow, Partial<BlogRow>, Partial<BlogRow>>;
      website_pages: TableDefinition<
        WebsitePageRow,
        Partial<WebsitePageRow>,
        Partial<WebsitePageRow>
      >;
      ai_chats: TableDefinition<AIChatRow, Partial<AIChatRow>, Partial<AIChatRow>>;
      agreements: TableDefinition<
        AgreementRow,
        Omit<AgreementRow, 'created_at'> & { created_at?: string },
        Partial<AgreementRow>
      >;
      scan_history: TableDefinition<ScanHistoryRow, never, never>;
      player_profiles: TableDefinition<
        {
          user_id: string;
          username: string | null;
          gems_balance: number;
          gems_spent_total: number;
          xp_total: number;
          rank_tier: string;
          streak_days: number;
          last_streak_date: string | null;
          is_pro_pass: boolean;
          pro_expires_at: string | null;
          adaptive_state: Json;
          updated_at: string;
        },
        {
          user_id: string;
          username?: string | null;
          xp_total?: number;
          rank_tier?: string;
          streak_days?: number;
          last_streak_date?: string | null;
          adaptive_state?: Json;
          updated_at?: string;
        },
        Partial<{
          user_id: string;
          username: string | null;
          xp_total: number;
          rank_tier: string;
          streak_days: number;
          last_streak_date: string | null;
          adaptive_state: Json;
          updated_at: string;
        }>
      >;
      campus_wings: TableDefinition<
        {
          id: string;
          user_id: string;
          wing_key: string;
          level: number;
          build_ends_at: string | null;
          updated_at: string;
        },
        {
          id?: string;
          user_id: string;
          wing_key: string;
          level?: number;
          build_ends_at?: string | null;
          updated_at?: string;
        },
        Partial<{
          id: string;
          user_id: string;
          wing_key: string;
          level: number;
          build_ends_at: string | null;
          updated_at: string;
        }>
      >;
      game_progress: TableDefinition<
        {
          id: string;
          user_id: string;
          game_slug: string;
          best_score: number;
          highest_level: number;
          last_daily_seed: string | null;
          stats: Json;
          updated_at: string;
        },
        {
          id?: string;
          user_id: string;
          game_slug: string;
          best_score?: number;
          highest_level?: number;
          last_daily_seed?: string | null;
          stats?: Json;
          updated_at?: string;
        },
        Partial<{
          id: string;
          user_id: string;
          game_slug: string;
          best_score: number;
          highest_level: number;
          last_daily_seed: string | null;
          stats: Json;
          updated_at: string;
        }>
      >;
      gem_ledger: TableDefinition<
        {
          id: string;
          user_id: string;
          delta_gems: number;
          balance_after: number;
          reason: string;
          reference_id: string;
          created_at: string;
        },
        never,
        never
      >;
      razorpay_payment_receipts: TableDefinition<
        {
          payment_id: string;
          user_id: string;
          order_id: string | null;
          subscription_id: string | null;
          product_id: string;
          amount_paise: number;
          settled_at: string;
        },
        never,
        never
      >;
      global_payment_receipts: TableDefinition<
        {
          transaction_id: string;
          user_id: string;
          product_id: string;
          amount_usd_cents: number;
          currency: string;
          subscription_id: string | null;
          settled_at: string;
        },
        never,
        never
      >;
      global_subscription_owners: TableDefinition<
        {
          subscription_id: string;
          user_id: string;
          variant_id: string;
          created_at: string;
        },
        never,
        never
      >;
    };
    Views: { [_ in never]: never };
    Functions: {
      get_agreement_for_access: {
        Args: {
          p_agreement_id: string;
          p_access_token_hash: string;
        };
        Returns: Array<{
          agreement_id: string;
          client: Json;
          project: Json;
          pricing: Json;
          created_at: string;
        }>;
      };
      reserve_seo_scan: {
        Args: { p_target_url: string };
        Returns: Array<{ scan_id: string; scans_remaining: number }>;
      };
      complete_seo_scan: {
        Args: { p_scan_id: string; p_status: 'success' | 'error' };
        Returns: boolean;
      };
      search_social_profiles: {
        Args: { search_text: string };
        Returns: Array<{
          user_id: string;
          display_name: string;
          handle: string | null;
          avatar_url: string | null;
        }>;
      };
      list_social_connections: {
        Args: Record<PropertyKey, never>;
        Returns: Array<{
          id: string;
          follower_id: string;
          followee_id: string;
          person_id: string;
          direction: string;
          status: string;
          inner_circle: boolean;
          muted_until: string | null;
          is_mutual: boolean;
          display_name: string;
          handle: string | null;
          avatar_url: string | null;
        }>;
      };
      list_social_blocks: {
        Args: Record<PropertyKey, never>;
        Returns: Array<{
          user_id: string;
          display_name: string;
          handle: string | null;
          avatar_url: string | null;
        }>;
      };
      follow_social_user: {
        Args: { target_user_id: string };
        Returns: string;
      };
      unfollow_social_user: {
        Args: { target_user_id: string };
        Returns: boolean;
      };
      respond_social_follow_request: {
        Args: { requester_id: string; accept_request: boolean };
        Returns: boolean;
      };
      set_social_connection_options: {
        Args: {
          target_user_id: string;
          add_to_inner_circle: boolean;
          mute_until: string | null;
        };
        Returns: boolean;
      };
      block_social_user: {
        Args: { target_user_id: string };
        Returns: boolean;
      };
      unblock_social_user: {
        Args: { target_user_id: string };
        Returns: boolean;
      };
      apply_gem_delta: {
        Args: {
          p_delta: number;
          p_reason: string;
          p_reference_id: string;
          p_user_id?: string | null;
        };
        Returns: Array<{
          balance_after: number;
          gems_spent_total: number;
          applied: boolean;
        }>;
      };
      settle_razorpay_payment: {
        Args: {
          p_user_id: string;
          p_payment_id: string;
          p_order_id: string | null;
          p_subscription_id: string | null;
          p_product_id: string;
          p_amount_paise: number;
        };
        Returns: Array<{
          applied: boolean;
          credited_gems: number;
          gems_balance: number;
          pro_expires_at: string | null;
        }>;
      };
      register_global_subscription: {
        Args: {
          p_subscription_id: string;
          p_user_id: string;
          p_variant_id: string;
        };
        Returns: undefined;
      };
      settle_global_payment: {
        Args: {
          p_transaction_id: string;
          p_user_id: string;
          p_product_id: string;
          p_amount_usd_cents: number;
          p_currency: string;
          p_subscription_id?: string | null;
        };
        Returns: Array<{
          applied: boolean;
          credited_gems: number;
          gems_balance: number;
          pro_expires_at: string | null;
        }>;
      };
    };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
}

export type ProfileRole = 'student' | 'genz' | 'client' | 'admin';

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
  avatar_url: string | null;
  country_code: string | null;
  created_at: string;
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

type LeadRow = {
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
  amount: string;
  country_code: string | null;
  deadline: string;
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
          avatar_url?: string | null;
          country_code?: string | null;
          created_at?: string;
        },
        Partial<{
          id: string;
          role: ProfileRole;
          full_name: string | null;
          email: string | null;
          avatar_url: string | null;
          country_code: string | null;
          created_at: string;
        }>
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
      leads: TableDefinition<
        LeadRow,
        {
          id?: string;
          client_id: string | null;
          name: string;
          email: string;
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
          created_at?: string;
        },
        Partial<{
          id: string;
          title: string;
          provider: string;
          amount: string;
          country_code: string | null;
          deadline: string;
          created_at: string;
        }>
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
      ai_chats: TableDefinition<AIChatRow, Partial<AIChatRow>, Partial<AIChatRow>>;
    };
    Views: { [_ in never]: never };
    Functions: { [_ in never]: never };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
}

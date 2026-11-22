import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '../types/supabase';

type BlogRow = Database['public']['Tables']['blogs']['Row'];

export type AdminBlogPage = {
  rows: BlogRow[];
  count: number;
  table: 'blogs';
};

export type BlogPost = {
  slug: string;
  title: string;
  category: string;
  status: string;
  excerpt: string;
  content: string;
  image: string;
  imageAlt: string;
  createdAt: string;
  datePublished: string;
  date: string;
  readTime: string;
  author: string;
  authorRole: string;
  authorInitials: string;
};

const fallbackImage = 'https://images.unsplash.com/photo-1677442136019-21780ecad995?auto=format&fit=crop&w=1400&q=85';
const adminBlogColumns = 'id, title, slug, content, category, status, created_at';

export async function fetchAdminBlogPage(
  supabase: SupabaseClient<Database>,
  page: number,
  pageSize: number,
): Promise<AdminBlogPage> {
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;
  const { data, error, count } = await supabase
    .from('blogs')
    .select(adminBlogColumns, { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(from, to);

  if (error) throw error;
  return { rows: data ?? [], count: count ?? 0, table: 'blogs' };
}

export async function fetchBlogRows(supabase: SupabaseClient<Database>, limit: number) {
  const { data, error } = await supabase
    .from('blogs')
    .select('*')
    .eq('status', 'published')
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error) throw error;
  return data ?? [];
}

export async function fetchBlogRow(supabase: SupabaseClient<Database>, slug: string) {
  const { data, error } = await supabase
    .from('blogs')
    .select('*')
    .eq('slug', slug)
    .eq('status', 'published')
    .maybeSingle();

  if (error) throw error;
  return data;
}

export function normalizeBlogPost(row: BlogRow): BlogPost {
  const title = typeof row.title === 'string' && row.title.trim() ? row.title.trim() : 'Untitled article';
  const id = typeof row.id === 'string' ? row.id.trim() : '';
  const storedSlug = typeof row.slug === 'string' ? row.slug.trim() : '';
  const slug = storedSlug || (id
    ? `article-${id}`
    : title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'untitled-article');
  const content = row.content?.trim() || '';
  const embeddedImage = content.match(/<img\b[^>]*\bsrc=["']([^"']+)["']/i)?.[1]?.trim();
  const image = embeddedImage && (/^https?:\/\//i.test(embeddedImage) || /^\/(?!\/)/.test(embeddedImage))
    ? embeddedImage
    : fallbackImage;
  const plainText = content
    .replace(/<[^>]*>/g, ' ')
    .replace(/[#>*_`~]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const excerpt = `${plainText.slice(0, 100)}${plainText.length > 100 ? '…' : ''}`;
  const createdAt = typeof row.created_at === 'string' ? row.created_at : '';
  const parsedDate = createdAt ? new Date(createdAt) : null;
  const validDate = parsedDate !== null && !Number.isNaN(parsedDate.getTime());
  const author = 'Rdelab Editorial';

  return {
    slug,
    title,
    category: row.category?.trim() || 'Engineering',
    status: row.status,
    excerpt,
    content,
    image,
    imageAlt: title,
    createdAt,
    datePublished: validDate ? parsedDate.toISOString() : '',
    date: validDate
      ? new Intl.DateTimeFormat('en-US', { month: 'long', day: 'numeric', year: 'numeric' }).format(parsedDate)
      : 'Recently',
    readTime: `${Math.max(1, Math.ceil((plainText ? plainText.split(/\s+/).length : 0) / 220))} min read`,
    author,
    authorRole: 'Editorial Team',
    authorInitials: 'RE',
  };
}

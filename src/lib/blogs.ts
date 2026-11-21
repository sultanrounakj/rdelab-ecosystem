import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '../types/supabase';

type BlogRow = Database['public']['Tables']['blogs']['Row'];
type BlogTable = 'blogs' | 'posts';

export type AdminBlogPage = {
  rows: BlogRow[];
  count: number;
  table: BlogTable;
};

export type BlogPost = {
  slug: string;
  title: string;
  category: string;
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

function isMissingTable(error: { code?: string }) {
  return error.code === '42P01' || error.code === 'PGRST205';
}

function isMissingColumn(error: { code?: string; message?: string }, column: string) {
  return (error.code === '42703' || error.code === 'PGRST204')
    && error.message?.toLowerCase().includes(column.toLowerCase()) === true;
}

async function listFromTable(
  supabase: SupabaseClient<Database>,
  table: BlogTable,
  limit: number,
) {
  const ordered = await supabase.from(table).select('*').order('created_at', { ascending: false }).limit(limit);
  if (!ordered.error || !isMissingColumn(ordered.error, 'created_at')) return ordered;

  const legacy = await supabase.from(table).select('*').limit(limit);
  if (!legacy.error && legacy.data) {
    legacy.data.sort((a, b) => {
      const dateA = Date.parse(a.published_at || a.created_at || '');
      const dateB = Date.parse(b.published_at || b.created_at || '');
      return (Number.isNaN(dateB) ? 0 : dateB) - (Number.isNaN(dateA) ? 0 : dateA);
    });
  }
  return legacy;
}

async function pageFromTable(
  supabase: SupabaseClient<Database>,
  table: BlogTable,
  from: number,
  to: number,
): Promise<AdminBlogPage | null> {
  const ordered = await supabase
    .from(table)
    .select('*', { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(from, to);

  if (ordered.error) {
    if (isMissingTable(ordered.error)) return null;
    if (!isMissingColumn(ordered.error, 'created_at')) throw ordered.error;

    const legacy = await supabase
      .from(table)
      .select('*', { count: 'exact' })
      .range(from, to);
    if (legacy.error) {
      if (isMissingTable(legacy.error)) return null;
      throw legacy.error;
    }

    legacy.data.sort((a, b) => {
      const dateA = Date.parse(a.published_at || a.created_at || '');
      const dateB = Date.parse(b.published_at || b.created_at || '');
      return (Number.isNaN(dateB) ? 0 : dateB) - (Number.isNaN(dateA) ? 0 : dateA);
    });

    return { rows: legacy.data, count: legacy.count ?? 0, table };
  }

  return { rows: ordered.data ?? [], count: ordered.count ?? 0, table };
}

export async function fetchAdminBlogPage(
  supabase: SupabaseClient<Database>,
  page: number,
  pageSize: number,
): Promise<AdminBlogPage> {
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;
  const blogs = await pageFromTable(supabase, 'blogs', from, to);
  if (blogs) return blogs;

  const posts = await pageFromTable(supabase, 'posts', from, to);
  if (posts) return posts;

  throw new Error('Neither the blogs nor posts table is available.');
}

async function postFromTable(
  supabase: SupabaseClient<Database>,
  table: BlogTable,
  slug: string,
) {
  const bySlug = await supabase.from(table).select('*').eq('slug', slug).maybeSingle();
  if (bySlug.error || bySlug.data || !slug.startsWith('article-')) return bySlug;

  return supabase.from(table).select('*').eq('id', slug.slice('article-'.length)).maybeSingle();
}

export async function fetchBlogRows(supabase: SupabaseClient<Database>, limit: number) {
  const blogs = await listFromTable(supabase, 'blogs', limit);
  if (!blogs.error) return blogs.data ?? [];
  if (!isMissingTable(blogs.error)) throw blogs.error;

  const posts = await listFromTable(supabase, 'posts', limit);
  if (posts.error) throw posts.error;
  return posts.data ?? [];
}

export async function fetchBlogRow(supabase: SupabaseClient<Database>, slug: string) {
  const blog = await postFromTable(supabase, 'blogs', slug);
  if (!blog.error) return blog.data;
  if (!isMissingTable(blog.error)) throw blog.error;

  const post = await postFromTable(supabase, 'posts', slug);
  if (post.error) throw post.error;
  return post.data;
}

export function normalizeBlogPost(row: BlogRow): BlogPost {
  const title = typeof row.title === 'string' && row.title.trim() ? row.title.trim() : 'Untitled article';
  const id = typeof row.id === 'string' ? row.id.trim() : '';
  const storedSlug = typeof row.slug === 'string' ? row.slug.trim() : '';
  const slug = storedSlug || (id
    ? `article-${id}`
    : title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'untitled-article');
  const content = row.content?.trim() || row.body?.trim() || row.markdown?.trim() || '';
  const plainText = content
    .replace(/<[^>]*>/g, ' ')
    .replace(/[#>*_`~]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const excerpt = row.excerpt?.trim()
    || row.summary?.trim()
    || row.description?.trim()
    || `${plainText.slice(0, 190)}${plainText.length > 190 ? '…' : ''}`;
  const createdAt = typeof row.published_at === 'string' && row.published_at.trim()
    ? row.published_at
    : typeof row.created_at === 'string' ? row.created_at : '';
  const parsedDate = createdAt ? new Date(createdAt) : null;
  const validDate = parsedDate !== null && !Number.isNaN(parsedDate.getTime());
  const author = row.author_name?.trim() || row.author?.trim() || 'Rdelab Editorial';
  const authorInitials = author
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('') || 'RE';
  const words = plainText ? plainText.split(/\s+/).length : 0;

  return {
    slug,
    title,
    category: row.category?.trim() || 'Engineering',
    excerpt,
    content,
    image: row.image_url || row.cover_image_url || row.cover_image || row.image || fallbackImage,
    imageAlt: row.image_alt?.trim() || title,
    createdAt: typeof row.created_at === 'string' ? row.created_at : '',
    datePublished: validDate ? parsedDate.toISOString() : '',
    date: validDate
      ? new Intl.DateTimeFormat('en-US', { month: 'long', day: 'numeric', year: 'numeric' }).format(parsedDate)
      : 'Recently',
    readTime: `${Math.max(1, Math.ceil(words / 220))} min read`,
    author,
    authorRole: row.author_role?.trim() || row.author_title?.trim() || 'Editorial Team',
    authorInitials,
  };
}

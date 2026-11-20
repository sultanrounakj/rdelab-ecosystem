import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '../types/supabase';

type BlogRow = Database['public']['Tables']['blogs']['Row'];
type BlogTable = 'blogs' | 'posts';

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

async function listFromTable(
  supabase: SupabaseClient<Database>,
  table: BlogTable,
  limit: number,
) {
  const query = supabase.from(table).select('*').order('created_at', { ascending: false }).limit(limit);
  return query;
}

async function postFromTable(
  supabase: SupabaseClient<Database>,
  table: BlogTable,
  slug: string,
) {
  const query = supabase.from(table).select('*').eq('slug', slug).maybeSingle();
  return query;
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
  const createdAt = row.published_at || row.created_at;
  const parsedDate = new Date(createdAt);
  const validDate = !Number.isNaN(parsedDate.getTime());
  const author = row.author_name?.trim() || row.author?.trim() || 'Rdelab Editorial';
  const authorInitials = author
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('') || 'RE';
  const words = plainText ? plainText.split(/\s+/).length : 0;

  return {
    slug: row.slug,
    title: row.title,
    category: row.category?.trim() || 'Engineering',
    excerpt,
    content,
    image: row.image_url || row.cover_image_url || row.cover_image || row.image || fallbackImage,
    imageAlt: row.image_alt?.trim() || row.title,
    createdAt: row.created_at,
    datePublished: validDate ? parsedDate.toISOString() : row.created_at,
    date: validDate
      ? new Intl.DateTimeFormat('en-US', { month: 'long', day: 'numeric', year: 'numeric' }).format(parsedDate)
      : 'Recently',
    readTime: `${Math.max(1, Math.ceil(words / 220))} min read`,
    author,
    authorRole: row.author_role?.trim() || row.author_title?.trim() || 'Editorial Team',
    authorInitials,
  };
}

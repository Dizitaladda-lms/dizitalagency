import type { Blog } from '@prisma/client'
import type { BlogPost, PostFormData } from '@/types/blog'

type BlogRecord = Partial<Blog> & Partial<BlogPost> & Record<string, unknown>

function value<T>(record: BlogRecord, camelKey: string, snakeKey: string): T | undefined {
  return (record[camelKey] ?? record[snakeKey]) as T | undefined
}

function statusValue(value: unknown): BlogPost['status'] {
  return value === 'published' || value === 'archived' ? value : 'draft'
}

export function toDto(prismaPost: Blog | BlogPost | BlogRecord): BlogPost {
  const post = prismaPost as BlogRecord
  return {
    id: String(post.id ?? ''),
    title: String(post.title ?? ''),
    slug: String(post.slug ?? ''),
    excerpt: value<string | null>(post, 'excerpt', 'excerpt') ?? null,
    content: String(post.content ?? ''),
    cover_image_url: value<string | null>(post, 'coverImage', 'cover_image_url') ?? null,
    cover_image_alt: value<string | null>(post, 'coverImageAlt', 'cover_image_alt') ?? null,
    status: statusValue(post.status),
    category: value<string | null>(post, 'category', 'category') ?? null,
    tags: value<string[]>(post, 'tags', 'tags') ?? [],
    meta_title: value<string | null>(post, 'metaTitle', 'meta_title') ?? null,
    meta_description: value<string | null>(post, 'metaDescription', 'meta_description') ?? null,
    meta_keywords: value<string | null>(post, 'metaKeywords', 'meta_keywords') ?? null,
    canonical_url: value<string | null>(post, 'canonicalUrl', 'canonical_url') ?? null,
    og_title: value<string | null>(post, 'ogTitle', 'og_title') ?? null,
    og_description: value<string | null>(post, 'ogDescription', 'og_description') ?? null,
    og_image_url: value<string | null>(post, 'ogImage', 'og_image_url') ?? null,
    twitter_title: value<string | null>(post, 'twitterTitle', 'twitter_title') ?? null,
    twitter_description: value<string | null>(post, 'twitterDescription', 'twitter_description') ?? null,
    twitter_image_url: value<string | null>(post, 'twitterImage', 'twitter_image_url') ?? null,
    robots_directive: value<string | null>(post, 'robotsDirective', 'robots_directive') ?? 'index, follow',
    schema_json: value<string | null>(post, 'schemaJson', 'schema_json') ?? null,
    read_time_minutes: value<number | null>(post, 'readTime', 'read_time_minutes') ?? 0,
    word_count: value<number | null>(post, 'wordCount', 'word_count') ?? 0,
    author_name: value<string | null>(post, 'authorName', 'author_name') ?? 'Admin',
    author_url: value<string | null>(post, 'authorUrl', 'author_url') ?? null,
    created_at: (value<Date | string>(post, 'createdAt', 'created_at') ?? new Date()).toString(),
    updated_at: (value<Date | string>(post, 'updatedAt', 'updated_at') ?? new Date()).toString(),
    published_at: value<Date | string | null>(post, 'publishedAt', 'published_at')?.toString() ?? null,
  }
}

type BlogDtoInput = Pick<PostFormData, 'title' | 'slug' | 'content' | 'status'> &
  Partial<Omit<PostFormData, 'title' | 'slug' | 'content' | 'status' | 'published_at'>> & {
    published_at?: string | null
  }

export function fromDto(body: BlogDtoInput | BlogPost) {
  return {
    title: body.title,
    slug: body.slug,
    excerpt: body.excerpt || null,
    content: body.content,
    coverImage: body.cover_image_url || null,
    coverImageAlt: body.cover_image_alt || null,
    status: body.status,
    category: body.category || null,
    tags: body.tags ?? [],
    metaTitle: body.meta_title || null,
    metaDescription: body.meta_description || null,
    metaKeywords: body.meta_keywords || null,
    canonicalUrl: body.canonical_url || null,
    ogTitle: body.og_title || null,
    ogDescription: body.og_description || null,
    ogImage: body.og_image_url || null,
    twitterTitle: body.twitter_title || null,
    twitterDescription: body.twitter_description || null,
    twitterImage: body.twitter_image_url || null,
    robotsDirective: body.robots_directive || 'index, follow',
    schemaJson: body.schema_json || null,
    authorName: body.author_name || 'Admin',
    authorUrl: body.author_url || null,
    publishedAt: body.published_at ? new Date(body.published_at) : null,
  }
}

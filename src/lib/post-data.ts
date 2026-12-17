import type { z } from 'zod'
import { postSchema } from '@/lib/post-validation'
import { fromDto } from '@/lib/blog-dto'
import { sanitizeBlogHtml } from '@/lib/sanitize'
import { generateArticleSchema } from '@/lib/schema-generator'
import { calculateReadTime, calculateWordCount } from '@/lib/utils'

export function toPrismaPostData(data: z.infer<typeof postSchema>, siteUrl: string) {
  const mapped = fromDto(data)
  const content = sanitizeBlogHtml(mapped.content)
  const publishedAt = mapped.publishedAt || (mapped.status === 'published' ? new Date() : null)
  const postData = {
    ...mapped,
    content,
    ogImage: mapped.ogImage || mapped.coverImage,
    wordCount: calculateWordCount(content),
    readTime: calculateReadTime(content),
    publishedAt,
  }
  const generatedSchema = generateArticleSchema({
    title: postData.title,
    slug: postData.slug,
    excerpt: postData.excerpt,
    meta_title: postData.metaTitle,
    meta_description: postData.metaDescription,
    og_image_url: postData.ogImage,
    cover_image_url: postData.coverImage,
    author_name: postData.authorName,
    author_url: postData.authorUrl,
    published_at: publishedAt?.toISOString() || null,
    created_at: new Date().toISOString(),
    canonical_url: postData.canonicalUrl,
    meta_keywords: postData.metaKeywords,
    tags: postData.tags,
    word_count: postData.wordCount,
  }, siteUrl)
  return { ...postData, schemaJson: postData.schemaJson || generatedSchema }
}

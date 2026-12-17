import { z } from 'zod'

const optionalDate = z.string().optional().nullable().refine(
  (value) => value == null || value === '' || !Number.isNaN(Date.parse(value)),
  'Invalid publish date',
)

export const postSchema = z.object({
  title: z.string().trim().min(1).max(200),
  slug: z.string().trim().min(1).max(200).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  excerpt: z.string().max(1000).optional().default(''),
  content: z.string().min(1).max(2_000_000),
  cover_image_url: z.string().max(2048).optional().default(''),
  cover_image_alt: z.string().max(500).optional().default(''),
  status: z.enum(['draft', 'published', 'archived']),
  category: z.string().max(200).optional().default(''),
  tags: z.array(z.string().max(100)).max(50).optional().default([]),
  meta_title: z.string().max(200).optional().default(''),
  meta_description: z.string().max(1000).optional().default(''),
  meta_keywords: z.string().max(2000).optional().default(''),
  canonical_url: z.string().max(2048).optional().default(''),
  og_title: z.string().max(200).optional().default(''),
  og_description: z.string().max(1000).optional().default(''),
  og_image_url: z.string().max(2048).optional().default(''),
  twitter_title: z.string().max(200).optional().default(''),
  twitter_description: z.string().max(1000).optional().default(''),
  twitter_image_url: z.string().max(2048).optional().default(''),
  robots_directive: z.string().max(100).optional().default('index, follow'),
  schema_json: z.string().max(100_000).optional().default(''),
  author_name: z.string().max(200).optional().default('Admin'),
  author_url: z.string().max(2048).optional().default(''),
  published_at: optionalDate,
}).superRefine((value, context) => {
  if (value.schema_json) {
    try {
      JSON.parse(value.schema_json)
    } catch {
      context.addIssue({ code: 'custom', path: ['schema_json'], message: 'Schema JSON must be valid JSON' })
    }
  }
})

export const postStatusSchema = z.object({
  status: z.enum(['draft', 'published', 'archived']),
})

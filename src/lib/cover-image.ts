const ALLOWED_IMAGE_HOSTS = new Set(['i.ibb.co'])

export function safeCoverImage(value?: string | null) {
  if (!value) return '/placeholder.svg'
  if (value.startsWith('/') && !value.startsWith('//')) return value
  try {
    const url = new URL(value)
    if (url.protocol === 'https:' && ALLOWED_IMAGE_HOSTS.has(url.hostname)) return url.toString()
  } catch {
    // Invalid image URL: use the local fallback.
  }
  return '/placeholder.svg'
}

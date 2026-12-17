import type { NextRequest } from 'next/server'

export function hasValidRequestOrigin(request: NextRequest) {
  const expectedOrigin = new URL(request.url).origin
  const origin = request.headers.get('origin')
  const referer = request.headers.get('referer')

  try {
    if (origin) return new URL(origin).origin === expectedOrigin
    if (referer) return new URL(referer).origin === expectedOrigin
  } catch {
    return false
  }
  return false
}

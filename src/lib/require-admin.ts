import type { NextRequest } from 'next/server'
import { verifyToken } from '@/lib/auth-jwt'

export async function requireAdmin(request: NextRequest) {
  const token = request.cookies.get('admin_token')?.value
  if (!token) return null

  const payload = await verifyToken(token)
  if (payload?.role !== 'admin' || payload.email !== process.env.ADMIN_EMAIL) return null
  return payload
}

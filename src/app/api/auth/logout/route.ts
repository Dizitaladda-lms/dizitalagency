import { NextRequest, NextResponse } from 'next/server'
import { recordAudit } from '@/lib/audit'
import { getClientIp } from '@/lib/request-info'
import { requireAdmin } from '@/lib/require-admin'
import { hasValidRequestOrigin } from '@/lib/origin-check'

export async function POST(request: NextRequest) {
  const session = await requireAdmin(request)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!hasValidRequestOrigin(request)) return NextResponse.json({ error: 'Invalid request origin' }, { status: 403 })

  const response = NextResponse.json({ success: true })
  response.cookies.set('admin_token', '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: 0,
    path: '/',
  })
  await recordAudit('admin.logout', { actor: session.email as string, ip: await getClientIp(request) })
  return response
}

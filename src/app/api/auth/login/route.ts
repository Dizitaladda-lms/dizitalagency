import crypto from 'node:crypto'
import { NextRequest, NextResponse } from 'next/server'
import { adminEmail, adminPassword, signToken } from '@/lib/auth-jwt'
import { rateLimit } from '@/lib/rate-limit'
import { recordAudit } from '@/lib/audit'
import { getClientIp } from '@/lib/request-info'

const equalCredential = (provided: unknown, expected: string) => {
  const providedBuffer = Buffer.from(typeof provided === 'string' ? provided : '')
  const expectedBuffer = Buffer.from(expected)
  const sameLength = providedBuffer.length === expectedBuffer.length
  const comparable = sameLength ? providedBuffer : Buffer.alloc(expectedBuffer.length)
  const equal = crypto.timingSafeEqual(comparable, expectedBuffer)
  return sameLength && equal
}

export async function POST(request: NextRequest) {
  const ip = await getClientIp(request)
  if (!rateLimit({ key: `admin-login:${ip}`, limit: 5, windowMs: 60_000 })) {
    return NextResponse.json({ error: 'Too many login attempts. Please try again shortly.' }, { status: 429 })
  }

  try {
    const body: unknown = await request.json()
    const payload = body && typeof body === 'object' ? body as Record<string, unknown> : {}
    const valid = equalCredential(payload.email, adminEmail) &&
      equalCredential(payload.password, adminPassword)

    if (!valid) {
      await recordAudit('admin.login.failed', { actor: typeof payload.email === 'string' ? payload.email.slice(0, 254) : null, ip })
      return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 })
    }

    const token = await signToken({ email: adminEmail, role: 'admin' })
    const response = NextResponse.json({ success: true })
    response.cookies.set('admin_token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 60 * 60 * 8,
      path: '/',
    })
    await recordAudit('admin.login.success', { actor: adminEmail, ip })
    return response
  } catch {
    return NextResponse.json({ error: 'Unable to login' }, { status: 500 })
  }
}

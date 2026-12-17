import { SignJWT, jwtVerify, type JWTPayload } from 'jose'
import { cookies } from 'next/headers'

const jwtSecret = process.env.JWT_SECRET
export const adminEmail = process.env.ADMIN_EMAIL || ''
export const adminPassword = process.env.ADMIN_PASSWORD || ''

if (!jwtSecret || jwtSecret.length < 32 || !adminEmail || !adminPassword) {
  throw new Error('JWT_SECRET (32+ characters), ADMIN_EMAIL, and ADMIN_PASSWORD are required')
}

const SECRET = new TextEncoder().encode(jwtSecret)
const COOKIE_NAME = 'admin_token'

export async function signToken(payload: Record<string, unknown>) {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('8h')
    .sign(SECRET)
}

export async function verifyToken(token: string): Promise<JWTPayload | null> {
  try {
    const { payload } = await jwtVerify(token, SECRET, { algorithms: ['HS256'] })
    return payload
  } catch {
    return null
  }
}

export async function getAuthToken() {
  const cookieStore = await cookies()
  return cookieStore.get(COOKIE_NAME)?.value ?? null
}

export async function isAuthenticated() {
  const token = await getAuthToken()
  if (!token) return false
  return (await verifyToken(token))?.role === 'admin'
}

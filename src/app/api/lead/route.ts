import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { rateLimit } from '@/lib/rate-limit'
import { getClientIp } from '@/lib/request-info'

const leadSchema = z.object({
  name: z.string().trim().min(1).max(150),
  email: z.string().trim().email().max(254),
  phone: z.string().trim().max(40).optional().default(''),
  service: z.string().trim().min(1).max(120),
  message: z.string().trim().max(5000).optional().default(''),
  website: z.string().max(0).optional().default(''),
})

export async function POST(request: NextRequest) {
  const ip = await getClientIp(request)
  if (!rateLimit({ key: `lead:${ip}`, limit: 5, windowMs: 60_000 })) {
    return NextResponse.json({ error: 'Too many requests. Please try again shortly.' }, { status: 429 })
  }

  const key = process.env.WEB3FORMS_ACCESS_KEY
  if (!key) return NextResponse.json({ error: 'Lead form is not configured.' }, { status: 503 })

  try {
    const parsed = leadSchema.safeParse(await request.json())
    if (!parsed.success) return NextResponse.json({ error: 'Please check the form fields.' }, { status: 400 })
    if (parsed.data.website) return NextResponse.json({ success: true })
    const response = await fetch('https://api.web3forms.com/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ access_key: key, ...parsed.data }),
      signal: AbortSignal.timeout(10_000),
    })
    const result = await response.json().catch(() => null)
    if (!response.ok || !result?.success) {
      return NextResponse.json({ error: 'Unable to send your request. Please try again.' }, { status: 502 })
    }
    return NextResponse.json({ success: true })
  } catch {
    return NextResponse.json({ error: 'Unable to send your request. Please try again.' }, { status: 502 })
  }
}

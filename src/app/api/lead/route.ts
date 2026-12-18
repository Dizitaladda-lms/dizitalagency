import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { rateLimit } from '@/lib/rate-limit'
import { getClientIp } from '@/lib/request-info'

const leadSchema = z.object({
  name: z.string().trim().min(1).max(150).optional(),
  fullName: z.string().trim().min(1).max(150).optional(),
  email: z.string().trim().email().max(254),
  phone: z.string().trim().max(40).optional().default(''),
  service: z.string().trim().max(120).optional().default(''),
  subject: z.string().trim().max(200).optional().default(''),
  message: z.string().trim().max(5000).optional().default(''),
  source: z.string().trim().max(200).optional().default('Website'),
  websiteUrl: z.string().trim().max(500).optional().default(''),
  companyWebsite: z.string().max(0).optional().default(''),
})

export async function POST(request: NextRequest) {
  const ip = await getClientIp(request)
  if (!rateLimit({ key: `lead:${ip}`, limit: 5, windowMs: 60_000 })) {
    return NextResponse.json({ error: 'Too many requests. Please try again shortly.' }, { status: 429 })
  }

  try {
    const parsed = leadSchema.safeParse(await request.json())
    if (!parsed.success) return NextResponse.json({ error: 'Please check the form fields.' }, { status: 400 })
    if (parsed.data.companyWebsite) return NextResponse.json({ success: true })
    const lead = { ...parsed.data, name: parsed.data.name || parsed.data.fullName || '', service: parsed.data.service || parsed.data.subject || '' }
    if (!lead.name) return NextResponse.json({ error: 'Please check the form fields.' }, { status: 400 })
    const sheetUrl = process.env.GOOGLE_SHEETS_WEBHOOK_URL
    const key = process.env.WEB3FORMS_ACCESS_KEY
    if (!sheetUrl || !process.env.LEADS_WEBHOOK_SECRET) return NextResponse.json({ error: 'Google Sheets lead capture is not configured.' }, { status: 503 })

    const sheetResponse = await fetch(sheetUrl, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...lead, submittedAt: new Date().toISOString(), secret: process.env.LEADS_WEBHOOK_SECRET }),
      signal: AbortSignal.timeout(10_000),
    })
    const sheetResult = await sheetResponse.json().catch(() => null)
    if (!sheetResponse.ok || sheetResult?.success !== true) {
      return NextResponse.json({ error: 'Unable to save your request. Please try again.' }, { status: 502 })
    }

    if (key) {
      const response = await fetch('https://api.web3forms.com/submit', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ access_key: key, ...lead }), signal: AbortSignal.timeout(10_000),
      })
      const result = await response.json().catch(() => null)
      if (!response.ok || !result?.success) console.error('Web3Forms notification failed after lead capture')
    }
    return NextResponse.json({ success: true })
  } catch {
    return NextResponse.json({ error: 'Unable to send your request. Please try again.' }, { status: 502 })
  }
}

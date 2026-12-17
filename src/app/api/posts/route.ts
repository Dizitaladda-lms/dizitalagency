import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { requireAdmin } from '@/lib/require-admin'
import { hasValidRequestOrigin } from '@/lib/origin-check'
import { postSchema } from '@/lib/post-validation'
import { toPrismaPostData } from '@/lib/post-data'
import { toDto } from '@/lib/blog-dto'

const publishedWhere = { status: 'published', publishedAt: { lte: new Date() } }

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const page = Number(searchParams.get('page') ?? '1')
    const limit = Number(searchParams.get('limit') ?? '10')
    if (!Number.isInteger(page) || page < 1 || page > 100_000 || !Number.isInteger(limit) || limit < 1 || limit > 100) {
      return NextResponse.json({ error: 'Invalid pagination' }, { status: 400 })
    }

    const admin = await requireAdmin(request)
    const requestedStatus = searchParams.get('status')
    if (admin && requestedStatus && !['draft', 'published', 'archived'].includes(requestedStatus)) {
      return NextResponse.json({ error: 'Invalid status' }, { status: 400 })
    }
    const search = searchParams.get('search')?.slice(0, 200)
    const searchFilter = search ? { title: { contains: search, mode: 'insensitive' as const } } : {}
    const where = admin
      ? { ...(requestedStatus ? { status: requestedStatus } : {}), ...searchFilter }
      : { ...publishedWhere, ...searchFilter }
    const skip = (page - 1) * limit
    const [data, total] = await Promise.all([
      prisma.blog.findMany({ where, orderBy: { createdAt: 'desc' }, skip, take: limit }),
      prisma.blog.count({ where }),
    ])
    return NextResponse.json({ data: data.map(toDto), total, page, totalPages: Math.ceil(total / limit) })
  } catch (error) {
    console.error('GET /api/posts error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  const admin = await requireAdmin(request)
  if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!hasValidRequestOrigin(request)) return NextResponse.json({ error: 'Invalid request origin' }, { status: 403 })

  try {
    const parsed = postSchema.safeParse(await request.json())
    if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Validation failed' }, { status: 400 })
    const created = await prisma.blog.create({ data: toPrismaPostData(parsed.data, process.env.NEXT_PUBLIC_SITE_URL || '') })
    return NextResponse.json({ data: toDto(created) }, { status: 201 })
  } catch (error) {
    if (error && typeof error === 'object' && 'code' in error && error.code === 'P2002') {
      return NextResponse.json({ error: 'Slug already exists' }, { status: 409 })
    }
    console.error('POST /api/posts error:', error)
    return NextResponse.json({ error: 'Unable to create post' }, { status: 500 })
  }
}

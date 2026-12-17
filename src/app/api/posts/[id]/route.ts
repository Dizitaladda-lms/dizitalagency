import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { requireAdmin } from '@/lib/require-admin'
import { hasValidRequestOrigin } from '@/lib/origin-check'
import { postSchema, postStatusSchema } from '@/lib/post-validation'
import { toPrismaPostData } from '@/lib/post-data'
import { toDto } from '@/lib/blog-dto'

type RouteContext = { params: Promise<{ id: string }> }
const publishedWhere = { status: 'published', publishedAt: { lte: new Date() } }

export async function GET(request: NextRequest, { params }: RouteContext) {
  try {
    const { id } = await params
    const admin = await requireAdmin(request)
    const data = await prisma.blog.findFirst({
      where: { id, ...(admin ? {} : publishedWhere) },
    })
    if (!data) return NextResponse.json({ error: 'Post not found' }, { status: 404 })
    return NextResponse.json({ data: toDto(data) })
  } catch (error) {
    console.error('GET /api/posts/[id] error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function PUT(request: NextRequest, { params }: RouteContext) {
  const admin = await requireAdmin(request)
  if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!hasValidRequestOrigin(request)) return NextResponse.json({ error: 'Invalid request origin' }, { status: 403 })

  try {
    const parsed = postSchema.safeParse(await request.json())
    if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Validation failed' }, { status: 400 })
    const { id } = await params
    const updated = await prisma.blog.update({
      where: { id },
      data: toPrismaPostData(parsed.data, process.env.NEXT_PUBLIC_SITE_URL || ''),
    })
    return NextResponse.json({ data: toDto(updated) })
  } catch (error) {
    if (error && typeof error === 'object' && 'code' in error && error.code === 'P2002') {
      return NextResponse.json({ error: 'Slug already exists' }, { status: 409 })
    }
    if (error && typeof error === 'object' && 'code' in error && error.code === 'P2025') {
      return NextResponse.json({ error: 'Post not found' }, { status: 404 })
    }
    console.error('PUT /api/posts/[id] error:', error)
    return NextResponse.json({ error: 'Unable to update post' }, { status: 500 })
  }
}

export async function PATCH(request: NextRequest, { params }: RouteContext) {
  const admin = await requireAdmin(request)
  if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!hasValidRequestOrigin(request)) return NextResponse.json({ error: 'Invalid request origin' }, { status: 403 })

  try {
    const parsed = postStatusSchema.safeParse(await request.json())
    if (!parsed.success) return NextResponse.json({ error: 'Invalid status' }, { status: 400 })
    const { id } = await params
    const current = await prisma.blog.findUnique({ where: { id }, select: { publishedAt: true } })
    if (!current) return NextResponse.json({ error: 'Post not found' }, { status: 404 })
    const updated = await prisma.blog.update({
      where: { id },
      data: {
        status: parsed.data.status,
        publishedAt: parsed.data.status === 'published' && !current.publishedAt ? new Date() : current.publishedAt,
      },
    })
    return NextResponse.json({ data: toDto(updated) })
  } catch (error) {
    console.error('PATCH /api/posts/[id] error:', error)
    return NextResponse.json({ error: 'Unable to update post status' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest, { params }: RouteContext) {
  const admin = await requireAdmin(request)
  if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!hasValidRequestOrigin(request)) return NextResponse.json({ error: 'Invalid request origin' }, { status: 403 })

  try {
    const { id } = await params
    await prisma.blog.delete({ where: { id } })
    return NextResponse.json({ success: true })
  } catch (error) {
    if (error && typeof error === 'object' && 'code' in error && error.code === 'P2025') {
      return NextResponse.json({ error: 'Post not found' }, { status: 404 })
    }
    console.error('DELETE /api/posts/[id] error:', error)
    return NextResponse.json({ error: 'Unable to delete post' }, { status: 500 })
  }
}

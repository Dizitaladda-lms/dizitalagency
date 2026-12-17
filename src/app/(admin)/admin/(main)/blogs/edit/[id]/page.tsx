import { notFound } from 'next/navigation'
import prisma from '@/lib/prisma'
import PostForm from '@/components/posts/PostForm'
import { toDto } from '@/lib/blog-dto'

interface EditBlogPageProps {
  params: Promise<{ id: string }>
}

export default async function EditBlogPage({ params }: EditBlogPageProps) {
  const { id } = await params

  const post = await prisma.blog.findUnique({
    where: { id },
  })

  if (!post) {
    notFound()
  }

  const initialData = toDto(post)

  return (
    <div className="max-w-5xl mx-auto py-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Edit Blog Post</h1>
        <p className="text-sm text-gray-500 mt-1">Update your content and refine SEO tokens</p>
      </div>
      <PostForm mode="edit" initialData={initialData} postId={id} />
    </div>
  )
}

import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import prisma from "@/lib/prisma";
import { sanitizeBlogHtml, stripHtml } from "@/lib/sanitize";
import styles from "./page.module.css";
import { safeCoverImage } from "@/lib/cover-image";
import { cache } from 'react';

export const dynamic = "force-dynamic";

const formatDate = (value) =>
  new Intl.DateTimeFormat("en", { dateStyle: "long" }).format(new Date(value));

const toExcerpt = (html) => {
  if (!html) return "";
  const text = html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  return text.length > 100 ? `${text.slice(0, 100)}…` : text;
};

const getBlogBySlug = cache(async (slug) =>
  prisma.blog.findFirst({ where: { slug, status: 'published', publishedAt: { lte: new Date() } } })
)

const getRecommended = async (currentId, tags = []) => {
  // Try tag-matching first, then fall back to latest
  let posts = [];

  if (tags.length > 0) {
    posts = await prisma.blog.findMany({
      where: {
        id: { not: currentId },
        status: 'published',
        publishedAt: { lte: new Date() },
        tags: { hasSome: tags },
      },
      orderBy: { createdAt: "desc" },
      take: 4,
      select: {
        id: true,
        title: true,
        slug: true,
        tags: true,
        coverImage: true,
        createdAt: true,
        content: true,
        metaDescription: true,
      },
    });
  }

  if (posts.length < 4) {
    const existingIds = [currentId, ...posts.map((p) => p.id)];
    const extras = await prisma.blog.findMany({
      where: { id: { notIn: existingIds }, status: 'published', publishedAt: { lte: new Date() } },
      orderBy: { createdAt: "desc" },
      take: 4 - posts.length,
      select: {
        id: true,
        title: true,
        slug: true,
        tags: true,
        coverImage: true,
        createdAt: true,
        content: true,
        metaDescription: true,
      },
    });
    posts = [...posts, ...extras];
  }

  return posts;
};

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const blog = await getBlogBySlug(slug);

  if (!blog) {
    return { title: "Blog Not Found" };
  }

  const title = blog.metaTitle || blog.title;
  const description =
    blog.metaDescription || stripHtml(blog.content).slice(0, 160);
  const image = safeCoverImage(blog.ogImage || blog.coverImage);
  const canonical = blog.canonicalUrl || `${process.env.NEXT_PUBLIC_SITE_URL || ''}/blog/${blog.slug}`;
  const twitterImage = safeCoverImage(blog.twitterImage || image);
  const directives = (blog.robotsDirective || 'index, follow').toLowerCase().split(',').map((value) => value.trim());
  const robots = {
    index: !directives.includes('noindex'),
    follow: !directives.includes('nofollow'),
    noarchive: directives.includes('noarchive'),
    nosnippet: directives.includes('nosnippet'),
    noimageindex: directives.includes('noimageindex'),
  };

  return {
    title,
    description,
    alternates: { canonical },
    robots,
    openGraph: {
      title: blog.ogTitle || title,
      description: blog.ogDescription || description,
      images: [{ url: image }],
      type: "article",
    },
    twitter: {
      card: "summary_large_image",
      title: blog.twitterTitle || title,
      description: blog.twitterDescription || description,
      images: [twitterImage],
    },
  };
}

export default async function BlogDetailsPage({ params }) {
  const { slug } = await params;
  const blog = await getBlogBySlug(slug);

  if (!blog) {
    notFound();
  }

  const recommended = await getRecommended(blog.id, blog.tags ?? []);
  const allTags = blog.tags ?? [];

  const rawCover = safeCoverImage(blog.coverImage);

  return (
    <div className={styles.page} id="main-content">

      {/* ── Article Hero ── */}
      <header className={styles.articleHero}>
        <div className={styles.articleHeroGlow} aria-hidden="true" />

        <div className={styles.heroInner}>
          {/* Back navigation */}
          <Link href="/blogs" className={styles.backNav}>
            ← All Articles
          </Link>

          {/* Tags */}
          {allTags.length > 0 && (
            <div className={styles.heroTags}>
              {allTags.map((tag) => (
                <span key={tag} className={styles.heroTag}>
                  {tag}
                </span>
              ))}
            </div>
          )}

          {/* Title */}
          <h1 className={styles.heroTitle}>{blog.title}</h1>

          {/* Meta */}
          <div className={styles.heroMeta}>
            <span>{formatDate(blog.createdAt)}</span>
            {allTags.length > 0 && (
              <>
                <span className={styles.heroMetaDot} aria-hidden="true" />
                <span>{allTags.slice(0, 2).join(" · ")}</span>
              </>
            )}
          </div>

          {/* Divider */}
          <div className={styles.heroDivider} aria-hidden="true">
            <div className={styles.heroDividerLine} />
            <div className={styles.heroDividerDiamond} />
            <div className={styles.heroDividerLine} />
          </div>
        </div>
      </header>

      {/* ── Cover Image ── */}
      {rawCover && (
        <div className={styles.coverWrap}>
          <Image
            src={rawCover}
            alt={blog.title}
            fill
            sizes="(max-width: 900px) 100vw, 1000px"
            unoptimized={rawCover.startsWith('https://')}
            style={{ objectFit: "cover" }}
            priority
          />
        </div>
      )}

      {/* ── Two-column layout ── */}
      <div className={styles.contentLayout}>

        {/* Article content */}
        <div className={styles.article}>
          <div className={styles.articleInner}>
            <section
              className={styles.content}
              dangerouslySetInnerHTML={{ __html: sanitizeBlogHtml(blog.content) }}
            />

            <footer className={styles.articleFooter}>
              <span className={styles.footerDate}>
                Published {formatDate(blog.createdAt)}
              </span>
              <span className={styles.shareLine}>DigitalAdda Agency</span>
            </footer>
          </div>
        </div>

        {/* ── Sidebar ── */}
        <aside className={styles.sidebar}>

          {/* Recommended Posts */}
          {recommended.length > 0 && (
            <div className={styles.recommendedPanel}>
              <div className={styles.panelHeader}>
                <span className={styles.panelHeaderDot} aria-hidden="true" />
                <span className={styles.panelHeaderLabel}>Recommended</span>
                <div className={styles.panelHeaderLine} />
              </div>

              {recommended.map((rec) => {
                const recCover = rec.coverImage?.trim();
                const safeRecCover = safeCoverImage(recCover);

                return (
                  <Link
                    key={rec.id}
                    href={`/blog/${rec.slug}`}
                    className={styles.recCard}
                  >
                    <div className={styles.recImageWrap}>
                      <Image
                        src={safeRecCover}
                        alt={rec.title}
                        fill
                        sizes="72px"
                        unoptimized={safeRecCover.startsWith('https://')}
                        style={{ objectFit: "cover" }}
                      />
                    </div>
                    <div className={styles.recBody}>
                      {rec.tags?.[0] && (
                        <span className={styles.recTag}>{rec.tags[0]}</span>
                      )}
                      <span className={styles.recTitle}>{rec.title}</span>
                      <span className={styles.recDate}>
                        {formatDate(rec.createdAt)}
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}

          {/* Tags cloud */}
          {allTags.length > 0 && (
            <div className={styles.tagsPanel}>
              <div className={styles.panelHeader}>
                <span className={styles.panelHeaderDot} aria-hidden="true" />
                <span className={styles.panelHeaderLabel}>Topics</span>
                <div className={styles.panelHeaderLine} />
              </div>
              <div className={styles.tagsCloud}>
                {allTags.map((tag) => (
                  <span key={tag} className={styles.tagChip}>
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Back to all blogs CTA */}
          <Link href="/blogs" className={styles.moreCTA}>
            View All Articles →
          </Link>
        </aside>
      </div>

      {/* Schema markup */}
      {blog.schemaJson ? (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: blog.schemaJson.replace(/</g, '\\u003c') }}
        />
      ) : null}
    </div>
  );
}

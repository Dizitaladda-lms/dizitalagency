import BlogCard from "@/components/BlogCard";
import prisma from "@/lib/prisma";
import styles from "./page.module.css";
import Link from 'next/link';

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Blog — DigitalAdda Agency",
  description: "Expert insights, playbooks, and strategies from the DigitalAdda editorial team. Stay ahead with actionable digital marketing advice."
};

export default async function BlogsPage({ searchParams }) {
  const params = await searchParams;
  const pageValue = Number(params?.page ?? 1);
  const page = Number.isInteger(pageValue) && pageValue > 0 ? pageValue : 1;
  const pageSize = 12;
  const where = { status: 'published', publishedAt: { lte: new Date() } };
  const [blogs, total] = await Promise.all([prisma.blog.findMany({
    where,
    orderBy: { createdAt: "desc" },
    skip: (page - 1) * pageSize,
    take: pageSize,
    select: {
      id: true,
      title: true,
      slug: true,
      metaDescription: true,
      tags: true,
      coverImage: true,
      excerpt: true,
      createdAt: true
    }
  }), prisma.blog.count({ where })]);
  const totalPages = Math.ceil(total / pageSize);
  const pageBlogs = blogs.map((blog) => ({ ...blog, content: blog.excerpt || '' }));

  return (
    <div className={styles.page} id="main-content">

      {/* ── Hero ── */}
      <section className={styles.hero}>
        <div className={styles.heroGlow} aria-hidden="true" />

        <span className={styles.heroEyebrow}>
          <span className={styles.heroDot} />
          Editorial Hub
          <span className={styles.heroDot} />
        </span>

        <h1 className={styles.heroTitle}>
          Insights &amp; <span>Playbooks</span>
        </h1>

        <p className={styles.heroSub}>
          Expert strategies, real-world case studies, and actionable marketing
          advice — curated by the DigitalAdda team.
        </p>

        <div className={styles.heroDivider} aria-hidden="true">
          <div className={styles.heroDividerLine} />
          <div className={styles.heroDividerDiamond} />
          <div className={styles.heroDividerLine} />
        </div>
      </section>

      {/* ── Stats Bar ── */}
      {blogs.length > 0 && (
        <div className={styles.statsBar}>
          <div className={styles.statItem}>
            <span className={styles.statNum}>{total}</span>
            <span className={styles.statLabel}>Articles</span>
          </div>
          <div className={styles.statItem}>
            <span className={styles.statNum}>
              {[...new Set(blogs.flatMap((b) => b.tags ?? []))].length}
            </span>
            <span className={styles.statLabel}>Topics</span>
          </div>
          <div className={styles.statItem}>
            <span className={styles.statNum}>Free</span>
            <span className={styles.statLabel}>Always</span>
          </div>
        </div>
      )}

      {/* ── Blog Grid ── */}
      <div className={styles.gridSection}>
        <div className={styles.sectionHeader}>
          <div className={styles.sectionHeaderLine} />
          <span className={styles.sectionHeaderLabel}>Latest Articles</span>
          <div className={styles.sectionHeaderLine} />
        </div>

        {blogs.length ? (
          <section className={styles.grid}>
            {pageBlogs.map((blog) => (
              <BlogCard key={blog.id} blog={blog} />
            ))}
          </section>
        ) : (
          <div className={styles.empty}>
            <p>No posts published yet — check back soon.</p>
          </div>
        )}
        {totalPages > 1 && <nav aria-label="Blog pagination" className="mt-10 flex justify-center gap-3">
          {page > 1 && <Link href={`/blogs?page=${page - 1}`} className="px-4 py-2 border border-white/20 text-white">Previous</Link>}
          <span className="px-4 py-2 text-gray-400">Page {page} of {totalPages}</span>
          {page < totalPages && <Link href={`/blogs?page=${page + 1}`} className="px-4 py-2 border border-white/20 text-white">Next</Link>}
        </nav>}
      </div>
    </div>
  );
}

-- AlterTable
ALTER TABLE "Blog" ADD COLUMN     "authorName" TEXT DEFAULT 'Admin',
ADD COLUMN     "authorUrl" TEXT,
ADD COLUMN     "canonicalUrl" TEXT,
ADD COLUMN     "category" TEXT,
ADD COLUMN     "coverImageAlt" TEXT,
ADD COLUMN     "excerpt" TEXT,
ADD COLUMN     "metaKeywords" TEXT,
ADD COLUMN     "ogDescription" TEXT,
ADD COLUMN     "ogTitle" TEXT,
ADD COLUMN     "publishedAt" TIMESTAMP(3),
ADD COLUMN     "readTime" INTEGER DEFAULT 0,
ADD COLUMN     "robotsDirective" TEXT DEFAULT 'index, follow',
ADD COLUMN     "schemaJson" TEXT,
ADD COLUMN     "status" TEXT NOT NULL DEFAULT 'draft',
ADD COLUMN     "twitterDescription" TEXT,
ADD COLUMN     "twitterImage" TEXT,
ADD COLUMN     "twitterTitle" TEXT,
ADD COLUMN     "wordCount" INTEGER DEFAULT 0;

-- Preserve visibility for existing posts after public routes require a publication date.
UPDATE "Blog"
SET status = 'published', "publishedAt" = "createdAt"
WHERE "publishedAt" IS NULL;


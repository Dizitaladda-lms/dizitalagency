# DizitalAdda website and blog CMS

Next.js 16 App Router site with a Prisma/PostgreSQL blog CMS and JWT protected admin panel.

## Environment variables

Copy `.env.example` to `.env` and set the following values:

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | PostgreSQL runtime connection URL (pooler URL is supported) |
| `DIRECT_URL` | Direct PostgreSQL connection URL used by Prisma migrations |
| `JWT_SECRET` | Random signing secret, at least 32 characters |
| `ADMIN_EMAIL` | Admin sign-in email |
| `ADMIN_PASSWORD` | Admin sign-in password |
| `NEXT_PUBLIC_SITE_URL` | Canonical public site origin, without a trailing slash |
| `IMGBB_API_KEY` | ImgBB server-side image upload key |
| `WEB3FORMS_ACCESS_KEY` | Server-side key for popup lead submissions |
| `GOOGLE_SHEETS_WEBHOOK_URL` | Google Apps Script web app URL for saving all website leads to Sheets |
| `LEADS_WEBHOOK_SECRET` | Shared secret used to authenticate lead submissions to Apps Script |

See [`google-sheets/SETUP.md`](google-sheets/SETUP.md) for the Google Sheets setup. `WEB3FORMS_ACCESS_KEY` also sends email notifications when configured.

Never commit `.env` or production secrets. Use unique, long admin credentials and a cryptographically random JWT secret.

## Setup

```bash
npm ci
npm run prepare
npx prisma migrate dev
npm run dev
```

For a production deployment, set the environment values in the hosting provider, run `npx prisma migrate deploy`, then `npm run build` and `npm start`.

## Existing data backfill

Before enabling the published-only public blog filters, run this once against the production database if existing published posts have a null `publishedAt`:

```sql
UPDATE "Blog"
SET status = 'published', "publishedAt" = "createdAt"
WHERE "publishedAt" IS NULL;
```

Review the affected rows first if drafts also have null `publishedAt`; the statement intentionally publishes every such row as requested.

## Main routes

- Public articles: `/blogs`, `/blog/[slug]`
- Admin: `/admin/login`, `/admin/dashboard`, `/admin/blogs`
- Public blog APIs: `GET /api/blogs`, `GET /api/blog/[slug]`
- Admin post APIs: `GET/POST /api/posts`, `GET/PUT/PATCH/DELETE /api/posts/[id]`
- Uploads: `POST /api/upload`
- Lead form: `POST /api/lead`

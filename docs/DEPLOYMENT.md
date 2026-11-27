# Deployment

The app is a standard Next.js 15 app with a Prisma database. Two things change between your computer and the internet:

1. **Database:** local development uses a SQLite file. Online you need Postgres.
2. **Image uploads:** locally they are saved to `public/uploads`. Serverless hosts like Vercel can't save files, so uploads need cloud storage there.

## Option A — Vercel + Neon/Supabase Postgres (recommended)

1. Create a Postgres database (Neon, Supabase, or Vercel Postgres). Copy its connection string.
2. In `prisma/schema.prisma` change `provider = "sqlite"` to `provider = "postgresql"`.
3. Delete the `prisma/migrations` folder and create a fresh Postgres migration against the new database:
   ```powershell
   $env:DATABASE_URL="postgresql://..."; npx prisma migrate dev --name init
   ```
4. Push the project to a private GitHub repository and import it in Vercel.
5. In Vercel → Settings → Environment Variables, add everything from `.env.example` with real values (`DATABASE_URL`, `NEXT_PUBLIC_SITE_URL`, SMTP, analytics).
6. Deploy. Then seed once from your computer with the production `DATABASE_URL`:
   ```powershell
   $env:DATABASE_URL="postgresql://..."; npm run db:seed
   npm run admin:create -- you@yourdomain.com "a-long-password" "Your name"
   ```
7. **Image uploads:** implement `saveImage()` in `src/lib/storage.ts` with Vercel Blob or Supabase Storage (about 20 lines) and set `STORAGE_DRIVER`. Until then, add product images to `public/images/` in the repository and reference them by path.
8. **Rate limiting** is in-memory per server instance. On Vercel, swap `src/lib/rate-limit.ts` for a shared store such as Upstash Redis.

Vercel sets the `x-vercel-ip-country` header automatically, which the store uses to suggest a currency.

## Option B — A VPS (DigitalOcean, Hetzner, a Malaysian host…)

Uploads and the in-memory rate limiter work as-is on a single server.

```bash
npm ci
npm run build
npx prisma migrate deploy
npm run start            # behind nginx/Caddy with HTTPS, kept alive with pm2 or systemd
```

Back up the database daily.

## After deploying

- Visit `/admin` and complete the launch checklist.
- Check `https://yourdomain/robots.txt` and `/sitemap.xml`.
- Unpaid orders are expired whenever the admin or an order page is opened. To also run it on a timer, set `CRON_SECRET` and call `GET /api/cron/expire-orders` with the header `Authorization: Bearer <CRON_SECRET>` every hour (Vercel Cron sends this header automatically when `CRON_SECRET` is set).

# Deployment

The site runs on **Vercel** with a **Neon Postgres** database and **Vercel Blob** for photos uploaded in the admin. All three are free to start and are set up from the Vercel dashboard.

## Option A: Vercel (how the live site runs)

1. Sign in to https://vercel.com with GitHub and import the `ghostphergear` repository. Keep the default settings.
2. In the project, open **Storage** and create a **Neon** (Postgres) database and a **Blob** store, connecting both to the project. Vercel then adds `DATABASE_URL`, `DATABASE_URL_UNPOOLED` and `BLOB_READ_WRITE_TOKEN` automatically.
3. Redeploy. Every build runs `prisma migrate deploy`, so the database tables are created and kept up to date.
4. To work on your computer against the same database, run `npx vercel link` once, then `npx vercel env pull .env`.
5. Fill the database once with `npm run db:seed`, then create an admin with `npm run admin:create -- you@example.com "a-long-password" "Your name"`.

Notes:

- The site address defaults to the project's production domain (`*.vercel.app`). After adding your own domain, set `NEXT_PUBLIC_SITE_URL` to it in Vercel → Settings → Environment Variables and redeploy.
- Photos in `public/images/` ship with the code. Photos uploaded in the admin go to Vercel Blob (4 MB max each).
- Rate limiting (admin sign-in, contact form) is in-memory per server instance. That's fine at this size; for more protection, swap `src/lib/rate-limit.ts` for a shared store such as Upstash Redis.
- Vercel sets the `x-vercel-ip-country` header automatically, which the store uses to suggest a currency.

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

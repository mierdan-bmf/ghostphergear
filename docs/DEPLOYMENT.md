# Deployment

The site is hosted on **Vercel** from the GitHub repository `mierdan-bmf/ghostphergear`. Every push to `main` deploys automatically. There's no database or file storage to manage.

- **Address:** the project's `*.vercel.app` domain. To use your own domain, add it in Vercel → Settings → Domains, then set `NEXT_PUBLIC_SITE_URL` to it in Vercel → Settings → Environment Variables and redeploy.
- **Analytics (optional):** set `NEXT_PUBLIC_GA_ID` and/or `NEXT_PUBLIC_META_PIXEL_ID` in Vercel. They only load after a visitor accepts cookies.
- **Currency estimates:** rates refresh from the European Central Bank every 12 hours. Vercel's `x-vercel-ip-country` header is used to suggest a currency.

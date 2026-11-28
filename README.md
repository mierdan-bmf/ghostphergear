# Ghostphergear store

Website for Ghostphergear, a Malaysian gym and streetwear label. It's a catalogue with pre-orders by WhatsApp: nothing is bought on the site, and there's no database or admin.

## Change the product, price, stock or contact details

Everything is in one file: [src/lib/store-config.ts](src/lib/store-config.ts).

- **Price:** `priceSen` (in sen, so RM 100 = `10000`).
- **Stock per size:** `stock` in `variants` (0 shows the size as sold out).
- **Photos:** put the file in `public/images/` and add it to `images`.
- **Shipping:** `SHIPPING` (`0` = free).
- **WhatsApp number, email, Instagram, TikTok:** `STORE`.

Homepage, About and FAQ text and the policies are in [src/lib/settings.ts](src/lib/settings.ts).

Push the change to GitHub and Vercel updates the live site within a minute or two.

## Run it on your computer

Requires Node.js 20+.

```powershell
npm install
npm run dev
```

Open http://localhost:3000.

## Documentation

- [docs/PAYMENTS.md](docs/PAYMENTS.md): how WhatsApp pre-orders work
- [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md): how the site is hosted

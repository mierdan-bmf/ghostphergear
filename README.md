# Ghostphergear store

Online store for Ghostphergear, a Malaysian gym and streetwear label selling locally and internationally.

- **Storefront**: home, shop (search, filters, sorting), product pages (gallery with zoom, size guide, stock-aware size picker), WhatsApp pre-orders (no cart, checkout or customer accounts), About, Contact, FAQ, policies.
- **Pre-orders**: no buying on the site. Customers pick a size and quantity and tap **Pre-order on WhatsApp**, which opens WhatsApp with the pre-order written out. See [docs/PAYMENTS.md](docs/PAYMENTS.md).
- **Admin** (`/admin`): orders, payments, refunds, products, images, variants, inventory, categories, team accounts and roles, discount codes, shipping zones and rates, tax rules, currencies, reports and CSV exports, homepage content, policies, messages, reviews, newsletter, settings.
- **International**: prices are set in MYR; shoppers can view estimates in SGD, USD, GBP, AUD, EUR (live ECB rates, admin overrides); every order is charged in MYR; shipping is configured per country/region; an import-duties notice shows for international zones.

## Run it on your computer

Requires Node.js 20+.

```powershell
npm install
copy .env.example .env      # then edit .env (see below)
npx prisma migrate deploy   # creates the tables (DATABASE_URL must point at Postgres)
npm run db:seed
npm run dev
```

Open http://localhost:3000. The admin is at http://localhost:3000/admin (sign in at /account/login). Customers don't have accounts.

### Create your admin account

Either set `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` in `.env` before seeding, or run:

```powershell
npm run admin:create -- you@yourdomain.com "a-long-password" "Your name"
```

### Reset the local database

Wipes all data and re-seeds the catalogue (asks for confirmation):

```powershell
npx prisma migrate reset
```

## Project layout

| Path | What's there |
| --- | --- |
| `src/app/(store)` | Storefront pages |
| `src/app/admin` | Admin pages and `actions.ts` (every admin action checks the user's role) |
| `src/app/actions` | Customer-facing server actions (checkout, admin sign-in, contact) |
| `src/lib/quote.ts` | The one place prices, discounts, shipping and tax are calculated |
| `src/lib/orders.ts` | Order creation, stock reservation, payment, status changes, refunds |
| `src/lib/settings.ts` | Default content, policies and store settings (all editable in the admin) |
| `prisma/schema.prisma` | Database schema |
| `prisma/seed.ts` | Seeds the Infernal Chaos product, shipping zones, currencies |
| `docs/` | Launch checklist, deployment and payment gateway guides |

## Documentation

- [docs/LAUNCH.md](docs/LAUNCH.md): what must be done before going live
- [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md): putting the site online
- [docs/PAYMENTS.md](docs/PAYMENTS.md): how WhatsApp pre-orders work

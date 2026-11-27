# Launch checklist

The admin overview shows most of these as a live checklist. Nothing here is done for you: each item needs your real details or a decision.

## 1. Store details (Admin → Settings)

- [ ] **WhatsApp number** customers send their orders to (digits with country code, e.g. `60123456789`). Most important item.
- [ ] Business name and address.
- [ ] Support email, phone and hours.
- [ ] Instagram / TikTok / Facebook links.
- [ ] How long unpaid orders are held (default 48 hours) and the instructions shown after an order is placed.

## 2. Product (Admin → Products, Inventory)

- [ ] **Price.** Seeded at a placeholder RM 149.00.
- [ ] **Stock** for M, L, XL. Seeded at a placeholder 10 each.
- [ ] **Shipping weight.** Seeded at a placeholder 700 g.
- [ ] **Material/fabric** and **care instructions**. Left empty (hidden on the store) because they weren't supplied.
- [ ] **Product photos.** The current ones are cropped from the reference images (about 800 px wide). Shoot or export proper product images at 2000 px+ on a consistent background (front, back, print detail, on-body) and upload them.

## 3. Shipping (Admin → Shipping and tax)

- [ ] Replace the **placeholder rates** with your courier's real prices. Seeded zones: Peninsular Malaysia, East Malaysia (Sabah, Sarawak, Labuan), Singapore & Brunei, Southeast Asia, Australia & NZ, UK & Europe, US & Canada, Rest of world.
- [ ] Add weight bands if heavier orders cost more to ship.
- [ ] Decide free-shipping thresholds.
- [ ] Remove zones you don't want to ship to yet.
- [ ] Check the courier's restricted-goods and destination restrictions.

There are **no live courier quotes**. The rates you set are what customers pay. Courier APIs (EasyParcel, DHL, etc.) can be added later.

## 4. Tax, duties and compliance

- [ ] **Sales tax / SST.** No tax is added by default. Ask your accountant whether you need to register for SST or charge any tax, and if so add a rule in Admin → Shipping and tax.
- [ ] **Import duties.** International customers see a notice that their country may charge duties and taxes on delivery. Decide whether that's your policy (most small stores use "duties unpaid" / DAP).
- [ ] **Customs declarations.** Have the HS code, fabric composition, country of origin and value ready for the courier.
- [ ] **PDPA (Personal Data Protection Act 2010).** Review the privacy policy and fill in which services store customer data (host, database, email).

## 5. Policies (Admin → Policies)

- [ ] Replace every `[placeholder]` and remove the "placeholder text" note.
- [ ] Have them reviewed. They are templates, not legal advice.

## 6. Email (.env)

Without SMTP, emails (order confirmations, password resets) are only written to the server log. Pick any SMTP provider (Brevo, Resend, Postmark, Amazon SES, your domain's mail) and set:

```
SMTP_HOST=...
SMTP_PORT=587
SMTP_USER=...
SMTP_PASS=...
EMAIL_FROM="Ghostphergear <orders@yourdomain.com>"
```

Then place a test order and request a password reset to confirm emails arrive. **Not tested yet**, because no SMTP account exists.

## 7. Marketing (optional, .env)

- `NEXT_PUBLIC_GA_ID`: Google Analytics 4 measurement ID.
- `NEXT_PUBLIC_META_PIXEL_ID`: Meta Pixel ID.

Both load only after a visitor accepts the cookie banner. Events sent: `view_item`, `add_to_cart`, `begin_checkout`, `place_order` (Meta: ViewContent, AddToCart, InitiateCheckout, Lead), `newsletter_signup`.

Newsletter subscribers are exported as CSV from Admin → Newsletter for your email tool. Abandoned checkouts (email entered, no order) are listed in Admin → Reports.

## 8. Before you announce

- [ ] Deploy (see DEPLOYMENT.md) and set `NEXT_PUBLIC_SITE_URL` to your real domain.
- [ ] Place a real order end-to-end from your phone: send it on WhatsApp, record the payment in the admin, mark it shipped, and check that the tracking shows on the order page.
- [ ] Submit `https://yourdomain/sitemap.xml` in Google Search Console.
- [ ] Tick the boxes in Admin → Settings → Launch checklist.

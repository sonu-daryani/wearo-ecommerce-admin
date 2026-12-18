# Wearo admin

Admin panel for the Wearo storefront: CMS, products, payment and company settings.

**Live demo: [admin-wearo.vercel.app](https://admin-wearo.vercel.app)**

[![Tour of Wearo admin](docs/screenshots/tour.gif)](https://admin-wearo.vercel.app)

| Desktop | Mobile |
| --- | --- |
| ![Desktop](docs/screenshots/desktop.png) | <img src="docs/screenshots/mobile.png" width="220" alt="Mobile"> |

_The screenshots show the sign-in page because everything else is behind login._

**Stack:** Next.js 14 · TypeScript · Prisma · Neon Postgres · Tailwind CSS

## What it does

- Role-based access: viewer, editor, admin
- Catalogue and site-image management with optional R2 uploads
- Payment provider settings (Stripe, Razorpay, Cashfree)
- The sign-in page shows a create-only demo account for visitors

## Details

Separate Next.js app for **CMS**, **site images**, **product catalog**, **company & payment settings**, and future **CRM** screens. It shares the **same Neon Postgres database and Prisma schema** as the storefront ([wearo-ecommerce](https://github.com/sonu-daryani/wearo-ecommerce)).

---

## Run locally

```bash
git clone https://github.com/sonu-daryani/wearo-ecommerce-admin.git
cd wearo-admin
npm install
cp .env.example .env.local
```

Set in **`.env.local`**:

- **`DATABASE_URL`** — pooled Neon Postgres URL, same DB as the storefront; **`DATABASE_URL_UNPOOLED`** — direct URL for `prisma migrate deploy` (`npm run db:migrate`). Migrations live in the storefront repo and are mirrored here
- **`AUTH_SECRET`**, **`AUTH_URL=http://localhost:3001`**
- **Google OAuth** (`AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`) — redirect URI: `http://localhost:3001/api/auth/callback/google`
- **`R2_*`** — optional R2 uploads for CMS / catalog images
- **`NEXT_PUBLIC_STOREFRONT_URL`** — sidebar “Storefront” link (e.g. `http://localhost:3000`)

```bash
npm run dev
```

Open [http://localhost:3001/admin](http://localhost:3001/admin). Roles: `VIEWER`, `EDITOR`, `ADMIN` (use `npm run set-admin` or your DB script).

After schema changes: **`npx prisma db push`** (or your `db:push` script) so `CompanySettings` and related models exist.

---

## Company & payment settings

- **`/admin/settings`** — company name, logo, SEO, **currency** (code, symbol, locale, decimals).
- **`/admin/settings/payment`** — COD fees, online channels (UPI, card, wallet, net banking), **payment providers** (Stripe, Razorpay, Cashfree):
  - Add providers from a dropdown; each provider has a card with **integration + keys** modal and **remove**.
  - **Publishable / App ID** fields and **API secrets** are stored in Postgres and used only on the server (storefront reads the same DB for payment APIs).

The storefront exposes public flags via **`GET /api/company-settings`** (no secrets).

---

## Storefront link

In the **customer app** `.env`:

- `NEXT_PUBLIC_ADMIN_PORTAL_URL=http://localhost:3001` — “Admin portal” on `/account`.

---

## Scripts

| Script | Description |
| ------ | ----------- |
| `npm run dev` | Dev server on port **3001** |
| `npm run build` | `prisma generate` + `next build` |
| `npm run db:push` | Prisma `db push` with `.env.local` |
| `npm run set-admin` | Promote a user to admin (see `package.json`) |

---

## Reverse proxy (optional)

- Storefront can proxy APIs via `BACKEND_PROXY_*` (see storefront `.env.example`).
- Serving admin under the storefront origin (`/__/admin`) needs `ADMIN_APP_ORIGIN` / cookie setup on the storefront — separate tabs + `NEXT_PUBLIC_ADMIN_PORTAL_URL` is simpler.

---

## Maintainer

**Sonu Daryani** — [@sonu-daryani](https://github.com/sonu-daryani)

# POS Revolution

Smart POS management for cafés — powered by AI.

Built with Next.js 15, TypeScript, Tailwind CSS v4, and Supabase.

---

## What it does

A modern, web-based point-of-sale system designed for cafés. Owners can manage their products, categories, staff, sales, and analytics from a clean dashboard — all in the browser, no app install needed.

---

## Features built so far

| Section | Status |
|---|---|
| Auth (sign up / sign in) | ✅ Done |
| Business onboarding | ✅ Done |
| Dashboard layout & sidebar | ✅ Done |
| Products — list, add, edit, delete | ✅ Done |
| Product image upload | ✅ Done |
| AI image search (Unsplash) | ✅ Done (needs API key) |
| Staff | 🔜 Coming soon |
| Sales | 🔜 Coming soon |
| Analytics | 🔜 Coming soon |
| Suppliers | 🔜 Coming soon |
| Settings | 🔜 Coming soon |

---

## Tech stack

- **Framework:** Next.js 15 (App Router)
- **Language:** TypeScript
- **Styling:** Tailwind CSS v4
- **Database & Auth:** Supabase (PostgreSQL + Row Level Security)
- **Image hosting:** Supabase Storage
- **AI image search:** Unsplash API

---

## Getting started

### 1. Clone the repo

```bash
git clone https://github.com/edandooga1212-sys/POS-REVO.git
cd POS-REVO
npm install
```

### 2. Set up environment variables

Create a `.env.local` file in the root folder:

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
UNSPLASH_ACCESS_KEY=your_unsplash_access_key
```

- Supabase keys → your Supabase project → Settings → API
- Unsplash key → [unsplash.com/developers](https://unsplash.com/developers) → New Application

### 3. Set up Supabase Storage

In your Supabase dashboard:
1. Go to **Storage**
2. Click **New bucket**
3. Name it `product-images`
4. Enable **Public bucket**
5. Save

### 4. Run the dev server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

---

## Project structure

```
src/
├── app/
│   ├── (auth)/          # Login & signup pages
│   ├── (dashboard)/     # All dashboard pages (products, staff, sales, etc.)
│   ├── api/             # API routes (image search, onboarding chat)
│   ├── onboarding/      # Business setup flow
│   └── page.tsx         # Landing page
├── components/
│   ├── auth/            # Logout button
│   ├── layout/          # Sidebar
│   └── products/        # Product form component
├── lib/
│   └── supabase/        # Supabase browser + server clients
└── types/
    └── database.ts      # Full database type definitions
```

---

## Database tables used

| Table | Purpose |
|---|---|
| `businesses` | Stores business info |
| `user_business_access` | Links users to their business |
| `products` | Product name, description, image |
| `product_variants` | Price per product |
| `categories` | Product categories |
| `product_barcodes` | Optional barcodes |
| `locations` | Business locations |
| `staff` | Staff members |
| `transactions` | Sales records |

---

## Notes for contributors

- Never commit `.env.local` — it's in `.gitignore`
- All database queries use RLS (Row Level Security) — never bypass it in client code
- The `product_variants` table holds prices — every product has one "Default" variant
- Deleting a product sets `is_active = false` — it's never hard deleted

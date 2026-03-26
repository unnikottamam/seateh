# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
# Development
npm run dev          # Start Next.js dev server

# Build & Production
npm run build        # Production build
npm run start        # Run production server

# Linting
npm run lint         # Run ESLint

# Database (Prisma)
npm run db:migrate   # Create and apply new migration (dev only)
npm run db:deploy    # Apply migrations (production)
npm run db:generate  # Regenerate Prisma client after schema changes
npm run db:studio    # Open Prisma Studio GUI
npm run db:reset     # Reset database and re-run all migrations + seed
npm run db:status    # Check migration status
```

There are no automated tests in this project.

## Architecture

This is a **Next.js 14** (App Router) ticket-seating platform. Multi-tenant: one admin user = one organization.

### Key directories

- `src/app/` — Pages and API routes
  - `admin/` — Protected admin dashboard (events, locations, orders, users, settings)
  - `events/[orgSlug]/[eventSlug]/reserve/` — Public booking/checkout flow
  - `api/` — REST API endpoints
- `src/components/admin/` — Admin UI (dialogs, builders, tables)
- `src/components/ui/` — Radix UI-based primitives
- `src/lib/` — Server utilities (auth, prisma, redis, encryption, payments, email)
- `src/emails/` — React Email templates (sent via Resend)
- `src/hooks/` — Custom hooks (real-time seat availability via Supabase)
- `prisma/` — Schema and migrations

### Authentication

Uses **Better Auth v1.5.6** (migrated from NextAuth v4):
- Server: `src/lib/auth.ts` — Better Auth config with email/password + 2FA OTP
- Client: `src/lib/auth-client.ts` — `createAuthClient()` for browser-side calls
- Middleware: `src/middleware.ts` — Protects `/admin` routes by checking `getSessionCookie()`
- Signup triggers email verification; 2FA is OTP-based (email delivery via Resend)

### Database

**PostgreSQL** via **Supabase** with **Prisma ORM**:
- `DATABASE_URL` — pooled connection (pgbouncer), used at runtime
- `DIRECT_URL` — direct connection, used only for migrations
- Always run `npm run db:generate` after editing `prisma/schema.prisma`
- For new schema changes, use `npm run db:migrate` (creates a named migration file)

Key models: `User` (org), `Event`, `Location` (seating map), `Seat`, `Order`, `ReservationOtp`, `PaymentGateway`, `FaqTemplate`

### Payment flow

- **Stripe** only; credentials stored per-organization in `PaymentGateway`, encrypted with AES-256-GCM (`FIELD_ENCRYPTION_KEY`)
- Encryption helpers in `src/lib/encryption.ts`
- Payment provider abstraction in `src/lib/payments/` (interface + stripe-provider + gateway-resolver)
- Webhooks: `POST /api/webhooks/payments` updates order status after Stripe confirms

### Seating system

- `Location` stores a `seatingMap` JSON (grid), `sections` JSON, and `ticketCategories` JSON
- `Seat` rows are generated from the location map when an event is created
- Seat locking: transient `lockToken` on `Seat` + Upstash Redis TTL during checkout
- Real-time availability: Supabase Realtime subscription in `useRealtimeSeats` hook

### Event types

- **Seated events** — linked to a `Location`; full seating map selection flow
- **Ticket-only events** — no seating; ticket types with quantities via `ticketTypes` JSON on `Event`
- **Free events** — OTP confirmation flow instead of Stripe checkout (`ReservationOtp` model)

### UI patterns

- Dark theme with emerald accent (`src/app/globals.css` CSS variables)
- Radix UI primitives in `src/components/ui/`
- Forms use React Hook Form + Zod validation throughout
- Cloudinary for image uploads (`src/components/admin/CloudinaryUpload.tsx`)
- PDF tickets generated server-side with `@react-pdf/renderer`

### Important env vars

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | Prisma runtime (pooled) |
| `DIRECT_URL` | Prisma migrations (direct) |
| `BETTER_AUTH_SECRET` | Session signing |
| `FIELD_ENCRYPTION_KEY` | AES-256 for Stripe secrets |
| `RESEND_API_KEY` | Transactional email |
| `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME` | Image uploads |
| `UPSTASH_REDIS_REST_URL/TOKEN` | Seat locking + rate limiting |
| `NEXT_PUBLIC_SUPABASE_URL/KEY` | Realtime subscriptions |

# SmartHotel — Gestion des réservations hôtelières

SmartHotel est une plateforme de recherche, réservation et gestion d’hôtels, avec des espaces dédiés aux voyageurs, propriétaires et administrateurs. Elle prend en charge les paiements en dinars tunisiens et les interfaces en français, anglais et arabe.

## Architecture

- **Live Preview Runtime (`/server.ts` + `/src/`)**: Unified Express REST API + React/Vite frontend running on port `3000` with in-memory demo data. This mode does not persist data to MongoDB.
- **Standalone Next.js Backend (`/smarthotel-next/`)**: Next.js 16 App Router Route Handlers, Prisma ORM with 15 MongoDB models, bcryptjs, Resend + React Email templates, Twilio Verify, Cloudinary, and payment provider adapters.
- **Standalone React Frontend (`/smarthotel-react/`)**: Independent Vite + React + TypeScript + React Router + TanStack Query + Axios + Zod + Vitest + Playwright application.
- **DevOps (`docker-compose.yml`, `.github/workflows/`)**: Docker Compose configuration for a MongoDB replica set (`rs0`) required by Prisma transactions, plus CI/CD pipelines.

## Quick Start

### 1. Unified Preview App (Port 3000, in-memory demo)
```bash
npm install
npm run dev
```
Open `http://localhost:3000`.

#### Real email and SMS verification

The preview app sends verification and password-reset codes only when delivery providers are configured; it never displays OTP values in the app. Add these values to the root `.env` file:

- Email: `RESEND_API_KEY` and `RESEND_FROM_EMAIL`. Verify your sender domain in Resend for production. For initial testing, Resend's `onboarding@resend.dev` sender can only deliver to recipient addresses allowed by your Resend account.
- SMS: `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, and `TWILIO_VERIFY_SERVICE_SID`. Create a Verify service in Twilio and use phone numbers in international format (for example `+216...`). Twilio trial accounts may only send to verified recipient numbers.

Restart `npm run dev` after editing `.env`. If a provider is missing or rejects delivery, the app reports an error instead of showing a sandbox code.

### 2. MongoDB setup (Windows / PowerShell)

Install and start Docker Desktop, then from the project root start the MongoDB replica set:

```powershell
docker compose up -d mongodb
```

In a second terminal, start the Next.js API. Keep any existing `.env` file and make sure its `DATABASE_URL` is:
`mongodb://localhost:27017/smarthotel?replicaSet=rs0`

```powershell
cd smarthotel-next
if (!(Test-Path .env)) { Copy-Item .env.example .env }
npm install
npm run prisma:generate
npm run prisma:push
npm run prisma:seed
npm run dev
```

In a third terminal, start the React frontend:

```powershell
cd smarthotel-react
if (!(Test-Path .env)) { Copy-Item .env.example .env }
npm install
npm run dev
```
Open `http://localhost:5173`. The frontend calls the API at `http://localhost:3000/api`.

The Next.js backend uses Prisma and MongoDB. The root `npm run dev` command starts the in-memory preview instead; use the two-app setup above when you need MongoDB persistence.

## Demo Accounts (Password: `SmartHotel2026!`)

| Role | Email | Capabilities |
|---|---|---|
| Customer | `amina.benali@smarthotel.tn` | Search, book in TND, checkout, cancel, favorites, reviews, OTP |
| Owner | `karim.mansouri@smarthotel.tn` | Manage multiple hotels, create/delete rooms, view net TND revenue |
| Admin | `admin@smarthotel.tn` | Approve/reject pending hotels, manage users, refunds, audit logs |

## Promo Codes
- `TUNISIA15` — 15% discount on coastal stays
- `SAHARA10` — 10% discount on desert & medina stays

## Payment Architecture Notice
- `LOCAL_TUNISIA_ADAPTER` (default, `test` mode) models Tunisian payment gateways in TND.
- `STRIPE_TEST` is strictly isolated for test-mode validation (Stripe does not support direct Tunisian merchant onboarding or native TND settlement).
- No real card charges are simulated as real money; bookings confirm only after HMAC webhook signature verification.

## Implementation Checklist
- [x] Phase 1: Project initialization & monorepo architecture (`smarthotel-react/`, `smarthotel-next/`, live Express+Vite runtime)
- [x] Phase 2: 15-model MongoDB Prisma schema, indexes, seed script & server store
- [x] Phase 3: Scrypt/bcrypt auth, HttpOnly cookies + Bearer tokens, Email & SMS OTP, password reset
- [x] Phase 4: Multi-hotel & room CRUD with owner isolation
- [x] Phase 5: Search, filtering, sorting, pagination & double-booking prevention
- [x] Phase 6: Provider-independent payments, HMAC webhooks, idempotency, refunds & payouts
- [x] Phase 7: Customer, Owner & Admin dashboards
- [x] Phase 8: Unit tests, Playwright E2E, FR/EN/AR+RTL i18n, Dark mode & API docs
- [x] Phase 9: Dockerfiles, `docker-compose.yml`, GitHub Actions CI/CD

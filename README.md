# DevMetrics

DevMetrics is a developer metrics dashboard for engineering teams. It provides a single workspace for repository health, delivery velocity, quality trends, and deployment insights.

## Features

- Workspace-scoped dashboard with protected routes
- Repository metrics visualization with reusable chart components
- Delivery, quality, deployments, and team-focused dashboard pages
- tRPC API layer with end-to-end TypeScript typing
- Credentials-based authentication with NextAuth JWT sessions
- Seeded demo dataset for realistic local development

## Tech Stack

- **Framework:** Next.js 15.2.2 (App Router, Turbopack)
- **Language:** TypeScript 5.8.2 (strict mode)
- **API:** tRPC v11 + superjson + Zod
- **Database:** PostgreSQL + Prisma 6.6.0
- **Auth:** NextAuth v5 beta.25 (Credentials provider)
- **State/Data:** TanStack React Query 5.67.2
- **UI:** Tailwind CSS 3.4.17, Lucide icons, Recharts 2.15.1
- **Testing:** Vitest 3.0.8 + Testing Library, Playwright 1.58.2

## Getting Started

### Prerequisites

- Node.js 20+
- npm 10+
- PostgreSQL (local instance or remote)

### Installation

```bash
npm install
```

### Environment Setup

1. Create a local env file:

```bash
cp .env.example .env
```

2. Set the required variables in `.env`:

- `DATABASE_URL` - PostgreSQL connection string
- `NEXTAUTH_SECRET` - Secret used for JWT signing
- `NEXTAUTH_URL` - App base URL (for local dev, use `http://localhost:3000`)

### Database Setup

```bash
npm run db:generate
npm run db:push
npm run db:seed
```

### Run Locally

```bash
npm run dev
```

Open `http://localhost:3000`.

## Development Commands

| Command | Description |
| --- | --- |
| `npm run dev` | Start dev server with Turbopack |
| `npm run build` | Build production app |
| `npm start` | Start production server |
| `npm run lint` | Run Next.js lint checks |
| `npm run db:push` | Push Prisma schema to database |
| `npm run db:seed` | Seed database with demo data |
| `npm run db:studio` | Open Prisma Studio |
| `npm run db:generate` | Generate Prisma client |
| `npm test` | Run Vitest in watch mode |
| `npm run test:run` | Run Vitest once |

## Project Structure

```text
app/            # Next.js App Router pages and API routes
  (auth)/       # Login and registration pages
  api/          # NextAuth and tRPC handlers
  dashboard/    # Protected dashboard pages
components/     # Reusable UI components
  charts/       # Metric and chart components
  layout/       # Layout primitives and navigation
lib/            # Shared auth/db/trpc/context utilities
server/         # tRPC backend code and routers
  db/           # Seed script
  trpc/         # tRPC init, context, root router, feature routers
prisma/         # Prisma schema
tests/          # Unit and e2e tests
types/          # Type augmentations (e.g. next-auth)
docs/           # Specs and implementation plans
```

## Testing

- Unit and integration-style tests run with Vitest + Testing Library
- End-to-end testing is supported via Playwright
- Run local test suite:

```bash
npm run test:run
```

## License

TBD.

# DevMetrics

## Overview
DevMetrics is a developer metrics dashboard for engineering teams.
It centralizes repository health, delivery velocity, quality, and deployment insights per workspace.

## Tech Stack
- Next.js 15.2.2 (App Router, Turbopack)
- TypeScript 5.8.2 (strict mode)
- tRPC v11 + superjson
- Prisma 6.6.0 + PostgreSQL
- NextAuth v5 beta.25 (Credentials provider, JWT sessions)
- TanStack React Query 5.67.2
- Tailwind CSS 3.4.17 + Lucide icons
- Recharts 2.15.1
- Zod 3.24.2
- Vitest 3.0.8 + Testing Library
- Playwright 1.58.2

## Commands
```bash
# Development
npm run dev

# Production
npm run build
npm start

# Quality
npm run lint

# Database
npm run db:push
npm run db:seed
npm run db:studio
npm run db:generate

# Tests
npm test
npm run test:run
```

## Directory Structure
```text
app/                    # Next.js App Router entrypoints and API routes
  (auth)/               # Login and registration routes
  api/                  # NextAuth and tRPC handlers
  dashboard/            # Protected dashboard pages
components/             # Reusable UI components
  charts/               # MetricCard, LineChart, BarChart, HeatmapChart
  layout/               # Sidebar, Topbar, DateRangePicker
docs/                   # Specs and implementation plans
lib/                    # Shared utilities (auth, db, tRPC client, contexts)
prisma/                 # Prisma schema and migrations assets
server/                 # Backend code
  db/                   # Seed script
  trpc/                 # tRPC bootstrap, context, root router, feature routers
tests/                  # Unit and e2e tests
types/                  # Global type augmentations (e.g. next-auth)
```

## Key Conventions
- Use PascalCase filenames for React components and match export names.
- Use camelCase names with `Router` suffix for tRPC routers (`authRouter`, `workspaceRouter`).
- Use default exports for page components; use named exports for shared utilities.
- Use typed tRPC errors with explicit codes: `UNAUTHORIZED`, `FORBIDDEN`, `NOT_FOUND`, `CONFLICT`, `BAD_REQUEST`.
- Detect Prisma unique violations using `P2002` checks.
- Middleware protects all routes except `api/`, `_next/`, and `favicon.ico`.
- Dark mode is default (`className="dark"` on root html).
- Recharts visual styling is driven by HSL CSS variables.
- There is no shared `cn()` helper; class names are merged with inline array/join patterns.

## Data Model
- `User`: identity and auth principal.
- `Workspace`: top-level organization scope.
- `Member`: join table between `User` and `Workspace`, includes role enum.
- `Repository`: code repository under a workspace.
- `Metric`: time-series repository metrics with `MetricType` enum.
- `Deployment`: deployment events with `DeployStatus` enum.
- `PullRequest`: PR-level activity and quality signals.
- Relationships:
  - User -> Member (one-to-many)
  - Workspace -> Member and Repository (one-to-many)
  - Repository -> Metric, Deployment, PullRequest (one-to-many)
  - Cascade delete is enabled through relationship chains.

## Environment Variables
- `DATABASE_URL`: PostgreSQL connection string.
- `NEXTAUTH_SECRET`: secret used for JWT signing.
- `NEXTAUTH_URL`: canonical base URL for auth callbacks.

## Gotchas
- Default workspace slug is hardcoded as `acme-engineering` in `workspace-context.tsx`.
- `isUniqueConstraintError()` is duplicated in both auth and workspace routers.
- Date inputs are commonly passed as ISO strings and converted internally.
- Seed creates 6 months of data across 10 repositories and 8 team members.
- `protectedProcedure` verifies auth but some procedures only check workspace membership, not full resource ownership.
- If adding access rules, validate resource-level ownership explicitly.

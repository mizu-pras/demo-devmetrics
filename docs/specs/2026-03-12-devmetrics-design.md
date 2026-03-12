# DevMetrics — Developer Analytics Dashboard
## Design Specification

**Date:** 2026-03-12
**Status:** Approved
**Project path:** /home/mizu/personal/demo/devmetrics

---

## 1. Purpose

DevMetrics adalah SaaS analytics dashboard untuk tim developer.
Tujuan utama: **benchmark/stress test relentless** — membuktikan
kemampuan relentless membangun full-stack production-quality app
secara otonom via `/unleash`.

---

## 2. Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 15 (App Router) |
| API | tRPC v11 |
| Database ORM | Prisma |
| Database | PostgreSQL |
| Auth | NextAuth v5 |
| Charts | Recharts |
| UI | shadcn/ui + Tailwind CSS |
| Unit tests | Vitest + Testing Library |
| E2E tests | Playwright |

---

## 3. Features (Core + Extended)

### Auth & Multi-tenant
- Register / Login / Logout
- Session management (NextAuth)
- Multi-workspace per user
- Invite member ke workspace
- Role: Owner, Admin, Viewer (RBAC)

### Dashboard Pages
- **Overview** — summary cards: total PRs, avg cycle time, deploy freq, bug rate
- **Velocity** — time-series: PR throughput, commit freq, review time
- **Quality** — bug rate trend, test coverage %, failed builds
- **Deployments** — deploy frequency heatmap, DORA metrics
- **Team** — per-member contribution breakdown

### UX & Filtering
- Date range picker (7d, 30d, 90d, custom)
- Filter by repository, team member, branch
- Skeleton loading states
- Empty states dengan CTA
- Responsive layout

### Seed Data
- 6 bulan history realistis
- 10 repositories, 8 team members
- Via `prisma db seed`

### Tests
- Unit tests: semua tRPC routers
- Component tests: chart components
- E2E: auth flow + dashboard navigation

---

## 4. Database Schema

```prisma
model User {
  id         String    @id @default(cuid())
  name       String
  email      String    @unique
  password   String
  members    Member[]
  createdAt  DateTime  @default(now())
}

model Workspace {
  id           String       @id @default(cuid())
  name         String
  slug         String       @unique
  members      Member[]
  repositories Repository[]
  createdAt    DateTime     @default(now())
}

model Member {
  id          String    @id @default(cuid())
  userId      String
  workspaceId String
  role        Role      @default(VIEWER)
  user        User      @relation(fields: [userId], references: [id])
  workspace   Workspace @relation(fields: [workspaceId], references: [id])
}

enum Role { OWNER ADMIN VIEWER }

model Repository {
  id           String        @id @default(cuid())
  name         String
  workspaceId  String
  workspace    Workspace     @relation(fields: [workspaceId], references: [id])
  metrics      Metric[]
  deployments  Deployment[]
  pullRequests PullRequest[]
}

model Metric {
  id     String     @id @default(cuid())
  repoId String
  date   DateTime
  type   MetricType
  value  Float
  repo   Repository @relation(fields: [repoId], references: [id])
}

enum MetricType {
  PR_COUNT
  COMMIT_COUNT
  REVIEW_TIME
  BUG_COUNT
  COVERAGE_PCT
  DEPLOY_COUNT
}

model Deployment {
  id         String     @id @default(cuid())
  repoId     String
  env        String
  deployedAt DateTime
  status     String
  repo       Repository @relation(fields: [repoId], references: [id])
}

model PullRequest {
  id         String     @id @default(cuid())
  repoId     String
  author     String
  createdAt  DateTime
  mergedAt   DateTime?
  reviewTime Int?
  repo       Repository @relation(fields: [repoId], references: [id])
}
```

---

## 5. Directory Structure

```
devmetrics/
├── app/
│   ├── (auth)/
│   │   ├── login/page.tsx
│   │   └── register/page.tsx
│   ├── (dashboard)/
│   │   ├── layout.tsx              # Sidebar + topbar
│   │   ├── overview/page.tsx
│   │   ├── velocity/page.tsx
│   │   ├── quality/page.tsx
│   │   ├── deployments/page.tsx
│   │   └── team/page.tsx
│   ├── api/
│   │   ├── auth/[...nextauth]/route.ts
│   │   └── trpc/[trpc]/route.ts
│   ├── layout.tsx
│   └── page.tsx                    # Landing / redirect
├── server/
│   ├── trpc/
│   │   ├── index.ts                # tRPC init
│   │   ├── context.ts              # Request context
│   │   ├── router.ts               # Root router
│   │   └── routers/
│   │       ├── auth.ts
│   │       ├── workspace.ts
│   │       ├── metrics.ts
│   │       └── reports.ts
│   └── db/
│       └── seed.ts
├── components/
│   ├── charts/
│   │   ├── LineChart.tsx
│   │   ├── BarChart.tsx
│   │   ├── HeatmapChart.tsx
│   │   └── MetricCard.tsx
│   ├── ui/                         # shadcn/ui components
│   └── layout/
│       ├── Sidebar.tsx
│       ├── Topbar.tsx
│       └── DateRangePicker.tsx
├── lib/
│   ├── auth.ts                     # NextAuth config
│   ├── trpc.ts                     # tRPC client
│   └── utils.ts
├── tests/
│   ├── unit/
│   │   └── routers/
│   └── e2e/
│       ├── auth.spec.ts
│       └── dashboard.spec.ts
├── prisma/
│   └── schema.prisma
├── .env.example
├── package.json
└── README.md
```

---

## 6. Agent Dispatch Plan

| Agent | Responsibility |
|-------|---------------|
| Conductor | Orchestrasi, task splitting, validation |
| Artisan | Prisma schema, tRPC routers, auth, seed data, unit tests |
| Maestro | Dashboard pages, chart components, layout, Tailwind styling |
| Sentinel | Security review, code quality check, bug tracing |
| Scout | Codebase exploration, pattern checking, inconsistency finding |

---

## 7. Relentless Capabilities Demonstrated

| Capability | How it's demonstrated |
|-----------|-----------------------|
| `/unleash` full pipeline | Build entire app from scratch |
| Multi-agent parallelism | Artisan (backend) + Maestro (frontend) parallel |
| Pursuit loop | Runs until all tests pass |
| Sentinel review | Auto code-review after implementation |
| Skill ecosystem | TDD, verification-before-completion, ui-craft |
| Circuit breaker | If agent loops, auto-halt |
| Session persistence | `/resume` jika interrupted |

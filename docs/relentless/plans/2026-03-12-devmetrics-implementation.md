# DevMetrics Implementation Plan

> **For agentic workers:** REQUIRED: Use relentless pursuit loop for execution. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a full-stack developer analytics dashboard (DevMetrics) with auth, multi-tenant workspaces, tRPC API, Prisma ORM, and interactive chart dashboards.

**Architecture:** Next.js 15 App Router with tRPC v11 for type-safe API, Prisma for database access, NextAuth v5 for authentication, shadcn/ui + Tailwind for UI, Recharts for data visualization. Server-side tRPC routers provide data to client components via React Query.

**Tech Stack:** Next.js 15, tRPC v11, Prisma, PostgreSQL, NextAuth v5, Recharts, shadcn/ui, Tailwind CSS, Vitest, Playwright

---

## Chunk 1: Project Scaffolding & Infrastructure

### Task 1: Initialize Next.js Project

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `next.config.ts`
- Create: `tailwind.config.ts`
- Create: `postcss.config.mjs`
- Create: `.env.example`
- Create: `.env`
- Create: `.gitignore`

- [ ] **Step 1: Create Next.js 15 app with TypeScript and Tailwind**

```bash
npx create-next-app@latest . --typescript --tailwind --eslint --app --src-dir=false --import-alias="@/*" --turbopack --yes
```

- [ ] **Step 2: Install core dependencies**

```bash
npm install @trpc/server@next @trpc/client@next @trpc/react-query@next @trpc/next@next @tanstack/react-query @prisma/client next-auth@beta recharts date-fns zod bcryptjs superjson
npm install -D prisma @types/bcryptjs vitest @vitejs/plugin-react @testing-library/react @testing-library/jest-dom jsdom
```

- [ ] **Step 3: Install shadcn/ui**

```bash
npx shadcn@latest init -d
```

- [ ] **Step 4: Add shadcn components we'll need**

```bash
npx shadcn@latest add button card input label select separator sheet sidebar skeleton tabs badge avatar dropdown-menu calendar popover
```

- [ ] **Step 5: Create .env.example and .env**

`.env.example`:
```
DATABASE_URL="postgresql://user:password@localhost:5432/devmetrics"
NEXTAUTH_SECRET="your-secret-here"
NEXTAUTH_URL="http://localhost:3000"
```

`.env`:
```
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/devmetrics"
NEXTAUTH_SECRET="devmetrics-dev-secret-change-in-production"
NEXTAUTH_URL="http://localhost:3000"
```

- [ ] **Step 6: Create vitest config**

Create `vitest.config.ts`:
```typescript
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import path from 'path'

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./tests/setup.ts'],
    globals: true,
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, '.'),
    },
  },
})
```

Create `tests/setup.ts`:
```typescript
import '@testing-library/jest-dom/vitest'
```

- [ ] **Step 7: Update package.json scripts**

Add to scripts:
```json
{
  "db:push": "prisma db push",
  "db:seed": "prisma db seed",
  "db:studio": "prisma studio",
  "db:generate": "prisma generate",
  "test": "vitest",
  "test:run": "vitest run"
}
```

- [ ] **Step 8: Commit scaffolding**

```bash
git init && git add -A && git commit -m "chore: scaffold Next.js 15 project with core dependencies"
```

---

### Task 2: Prisma Schema & Database Setup

**Files:**
- Create: `prisma/schema.prisma`

- [ ] **Step 1: Create Prisma schema**

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

model User {
  id        String   @id @default(cuid())
  name      String
  email     String   @unique
  password  String
  members   Member[]
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
}

model Workspace {
  id           String       @id @default(cuid())
  name         String
  slug         String       @unique
  members      Member[]
  repositories Repository[]
  createdAt    DateTime     @default(now())
  updatedAt    DateTime     @updatedAt
}

model Member {
  id          String    @id @default(cuid())
  userId      String
  workspaceId String
  role        Role      @default(VIEWER)
  user        User      @relation(fields: [userId], references: [id], onDelete: Cascade)
  workspace   Workspace @relation(fields: [workspaceId], references: [id], onDelete: Cascade)
  createdAt   DateTime  @default(now())

  @@unique([userId, workspaceId])
}

enum Role {
  OWNER
  ADMIN
  VIEWER
}

model Repository {
  id           String        @id @default(cuid())
  name         String
  workspaceId  String
  workspace    Workspace     @relation(fields: [workspaceId], references: [id], onDelete: Cascade)
  metrics      Metric[]
  deployments  Deployment[]
  pullRequests PullRequest[]
  createdAt    DateTime      @default(now())

  @@unique([name, workspaceId])
}

model Metric {
  id     String     @id @default(cuid())
  repoId String
  date   DateTime
  type   MetricType
  value  Float
  repo   Repository @relation(fields: [repoId], references: [id], onDelete: Cascade)

  @@index([repoId, date])
  @@index([type, date])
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
  repo       Repository @relation(fields: [repoId], references: [id], onDelete: Cascade)

  @@index([repoId, deployedAt])
}

model PullRequest {
  id         String    @id @default(cuid())
  repoId     String
  author     String
  title      String    @default("")
  createdAt  DateTime
  mergedAt   DateTime?
  reviewTime Int?
  repo       Repository @relation(fields: [repoId], references: [id], onDelete: Cascade)

  @@index([repoId, createdAt])
}
```

- [ ] **Step 2: Create Prisma client singleton**

Create `lib/db.ts`:
```typescript
import { PrismaClient } from '@prisma/client'

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

export const db = globalForPrisma.prisma ?? new PrismaClient()

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = db
```

- [ ] **Step 3: Generate Prisma client and push schema**

```bash
npx prisma generate
npx prisma db push
```

- [ ] **Step 4: Commit Prisma schema**

```bash
git add -A && git commit -m "feat: add Prisma schema with all models and indexes"
```

---

### Task 3: Auth Setup (NextAuth v5)

**Files:**
- Create: `lib/auth.ts`
- Create: `lib/auth.config.ts`
- Create: `app/api/auth/[...nextauth]/route.ts`
- Create: `middleware.ts`

- [ ] **Step 1: Create auth configuration**

Create `lib/auth.config.ts`:
```typescript
import type { NextAuthConfig } from 'next-auth'

export const authConfig = {
  pages: {
    signIn: '/login',
  },
  callbacks: {
    authorized({ auth, request: { nextUrl } }) {
      const isLoggedIn = !!auth?.user
      const isOnDashboard = nextUrl.pathname.startsWith('/dashboard')
      const isOnAuth = nextUrl.pathname.startsWith('/login') || nextUrl.pathname.startsWith('/register')

      if (isOnDashboard) {
        if (isLoggedIn) return true
        return false // Redirect to login
      }

      if (isOnAuth && isLoggedIn) {
        return Response.redirect(new URL('/dashboard/overview', nextUrl))
      }

      return true
    },
  },
  providers: [],
} satisfies NextAuthConfig
```

Create `lib/auth.ts`:
```typescript
import NextAuth from 'next-auth'
import Credentials from 'next-auth/providers/credentials'
import bcrypt from 'bcryptjs'
import { z } from 'zod'
import { authConfig } from './auth.config'
import { db } from './db'

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      async authorize(credentials) {
        const parsed = z
          .object({ email: z.string().email(), password: z.string().min(6) })
          .safeParse(credentials)

        if (!parsed.success) return null

        const user = await db.user.findUnique({
          where: { email: parsed.data.email },
        })

        if (!user) return null

        const passwordsMatch = await bcrypt.compare(parsed.data.password, user.password)
        if (!passwordsMatch) return null

        return { id: user.id, name: user.name, email: user.email }
      },
    }),
  ],
  callbacks: {
    ...authConfig.callbacks,
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id
      }
      return token
    },
    async session({ session, token }) {
      if (token?.id) {
        session.user.id = token.id as string
      }
      return session
    },
  },
  session: { strategy: 'jwt' },
})
```

Create `app/api/auth/[...nextauth]/route.ts`:
```typescript
import { handlers } from '@/lib/auth'

export const { GET, POST } = handlers
```

Create `middleware.ts`:
```typescript
import NextAuth from 'next-auth'
import { authConfig } from '@/lib/auth.config'

export default NextAuth(authConfig).auth

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico).*)'],
}
```

- [ ] **Step 2: Create next-auth type augmentation**

Create `types/next-auth.d.ts`:
```typescript
import { DefaultSession } from 'next-auth'

declare module 'next-auth' {
  interface Session {
    user: {
      id: string
    } & DefaultSession['user']
  }
}
```

- [ ] **Step 3: Commit auth setup**

```bash
git add -A && git commit -m "feat: add NextAuth v5 with credentials provider and JWT sessions"
```

---

### Task 4: tRPC Setup

**Files:**
- Create: `server/trpc/index.ts`
- Create: `server/trpc/context.ts`
- Create: `server/trpc/router.ts`
- Create: `app/api/trpc/[trpc]/route.ts`
- Create: `lib/trpc.ts`
- Create: `lib/trpc-provider.tsx`

- [ ] **Step 1: Create tRPC initialization**

Create `server/trpc/index.ts`:
```typescript
import { initTRPC, TRPCError } from '@trpc/server'
import superjson from 'superjson'
import type { Context } from './context'

const t = initTRPC.context<Context>().create({
  transformer: superjson,
})

export const router = t.router
export const publicProcedure = t.procedure
export const protectedProcedure = t.procedure.use(async ({ ctx, next }) => {
  if (!ctx.session?.user) {
    throw new TRPCError({ code: 'UNAUTHORIZED' })
  }
  return next({
    ctx: {
      ...ctx,
      session: ctx.session,
      user: ctx.session.user,
    },
  })
})
```

Create `server/trpc/context.ts`:
```typescript
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'

export async function createContext() {
  const session = await auth()

  return {
    db,
    session,
  }
}

export type Context = Awaited<ReturnType<typeof createContext>>
```

- [ ] **Step 2: Create tRPC client and provider**

Create `lib/trpc.ts`:
```typescript
import { createTRPCReact } from '@trpc/react-query'
import type { AppRouter } from '@/server/trpc/router'

export const trpc = createTRPCReact<AppRouter>()
```

Create `lib/trpc-provider.tsx`:
```typescript
'use client'

import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { httpBatchLink } from '@trpc/client'
import { useState } from 'react'
import superjson from 'superjson'
import { trpc } from './trpc'

function getBaseUrl() {
  if (typeof window !== 'undefined') return ''
  return `http://localhost:${process.env.PORT ?? 3000}`
}

export function TRPCProvider({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(() => new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 5 * 60 * 1000,
        refetchOnWindowFocus: false,
      },
    },
  }))

  const [trpcClient] = useState(() =>
    trpc.createClient({
      links: [
        httpBatchLink({
          url: `${getBaseUrl()}/api/trpc`,
          transformer: superjson,
        }),
      ],
    })
  )

  return (
    <trpc.Provider client={trpcClient} queryClient={queryClient}>
      <QueryClientProvider client={queryClient}>
        {children}
      </QueryClientProvider>
    </trpc.Provider>
  )
}
```

- [ ] **Step 3: Create tRPC API route handler**

Create `app/api/trpc/[trpc]/route.ts`:
```typescript
import { fetchRequestHandler } from '@trpc/server/adapters/fetch'
import { appRouter } from '@/server/trpc/router'
import { createContext } from '@/server/trpc/context'

const handler = (req: Request) =>
  fetchRequestHandler({
    endpoint: '/api/trpc',
    req,
    router: appRouter,
    createContext,
  })

export { handler as GET, handler as POST }
```

- [ ] **Step 4: Commit tRPC setup**

```bash
git add -A && git commit -m "feat: add tRPC v11 with protected procedures and React Query provider"
```

---

## Chunk 2: tRPC Routers (Backend Logic)

### Task 5: Auth Router

**Files:**
- Create: `server/trpc/routers/auth.ts`
- Create: `tests/unit/routers/auth.test.ts`

- [ ] **Step 1: Create auth router**

Create `server/trpc/routers/auth.ts`:
```typescript
import { z } from 'zod'
import bcrypt from 'bcryptjs'
import { router, publicProcedure, protectedProcedure } from '../index'
import { TRPCError } from '@trpc/server'

export const authRouter = router({
  register: publicProcedure
    .input(
      z.object({
        name: z.string().min(2),
        email: z.string().email(),
        password: z.string().min(6),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const existing = await ctx.db.user.findUnique({
        where: { email: input.email },
      })

      if (existing) {
        throw new TRPCError({
          code: 'CONFLICT',
          message: 'Email already in use',
        })
      }

      const hashedPassword = await bcrypt.hash(input.password, 10)

      const user = await ctx.db.user.create({
        data: {
          name: input.name,
          email: input.email,
          password: hashedPassword,
        },
      })

      return { id: user.id, name: user.name, email: user.email }
    }),

  me: protectedProcedure.query(async ({ ctx }) => {
    const user = await ctx.db.user.findUnique({
      where: { id: ctx.user.id },
      select: { id: true, name: true, email: true, createdAt: true },
    })

    if (!user) {
      throw new TRPCError({ code: 'NOT_FOUND', message: 'User not found' })
    }

    return user
  }),
})
```

- [ ] **Step 2: Create auth router unit test**

Create `tests/unit/routers/auth.test.ts`:
```typescript
import { describe, it, expect, vi, beforeEach } from 'vitest'

// Mock test — validates router shape and basic logic
describe('auth router', () => {
  it('should export register and me procedures', async () => {
    const { authRouter } = await import('@/server/trpc/routers/auth')
    expect(authRouter).toBeDefined()
    expect(authRouter._def.procedures.register).toBeDefined()
    expect(authRouter._def.procedures.me).toBeDefined()
  })
})
```

- [ ] **Step 3: Run tests**

```bash
npx vitest run tests/unit/routers/auth.test.ts
```

- [ ] **Step 4: Commit**

```bash
git add -A && git commit -m "feat: add auth router with register and me procedures"
```

---

### Task 6: Workspace Router

**Files:**
- Create: `server/trpc/routers/workspace.ts`
- Create: `tests/unit/routers/workspace.test.ts`

- [ ] **Step 1: Create workspace router**

Create `server/trpc/routers/workspace.ts`:
```typescript
import { z } from 'zod'
import { router, protectedProcedure } from '../index'
import { TRPCError } from '@trpc/server'

export const workspaceRouter = router({
  list: protectedProcedure.query(async ({ ctx }) => {
    const memberships = await ctx.db.member.findMany({
      where: { userId: ctx.user.id },
      include: {
        workspace: {
          include: {
            _count: { select: { members: true, repositories: true } },
          },
        },
      },
    })

    return memberships.map((m) => ({
      ...m.workspace,
      role: m.role,
      memberCount: m.workspace._count.members,
      repoCount: m.workspace._count.repositories,
    }))
  }),

  create: protectedProcedure
    .input(z.object({ name: z.string().min(2), slug: z.string().min(2).regex(/^[a-z0-9-]+$/) }))
    .mutation(async ({ ctx, input }) => {
      const existing = await ctx.db.workspace.findUnique({ where: { slug: input.slug } })
      if (existing) {
        throw new TRPCError({ code: 'CONFLICT', message: 'Slug already taken' })
      }

      const workspace = await ctx.db.workspace.create({
        data: {
          name: input.name,
          slug: input.slug,
          members: {
            create: { userId: ctx.user.id, role: 'OWNER' },
          },
        },
      })

      return workspace
    }),

  getBySlug: protectedProcedure
    .input(z.object({ slug: z.string() }))
    .query(async ({ ctx, input }) => {
      const workspace = await ctx.db.workspace.findUnique({
        where: { slug: input.slug },
        include: {
          members: { include: { user: { select: { id: true, name: true, email: true } } } },
          repositories: true,
        },
      })

      if (!workspace) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Workspace not found' })
      }

      const isMember = workspace.members.some((m) => m.userId === ctx.user.id)
      if (!isMember) {
        throw new TRPCError({ code: 'FORBIDDEN', message: 'Not a member of this workspace' })
      }

      return workspace
    }),

  invite: protectedProcedure
    .input(z.object({ workspaceId: z.string(), email: z.string().email(), role: z.enum(['ADMIN', 'VIEWER']) }))
    .mutation(async ({ ctx, input }) => {
      // Check requester is OWNER or ADMIN
      const requesterMembership = await ctx.db.member.findUnique({
        where: { userId_workspaceId: { userId: ctx.user.id, workspaceId: input.workspaceId } },
      })

      if (!requesterMembership || requesterMembership.role === 'VIEWER') {
        throw new TRPCError({ code: 'FORBIDDEN', message: 'Only owners and admins can invite' })
      }

      const invitee = await ctx.db.user.findUnique({ where: { email: input.email } })
      if (!invitee) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'User not found' })
      }

      const existingMembership = await ctx.db.member.findUnique({
        where: { userId_workspaceId: { userId: invitee.id, workspaceId: input.workspaceId } },
      })

      if (existingMembership) {
        throw new TRPCError({ code: 'CONFLICT', message: 'User is already a member' })
      }

      return ctx.db.member.create({
        data: { userId: invitee.id, workspaceId: input.workspaceId, role: input.role },
      })
    }),
})
```

- [ ] **Step 2: Create workspace router unit test**

Create `tests/unit/routers/workspace.test.ts`:
```typescript
import { describe, it, expect } from 'vitest'

describe('workspace router', () => {
  it('should export list, create, getBySlug, and invite procedures', async () => {
    const { workspaceRouter } = await import('@/server/trpc/routers/workspace')
    expect(workspaceRouter).toBeDefined()
    expect(workspaceRouter._def.procedures.list).toBeDefined()
    expect(workspaceRouter._def.procedures.create).toBeDefined()
    expect(workspaceRouter._def.procedures.getBySlug).toBeDefined()
    expect(workspaceRouter._def.procedures.invite).toBeDefined()
  })
})
```

- [ ] **Step 3: Run tests and commit**

```bash
npx vitest run tests/unit/routers/workspace.test.ts
git add -A && git commit -m "feat: add workspace router with CRUD and invite"
```

---

### Task 7: Metrics Router

**Files:**
- Create: `server/trpc/routers/metrics.ts`
- Create: `tests/unit/routers/metrics.test.ts`

- [ ] **Step 1: Create metrics router**

Create `server/trpc/routers/metrics.ts`:
```typescript
import { z } from 'zod'
import { router, protectedProcedure } from '../index'
import { TRPCError } from '@trpc/server'

const dateRangeInput = z.object({
  workspaceSlug: z.string(),
  startDate: z.string().datetime(),
  endDate: z.string().datetime(),
  repoId: z.string().optional(),
})

export const metricsRouter = router({
  overview: protectedProcedure
    .input(dateRangeInput)
    .query(async ({ ctx, input }) => {
      const workspace = await ctx.db.workspace.findUnique({
        where: { slug: input.workspaceSlug },
        include: { repositories: { select: { id: true } } },
      })

      if (!workspace) throw new TRPCError({ code: 'NOT_FOUND' })

      const repoIds = input.repoId
        ? [input.repoId]
        : workspace.repositories.map((r) => r.id)

      const startDate = new Date(input.startDate)
      const endDate = new Date(input.endDate)

      const [prCount, avgReviewTime, deployCount, bugCount] = await Promise.all([
        ctx.db.pullRequest.count({
          where: { repoId: { in: repoIds }, createdAt: { gte: startDate, lte: endDate } },
        }),
        ctx.db.pullRequest.aggregate({
          where: { repoId: { in: repoIds }, mergedAt: { gte: startDate, lte: endDate }, reviewTime: { not: null } },
          _avg: { reviewTime: true },
        }),
        ctx.db.deployment.count({
          where: { repoId: { in: repoIds }, deployedAt: { gte: startDate, lte: endDate }, status: 'success' },
        }),
        ctx.db.metric.aggregate({
          where: { repoId: { in: repoIds }, date: { gte: startDate, lte: endDate }, type: 'BUG_COUNT' },
          _sum: { value: true },
        }),
      ])

      return {
        totalPRs: prCount,
        avgCycleTime: Math.round(avgReviewTime._avg.reviewTime ?? 0),
        deployFrequency: deployCount,
        bugRate: bugCount._sum.value ?? 0,
      }
    }),

  velocity: protectedProcedure
    .input(dateRangeInput)
    .query(async ({ ctx, input }) => {
      const workspace = await ctx.db.workspace.findUnique({
        where: { slug: input.workspaceSlug },
        include: { repositories: { select: { id: true } } },
      })

      if (!workspace) throw new TRPCError({ code: 'NOT_FOUND' })

      const repoIds = input.repoId
        ? [input.repoId]
        : workspace.repositories.map((r) => r.id)

      const metrics = await ctx.db.metric.findMany({
        where: {
          repoId: { in: repoIds },
          date: { gte: new Date(input.startDate), lte: new Date(input.endDate) },
          type: { in: ['PR_COUNT', 'COMMIT_COUNT', 'REVIEW_TIME'] },
        },
        orderBy: { date: 'asc' },
      })

      return metrics.map((m) => ({
        date: m.date.toISOString(),
        type: m.type,
        value: m.value,
      }))
    }),

  quality: protectedProcedure
    .input(dateRangeInput)
    .query(async ({ ctx, input }) => {
      const workspace = await ctx.db.workspace.findUnique({
        where: { slug: input.workspaceSlug },
        include: { repositories: { select: { id: true } } },
      })

      if (!workspace) throw new TRPCError({ code: 'NOT_FOUND' })

      const repoIds = input.repoId
        ? [input.repoId]
        : workspace.repositories.map((r) => r.id)

      const metrics = await ctx.db.metric.findMany({
        where: {
          repoId: { in: repoIds },
          date: { gte: new Date(input.startDate), lte: new Date(input.endDate) },
          type: { in: ['BUG_COUNT', 'COVERAGE_PCT'] },
        },
        orderBy: { date: 'asc' },
      })

      return metrics.map((m) => ({
        date: m.date.toISOString(),
        type: m.type,
        value: m.value,
      }))
    }),

  deployments: protectedProcedure
    .input(dateRangeInput)
    .query(async ({ ctx, input }) => {
      const workspace = await ctx.db.workspace.findUnique({
        where: { slug: input.workspaceSlug },
        include: { repositories: { select: { id: true } } },
      })

      if (!workspace) throw new TRPCError({ code: 'NOT_FOUND' })

      const repoIds = input.repoId
        ? [input.repoId]
        : workspace.repositories.map((r) => r.id)

      const deployments = await ctx.db.deployment.findMany({
        where: {
          repoId: { in: repoIds },
          deployedAt: { gte: new Date(input.startDate), lte: new Date(input.endDate) },
        },
        include: { repo: { select: { name: true } } },
        orderBy: { deployedAt: 'desc' },
      })

      return deployments.map((d) => ({
        id: d.id,
        repoName: d.repo.name,
        env: d.env,
        deployedAt: d.deployedAt.toISOString(),
        status: d.status,
      }))
    }),

  team: protectedProcedure
    .input(dateRangeInput)
    .query(async ({ ctx, input }) => {
      const workspace = await ctx.db.workspace.findUnique({
        where: { slug: input.workspaceSlug },
        include: { repositories: { select: { id: true } } },
      })

      if (!workspace) throw new TRPCError({ code: 'NOT_FOUND' })

      const repoIds = input.repoId
        ? [input.repoId]
        : workspace.repositories.map((r) => r.id)

      const pullRequests = await ctx.db.pullRequest.findMany({
        where: {
          repoId: { in: repoIds },
          createdAt: { gte: new Date(input.startDate), lte: new Date(input.endDate) },
        },
        select: { author: true, reviewTime: true, mergedAt: true },
      })

      const authorMap = new Map<string, { prCount: number; avgReviewTime: number; mergedCount: number }>()

      for (const pr of pullRequests) {
        const existing = authorMap.get(pr.author) ?? { prCount: 0, avgReviewTime: 0, mergedCount: 0 }
        existing.prCount++
        if (pr.mergedAt) existing.mergedCount++
        if (pr.reviewTime) {
          existing.avgReviewTime =
            (existing.avgReviewTime * (existing.prCount - 1) + pr.reviewTime) / existing.prCount
        }
        authorMap.set(pr.author, existing)
      }

      return Array.from(authorMap.entries()).map(([author, stats]) => ({
        author,
        prCount: stats.prCount,
        avgReviewTime: Math.round(stats.avgReviewTime),
        mergedCount: stats.mergedCount,
      }))
    }),
})
```

- [ ] **Step 2: Create metrics router unit test**

Create `tests/unit/routers/metrics.test.ts`:
```typescript
import { describe, it, expect } from 'vitest'

describe('metrics router', () => {
  it('should export all metric procedures', async () => {
    const { metricsRouter } = await import('@/server/trpc/routers/metrics')
    expect(metricsRouter).toBeDefined()
    expect(metricsRouter._def.procedures.overview).toBeDefined()
    expect(metricsRouter._def.procedures.velocity).toBeDefined()
    expect(metricsRouter._def.procedures.quality).toBeDefined()
    expect(metricsRouter._def.procedures.deployments).toBeDefined()
    expect(metricsRouter._def.procedures.team).toBeDefined()
  })
})
```

- [ ] **Step 3: Run tests and commit**

```bash
npx vitest run tests/unit/routers/metrics.test.ts
git add -A && git commit -m "feat: add metrics router with overview, velocity, quality, deployments, team"
```

---

### Task 8: Root Router Assembly

**Files:**
- Create: `server/trpc/router.ts`

- [ ] **Step 1: Create root router**

Create `server/trpc/router.ts`:
```typescript
import { router } from './index'
import { authRouter } from './routers/auth'
import { workspaceRouter } from './routers/workspace'
import { metricsRouter } from './routers/metrics'

export const appRouter = router({
  auth: authRouter,
  workspace: workspaceRouter,
  metrics: metricsRouter,
})

export type AppRouter = typeof appRouter
```

- [ ] **Step 2: Run all router tests**

```bash
npx vitest run tests/unit/routers/
```

- [ ] **Step 3: Commit**

```bash
git add -A && git commit -m "feat: assemble root tRPC router"
```

---

### Task 9: Seed Data

**Files:**
- Create: `server/db/seed.ts`

- [ ] **Step 1: Create comprehensive seed script**

Create `server/db/seed.ts`:
```typescript
import { PrismaClient, MetricType } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

const TEAM_MEMBERS = [
  'alice', 'bob', 'carol', 'dave', 'eve', 'frank', 'grace', 'henry',
]

const REPO_NAMES = [
  'api-gateway', 'web-frontend', 'mobile-app', 'auth-service',
  'data-pipeline', 'notification-service', 'payment-engine',
  'search-service', 'analytics-core', 'infra-config',
]

function randomBetween(min: number, max: number) {
  return Math.floor(Math.random() * (max - min + 1)) + min
}

function randomFloat(min: number, max: number) {
  return Math.round((Math.random() * (max - min) + min) * 100) / 100
}

async function seed() {
  console.log('Seeding database...')

  // Clean existing data
  await prisma.metric.deleteMany()
  await prisma.pullRequest.deleteMany()
  await prisma.deployment.deleteMany()
  await prisma.repository.deleteMany()
  await prisma.member.deleteMany()
  await prisma.workspace.deleteMany()
  await prisma.user.deleteMany()

  // Create demo user
  const hashedPassword = await bcrypt.hash('password123', 10)
  const demoUser = await prisma.user.create({
    data: { name: 'Demo User', email: 'demo@devmetrics.io', password: hashedPassword },
  })

  // Create additional team users
  const teamUsers = await Promise.all(
    TEAM_MEMBERS.map((name) =>
      prisma.user.create({
        data: {
          name: name.charAt(0).toUpperCase() + name.slice(1),
          email: `${name}@devmetrics.io`,
          password: hashedPassword,
        },
      })
    )
  )

  // Create workspace
  const workspace = await prisma.workspace.create({
    data: { name: 'Acme Engineering', slug: 'acme-engineering' },
  })

  // Add members
  await prisma.member.create({
    data: { userId: demoUser.id, workspaceId: workspace.id, role: 'OWNER' },
  })

  await Promise.all(
    teamUsers.map((user, i) =>
      prisma.member.create({
        data: {
          userId: user.id,
          workspaceId: workspace.id,
          role: i < 2 ? 'ADMIN' : 'VIEWER',
        },
      })
    )
  )

  // Create repositories
  const repos = await Promise.all(
    REPO_NAMES.map((name) =>
      prisma.repository.create({
        data: { name, workspaceId: workspace.id },
      })
    )
  )

  // Generate 6 months of data
  const now = new Date()
  const sixMonthsAgo = new Date(now)
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6)

  for (const repo of repos) {
    const currentDate = new Date(sixMonthsAgo)

    while (currentDate <= now) {
      // Daily metrics
      const metricTypes: { type: MetricType; min: number; max: number }[] = [
        { type: 'PR_COUNT', min: 0, max: 5 },
        { type: 'COMMIT_COUNT', min: 1, max: 20 },
        { type: 'REVIEW_TIME', min: 30, max: 480 },
        { type: 'BUG_COUNT', min: 0, max: 3 },
        { type: 'COVERAGE_PCT', min: 60, max: 95 },
        { type: 'DEPLOY_COUNT', min: 0, max: 3 },
      ]

      await prisma.metric.createMany({
        data: metricTypes.map(({ type, min, max }) => ({
          repoId: repo.id,
          date: new Date(currentDate),
          type,
          value: type === 'COVERAGE_PCT' ? randomFloat(min, max) : randomBetween(min, max),
        })),
      })

      // Pull requests (some days)
      const prCount = randomBetween(0, 3)
      for (let i = 0; i < prCount; i++) {
        const author = TEAM_MEMBERS[randomBetween(0, TEAM_MEMBERS.length - 1)]
        const createdAt = new Date(currentDate)
        createdAt.setHours(randomBetween(8, 18), randomBetween(0, 59))

        const isMerged = Math.random() > 0.15
        const reviewTime = isMerged ? randomBetween(30, 480) : null

        const mergedAt = isMerged
          ? new Date(createdAt.getTime() + (reviewTime ?? 60) * 60 * 1000)
          : null

        await prisma.pullRequest.create({
          data: {
            repoId: repo.id,
            author,
            title: `${['fix', 'feat', 'chore', 'refactor'][randomBetween(0, 3)]}: ${repo.name} update #${randomBetween(100, 999)}`,
            createdAt,
            mergedAt,
            reviewTime,
          },
        })
      }

      // Deployments (some days)
      if (Math.random() > 0.6) {
        const deployCount = randomBetween(1, 2)
        for (let i = 0; i < deployCount; i++) {
          await prisma.deployment.create({
            data: {
              repoId: repo.id,
              env: ['staging', 'production'][randomBetween(0, 1)],
              deployedAt: new Date(currentDate),
              status: Math.random() > 0.1 ? 'success' : 'failure',
            },
          })
        }
      }

      currentDate.setDate(currentDate.getDate() + 1)
    }
  }

  console.log('Seed complete!')
}

seed()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
```

- [ ] **Step 2: Add seed config to package.json**

Add to `package.json`:
```json
{
  "prisma": {
    "seed": "npx tsx server/db/seed.ts"
  }
}
```

- [ ] **Step 3: Install tsx and run seed**

```bash
npm install -D tsx
npx prisma db seed
```

- [ ] **Step 4: Commit**

```bash
git add -A && git commit -m "feat: add comprehensive seed data with 6 months of realistic metrics"
```

---

## Chunk 3: Layout & Shared Components

### Task 10: Root Layout and Providers

**Files:**
- Modify: `app/layout.tsx`
- Create: `app/providers.tsx`
- Create: `lib/utils.ts` (may already exist from shadcn)

- [ ] **Step 1: Create providers wrapper**

Create `app/providers.tsx`:
```typescript
'use client'

import { SessionProvider } from 'next-auth/react'
import { TRPCProvider } from '@/lib/trpc-provider'

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider>
      <TRPCProvider>
        {children}
      </TRPCProvider>
    </SessionProvider>
  )
}
```

- [ ] **Step 2: Update root layout**

Update `app/layout.tsx`:
```typescript
import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'
import { Providers } from './providers'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'DevMetrics — Developer Analytics Dashboard',
  description: 'Track your engineering team performance with real-time analytics',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body className={inter.className}>
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}
```

- [ ] **Step 3: Commit**

```bash
git add -A && git commit -m "feat: add root layout with session and tRPC providers"
```

---

### Task 11: Dashboard Layout (Sidebar + Topbar)

**Files:**
- Create: `app/(dashboard)/layout.tsx`
- Create: `components/layout/Sidebar.tsx`
- Create: `components/layout/Topbar.tsx`
- Create: `components/layout/DateRangePicker.tsx`

- [ ] **Step 1: Create Sidebar component**

Create `components/layout/Sidebar.tsx`:
```typescript
'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { BarChart3, Activity, Bug, Rocket, Users, LayoutDashboard } from 'lucide-react'
import { cn } from '@/lib/utils'

const navItems = [
  { href: '/dashboard/overview', label: 'Overview', icon: LayoutDashboard },
  { href: '/dashboard/velocity', label: 'Velocity', icon: Activity },
  { href: '/dashboard/quality', label: 'Quality', icon: Bug },
  { href: '/dashboard/deployments', label: 'Deployments', icon: Rocket },
  { href: '/dashboard/team', label: 'Team', icon: Users },
]

export function Sidebar() {
  const pathname = usePathname()

  return (
    <aside className="fixed left-0 top-0 z-30 flex h-screen w-64 flex-col border-r border-border bg-card">
      <div className="flex h-16 items-center gap-2 border-b border-border px-6">
        <BarChart3 className="h-6 w-6 text-primary" />
        <span className="text-lg font-bold">DevMetrics</span>
      </div>

      <nav className="flex-1 space-y-1 p-4">
        {navItems.map((item) => {
          const Icon = item.icon
          const isActive = pathname === item.href

          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                isActive
                  ? 'bg-primary/10 text-primary'
                  : 'text-muted-foreground hover:bg-muted hover:text-foreground'
              )}
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </Link>
          )
        })}
      </nav>
    </aside>
  )
}
```

- [ ] **Step 2: Create Topbar component**

Create `components/layout/Topbar.tsx`:
```typescript
'use client'

import { useSession, signOut } from 'next-auth/react'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { DateRangePicker } from './DateRangePicker'

export function Topbar() {
  const { data: session } = useSession()

  const initials = session?.user?.name
    ?.split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase() ?? '?'

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-border bg-background/95 px-6 backdrop-blur">
      <DateRangePicker />

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button className="flex items-center gap-2 rounded-lg px-2 py-1 hover:bg-muted">
            <Avatar className="h-8 w-8">
              <AvatarFallback className="text-xs">{initials}</AvatarFallback>
            </Avatar>
            <span className="text-sm font-medium">{session?.user?.name}</span>
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onClick={() => signOut({ callbackUrl: '/login' })}>
            Sign out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </header>
  )
}
```

- [ ] **Step 3: Create DateRangePicker**

Create `components/layout/DateRangePicker.tsx`:
```typescript
'use client'

import { useState, createContext, useContext } from 'react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

type Range = '7d' | '30d' | '90d'

interface DateRangeContextValue {
  range: Range
  setRange: (r: Range) => void
  startDate: string
  endDate: string
}

const DateRangeContext = createContext<DateRangeContextValue | null>(null)

export function useDateRange() {
  const ctx = useContext(DateRangeContext)
  if (!ctx) throw new Error('useDateRange must be used within DateRangeProvider')
  return ctx
}

function getStartDate(range: Range): string {
  const now = new Date()
  const days = range === '7d' ? 7 : range === '30d' ? 30 : 90
  const start = new Date(now)
  start.setDate(start.getDate() - days)
  return start.toISOString()
}

export function DateRangeProvider({ children }: { children: React.ReactNode }) {
  const [range, setRange] = useState<Range>('30d')

  return (
    <DateRangeContext.Provider
      value={{
        range,
        setRange,
        startDate: getStartDate(range),
        endDate: new Date().toISOString(),
      }}
    >
      {children}
    </DateRangeContext.Provider>
  )
}

export function DateRangePicker() {
  const { range, setRange } = useDateRange()

  const ranges: Range[] = ['7d', '30d', '90d']

  return (
    <div className="flex gap-1">
      {ranges.map((r) => (
        <Button
          key={r}
          variant={range === r ? 'default' : 'ghost'}
          size="sm"
          onClick={() => setRange(r)}
          className={cn('text-xs', range === r && 'pointer-events-none')}
        >
          {r}
        </Button>
      ))}
    </div>
  )
}
```

- [ ] **Step 4: Create dashboard layout**

Create `app/(dashboard)/layout.tsx`:
```typescript
import { Sidebar } from '@/components/layout/Sidebar'
import { Topbar } from '@/components/layout/Topbar'
import { DateRangeProvider } from '@/components/layout/DateRangePicker'

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <DateRangeProvider>
      <div className="flex min-h-screen">
        <Sidebar />
        <div className="flex-1 pl-64">
          <Topbar />
          <main className="p-6">{children}</main>
        </div>
      </div>
    </DateRangeProvider>
  )
}
```

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "feat: add dashboard layout with sidebar, topbar, and date range picker"
```

---

### Task 12: Chart Components

**Files:**
- Create: `components/charts/MetricCard.tsx`
- Create: `components/charts/LineChart.tsx`
- Create: `components/charts/BarChart.tsx`
- Create: `components/charts/HeatmapChart.tsx`

- [ ] **Step 1: Create MetricCard**

Create `components/charts/MetricCard.tsx`:
```typescript
'use client'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { LucideIcon } from 'lucide-react'

interface MetricCardProps {
  title: string
  value: string | number
  description?: string
  icon: LucideIcon
  trend?: { value: number; label: string }
  loading?: boolean
}

export function MetricCard({ title, value, description, icon: Icon, trend, loading }: MetricCardProps) {
  if (loading) {
    return (
      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-4 w-4" />
        </CardHeader>
        <CardContent>
          <Skeleton className="h-7 w-16" />
          <Skeleton className="mt-1 h-3 w-32" />
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
        <Icon className="h-4 w-4 text-muted-foreground" />
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{value}</div>
        {description && <p className="text-xs text-muted-foreground">{description}</p>}
        {trend && (
          <p className={`text-xs ${trend.value >= 0 ? 'text-green-500' : 'text-red-500'}`}>
            {trend.value >= 0 ? '+' : ''}{trend.value}% {trend.label}
          </p>
        )}
      </CardContent>
    </Card>
  )
}
```

- [ ] **Step 2: Create LineChart wrapper**

Create `components/charts/LineChart.tsx`:
```typescript
'use client'

import {
  LineChart as RechartsLineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'

interface LineChartProps {
  title: string
  data: Array<Record<string, unknown>>
  lines: Array<{ key: string; color: string; label: string }>
  xAxisKey?: string
  loading?: boolean
}

export function LineChartCard({ title, data, lines, xAxisKey = 'date', loading }: LineChartProps) {
  if (loading) {
    return (
      <Card>
        <CardHeader>
          <Skeleton className="h-5 w-32" />
        </CardHeader>
        <CardContent>
          <Skeleton className="h-[300px] w-full" />
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={300}>
          <RechartsLineChart data={data}>
            <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
            <XAxis
              dataKey={xAxisKey}
              className="text-xs"
              tickFormatter={(v) => new Date(v).toLocaleDateString('en', { month: 'short', day: 'numeric' })}
            />
            <YAxis className="text-xs" />
            <Tooltip
              contentStyle={{ backgroundColor: 'hsl(var(--card))', border: '1px solid hsl(var(--border))' }}
              labelFormatter={(v) => new Date(v).toLocaleDateString()}
            />
            <Legend />
            {lines.map((line) => (
              <Line
                key={line.key}
                type="monotone"
                dataKey={line.key}
                stroke={line.color}
                name={line.label}
                strokeWidth={2}
                dot={false}
              />
            ))}
          </RechartsLineChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  )
}
```

- [ ] **Step 3: Create BarChart wrapper**

Create `components/charts/BarChart.tsx`:
```typescript
'use client'

import {
  BarChart as RechartsBarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'

interface BarChartProps {
  title: string
  data: Array<Record<string, unknown>>
  bars: Array<{ key: string; color: string; label: string }>
  xAxisKey?: string
  loading?: boolean
}

export function BarChartCard({ title, data, bars, xAxisKey = 'name', loading }: BarChartProps) {
  if (loading) {
    return (
      <Card>
        <CardHeader>
          <Skeleton className="h-5 w-32" />
        </CardHeader>
        <CardContent>
          <Skeleton className="h-[300px] w-full" />
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={300}>
          <RechartsBarChart data={data}>
            <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
            <XAxis dataKey={xAxisKey} className="text-xs" />
            <YAxis className="text-xs" />
            <Tooltip
              contentStyle={{ backgroundColor: 'hsl(var(--card))', border: '1px solid hsl(var(--border))' }}
            />
            <Legend />
            {bars.map((bar) => (
              <Bar key={bar.key} dataKey={bar.key} fill={bar.color} name={bar.label} radius={[4, 4, 0, 0]} />
            ))}
          </RechartsBarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  )
}
```

- [ ] **Step 4: Create HeatmapChart**

Create `components/charts/HeatmapChart.tsx`:
```typescript
'use client'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'

interface HeatmapData {
  day: number // 0-6 (Sun-Sat)
  hour: number // 0-23
  value: number
}

interface HeatmapChartProps {
  title: string
  data: HeatmapData[]
  loading?: boolean
}

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

function getColor(value: number, max: number): string {
  if (value === 0) return 'bg-muted'
  const intensity = value / max
  if (intensity < 0.25) return 'bg-green-900/30'
  if (intensity < 0.5) return 'bg-green-700/50'
  if (intensity < 0.75) return 'bg-green-500/70'
  return 'bg-green-400'
}

export function HeatmapChart({ title, data, loading }: HeatmapChartProps) {
  if (loading) {
    return (
      <Card>
        <CardHeader>
          <Skeleton className="h-5 w-32" />
        </CardHeader>
        <CardContent>
          <Skeleton className="h-[200px] w-full" />
        </CardContent>
      </Card>
    )
  }

  const max = Math.max(...data.map((d) => d.value), 1)

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-1">
          {DAYS.map((day, dayIdx) => (
            <div key={day} className="flex items-center gap-1">
              <span className="w-8 text-xs text-muted-foreground">{day}</span>
              <div className="flex gap-0.5">
                {Array.from({ length: 24 }, (_, hour) => {
                  const cell = data.find((d) => d.day === dayIdx && d.hour === hour)
                  return (
                    <div
                      key={hour}
                      className={cn('h-4 w-4 rounded-sm', getColor(cell?.value ?? 0, max))}
                      title={`${day} ${hour}:00 — ${cell?.value ?? 0} deploys`}
                    />
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
```

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "feat: add chart components (MetricCard, LineChart, BarChart, Heatmap)"
```

---

## Chunk 4: Auth Pages

### Task 13: Login Page

**Files:**
- Create: `app/(auth)/login/page.tsx`
- Create: `app/(auth)/layout.tsx`

- [ ] **Step 1: Create auth layout**

Create `app/(auth)/layout.tsx`:
```typescript
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <div className="w-full max-w-md space-y-6 p-8">
        {children}
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Create login page**

Create `app/(auth)/login/page.tsx`:
```typescript
'use client'

import { useState } from 'react'
import { signIn } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { BarChart3 } from 'lucide-react'

export default function LoginPage() {
  const router = useRouter()
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)
    setError('')

    const formData = new FormData(e.currentTarget)

    const result = await signIn('credentials', {
      email: formData.get('email') as string,
      password: formData.get('password') as string,
      redirect: false,
    })

    if (result?.error) {
      setError('Invalid email or password')
      setLoading(false)
    } else {
      router.push('/dashboard/overview')
      router.refresh()
    }
  }

  return (
    <Card>
      <CardHeader className="text-center">
        <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
          <BarChart3 className="h-6 w-6 text-primary" />
        </div>
        <CardTitle className="text-2xl">Welcome back</CardTitle>
        <CardDescription>Sign in to your DevMetrics account</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">{error}</div>
          )}
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input id="email" name="email" type="email" placeholder="demo@devmetrics.io" required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="password">Password</Label>
            <Input id="password" name="password" type="password" placeholder="password123" required />
          </div>
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? 'Signing in...' : 'Sign in'}
          </Button>
          <p className="text-center text-sm text-muted-foreground">
            Don&apos;t have an account?{' '}
            <Link href="/register" className="text-primary underline-offset-4 hover:underline">
              Register
            </Link>
          </p>
        </form>
      </CardContent>
    </Card>
  )
}
```

- [ ] **Step 3: Commit**

```bash
git add -A && git commit -m "feat: add login page with credentials form"
```

---

### Task 14: Register Page

**Files:**
- Create: `app/(auth)/register/page.tsx`

- [ ] **Step 1: Create register page**

Create `app/(auth)/register/page.tsx`:
```typescript
'use client'

import { useState } from 'react'
import { signIn } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { BarChart3 } from 'lucide-react'
import { trpc } from '@/lib/trpc'

export default function RegisterPage() {
  const router = useRouter()
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const register = trpc.auth.register.useMutation({
    onSuccess: async (_, variables) => {
      // Auto sign-in after registration
      const result = await signIn('credentials', {
        email: variables.email,
        password: variables.password,
        redirect: false,
      })
      if (result?.error) {
        setError('Registration succeeded but sign-in failed. Please login manually.')
        setLoading(false)
      } else {
        router.push('/dashboard/overview')
        router.refresh()
      }
    },
    onError: (err) => {
      setError(err.message)
      setLoading(false)
    },
  })

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)
    setError('')

    const formData = new FormData(e.currentTarget)

    register.mutate({
      name: formData.get('name') as string,
      email: formData.get('email') as string,
      password: formData.get('password') as string,
    })
  }

  return (
    <Card>
      <CardHeader className="text-center">
        <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
          <BarChart3 className="h-6 w-6 text-primary" />
        </div>
        <CardTitle className="text-2xl">Create an account</CardTitle>
        <CardDescription>Get started with DevMetrics analytics</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">{error}</div>
          )}
          <div className="space-y-2">
            <Label htmlFor="name">Name</Label>
            <Input id="name" name="name" placeholder="Your name" required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input id="email" name="email" type="email" placeholder="you@example.com" required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="password">Password</Label>
            <Input id="password" name="password" type="password" placeholder="Min 6 characters" required minLength={6} />
          </div>
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? 'Creating account...' : 'Create account'}
          </Button>
          <p className="text-center text-sm text-muted-foreground">
            Already have an account?{' '}
            <Link href="/login" className="text-primary underline-offset-4 hover:underline">
              Sign in
            </Link>
          </p>
        </form>
      </CardContent>
    </Card>
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add -A && git commit -m "feat: add register page with auto sign-in after registration"
```

---

## Chunk 5: Dashboard Pages

### Task 15: Landing/Redirect Page

**Files:**
- Modify: `app/page.tsx`

- [ ] **Step 1: Update root page to redirect**

```typescript
import { redirect } from 'next/navigation'
import { auth } from '@/lib/auth'

export default async function Home() {
  const session = await auth()

  if (session?.user) {
    redirect('/dashboard/overview')
  }

  redirect('/login')
}
```

- [ ] **Step 2: Commit**

```bash
git add -A && git commit -m "feat: add root page with auth-based redirect"
```

---

### Task 16: Overview Dashboard Page

**Files:**
- Create: `app/(dashboard)/overview/page.tsx`

- [ ] **Step 1: Create overview page**

Create `app/(dashboard)/overview/page.tsx`:
```typescript
'use client'

import { GitPullRequest, Clock, Rocket, Bug } from 'lucide-react'
import { MetricCard } from '@/components/charts/MetricCard'
import { LineChartCard } from '@/components/charts/LineChart'
import { useDateRange } from '@/components/layout/DateRangePicker'
import { trpc } from '@/lib/trpc'

// Hardcoded workspace slug for demo — in production this would come from URL params
const WORKSPACE_SLUG = 'acme-engineering'

export default function OverviewPage() {
  const { startDate, endDate } = useDateRange()

  const overview = trpc.metrics.overview.useQuery({
    workspaceSlug: WORKSPACE_SLUG,
    startDate,
    endDate,
  })

  const velocity = trpc.metrics.velocity.useQuery({
    workspaceSlug: WORKSPACE_SLUG,
    startDate,
    endDate,
  })

  // Aggregate velocity data by date for chart
  const chartData = velocity.data
    ? Object.values(
        velocity.data.reduce(
          (acc, m) => {
            const dateKey = m.date.split('T')[0]
            if (!acc[dateKey]) acc[dateKey] = { date: dateKey, prCount: 0, commitCount: 0 }
            if (m.type === 'PR_COUNT') acc[dateKey].prCount += m.value
            if (m.type === 'COMMIT_COUNT') acc[dateKey].commitCount += m.value
            return acc
          },
          {} as Record<string, { date: string; prCount: number; commitCount: number }>
        )
      )
    : []

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Overview</h1>
        <p className="text-muted-foreground">Your engineering team at a glance</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          title="Total PRs"
          value={overview.data?.totalPRs ?? 0}
          icon={GitPullRequest}
          loading={overview.isLoading}
          description="Pull requests opened"
        />
        <MetricCard
          title="Avg Cycle Time"
          value={`${overview.data?.avgCycleTime ?? 0}m`}
          icon={Clock}
          loading={overview.isLoading}
          description="Average review to merge"
        />
        <MetricCard
          title="Deployments"
          value={overview.data?.deployFrequency ?? 0}
          icon={Rocket}
          loading={overview.isLoading}
          description="Successful deploys"
        />
        <MetricCard
          title="Bug Rate"
          value={overview.data?.bugRate ?? 0}
          icon={Bug}
          loading={overview.isLoading}
          description="Bugs reported"
        />
      </div>

      <LineChartCard
        title="Activity Trend"
        data={chartData}
        lines={[
          { key: 'prCount', color: 'hsl(var(--primary))', label: 'Pull Requests' },
          { key: 'commitCount', color: 'hsl(210, 80%, 60%)', label: 'Commits' },
        ]}
        loading={velocity.isLoading}
      />
    </div>
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add -A && git commit -m "feat: add overview dashboard page with metric cards and trend chart"
```

---

### Task 17: Velocity Page

**Files:**
- Create: `app/(dashboard)/velocity/page.tsx`

- [ ] **Step 1: Create velocity page**

Create `app/(dashboard)/velocity/page.tsx`:
```typescript
'use client'

import { LineChartCard } from '@/components/charts/LineChart'
import { BarChartCard } from '@/components/charts/BarChart'
import { useDateRange } from '@/components/layout/DateRangePicker'
import { trpc } from '@/lib/trpc'

const WORKSPACE_SLUG = 'acme-engineering'

export default function VelocityPage() {
  const { startDate, endDate } = useDateRange()

  const velocity = trpc.metrics.velocity.useQuery({
    workspaceSlug: WORKSPACE_SLUG,
    startDate,
    endDate,
  })

  const rawData = velocity.data ?? []

  // Group by date
  const byDate = rawData.reduce(
    (acc, m) => {
      const dateKey = m.date.split('T')[0]
      if (!acc[dateKey]) acc[dateKey] = { date: dateKey, prCount: 0, commitCount: 0, reviewTime: 0, reviewCount: 0 }
      if (m.type === 'PR_COUNT') acc[dateKey].prCount += m.value
      if (m.type === 'COMMIT_COUNT') acc[dateKey].commitCount += m.value
      if (m.type === 'REVIEW_TIME') {
        acc[dateKey].reviewTime += m.value
        acc[dateKey].reviewCount++
      }
      return acc
    },
    {} as Record<string, { date: string; prCount: number; commitCount: number; reviewTime: number; reviewCount: number }>
  )

  const trendData = Object.values(byDate).map((d) => ({
    date: d.date,
    prCount: d.prCount,
    commitCount: d.commitCount,
    avgReviewTime: d.reviewCount > 0 ? Math.round(d.reviewTime / d.reviewCount) : 0,
  }))

  // Weekly aggregation for bar chart
  const weeklyData: Array<{ week: string; prs: number; commits: number }> = []
  for (let i = 0; i < trendData.length; i += 7) {
    const weekSlice = trendData.slice(i, i + 7)
    if (weekSlice.length > 0) {
      weeklyData.push({
        week: weekSlice[0].date,
        prs: weekSlice.reduce((s, d) => s + d.prCount, 0),
        commits: weekSlice.reduce((s, d) => s + d.commitCount, 0),
      })
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Velocity</h1>
        <p className="text-muted-foreground">PR throughput, commit frequency, and review times</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <LineChartCard
          title="PR Throughput"
          data={trendData}
          lines={[{ key: 'prCount', color: 'hsl(var(--primary))', label: 'PRs / day' }]}
          loading={velocity.isLoading}
        />
        <LineChartCard
          title="Commit Frequency"
          data={trendData}
          lines={[{ key: 'commitCount', color: 'hsl(142, 76%, 36%)', label: 'Commits / day' }]}
          loading={velocity.isLoading}
        />
      </div>

      <LineChartCard
        title="Average Review Time (minutes)"
        data={trendData}
        lines={[{ key: 'avgReviewTime', color: 'hsl(38, 92%, 50%)', label: 'Avg Review Time' }]}
        loading={velocity.isLoading}
      />

      <BarChartCard
        title="Weekly Output"
        data={weeklyData}
        bars={[
          { key: 'prs', color: 'hsl(var(--primary))', label: 'Pull Requests' },
          { key: 'commits', color: 'hsl(210, 80%, 60%)', label: 'Commits' },
        ]}
        xAxisKey="week"
        loading={velocity.isLoading}
      />
    </div>
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add -A && git commit -m "feat: add velocity page with PR, commit, and review time charts"
```

---

### Task 18: Quality Page

**Files:**
- Create: `app/(dashboard)/quality/page.tsx`

- [ ] **Step 1: Create quality page**

Create `app/(dashboard)/quality/page.tsx`:
```typescript
'use client'

import { LineChartCard } from '@/components/charts/LineChart'
import { useDateRange } from '@/components/layout/DateRangePicker'
import { trpc } from '@/lib/trpc'

const WORKSPACE_SLUG = 'acme-engineering'

export default function QualityPage() {
  const { startDate, endDate } = useDateRange()

  const quality = trpc.metrics.quality.useQuery({
    workspaceSlug: WORKSPACE_SLUG,
    startDate,
    endDate,
  })

  const rawData = quality.data ?? []

  const byDate = rawData.reduce(
    (acc, m) => {
      const dateKey = m.date.split('T')[0]
      if (!acc[dateKey]) acc[dateKey] = { date: dateKey, bugCount: 0, coveragePct: 0, coverageN: 0 }
      if (m.type === 'BUG_COUNT') acc[dateKey].bugCount += m.value
      if (m.type === 'COVERAGE_PCT') {
        acc[dateKey].coveragePct += m.value
        acc[dateKey].coverageN++
      }
      return acc
    },
    {} as Record<string, { date: string; bugCount: number; coveragePct: number; coverageN: number }>
  )

  const chartData = Object.values(byDate).map((d) => ({
    date: d.date,
    bugCount: d.bugCount,
    coveragePct: d.coverageN > 0 ? Math.round(d.coveragePct / d.coverageN * 10) / 10 : 0,
  }))

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Quality</h1>
        <p className="text-muted-foreground">Bug rate trends and test coverage</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <LineChartCard
          title="Bug Rate"
          data={chartData}
          lines={[{ key: 'bugCount', color: 'hsl(0, 72%, 51%)', label: 'Bugs / day' }]}
          loading={quality.isLoading}
        />
        <LineChartCard
          title="Test Coverage %"
          data={chartData}
          lines={[{ key: 'coveragePct', color: 'hsl(142, 76%, 36%)', label: 'Coverage %' }]}
          loading={quality.isLoading}
        />
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add -A && git commit -m "feat: add quality page with bug rate and coverage charts"
```

---

### Task 19: Deployments Page

**Files:**
- Create: `app/(dashboard)/deployments/page.tsx`

- [ ] **Step 1: Create deployments page**

Create `app/(dashboard)/deployments/page.tsx`:
```typescript
'use client'

import { HeatmapChart } from '@/components/charts/HeatmapChart'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { useDateRange } from '@/components/layout/DateRangePicker'
import { trpc } from '@/lib/trpc'

const WORKSPACE_SLUG = 'acme-engineering'

export default function DeploymentsPage() {
  const { startDate, endDate } = useDateRange()

  const deployments = trpc.metrics.deployments.useQuery({
    workspaceSlug: WORKSPACE_SLUG,
    startDate,
    endDate,
  })

  // Build heatmap data from deployments
  const heatmapData: Array<{ day: number; hour: number; value: number }> = []
  const heatmap = new Map<string, number>()

  for (const d of deployments.data ?? []) {
    const date = new Date(d.deployedAt)
    const key = `${date.getDay()}-${date.getHours()}`
    heatmap.set(key, (heatmap.get(key) ?? 0) + 1)
  }

  for (const [key, value] of heatmap) {
    const [day, hour] = key.split('-').map(Number)
    heatmapData.push({ day, hour, value })
  }

  // Recent deployments list
  const recent = (deployments.data ?? []).slice(0, 20)

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Deployments</h1>
        <p className="text-muted-foreground">Deploy frequency heatmap and DORA metrics</p>
      </div>

      <HeatmapChart
        title="Deploy Frequency Heatmap"
        data={heatmapData}
        loading={deployments.isLoading}
      />

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Recent Deployments</CardTitle>
        </CardHeader>
        <CardContent>
          {deployments.isLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-10 w-full" />
              ))}
            </div>
          ) : (
            <div className="space-y-2">
              {recent.map((d) => (
                <div
                  key={d.id}
                  className="flex items-center justify-between rounded-lg border border-border p-3"
                >
                  <div className="flex items-center gap-3">
                    <span className="font-medium text-sm">{d.repoName}</span>
                    <Badge variant={d.env === 'production' ? 'default' : 'secondary'}>
                      {d.env}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge variant={d.status === 'success' ? 'default' : 'destructive'}>
                      {d.status}
                    </Badge>
                    <span className="text-xs text-muted-foreground">
                      {new Date(d.deployedAt).toLocaleString()}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add -A && git commit -m "feat: add deployments page with heatmap and recent deploys list"
```

---

### Task 20: Team Page

**Files:**
- Create: `app/(dashboard)/team/page.tsx`

- [ ] **Step 1: Create team page**

Create `app/(dashboard)/team/page.tsx`:
```typescript
'use client'

import { BarChartCard } from '@/components/charts/BarChart'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Skeleton } from '@/components/ui/skeleton'
import { useDateRange } from '@/components/layout/DateRangePicker'
import { trpc } from '@/lib/trpc'

const WORKSPACE_SLUG = 'acme-engineering'

export default function TeamPage() {
  const { startDate, endDate } = useDateRange()

  const team = trpc.metrics.team.useQuery({
    workspaceSlug: WORKSPACE_SLUG,
    startDate,
    endDate,
  })

  const teamData = (team.data ?? []).sort((a, b) => b.prCount - a.prCount)

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Team</h1>
        <p className="text-muted-foreground">Per-member contribution breakdown</p>
      </div>

      <BarChartCard
        title="PRs by Author"
        data={teamData.map((t) => ({ name: t.author, prs: t.prCount, merged: t.mergedCount }))}
        bars={[
          { key: 'prs', color: 'hsl(var(--primary))', label: 'PRs Created' },
          { key: 'merged', color: 'hsl(142, 76%, 36%)', label: 'PRs Merged' },
        ]}
        loading={team.isLoading}
      />

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Member Details</CardTitle>
        </CardHeader>
        <CardContent>
          {team.isLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : (
            <div className="space-y-3">
              {teamData.map((member) => (
                <div
                  key={member.author}
                  className="flex items-center justify-between rounded-lg border border-border p-4"
                >
                  <div className="flex items-center gap-3">
                    <Avatar className="h-10 w-10">
                      <AvatarFallback>{member.author.charAt(0).toUpperCase()}</AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="font-medium capitalize">{member.author}</p>
                      <p className="text-xs text-muted-foreground">
                        {member.prCount} PRs · {member.mergedCount} merged
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-medium">{member.avgReviewTime}m</p>
                    <p className="text-xs text-muted-foreground">avg review time</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add -A && git commit -m "feat: add team page with author bar chart and member details"
```

---

## Chunk 6: Final Integration & Polish

### Task 21: Install lucide-react and verify globals.css

**Files:**
- Verify: `app/globals.css`

- [ ] **Step 1: Install lucide-react**

```bash
npm install lucide-react
```

- [ ] **Step 2: Verify globals.css has dark theme variables**

Ensure `app/globals.css` includes Tailwind directives and dark theme support. shadcn init should have handled this.

- [ ] **Step 3: Commit if changed**

```bash
git add -A && git commit -m "chore: ensure lucide-react and dark theme support"
```

---

### Task 22: Build Verification

- [ ] **Step 1: Run TypeScript type check**

```bash
npx tsc --noEmit
```

- [ ] **Step 2: Fix any type errors**

Address TypeScript compilation issues if any.

- [ ] **Step 3: Run unit tests**

```bash
npx vitest run
```

- [ ] **Step 4: Run Next.js build**

```bash
npm run build
```

- [ ] **Step 5: Commit any fixes**

```bash
git add -A && git commit -m "fix: resolve build and type issues"
```

---

### Task 23: Final Commit

- [ ] **Step 1: Ensure everything is committed**

```bash
git status
git add -A && git commit -m "feat: DevMetrics developer analytics dashboard complete" --allow-empty
```

---

## File Ownership (for parallel dispatch)

| Agent | Assigned Files |
|-------|---------------|
| Artisan (Backend) | `prisma/`, `server/`, `lib/db.ts`, `lib/auth.ts`, `lib/auth.config.ts`, `lib/trpc.ts`, `lib/trpc-provider.tsx`, `middleware.ts`, `app/api/`, `tests/`, `types/`, `vitest.config.ts`, `app/providers.tsx`, `app/layout.tsx`, `app/page.tsx` |
| Artisan (Frontend) | `components/`, `app/(auth)/`, `app/(dashboard)/` |

**Note:** Since this is a greenfield project and many frontend files depend on backend types (tRPC router types), the backend must be built first. The frontend can then be built with full type safety. Sequential dispatch is safer than parallel for this project.

import { vi } from 'vitest'
import { appRouter } from '@/server/trpc/router'

export type MockDb = ReturnType<typeof createMockDb>

type MockSessionUser = {
  id: string
  name: string
  email: string
}

type MockSession = {
  user: MockSessionUser
} | null

export function createMockSession(overrides?: Partial<MockSessionUser>) {
  return {
    user: {
      id: overrides?.id ?? 'user-1',
      name: overrides?.name ?? 'Test User',
      email: overrides?.email ?? 'user@example.com'
    }
  }
}

export function createMockDb() {
  return {
    user: {
      create: vi.fn(),
      findUnique: vi.fn()
    },
    member: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn()
    },
    workspace: {
      create: vi.fn(),
      findUnique: vi.fn()
    },
    pullRequest: {
      count: vi.fn(),
      aggregate: vi.fn(),
      findMany: vi.fn()
    },
    deployment: {
      count: vi.fn(),
      findMany: vi.fn()
    },
    metric: {
      aggregate: vi.fn(),
      findMany: vi.fn()
    }
  }
}

export function createCaller(options?: { db?: MockDb; session?: MockSession }) {
  const db = options?.db ?? createMockDb()
  const session = options?.session === undefined ? createMockSession() : options.session

  return appRouter.createCaller({
    db: db as never,
    session: session as never
  })
}

export function metricsInput(overrides?: Partial<{ workspaceSlug: string; startDate: string; endDate: string; repoId?: string }>) {
  return {
    workspaceSlug: overrides?.workspaceSlug ?? 'acme',
    startDate: overrides?.startDate ?? '2025-01-01T00:00:00.000Z',
    endDate: overrides?.endDate ?? '2025-01-31T23:59:59.999Z',
    ...(overrides?.repoId ? { repoId: overrides.repoId } : {})
  }
}

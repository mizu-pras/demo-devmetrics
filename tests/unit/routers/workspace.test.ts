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

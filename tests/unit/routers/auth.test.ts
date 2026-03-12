import { describe, it, expect } from 'vitest'

describe('auth router', () => {
  it('should export register and me procedures', async () => {
    const { authRouter } = await import('@/server/trpc/routers/auth')
    expect(authRouter).toBeDefined()
    expect(authRouter._def.procedures.register).toBeDefined()
    expect(authRouter._def.procedures.me).toBeDefined()
  })
})

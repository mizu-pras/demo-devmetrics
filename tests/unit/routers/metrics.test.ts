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

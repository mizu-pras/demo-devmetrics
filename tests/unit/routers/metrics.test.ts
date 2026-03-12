import { describe, expect, it } from 'vitest'
import { createCaller, createMockDb, createMockSession, metricsInput } from '@/tests/helpers/test-utils'

describe('metrics router behavior', () => {
  it('overview returns aggregated metrics for workspace member', async () => {
    const db = createMockDb()
    db.workspace.findUnique.mockResolvedValue({
      id: 'ws-1',
      repositories: [{ id: 'repo-1' }, { id: 'repo-2' }],
      members: [{ id: 'm-1' }]
    })
    db.pullRequest.count.mockResolvedValue(14)
    db.pullRequest.aggregate.mockResolvedValue({ _avg: { reviewTime: 2.6 } })
    db.deployment.count.mockResolvedValue(5)
    db.metric.aggregate.mockResolvedValue({ _sum: { value: 3 } })

    const input = metricsInput({
      workspaceSlug: 'acme',
      startDate: '2025-01-01T00:00:00.000Z',
      endDate: '2025-01-31T23:59:59.999Z'
    })

    const caller = createCaller({ db, session: createMockSession({ id: 'user-1' }) })
    const result = await caller.metrics.overview(input)

    expect(result).toEqual({
      totalPRs: 14,
      avgCycleTime: 3,
      deployFrequency: 5,
      bugRate: 3
    })

    const overviewCountArgs = db.pullRequest.count.mock.calls[0][0]
    expect(overviewCountArgs.where.createdAt.gte).toBeInstanceOf(Date)
    expect(overviewCountArgs.where.createdAt.lte).toBeInstanceOf(Date)
    expect(overviewCountArgs.where.createdAt.gte.toISOString()).toBe('2025-01-01T00:00:00.000Z')
    expect(overviewCountArgs.where.createdAt.lte.toISOString()).toBe('2025-01-31T23:59:59.999Z')
  })

  it('overview throws UNAUTHORIZED for unauthenticated user', async () => {
    const db = createMockDb()
    const caller = createCaller({ db, session: null })

    await expect(caller.metrics.overview(metricsInput())).rejects.toMatchObject({ code: 'UNAUTHORIZED' })
    expect(db.workspace.findUnique).not.toHaveBeenCalled()
  })

  it('overview throws FORBIDDEN for non-member', async () => {
    const db = createMockDb()
    db.workspace.findUnique.mockResolvedValue({
      id: 'ws-1',
      repositories: [{ id: 'repo-1' }],
      members: []
    })

    const caller = createCaller({ db, session: createMockSession({ id: 'outsider-1' }) })

    await expect(caller.metrics.overview(metricsInput())).rejects.toMatchObject({
      code: 'FORBIDDEN',
      message: 'Not a member of this workspace'
    })
  })

  it('team returns per-author stats with correct avgReviewTime calculation', async () => {
    const db = createMockDb()
    db.workspace.findUnique.mockResolvedValue({
      id: 'ws-1',
      repositories: [{ id: 'repo-1' }],
      members: [{ id: 'm-1' }]
    })
    db.pullRequest.findMany.mockResolvedValue([
      { author: 'alice', reviewTime: 2, mergedAt: new Date('2025-01-03T00:00:00.000Z') },
      { author: 'alice', reviewTime: 4, mergedAt: null },
      { author: 'alice', reviewTime: null, mergedAt: new Date('2025-01-05T00:00:00.000Z') },
      { author: 'bob', reviewTime: 5, mergedAt: null }
    ])

    const caller = createCaller({ db, session: createMockSession({ id: 'user-1' }) })
    const result = await caller.metrics.team(metricsInput())

    expect(result).toEqual([
      { author: 'alice', prCount: 3, avgReviewTime: 3, mergedCount: 2 },
      { author: 'bob', prCount: 1, avgReviewTime: 5, mergedCount: 0 }
    ])
  })
})

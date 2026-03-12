import { TRPCError } from '@trpc/server'
import { DeployStatus } from '@prisma/client'
import { z } from 'zod'
import type { Context } from '../context'
import { protectedProcedure, router } from '../index'

const dateRangeInput = z.object({
  workspaceSlug: z.string(),
  startDate: z.string().datetime(),
  endDate: z.string().datetime(),
  repoId: z.string().optional()
})

type MetricsProcedureContext = {
  db: Context['db']
  user: NonNullable<Context['session']>['user']
}

type WorkspaceWithRepositories = {
  id: string
  repositories: Array<{ id: string }>
}

async function getWorkspaceWithRepositoriesForMember(ctx: MetricsProcedureContext, workspaceSlug: string) {
  const workspace = await ctx.db.workspace.findUnique({
    where: { slug: workspaceSlug },
    include: {
      repositories: { select: { id: true } },
      members: { where: { userId: ctx.user.id }, select: { id: true } }
    }
  })

  if (!workspace) {
    throw new TRPCError({ code: 'NOT_FOUND' })
  }

  if (workspace.members.length === 0) {
    throw new TRPCError({ code: 'FORBIDDEN', message: 'Not a member of this workspace' })
  }

  return {
    id: workspace.id,
    repositories: workspace.repositories
  }
}

function getRepoIdsForWorkspace(workspace: WorkspaceWithRepositories, repoId?: string) {
  if (!repoId) {
    return workspace.repositories.map((repo) => repo.id)
  }

  const isWorkspaceRepo = workspace.repositories.some((repo) => repo.id === repoId)
  if (!isWorkspaceRepo) {
    throw new TRPCError({ code: 'BAD_REQUEST', message: 'Repository does not belong to this workspace' })
  }

  return [repoId]
}

export const metricsRouter = router({
  overview: protectedProcedure.input(dateRangeInput).query(async ({ ctx, input }) => {
    const workspace = await getWorkspaceWithRepositoriesForMember(ctx, input.workspaceSlug)
    const repoIds = getRepoIdsForWorkspace(workspace, input.repoId)
    const startDate = new Date(input.startDate)
    const endDate = new Date(input.endDate)

    const [prCount, avgReviewTime, deployCount, bugCount] = await Promise.all([
      ctx.db.pullRequest.count({
        where: { repoId: { in: repoIds }, createdAt: { gte: startDate, lte: endDate } }
      }),
      ctx.db.pullRequest.aggregate({
        where: {
          repoId: { in: repoIds },
          mergedAt: { gte: startDate, lte: endDate },
          reviewTime: { not: null }
        },
        _avg: { reviewTime: true }
      }),
      ctx.db.deployment.count({
        where: { repoId: { in: repoIds }, deployedAt: { gte: startDate, lte: endDate }, status: DeployStatus.SUCCESS }
      }),
      ctx.db.metric.aggregate({
        where: { repoId: { in: repoIds }, date: { gte: startDate, lte: endDate }, type: 'BUG_COUNT' },
        _sum: { value: true }
      })
    ])

    return {
      totalPRs: prCount,
      avgCycleTime: Math.round(avgReviewTime._avg.reviewTime ?? 0),
      deployFrequency: deployCount,
      bugRate: bugCount._sum.value ?? 0
    }
  }),

  velocity: protectedProcedure.input(dateRangeInput).query(async ({ ctx, input }) => {
    const workspace = await getWorkspaceWithRepositoriesForMember(ctx, input.workspaceSlug)
    const repoIds = getRepoIdsForWorkspace(workspace, input.repoId)

    const metrics = await ctx.db.metric.findMany({
      where: {
        repoId: { in: repoIds },
        date: { gte: new Date(input.startDate), lte: new Date(input.endDate) },
        type: { in: ['PR_COUNT', 'COMMIT_COUNT', 'REVIEW_TIME'] }
      },
      orderBy: { date: 'asc' }
    })

    return metrics.map((metric) => ({
      date: metric.date.toISOString(),
      type: metric.type,
      value: metric.value
    }))
  }),

  quality: protectedProcedure.input(dateRangeInput).query(async ({ ctx, input }) => {
    const workspace = await getWorkspaceWithRepositoriesForMember(ctx, input.workspaceSlug)
    const repoIds = getRepoIdsForWorkspace(workspace, input.repoId)

    const metrics = await ctx.db.metric.findMany({
      where: {
        repoId: { in: repoIds },
        date: { gte: new Date(input.startDate), lte: new Date(input.endDate) },
        type: { in: ['BUG_COUNT', 'COVERAGE_PCT'] }
      },
      orderBy: { date: 'asc' }
    })

    return metrics.map((metric) => ({
      date: metric.date.toISOString(),
      type: metric.type,
      value: metric.value
    }))
  }),

  deployments: protectedProcedure.input(dateRangeInput).query(async ({ ctx, input }) => {
    const workspace = await getWorkspaceWithRepositoriesForMember(ctx, input.workspaceSlug)
    const repoIds = getRepoIdsForWorkspace(workspace, input.repoId)

    const deployments = await ctx.db.deployment.findMany({
      where: {
        repoId: { in: repoIds },
        deployedAt: { gte: new Date(input.startDate), lte: new Date(input.endDate) }
      },
      include: { repo: { select: { name: true } } },
      orderBy: { deployedAt: 'desc' }
    })

    return deployments.map((deployment) => ({
      id: deployment.id,
      repoName: deployment.repo.name,
      env: deployment.env,
      deployedAt: deployment.deployedAt.toISOString(),
      status: deployment.status
    }))
  }),

  team: protectedProcedure.input(dateRangeInput).query(async ({ ctx, input }) => {
    const workspace = await getWorkspaceWithRepositoriesForMember(ctx, input.workspaceSlug)
    const repoIds = getRepoIdsForWorkspace(workspace, input.repoId)

    const pullRequests = await ctx.db.pullRequest.findMany({
      where: {
        repoId: { in: repoIds },
        createdAt: { gte: new Date(input.startDate), lte: new Date(input.endDate) }
      },
      select: { author: true, reviewTime: true, mergedAt: true }
    })

    const authorMap = new Map<string, { prCount: number; reviewCount: number; avgReviewTime: number; mergedCount: number }>()

    for (const pullRequest of pullRequests) {
      const existing = authorMap.get(pullRequest.author) ?? {
        prCount: 0,
        reviewCount: 0,
        avgReviewTime: 0,
        mergedCount: 0
      }

      const nextPrCount = existing.prCount + 1
      const nextReviewCount = pullRequest.reviewTime != null ? existing.reviewCount + 1 : existing.reviewCount
      const nextMergedCount = pullRequest.mergedAt ? existing.mergedCount + 1 : existing.mergedCount

      const nextAvgReviewTime =
        pullRequest.reviewTime != null
          ? (existing.avgReviewTime * existing.reviewCount + pullRequest.reviewTime) / nextReviewCount
          : existing.avgReviewTime

      authorMap.set(pullRequest.author, {
        prCount: nextPrCount,
        reviewCount: nextReviewCount,
        avgReviewTime: nextAvgReviewTime,
        mergedCount: nextMergedCount
      })
    }

    return Array.from(authorMap.entries()).map(([author, stats]) => ({
      author,
      prCount: stats.prCount,
      avgReviewTime: Math.round(stats.avgReviewTime),
      mergedCount: stats.mergedCount
    }))
  })
})

import { TRPCError } from '@trpc/server'
import { z } from 'zod'
import { protectedProcedure, router } from '../index'

function isUniqueConstraintError(error: unknown) {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code?: string }).code === 'P2002'
  )
}

export const workspaceRouter = router({
  list: protectedProcedure.query(async ({ ctx }) => {
    const memberships = await ctx.db.member.findMany({
      where: { userId: ctx.user.id },
      include: {
        workspace: {
          include: {
            _count: { select: { members: true, repositories: true } }
          }
        }
      }
    })

    return memberships.map((membership) => ({
      ...membership.workspace,
      role: membership.role,
      memberCount: membership.workspace._count.members,
      repoCount: membership.workspace._count.repositories
    }))
  }),

  create: protectedProcedure
    .input(
      z.object({
        name: z.string().min(2),
        slug: z.string().min(2).regex(/^[a-z0-9-]+$/)
      })
    )
    .mutation(async ({ ctx, input }) => {
      try {
        return await ctx.db.workspace.create({
          data: {
            name: input.name,
            slug: input.slug,
            members: {
              create: { userId: ctx.user.id, role: 'OWNER' }
            }
          }
        })
      } catch (error) {
        if (isUniqueConstraintError(error)) {
          throw new TRPCError({ code: 'CONFLICT', message: 'Slug already taken' })
        }

        throw error
      }
    }),

  getBySlug: protectedProcedure
    .input(z.object({ slug: z.string() }))
    .query(async ({ ctx, input }) => {
      const workspace = await ctx.db.workspace.findUnique({
        where: { slug: input.slug },
        include: {
          members: { include: { user: { select: { id: true, name: true, email: true } } } },
          repositories: true
        }
      })

      if (!workspace) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Workspace not found' })
      }

      const isMember = workspace.members.some((member) => member.userId === ctx.user.id)
      if (!isMember) {
        throw new TRPCError({ code: 'FORBIDDEN', message: 'Not a member of this workspace' })
      }

      return workspace
    }),

  invite: protectedProcedure
    .input(
      z.object({
        workspaceId: z.string(),
        email: z.string().email(),
        role: z.enum(['ADMIN', 'VIEWER'])
      })
    )
    .mutation(async ({ ctx, input }) => {
      const requesterMembership = await ctx.db.member.findUnique({
        where: { userId_workspaceId: { userId: ctx.user.id, workspaceId: input.workspaceId } }
      })

      if (!requesterMembership || requesterMembership.role === 'VIEWER') {
        throw new TRPCError({ code: 'FORBIDDEN', message: 'Only owners and admins can invite' })
      }

      const invitee = await ctx.db.user.findUnique({ where: { email: input.email } })
      if (!invitee) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'User not found' })
      }

      const existingMembership = await ctx.db.member.findUnique({
        where: { userId_workspaceId: { userId: invitee.id, workspaceId: input.workspaceId } }
      })

      if (existingMembership) {
        throw new TRPCError({ code: 'CONFLICT', message: 'User is already a member' })
      }

      try {
        return await ctx.db.member.create({
          data: { userId: invitee.id, workspaceId: input.workspaceId, role: input.role }
        })
      } catch (error) {
        if (isUniqueConstraintError(error)) {
          throw new TRPCError({ code: 'CONFLICT', message: 'User is already a member' })
        }

        throw error
      }
    })
})

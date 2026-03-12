import { TRPCError } from '@trpc/server'
import bcrypt from 'bcryptjs'
import { z } from 'zod'
import { publicProcedure, protectedProcedure, router } from '../index'

function isUniqueConstraintError(error: unknown) {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code?: string }).code === 'P2002'
  )
}

export const authRouter = router({
  register: publicProcedure
    .input(
      z.object({
        name: z.string().min(2),
        email: z.string().email(),
        password: z.string().min(6)
      })
    )
    .mutation(async ({ ctx, input }) => {
      const hashedPassword = await bcrypt.hash(input.password, 10)

      let user

      try {
        user = await ctx.db.user.create({
          data: {
            name: input.name,
            email: input.email,
            password: hashedPassword
          }
        })
      } catch (error) {
        if (isUniqueConstraintError(error)) {
          throw new TRPCError({
            code: 'CONFLICT',
            message: 'Email already in use'
          })
        }

        throw error
      }

      return { id: user.id, name: user.name, email: user.email }
    }),

  me: protectedProcedure.query(async ({ ctx }) => {
    const user = await ctx.db.user.findUnique({
      where: { id: ctx.user.id },
      select: { id: true, name: true, email: true, createdAt: true }
    })

    if (!user) {
      throw new TRPCError({ code: 'NOT_FOUND', message: 'User not found' })
    }

    return user
  })
})

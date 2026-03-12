import { TRPCError } from '@trpc/server'
import bcrypt from 'bcryptjs'
import { z } from 'zod'
import { publicProcedure, protectedProcedure, router } from '../index'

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
      const existing = await ctx.db.user.findUnique({
        where: { email: input.email }
      })

      if (existing) {
        throw new TRPCError({
          code: 'CONFLICT',
          message: 'Email already in use'
        })
      }

      const hashedPassword = await bcrypt.hash(input.password, 10)

      const user = await ctx.db.user.create({
        data: {
          name: input.name,
          email: input.email,
          password: hashedPassword
        }
      })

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

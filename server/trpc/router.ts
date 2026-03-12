import { router } from './index'
import { authRouter } from './routers/auth'
import { workspaceRouter } from './routers/workspace'
import { metricsRouter } from './routers/metrics'

export const appRouter = router({
  auth: authRouter,
  workspace: workspaceRouter,
  metrics: metricsRouter
})

export type AppRouter = typeof appRouter

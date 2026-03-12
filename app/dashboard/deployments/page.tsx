'use client'

import { HeatmapChart } from '@/components/charts/HeatmapChart'
import { useDateRange } from '@/components/layout/DateRangePicker'
import { trpc } from '@/lib/trpc'
import { useWorkspaceContext } from '@/lib/workspace-context'

export default function DeploymentsPage() {
  const { startDate, endDate } = useDateRange()
  const { workspaceSlug } = useWorkspaceContext()

  const deployments = trpc.metrics.deployments.useQuery({
    workspaceSlug,
    startDate,
    endDate
  })

  const heatmapData: Array<{ day: number; hour: number; value: number }> = []
  const heatmap = new Map<string, number>()

  for (const deployment of deployments.data ?? []) {
    const date = new Date(deployment.deployedAt)
    const key = `${date.getDay()}-${date.getHours()}`
    heatmap.set(key, (heatmap.get(key) ?? 0) + 1)
  }

  for (const [key, value] of heatmap) {
    const [day, hour] = key.split('-').map(Number)
    heatmapData.push({ day, hour, value })
  }

  const recent = (deployments.data ?? []).slice(0, 20)

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Deployments</h1>
        <p className="text-muted-foreground">Deploy frequency heatmap and recent deployment status</p>
      </div>

      <HeatmapChart title="Deploy Frequency Heatmap" data={heatmapData} loading={deployments.isLoading} />

      <div className="rounded-xl border border-border bg-card p-4">
        <h3 className="mb-4 text-base font-semibold">Recent Deployments</h3>
        {deployments.isLoading ? (
          <div className="space-y-2">
            {Array.from({ length: 5 }).map((_, index) => (
              <div key={index} className="h-10 w-full animate-pulse rounded bg-muted" />
            ))}
          </div>
        ) : (
          <div className="space-y-2">
            {recent.map((deployment) => (
              <div
                key={deployment.id}
                className="flex items-center justify-between rounded-lg border border-border px-3 py-2"
              >
                <div className="flex items-center gap-3">
                  <span className="text-sm font-medium">{deployment.repoName}</span>
                  <span className="rounded-full bg-muted px-2 py-0.5 text-xs">{deployment.env}</span>
                </div>
                <div className="flex items-center gap-3">
                  <span
                    className={[
                      'rounded-full px-2 py-0.5 text-xs',
                      deployment.status === 'SUCCESS'
                        ? 'bg-emerald-500/15 text-emerald-600'
                        : 'bg-destructive/10 text-destructive'
                    ].join(' ')}
                  >
                    {deployment.status.toLowerCase()}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {new Date(deployment.deployedAt).toLocaleString()}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

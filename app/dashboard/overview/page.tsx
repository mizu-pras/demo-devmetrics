'use client'

import { LineChartCard } from '@/components/charts/LineChart'
import { MetricCard } from '@/components/charts/MetricCard'
import { useDateRange } from '@/components/layout/DateRangePicker'
import { trpc } from '@/lib/trpc'
import { useWorkspaceContext } from '@/lib/workspace-context'

export default function OverviewPage() {
  const { startDate, endDate } = useDateRange()
  const { workspaceSlug } = useWorkspaceContext()

  const overview = trpc.metrics.overview.useQuery({
    workspaceSlug,
    startDate,
    endDate
  })

  const velocity = trpc.metrics.velocity.useQuery({
    workspaceSlug,
    startDate,
    endDate
  })

  const chartData = velocity.data
    ? Object.values(
        velocity.data.reduce(
          (acc, metric) => {
            const dateKey = metric.date.split('T')[0]
            if (!acc[dateKey]) {
              acc[dateKey] = { date: dateKey, prCount: 0, commitCount: 0 }
            }
            if (metric.type === 'PR_COUNT') acc[dateKey].prCount += metric.value
            if (metric.type === 'COMMIT_COUNT') acc[dateKey].commitCount += metric.value
            return acc
          },
          {} as Record<string, { date: string; prCount: number; commitCount: number }>
        )
      )
    : []

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Overview</h1>
        <p className="text-muted-foreground">Your engineering team at a glance</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          title="Total PRs"
          value={overview.data?.totalPRs ?? 0}
          icon={<span className="text-muted-foreground">PR</span>}
          loading={overview.isLoading}
          description="Pull requests opened"
        />
        <MetricCard
          title="Avg Cycle Time"
          value={`${overview.data?.avgCycleTime ?? 0}m`}
          icon={<span className="text-muted-foreground">CT</span>}
          loading={overview.isLoading}
          description="Average review to merge"
        />
        <MetricCard
          title="Deployments"
          value={overview.data?.deployFrequency ?? 0}
          icon={<span className="text-muted-foreground">DP</span>}
          loading={overview.isLoading}
          description="Successful deploys"
        />
        <MetricCard
          title="Bug Rate"
          value={overview.data?.bugRate ?? 0}
          icon={<span className="text-muted-foreground">BG</span>}
          loading={overview.isLoading}
          description="Bugs reported"
        />
      </div>

      <LineChartCard
        title="Activity Trend"
        data={chartData}
        lines={[
          { key: 'prCount', color: 'hsl(var(--primary))', label: 'Pull Requests' },
          { key: 'commitCount', color: 'hsl(210, 80%, 60%)', label: 'Commits' }
        ]}
        loading={velocity.isLoading}
      />
    </div>
  )
}

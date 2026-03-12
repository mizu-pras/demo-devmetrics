'use client'

import { BarChartCard } from '@/components/charts/BarChart'
import { LineChartCard } from '@/components/charts/LineChart'
import { useDateRange } from '@/components/layout/DateRangePicker'
import { trpc } from '@/lib/trpc'
import { useWorkspaceContext } from '@/lib/workspace-context'

export default function VelocityPage() {
  const { startDate, endDate } = useDateRange()
  const { workspaceSlug } = useWorkspaceContext()

  const velocity = trpc.metrics.velocity.useQuery({
    workspaceSlug,
    startDate,
    endDate
  })

  const rawData = velocity.data ?? []

  const byDate = rawData.reduce(
    (acc, metric) => {
      const dateKey = metric.date.split('T')[0]
      if (!acc[dateKey]) {
        acc[dateKey] = { date: dateKey, prCount: 0, commitCount: 0, reviewTime: 0, reviewCount: 0 }
      }

      if (metric.type === 'PR_COUNT') acc[dateKey].prCount += metric.value
      if (metric.type === 'COMMIT_COUNT') acc[dateKey].commitCount += metric.value
      if (metric.type === 'REVIEW_TIME') {
        acc[dateKey].reviewTime += metric.value
        acc[dateKey].reviewCount++
      }

      return acc
    },
    {} as Record<string, { date: string; prCount: number; commitCount: number; reviewTime: number; reviewCount: number }>
  )

  const trendData = Object.values(byDate).map((value) => ({
    date: value.date,
    prCount: value.prCount,
    commitCount: value.commitCount,
    avgReviewTime: value.reviewCount > 0 ? Math.round(value.reviewTime / value.reviewCount) : 0
  }))

  const weeklyData: Array<{ week: string; prs: number; commits: number }> = []
  for (let index = 0; index < trendData.length; index += 7) {
    const weekSlice = trendData.slice(index, index + 7)
    if (weekSlice.length > 0) {
      weeklyData.push({
        week: weekSlice[0].date,
        prs: weekSlice.reduce((sum, day) => sum + day.prCount, 0),
        commits: weekSlice.reduce((sum, day) => sum + day.commitCount, 0)
      })
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Velocity</h1>
        <p className="text-muted-foreground">PR throughput, commit frequency, and review times</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <LineChartCard
          title="PR Throughput"
          data={trendData}
          lines={[{ key: 'prCount', color: 'hsl(var(--primary))', label: 'PRs / day' }]}
          loading={velocity.isLoading}
        />
        <LineChartCard
          title="Commit Frequency"
          data={trendData}
          lines={[{ key: 'commitCount', color: 'hsl(142, 76%, 36%)', label: 'Commits / day' }]}
          loading={velocity.isLoading}
        />
      </div>

      <LineChartCard
        title="Average Review Time (minutes)"
        data={trendData}
        lines={[{ key: 'avgReviewTime', color: 'hsl(38, 92%, 50%)', label: 'Avg Review Time' }]}
        loading={velocity.isLoading}
      />

      <BarChartCard
        title="Weekly Output"
        data={weeklyData}
        bars={[
          { key: 'prs', color: 'hsl(var(--primary))', label: 'Pull Requests' },
          { key: 'commits', color: 'hsl(210, 80%, 60%)', label: 'Commits' }
        ]}
        xAxisKey="week"
        loading={velocity.isLoading}
      />
    </div>
  )
}

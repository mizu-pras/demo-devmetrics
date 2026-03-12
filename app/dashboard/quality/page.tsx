'use client'

import { LineChartCard } from '@/components/charts/LineChart'
import { useDateRange } from '@/components/layout/DateRangePicker'
import { trpc } from '@/lib/trpc'
import { useWorkspaceContext } from '@/lib/workspace-context'

export default function QualityPage() {
  const { startDate, endDate } = useDateRange()
  const { workspaceSlug } = useWorkspaceContext()

  const quality = trpc.metrics.quality.useQuery({
    workspaceSlug,
    startDate,
    endDate
  })

  const rawData = quality.data ?? []

  const byDate = rawData.reduce(
    (acc, metric) => {
      const dateKey = metric.date.split('T')[0]
      if (!acc[dateKey]) {
        acc[dateKey] = { date: dateKey, bugCount: 0, coveragePct: 0, coverageN: 0 }
      }

      if (metric.type === 'BUG_COUNT') acc[dateKey].bugCount += metric.value
      if (metric.type === 'COVERAGE_PCT') {
        acc[dateKey].coveragePct += metric.value
        acc[dateKey].coverageN += 1
      }

      return acc
    },
    {} as Record<string, { date: string; bugCount: number; coveragePct: number; coverageN: number }>
  )

  const chartData = Object.values(byDate).map((value) => ({
    date: value.date,
    bugCount: value.bugCount,
    coveragePct: value.coverageN > 0 ? Math.round((value.coveragePct / value.coverageN) * 10) / 10 : 0
  }))

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Quality</h1>
        <p className="text-muted-foreground">Bug rate trends and test coverage</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <LineChartCard
          title="Bug Rate"
          data={chartData}
          lines={[{ key: 'bugCount', color: 'hsl(0, 72%, 51%)', label: 'Bugs / day' }]}
          loading={quality.isLoading}
        />
        <LineChartCard
          title="Test Coverage %"
          data={chartData}
          lines={[{ key: 'coveragePct', color: 'hsl(142, 76%, 36%)', label: 'Coverage %' }]}
          loading={quality.isLoading}
        />
      </div>
    </div>
  )
}

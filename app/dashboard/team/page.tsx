'use client'

import { BarChartCard } from '@/components/charts/BarChart'
import { useDateRange } from '@/components/layout/DateRangePicker'
import { trpc } from '@/lib/trpc'
import { useWorkspaceContext } from '@/lib/workspace-context'

export default function TeamPage() {
  const { startDate, endDate } = useDateRange()
  const { workspaceSlug } = useWorkspaceContext()

  const team = trpc.metrics.team.useQuery({
    workspaceSlug,
    startDate,
    endDate
  })

  const teamData = (team.data ?? []).sort((a, b) => b.prCount - a.prCount)

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Team</h1>
        <p className="text-muted-foreground">Per-member contribution breakdown</p>
      </div>

      <BarChartCard
        title="PRs by Author"
        data={teamData.map((member) => ({ name: member.author, prs: member.prCount, merged: member.mergedCount }))}
        bars={[
          { key: 'prs', color: 'hsl(var(--primary))', label: 'PRs Created' },
          { key: 'merged', color: 'hsl(142, 76%, 36%)', label: 'PRs Merged' }
        ]}
        loading={team.isLoading}
      />

      <div className="rounded-xl border border-border bg-card p-4">
        <h3 className="mb-4 text-base font-semibold">Member Details</h3>
        {team.isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 5 }).map((_, index) => (
              <div key={index} className="h-12 w-full animate-pulse rounded bg-muted" />
            ))}
          </div>
        ) : (
          <div className="space-y-3">
            {teamData.map((member) => (
              <div key={member.author} className="flex items-center justify-between rounded-lg border border-border p-4">
                <div>
                  <p className="font-medium capitalize">{member.author}</p>
                  <p className="text-xs text-muted-foreground">
                    {member.prCount} PRs · {member.mergedCount} merged
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-medium">{member.avgReviewTime}m</p>
                  <p className="text-xs text-muted-foreground">avg review time</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

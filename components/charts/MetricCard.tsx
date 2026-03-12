'use client'

import type { ReactNode } from 'react'

interface MetricCardProps {
  title: string
  value: string | number
  description?: string
  icon?: ReactNode
  trend?: { value: number; label: string }
  loading?: boolean
}

export function MetricCard({ title, value, description, icon, trend, loading }: MetricCardProps) {
  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <div className="mb-3 flex items-center justify-between">
        <p className="text-sm font-medium text-muted-foreground">{title}</p>
        {icon}
      </div>
      {loading ? (
        <div className="space-y-2">
          <div className="h-7 w-20 animate-pulse rounded bg-muted" />
          <div className="h-3 w-32 animate-pulse rounded bg-muted" />
        </div>
      ) : (
        <>
          <p className="text-2xl font-bold">{value}</p>
          {description ? <p className="text-xs text-muted-foreground">{description}</p> : null}
          {trend ? (
            <p className={['text-xs', trend.value >= 0 ? 'text-green-500' : 'text-red-500'].join(' ')}>
              {trend.value >= 0 ? '+' : ''}
              {trend.value}% {trend.label}
            </p>
          ) : null}
        </>
      )}
    </div>
  )
}

'use client'

import {
  Bar,
  BarChart as RechartsBarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts'

interface BarChartProps {
  title: string
  data: Array<Record<string, unknown>>
  bars: Array<{ key: string; color: string; label: string }>
  xAxisKey?: string
  loading?: boolean
}

export function BarChartCard({ title, data, bars, xAxisKey = 'name', loading }: BarChartProps) {
  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <h3 className="mb-4 text-base font-semibold">{title}</h3>
      {loading ? (
        <div className="h-[300px] w-full animate-pulse rounded bg-muted" />
      ) : (
        <ResponsiveContainer width="100%" height={300}>
          <RechartsBarChart data={data}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey={xAxisKey} tick={{ fontSize: 12 }} />
            <YAxis tick={{ fontSize: 12 }} />
            <Tooltip />
            <Legend />
            {bars.map((bar) => (
              <Bar key={bar.key} dataKey={bar.key} fill={bar.color} name={bar.label} radius={[4, 4, 0, 0]} />
            ))}
          </RechartsBarChart>
        </ResponsiveContainer>
      )}
    </div>
  )
}

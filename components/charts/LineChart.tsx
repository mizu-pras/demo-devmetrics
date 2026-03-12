'use client'

import {
  CartesianGrid,
  Legend,
  Line,
  LineChart as RechartsLineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts'

interface LineChartProps {
  title: string
  data: Array<Record<string, unknown>>
  lines: Array<{ key: string; color: string; label: string }>
  xAxisKey?: string
  loading?: boolean
}

export function LineChartCard({ title, data, lines, xAxisKey = 'date', loading }: LineChartProps) {
  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <h3 className="mb-4 text-base font-semibold">{title}</h3>
      {loading ? (
        <div className="h-[300px] w-full animate-pulse rounded bg-muted" />
      ) : (
        <ResponsiveContainer width="100%" height={300}>
          <RechartsLineChart data={data}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis
              dataKey={xAxisKey}
              tick={{ fontSize: 12 }}
              tickFormatter={(value) =>
                new Date(String(value)).toLocaleDateString('en', { month: 'short', day: 'numeric' })
              }
            />
            <YAxis tick={{ fontSize: 12 }} />
            <Tooltip labelFormatter={(value) => new Date(String(value)).toLocaleDateString()} />
            <Legend />
            {lines.map((line) => (
              <Line
                key={line.key}
                type="monotone"
                dataKey={line.key}
                stroke={line.color}
                name={line.label}
                strokeWidth={2}
                dot={false}
              />
            ))}
          </RechartsLineChart>
        </ResponsiveContainer>
      )}
    </div>
  )
}

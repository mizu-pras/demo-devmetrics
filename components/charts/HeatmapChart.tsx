'use client'

interface HeatmapData {
  day: number
  hour: number
  value: number
}

interface HeatmapChartProps {
  title: string
  data: HeatmapData[]
  loading?: boolean
}

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

function getColor(value: number, max: number) {
  if (value === 0) return 'bg-muted'
  const intensity = value / max
  if (intensity < 0.25) return 'bg-green-900/30'
  if (intensity < 0.5) return 'bg-green-700/50'
  if (intensity < 0.75) return 'bg-green-500/70'
  return 'bg-green-400'
}

export function HeatmapChart({ title, data, loading }: HeatmapChartProps) {
  const max = Math.max(...data.map((d) => d.value), 1)

  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <h3 className="mb-4 text-base font-semibold">{title}</h3>
      {loading ? (
        <div className="h-[200px] w-full animate-pulse rounded bg-muted" />
      ) : (
        <div className="space-y-1">
          {DAYS.map((day, dayIdx) => (
            <div key={day} className="flex items-center gap-1">
              <span className="w-8 text-xs text-muted-foreground">{day}</span>
              <div className="flex gap-0.5">
                {Array.from({ length: 24 }, (_, hour) => {
                  const cell = data.find((d) => d.day === dayIdx && d.hour === hour)
                  return (
                    <div
                      key={hour}
                      className={['h-4 w-4 rounded-sm', getColor(cell?.value ?? 0, max)].join(' ')}
                      title={`${day} ${hour}:00 - ${cell?.value ?? 0} deploys`}
                    />
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

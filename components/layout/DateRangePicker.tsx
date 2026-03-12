'use client'

import { createContext, useContext, useMemo, useState } from 'react'

type Range = '7d' | '30d' | '90d'

interface DateRangeContextValue {
  range: Range
  setRange: (range: Range) => void
  startDate: string
  endDate: string
}

const DateRangeContext = createContext<DateRangeContextValue | null>(null)

function getStartDate(range: Range) {
  const now = new Date()
  const start = new Date(now)
  const days = range === '7d' ? 7 : range === '30d' ? 30 : 90
  start.setDate(start.getDate() - days)
  return start.toISOString()
}

export function DateRangeProvider({ children }: { children: React.ReactNode }) {
  const [range, setRange] = useState<Range>('30d')
  const { startDate, endDate } = useMemo(
    () => ({
      startDate: getStartDate(range),
      endDate: new Date().toISOString()
    }),
    [range]
  )

  return (
    <DateRangeContext.Provider
      value={{
        range,
        setRange,
        startDate,
        endDate
      }}
    >
      {children}
    </DateRangeContext.Provider>
  )
}

export function useDateRange() {
  const ctx = useContext(DateRangeContext)
  if (!ctx) {
    throw new Error('useDateRange must be used within DateRangeProvider')
  }
  return ctx
}

export function DateRangePicker() {
  const { range, setRange } = useDateRange()

  return (
    <div className="inline-flex rounded-lg border border-border bg-card p-1">
      {(['7d', '30d', '90d'] as Range[]).map((value) => (
        <button
          key={value}
          type="button"
          onClick={() => setRange(value)}
          className={[
            'rounded-md px-3 py-1.5 text-xs font-medium transition-colors',
            range === value
              ? 'bg-primary text-primary-foreground'
              : 'text-muted-foreground hover:bg-muted hover:text-foreground'
          ].join(' ')}
        >
          {value}
        </button>
      ))}
    </div>
  )
}

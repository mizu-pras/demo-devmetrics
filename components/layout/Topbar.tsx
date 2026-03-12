'use client'

import { signOut, useSession } from 'next-auth/react'
import { DateRangePicker } from './DateRangePicker'

export function Topbar() {
  const { data: session } = useSession()

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-border bg-background px-6">
      <DateRangePicker />

      <div className="flex items-center gap-3">
        <span className="text-sm font-medium">{session?.user?.name ?? 'User'}</span>
        <button
          type="button"
          onClick={() => signOut({ callbackUrl: '/login' })}
          className="rounded-md border border-border px-3 py-1.5 text-sm hover:bg-muted"
        >
          Sign out
        </button>
      </div>
    </header>
  )
}

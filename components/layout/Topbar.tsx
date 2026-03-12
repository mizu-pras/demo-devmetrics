'use client'

import { trpc } from '@/lib/trpc'
import { useWorkspaceContext } from '@/lib/workspace-context'
import { signOut, useSession } from 'next-auth/react'
import { useEffect } from 'react'
import { DateRangePicker } from './DateRangePicker'

export function Topbar() {
  const { data: session } = useSession()
  const { workspaceSlug, setWorkspaceSlug } = useWorkspaceContext()
  const workspaces = trpc.workspace.list.useQuery()

  useEffect(() => {
    if (!workspaces.data || workspaces.data.length === 0) {
      return
    }

    const hasCurrentWorkspace = workspaces.data.some((workspace) => workspace.slug === workspaceSlug)
    if (!hasCurrentWorkspace) {
      setWorkspaceSlug(workspaces.data[0].slug)
    }
  }, [setWorkspaceSlug, workspaceSlug, workspaces.data])

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-border bg-background px-6">
      <div className="flex items-center gap-3">
        <DateRangePicker />
        <select
          value={workspaceSlug}
          onChange={(event) => setWorkspaceSlug(event.target.value)}
          className="rounded-md border border-border bg-card px-3 py-1.5 text-sm"
          aria-label="Select workspace"
        >
          {workspaces.data?.map((workspace) => (
            <option key={workspace.id} value={workspace.slug}>
              {workspace.name}
            </option>
          ))}
        </select>
      </div>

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

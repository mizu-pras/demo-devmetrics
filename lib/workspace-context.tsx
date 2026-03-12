'use client'

import { createContext, useContext, useState } from 'react'

interface WorkspaceContextValue {
  workspaceSlug: string
  setWorkspaceSlug: (slug: string) => void
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null)

export function WorkspaceProvider({ children }: { children: React.ReactNode }) {
  const [workspaceSlug, setWorkspaceSlug] = useState('acme-engineering')

  return <WorkspaceContext.Provider value={{ workspaceSlug, setWorkspaceSlug }}>{children}</WorkspaceContext.Provider>
}

export function useWorkspaceContext() {
  const context = useContext(WorkspaceContext)
  if (!context) {
    throw new Error('useWorkspaceContext must be used within WorkspaceProvider')
  }

  return context
}

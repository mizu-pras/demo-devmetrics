import { describe, expect, it } from 'vitest'
import { createCaller, createMockDb, createMockSession } from '@/tests/helpers/test-utils'

describe('workspace router behavior', () => {
  it('list returns workspaces user is a member of', async () => {
    const db = createMockDb()
    db.member.findMany.mockResolvedValue([
      {
        role: 'ADMIN',
        workspace: {
          id: 'ws-1',
          name: 'Acme',
          slug: 'acme',
          _count: { members: 3, repositories: 2 }
        }
      }
    ])

    const caller = createCaller({ db, session: createMockSession({ id: 'user-1' }) })
    const result = await caller.workspace.list()

    expect(db.member.findMany).toHaveBeenCalledWith({
      where: { userId: 'user-1' },
      include: {
        workspace: {
          include: {
            _count: { select: { members: true, repositories: true } }
          }
        }
      }
    })
    expect(result).toEqual([
      {
        id: 'ws-1',
        name: 'Acme',
        slug: 'acme',
        _count: { members: 3, repositories: 2 },
        role: 'ADMIN',
        memberCount: 3,
        repoCount: 2
      }
    ])
  })

  it('create creates workspace and adds creator as OWNER', async () => {
    const db = createMockDb()
    db.workspace.create.mockResolvedValue({ id: 'ws-1', name: 'Acme', slug: 'acme' })

    const caller = createCaller({ db, session: createMockSession({ id: 'creator-1' }) })
    const result = await caller.workspace.create({ name: 'Acme', slug: 'acme' })

    expect(db.workspace.create).toHaveBeenCalledWith({
      data: {
        name: 'Acme',
        slug: 'acme',
        members: {
          create: { userId: 'creator-1', role: 'OWNER' }
        }
      }
    })
    expect(result).toEqual({ id: 'ws-1', name: 'Acme', slug: 'acme' })
  })

  it('create throws CONFLICT on duplicate slug', async () => {
    const db = createMockDb()
    db.workspace.create.mockRejectedValue({ code: 'P2002' })
    const caller = createCaller({ db })

    await expect(caller.workspace.create({ name: 'Acme', slug: 'acme' })).rejects.toMatchObject({
      code: 'CONFLICT',
      message: 'Slug already taken'
    })
  })

  it('getBySlug returns workspace for member', async () => {
    const db = createMockDb()
    db.workspace.findUnique.mockResolvedValue({
      id: 'ws-1',
      slug: 'acme',
      members: [{ userId: 'user-1' }],
      repositories: [{ id: 'repo-1' }]
    })
    const caller = createCaller({ db, session: createMockSession({ id: 'user-1' }) })

    const result = await caller.workspace.getBySlug({ slug: 'acme' })
    expect(result).toMatchObject({ id: 'ws-1', slug: 'acme' })
  })

  it('getBySlug throws FORBIDDEN for non-member', async () => {
    const db = createMockDb()
    db.workspace.findUnique.mockResolvedValue({
      id: 'ws-1',
      slug: 'acme',
      members: [{ userId: 'someone-else' }],
      repositories: []
    })
    const caller = createCaller({ db, session: createMockSession({ id: 'user-1' }) })

    await expect(caller.workspace.getBySlug({ slug: 'acme' })).rejects.toMatchObject({
      code: 'FORBIDDEN',
      message: 'Not a member of this workspace'
    })
  })

  it('invite allows OWNER to invite', async () => {
    const db = createMockDb()
    db.member.findUnique.mockResolvedValueOnce({ role: 'OWNER' }).mockResolvedValueOnce(null)
    db.user.findUnique.mockResolvedValue({ id: 'invitee-1' })
    db.member.create.mockResolvedValue({ id: 'membership-1', role: 'ADMIN' })

    const caller = createCaller({ db, session: createMockSession({ id: 'owner-1' }) })
    const result = await caller.workspace.invite({
      workspaceId: 'ws-1',
      email: 'invitee@example.com',
      role: 'ADMIN'
    })

    expect(db.member.create).toHaveBeenCalledWith({
      data: { userId: 'invitee-1', workspaceId: 'ws-1', role: 'ADMIN' }
    })
    expect(result).toEqual({ id: 'membership-1', role: 'ADMIN' })
  })

  it('invite throws FORBIDDEN for VIEWER trying to invite', async () => {
    const db = createMockDb()
    db.member.findUnique.mockResolvedValue({ role: 'VIEWER' })
    const caller = createCaller({ db, session: createMockSession({ id: 'viewer-1' }) })

    await expect(
      caller.workspace.invite({
        workspaceId: 'ws-1',
        email: 'invitee@example.com',
        role: 'VIEWER'
      })
    ).rejects.toMatchObject({
      code: 'FORBIDDEN',
      message: 'Only owners and admins can invite'
    })

    expect(db.user.findUnique).not.toHaveBeenCalled()
    expect(db.member.create).not.toHaveBeenCalled()
  })
})

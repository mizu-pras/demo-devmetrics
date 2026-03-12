import bcrypt from 'bcryptjs'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createCaller, createMockDb, createMockSession } from '@/tests/helpers/test-utils'

describe('auth router behavior', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  it('register creates user with hashed password on valid input', async () => {
    const db = createMockDb()
    const hashSpy = vi.spyOn(bcrypt, 'hash').mockResolvedValue('hashed-password' as never)

    db.user.create.mockResolvedValue({
      id: 'user-1',
      name: 'Ada Lovelace',
      email: 'ada@example.com'
    })

    const caller = createCaller({ db, session: null })
    const result = await caller.auth.register({
      name: 'Ada Lovelace',
      email: 'ada@example.com',
      password: 'secure123'
    })

    expect(hashSpy).toHaveBeenCalledWith('secure123', 10)
    expect(db.user.create).toHaveBeenCalledWith({
      data: {
        name: 'Ada Lovelace',
        email: 'ada@example.com',
        password: 'hashed-password'
      }
    })
    expect(result).toEqual({
      id: 'user-1',
      name: 'Ada Lovelace',
      email: 'ada@example.com'
    })
  })

  it('register throws CONFLICT on duplicate email', async () => {
    const db = createMockDb()
    vi.spyOn(bcrypt, 'hash').mockResolvedValue('hashed-password' as never)
    db.user.create.mockRejectedValue({ code: 'P2002' })

    const caller = createCaller({ db, session: null })

    await expect(
      caller.auth.register({
        name: 'Ada Lovelace',
        email: 'ada@example.com',
        password: 'secure123'
      })
    ).rejects.toMatchObject({ code: 'CONFLICT', message: 'Email already in use' })
  })

  it('register validates bad email input', async () => {
    const db = createMockDb()
    const caller = createCaller({ db, session: null })

    await expect(
      caller.auth.register({
        name: 'Ada Lovelace',
        email: 'not-an-email',
        password: 'secure123'
      })
    ).rejects.toMatchObject({ code: 'BAD_REQUEST' })

    expect(db.user.create).not.toHaveBeenCalled()
  })

  it('register validates short password input', async () => {
    const db = createMockDb()
    const caller = createCaller({ db, session: null })

    await expect(
      caller.auth.register({
        name: 'Ada Lovelace',
        email: 'ada@example.com',
        password: '123'
      })
    ).rejects.toMatchObject({ code: 'BAD_REQUEST' })

    expect(db.user.create).not.toHaveBeenCalled()
  })

  it('me returns user data when authenticated', async () => {
    const db = createMockDb()
    const session = createMockSession({ id: 'user-1', email: 'ada@example.com', name: 'Ada' })

    db.user.findUnique.mockResolvedValue({
      id: 'user-1',
      name: 'Ada',
      email: 'ada@example.com',
      createdAt: new Date('2025-01-01T00:00:00.000Z')
    })

    const caller = createCaller({ db, session })
    const result = await caller.auth.me()

    expect(db.user.findUnique).toHaveBeenCalledWith({
      where: { id: 'user-1' },
      select: { id: true, name: true, email: true, createdAt: true }
    })
    expect(result).toMatchObject({ id: 'user-1', name: 'Ada', email: 'ada@example.com' })
  })

  it('me throws UNAUTHORIZED when not authenticated', async () => {
    const db = createMockDb()
    const caller = createCaller({ db, session: null })

    await expect(caller.auth.me()).rejects.toMatchObject({ code: 'UNAUTHORIZED' })
    expect(db.user.findUnique).not.toHaveBeenCalled()
  })
})

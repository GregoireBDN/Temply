import { ConflictException, UnauthorizedException } from '@nestjs/common'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AuthService } from './auth.service'

const mockDb = {
  select: vi.fn(),
  insert: vi.fn(),
  update: vi.fn(),
}

const mockEmails = { welcome: vi.fn() }

const TOKENS = { accessToken: 'access', refreshToken: 'refresh' }
const mockSessions = { start: vi.fn(() => Promise.resolve(TOKENS)) }

function buildChain(result: unknown[]) {
  const chain: Record<string, unknown> = {}
  chain.from = vi.fn(() => chain)
  chain.where = vi.fn(() => chain)
  chain.returning = vi.fn(() => Promise.resolve(result))
  chain.values = vi.fn(() => chain)
  chain.set = vi.fn(() => chain)
  chain.then = (resolve: (v: unknown) => unknown) =>
    Promise.resolve(result).then(resolve)
  return chain
}

describe('AuthService', () => {
  let service: AuthService

  beforeEach(() => {
    vi.clearAllMocks()
    service = new AuthService(
      { db: mockDb } as never,
      mockSessions as never,
      mockEmails as never,
      { capture: vi.fn(), captureException: vi.fn() } as never,
      { count: vi.fn(), clear: vi.fn() } as never,
      { challenge: vi.fn(() => Promise.resolve(null)) } as never,
    )
  })

  describe('register', () => {
    it('throws ConflictException when email already exists', async () => {
      mockDb.select.mockReturnValue(buildChain([{ id: 'existing-id' }]))

      await expect(
        service.register(
          {
            email: 'test@test.com',
            name: 'Test',
            password: 'password123',
          },
          'Safari · Mac',
        ),
      ).rejects.toThrow(ConflictException)
    })

    it('returns an access + refresh token pair on success', async () => {
      mockDb.select.mockReturnValue(buildChain([]))
      mockDb.insert.mockReturnValue(buildChain([{ id: 'new-id' }]))

      const tokens = await service.register(
        {
          email: 'new@test.com',
          name: 'New User',
          password: 'password123',
        },
        'Safari · Mac',
      )

      expect(tokens).toBe(TOKENS)
      expect(mockSessions.start).toHaveBeenCalledWith('new-id', 'Safari · Mac')
    })
  })

  describe('login', () => {
    it('throws UnauthorizedException when user not found', async () => {
      mockDb.select.mockReturnValue(buildChain([]))

      await expect(
        service.login(
          { email: 'nobody@test.com', password: 'password123' },
          'Safari · Mac',
        ),
      ).rejects.toThrow(UnauthorizedException)
    })

    it('answers the same for an account without a password as for an unknown email', async () => {
      mockDb.select.mockReturnValue(
        buildChain([{ id: 'id', passwordHash: null }]),
      )

      await expect(
        service.login(
          { email: 'google@test.com', password: 'password123' },
          'Safari · Mac',
        ),
      ).rejects.toThrow('Invalid credentials')
    })
  })
})

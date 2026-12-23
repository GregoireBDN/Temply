import { afterEach, describe, expect, it, vi } from 'vitest'
import { errorKindOf } from './error-kind'

const connected = (onLine: boolean) =>
  vi.spyOn(window.navigator, 'onLine', 'get').mockReturnValue(onLine)

describe('errorKindOf', () => {
  afterEach(() => vi.restoreAllMocks())

  it.each([
    ['Chrome', 'Failed to fetch'],
    ['Safari', 'Load failed'],
    ['Firefox', 'NetworkError when attempting to fetch resource.'],
  ])('reads a request without an answer in %s', (_browser, message) => {
    connected(false)
    expect(errorKindOf(new TypeError(message))).toBe('offline')
    connected(true)
    expect(errorKindOf(new TypeError(message))).toBe('server')
  })

  it('does not call a bug of the app a network error', () => {
    connected(false)
    expect(errorKindOf(new TypeError('x is undefined'))).toBe('unexpected')
    expect(errorKindOf('oops')).toBe('unexpected')
  })
})

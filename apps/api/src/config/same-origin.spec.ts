import { describe, expect, it } from 'vitest'
import { isCrossOriginWrite } from './same-origin'

const APP = 'https://app.example.test'
const SIBLING = 'https://portal.example.test'

const check = (
  method: string,
  headers: Record<string, string>,
  url = '/api/profile',
) => isCrossOriginWrite({ method, url, headers }, APP)

describe('isCrossOriginWrite', () => {
  it.each([
    ['the app origin', { origin: APP }],
    [
      'the app calling the API on another port or host',
      { origin: APP, 'sec-fetch-site': 'same-site' },
    ],
    ['a same-origin fetch', { 'sec-fetch-site': 'same-origin' }],
    ['a user-initiated request', { 'sec-fetch-site': 'none' }],
    ['no browser header (SSR, scripts, native apps)', {}],
  ])('lets %s through', (_label, headers) => {
    expect(check('POST', headers as Record<string, string>)).toBe(false)
  })

  it.each([
    ['a sibling subdomain', { origin: SIBLING, 'sec-fetch-site': 'same-site' }],
    [
      'another site',
      {
        origin: 'https://attacker.example.net',
        'sec-fetch-site': 'cross-site',
      },
    ],
    ['another Origin without Sec-Fetch-Site', { origin: SIBLING }],
    ['a same-site request without Origin', { 'sec-fetch-site': 'same-site' }],
    ['an opaque Origin', { origin: 'null' }],
  ])('refuses %s', (_label, headers) => {
    expect(check('POST', headers as Record<string, string>)).toBe(true)
  })

  it.each(['PUT', 'PATCH', 'DELETE', 'post'])('checks %s', (method) => {
    expect(check(method, { origin: SIBLING })).toBe(true)
  })

  it.each(['GET', 'HEAD', 'OPTIONS'])('never checks %s', (method) => {
    expect(check(method, { origin: SIBLING })).toBe(false)
  })

  it('lets Apple post its sign-in answer, and only there', () => {
    const apple = {
      origin: 'https://appleid.apple.com',
      'sec-fetch-site': 'cross-site',
    }
    expect(check('POST', apple, '/api/auth/apple/callback?x=1')).toBe(false)
    expect(check('POST', apple, '/api/auth/login')).toBe(true)
  })
})

import { describe, expect, it } from 'vitest'
import { describeDevice } from './device'

const AGENTS: [string, string | null][] = [
  [
    'Mozilla/5.0 (iPhone; CPU iPhone OS 19_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/19.1 Mobile/15E148 Safari/604.1',
    'Safari · iPhone',
  ],
  [
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36',
    'Chrome · Mac',
  ],
  [
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36 Edg/140.0.0.0',
    'Edge · Windows',
  ],
  ['something-else/1.0', null],
  ['', null],
]

describe('describeDevice', () => {
  it.each(AGENTS)('%s', (userAgent, name) => {
    expect(describeDevice({ userAgent })).toBe(name)
  })

  it('names the mobile app, and ignores a platform it does not know', () => {
    expect(describeDevice({ appPlatform: 'ios' })).toBe('App · iPhone')
    expect(describeDevice({ appPlatform: 'constructor' })).toBeNull()
  })
})

// @vitest-environment node
import { createServer } from 'node:http'
import type { IncomingHttpHeaders, Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { proxyToApi } from './api-proxy'

interface Seen {
  method?: string
  url?: string
  headers: IncomingHttpHeaders
  body: string
}

/** Against a real HTTP server: the headers are what `fetch` really sends. */
describe('proxyToApi', () => {
  let api: Server
  let apiUrl: string
  let seen: Seen

  beforeAll(async () => {
    api = createServer((request, response) => {
      let body = ''
      request.on('data', (chunk) => (body += chunk))
      request.on('end', () => {
        const { method, url, headers } = request
        seen = { method, url, headers, body }
        response.writeHead(302, {
          location: 'https://provider.test/',
          'set-cookie': ['token=a; HttpOnly', 'refresh_token=b; HttpOnly'],
        })
        response.end('answer')
      })
    })
    await new Promise<void>((resolve) => api.listen(0, resolve))
    apiUrl = `http://localhost:${(api.address() as AddressInfo).port}`
  })

  afterAll(() => {
    api.close()
  })

  it('forwards the request and gives the answer back as is', async () => {
    const answer = await proxyToApi(
      new Request('http://web.test/api/things?page=2', {
        method: 'POST',
        headers: { cookie: 'token=x', 'sec-fetch-site': 'cross-site' },
        body: '{"name":"é"}',
      }),
      { apiUrl },
    )

    expect(seen).toMatchObject({
      method: 'POST',
      url: '/api/things?page=2',
      body: '{"name":"é"}',
    })
    // The API refuses writes from another site: it must see where they come from.
    expect(seen.headers).toMatchObject({
      cookie: 'token=x',
      'sec-fetch-site': 'cross-site',
    })
    expect(answer.status).toBe(302)
    expect(answer.headers.get('location')).toBe('https://provider.test/')
    expect(answer.headers.getSetCookie()).toHaveLength(2)
    await expect(answer.text()).resolves.toBe('answer')
  })

  it('adds who really called after what the caller claims', async () => {
    await proxyToApi(
      new Request('http://web.test/api', {
        headers: { 'x-forwarded-for': '1.2.3.4' },
      }),
      { apiUrl, peer: '203.0.113.7' },
    )
    expect(seen.headers['x-forwarded-for']).toBe('1.2.3.4, 203.0.113.7')
  })

  it('refuses a body over the limit, and says when the API is down', async () => {
    const big = new Request('http://web.test/api', {
      method: 'POST',
      body: 'x'.repeat(1024 * 1024 + 1),
    })
    expect((await proxyToApi(big, { apiUrl })).status).toBe(413)

    const down = await proxyToApi(new Request('http://web.test/api'), {
      apiUrl: 'http://localhost:1',
    })
    expect(down.status).toBe(502)
  })
})

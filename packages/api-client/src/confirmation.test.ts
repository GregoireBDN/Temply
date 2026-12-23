import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { installConfirmation } from './confirmation'
import { createClient } from './generated/client'

let confirmed: boolean
let refusal: string
const ask = vi.fn(async () => (confirmed = true))
const fetchMock = vi.fn(async (_request: Request) =>
  confirmed
    ? Response.json({ ok: true })
    : Response.json({ message: [refusal] }, { status: 403 }),
)

function send() {
  const client = createClient({
    baseUrl: 'http://api.test',
    fetch: fetchMock as never,
  })
  installConfirmation(client, ask)
  return client.post({
    url: '/api/things',
    body: { name: 'New' },
    headers: { 'Content-Type': 'application/json' },
  })
}

beforeEach(() => {
  confirmed = false
  refusal = 'Confirmation required'
  vi.clearAllMocks()
  vi.stubGlobal('fetch', fetchMock)
})
afterEach(() => vi.unstubAllGlobals())

it('asks who is there, then sends the request again with its body', async () => {
  expect((await send()).data).toEqual({ ok: true })
  expect(ask).toHaveBeenCalledOnce()
  expect(await fetchMock.mock.calls[1][0].text()).toContain('New')
})

it('gives the refusal back when the person gives up', async () => {
  ask.mockResolvedValueOnce(false)
  expect((await send()).response?.status).toBe(403)
  expect(fetchMock).toHaveBeenCalledOnce()
})

it('leaves any other refusal alone', async () => {
  refusal = 'Forbidden'
  expect((await send()).response?.status).toBe(403)
  expect(ask).not.toHaveBeenCalled()
})

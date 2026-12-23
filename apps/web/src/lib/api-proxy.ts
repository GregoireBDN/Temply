/**
 * Same-origin gateway: the web server forwards `/api/*` to the API. The browser
 * and the mobile app only know the web address, the session cookies belong to
 * it, and a page rendered by the server receives them.
 */

/** Hop-by-hop headers (RFC 9110 § 7.6.1), and those `fetch` writes itself. */
const HOP_BY_HOP = [
  'connection',
  'keep-alive',
  'proxy-authenticate',
  'proxy-authorization',
  'proxy-connection',
  'te',
  'trailer',
  'transfer-encoding',
  'upgrade',
]
const NOT_FORWARDED = [
  ...HOP_BY_HOP,
  'host',
  'content-length',
  'expect',
  // `fetch` decodes the answer: a compressed one would be work for nothing.
  'accept-encoding',
]
const NOT_RETURNED = [...HOP_BY_HOP, 'content-encoding', 'content-length']

/** The API's own limit (Fastify): above it, the body is not even read. */
const BODY_MAX_BYTES = 1024 * 1024

const refusal = (statusCode: number, message: string) =>
  Response.json({ statusCode, message: [message] }, { status: statusCode })

function without(source: Headers, names: string[]): Headers {
  const headers = new Headers(source)
  for (const name of names) headers.delete(name)
  return headers
}

/** The body, or `null` as soon as it goes over the limit. */
async function readBody(request: Request): Promise<Uint8Array | null> {
  if (Number(request.headers.get('content-length')) > BODY_MAX_BYTES)
    return null
  const chunks: Uint8Array[] = []
  let size = 0
  for await (const chunk of request.body ?? []) {
    size += chunk.byteLength
    if (size > BODY_MAX_BYTES) return null
    chunks.push(chunk)
  }
  return Buffer.concat(chunks)
}

export interface ProxyOptions {
  /** Address of the API, seen from the web server. */
  apiUrl: string
  /** Who opened the connection: the browser, or a reverse proxy. */
  peer?: string
}

export async function proxyToApi(
  request: Request,
  { apiUrl, peer }: ProxyOptions,
): Promise<Response> {
  const { pathname, search } = new URL(request.url)
  const headers = without(request.headers, NOT_FORWARDED)
  // Appended, never trusted: the API reads the list from its end and stops at
  // the first address outside its own network, so a made-up one is ignored.
  if (peer) headers.append('x-forwarded-for', peer)

  const reads = request.method === 'GET' || request.method === 'HEAD'
  const body = reads ? undefined : await readBody(request)
  if (body === null) return refusal(413, 'Request body is too large')

  try {
    const answer = await fetch(new URL(pathname + search, apiUrl), {
      method: request.method,
      headers,
      body: body as BodyInit | undefined,
      // Google and Apple sign-in answer with a redirect meant for the browser.
      redirect: 'manual',
      signal: request.signal,
    })
    return new Response(answer.body, {
      status: answer.status,
      headers: without(answer.headers, NOT_RETURNED),
    })
  } catch {
    return refusal(502, 'API unreachable')
  }
}

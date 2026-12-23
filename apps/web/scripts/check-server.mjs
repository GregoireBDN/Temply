// Starts the server that was just built and asks for the home page: a bundle
// can build and still crash on every request. Run by `pnpm build`.
import { spawn } from 'node:child_process'
import { createServer } from 'node:net'
import { fileURLToPath } from 'node:url'

const WAIT_MS = 200
const ATTEMPTS = 50
const SERVER_ERROR = 500
const entry = fileURLToPath(
  new URL('../.output/server/index.mjs', import.meta.url),
)

const freePort = () =>
  new Promise((resolve, reject) => {
    const probe = createServer().on('error', reject)
    probe.listen(0, () => {
      const { port } = probe.address()
      probe.close(() => resolve(port))
    })
  })

async function firstAnswer(url) {
  for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
    try {
      return await fetch(url)
    } catch {
      await new Promise((resolve) => setTimeout(resolve, WAIT_MS))
    }
  }
  throw new Error('the built server never answered')
}

const port = await freePort()
const server = spawn(process.execPath, [entry], {
  env: { ...process.env, PORT: String(port) },
  stdio: ['ignore', 'ignore', 'inherit'],
})
try {
  const { status } = await firstAnswer(`http://localhost:${port}/`)
  if (status >= SERVER_ERROR) throw new Error(`the home page answers ${status}`)
  console.log('The built server answers.')
} catch (error) {
  console.error(`check-server: ${error.message}`)
  process.exitCode = 1
} finally {
  server.kill()
}

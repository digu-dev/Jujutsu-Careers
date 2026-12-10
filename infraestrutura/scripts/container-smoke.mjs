import { spawn, spawnSync } from 'node:child_process'

const image = process.env.IMAGE_NAME || 'jujutsu-career:local'
const port = process.env.CONTAINER_PORT || '18080'
const containerName = `jujutsu-career-smoke-${process.pid}`

const run = (args, options = {}) => {
  const result = spawnSync('docker', args, { encoding: 'utf8', ...options })
  if (result.status !== 0) {
    throw new Error(result.stderr || `docker ${args.join(' ')} failed`)
  }
  return (result.stdout ?? '').trim()
}

const waitForHealthy = async (url, timeoutMs = 5000) => {
  const startedAt = Date.now()
  while (Date.now() - startedAt < timeoutMs) {
    try {
      const response = await globalThis.fetch(url)
      if (response.status === 200) return
    } catch {
      // The container is still starting.
    }
    await new Promise((resolve) => globalThis.setTimeout(resolve, 100))
  }
  throw new Error(`container did not respond within ${timeoutMs} ms`)
}

const assert = (condition, message) => {
  if (!condition) throw new Error(message)
}

run(['rm', '-f', containerName], { stdio: 'ignore' })
const startedAt = Date.now()
const child = spawn('docker', [
  'run', '--rm', '--name', containerName, '-p', `${port}:8080`, image,
], { stdio: 'ignore' })

try {
  await waitForHealthy(`http://127.0.0.1:${port}/saude`)
  const startupMs = Date.now() - startedAt
  const health = await globalThis.fetch(`http://127.0.0.1:${port}/saude`)
  const home = await globalThis.fetch(`http://127.0.0.1:${port}/`)
  const fallback = await globalThis.fetch(`http://127.0.0.1:${port}/rota-inexistente`)
  const body = await fallback.text()

  for (const response of [health, home, fallback]) {
    assert(response.status === 200, `expected HTTP 200, got ${response.status}`)
    assert(response.headers.get('content-security-policy'), 'missing CSP header')
    assert(response.headers.get('x-content-type-options') === 'nosniff', 'missing nosniff')
    assert(response.headers.get('referrer-policy'), 'missing Referrer-Policy')
    assert(response.headers.get('x-frame-options') === 'DENY', 'missing X-Frame-Options')
  }
  assert(body.includes('Jujutsu Career'), 'SPA fallback did not return index.html')
  assert(startupMs < 5000, `container startup exceeded 5 seconds: ${startupMs} ms`)

  const user = run(['inspect', '--format', '{{.Config.User}}', image])
  assert(user && user !== '0' && user !== 'root', 'image runs as administrator')
  const size = Number(run(['image', 'inspect', '--format', '{{.Size}}', image]))
  assert(size < 60 * 1024 * 1024, `image is larger than 60 MB: ${size} bytes`)
  console.log(JSON.stringify({ startupMs, imageSizeBytes: size, user }, null, 2))
} finally {
  spawnSync('docker', ['stop', containerName], { stdio: 'ignore' })
  child.kill()
}

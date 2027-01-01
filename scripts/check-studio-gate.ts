// CI guardrail (WAS-17): start the production build and check that the
// /sanity-studio password gate opens for the right password and for nothing
// else. Unit tests can't stand in for this: Vitest runs proxy.ts in Node
// whatever runtime Next picks for it, so they kept passing while every real
// login returned a 500. Run `pnpm build` first.
import { spawn } from 'node:child_process'
import { createServer } from 'node:net'
import { join } from 'node:path'

// Made up for this check. Never use the real credentials here.
const USERNAME = 'ci-editor'
const PASSWORD = 'ci-only:not-a-real-password'

const basic = (credentials: string) => `Basic ${Buffer.from(credentials).toString('base64')}`

const RIGHT = basic(`${USERNAME}:${PASSWORD}`)

const CONFIGURED = { SANITY_STUDIO_USERNAME: USERNAME, SANITY_STUDIO_PASSWORD: PASSWORD }
const UNCONFIGURED = { SANITY_STUDIO_USERNAME: USERNAME, SANITY_STUDIO_PASSWORD: '' }

type Check = { name: string; path: string; authorization?: string; expected: number }

const CONFIGURED_CHECKS: Check[] = [
  { name: 'right password', path: '/sanity-studio', authorization: RIGHT, expected: 200 },
  { name: 'right password, nested path', path: '/sanity-studio/structure/post', authorization: RIGHT, expected: 200 },
  { name: 'no credentials', path: '/sanity-studio', expected: 401 },
  { name: 'no credentials, nested path', path: '/sanity-studio/structure/post', expected: 401 },
  { name: 'wrong password', path: '/sanity-studio', authorization: basic(`${USERNAME}:wrong`), expected: 401 },
  { name: 'wrong username', path: '/sanity-studio', authorization: basic(`someone:${PASSWORD}`), expected: 401 },
  { name: 'malformed header', path: '/sanity-studio', authorization: 'Basic %%%%', expected: 401 },
  { name: 'rest of the site stays public', path: '/privacy', expected: 200 },
]

const UNCONFIGURED_CHECKS: Check[] = [
  { name: 'password not set, right credentials', path: '/sanity-studio', authorization: RIGHT, expected: 500 },
  { name: 'password not set, empty password', path: '/sanity-studio', authorization: basic(`${USERNAME}:`), expected: 500 },
]

function freePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const probe = createServer()
    probe.once('error', reject)
    probe.listen(0, '127.0.0.1', () => {
      const address = probe.address()
      const port = typeof address === 'object' && address ? address.port : 0
      probe.close(() => resolve(port))
    })
  })
}

async function runChecks(env: Record<string, string>, checks: Check[]): Promise<number> {
  const port = await freePort()
  const nextBin = join(process.cwd(), 'node_modules', 'next', 'dist', 'bin', 'next')
  const server = spawn(process.execPath, [nextBin, 'start', '-H', '127.0.0.1', '-p', String(port)], {
    env: { ...process.env, ...env },
    stdio: ['ignore', 'pipe', 'pipe'],
  })
  let output = ''
  server.stdout.on('data', (chunk) => (output += chunk))
  server.stderr.on('data', (chunk) => (output += chunk))
  const exited = new Promise<void>((resolve) => server.once('exit', () => resolve()))

  let failures = 0
  try {
    const origin = `http://127.0.0.1:${port}`
    const deadline = Date.now() + 30_000
    for (;;) {
      if (server.exitCode !== null) throw new Error('next start exited early. Run pnpm build first.')
      const up = await fetch(`${origin}/robots.txt`).then((res) => res.ok, () => false)
      if (up) break
      if (Date.now() > deadline) throw new Error('next start did not answer within 30 seconds.')
      await new Promise((resolve) => setTimeout(resolve, 250))
    }

    for (const { name, path, authorization, expected } of checks) {
      const res = await fetch(`${origin}${path}`, {
        headers: authorization ? { authorization } : {},
        redirect: 'manual',
      })
      await res.arrayBuffer()
      const ok = res.status === expected
      if (!ok) failures++
      console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}: expected ${expected}, got ${res.status}`)
    }
  } catch (err) {
    failures++
    console.error(err instanceof Error ? err.message : err)
  } finally {
    server.kill()
    await exited
  }
  if (failures > 0) console.error(`\nServer output:\n${output}`)
  return failures
}

async function main() {
  const failures =
    (await runChecks(CONFIGURED, CONFIGURED_CHECKS)) +
    (await runChecks(UNCONFIGURED, UNCONFIGURED_CHECKS))
  if (failures > 0) {
    console.error('The Sanity Studio gate is not behaving as expected. See WAS-17 in proxy.ts.')
    process.exit(1)
  }
}

main()

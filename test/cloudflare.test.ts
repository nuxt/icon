import { readdirSync } from 'node:fs'
import { connect } from 'node:net'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { Miniflare, Response, convertV4MiniflareOptions } from 'miniflare'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { setup, useTestContext } from '@nuxt/test-utils/e2e'

const compatibilityDate = '2026-04-09'
const collection = { prefix: 'ph', width: 256, height: 256, icons: { 'acorn-bold': { body: '<path d="M0 0h256v256H0z"/>' } } }

describe('icon loading on Cloudflare Workers', async () => {
  await setup({
    rootDir: fileURLToPath(new URL('./fixtures/cloudflare', import.meta.url)),
    build: true,
    server: false,
    browser: false,
    // The test utils default selects the legacy preset
    nuxtConfig: { compatibilityDate },
  })

  let mf: Miniflare
  let url: URL
  // The remote collection is requested, and answers only once released
  const requested = Promise.withResolvers<unknown>()
  const released = Promise.withResolvers<unknown>()

  beforeAll(async () => {
    const root = join(useTestContext().nuxt!.options.nitro.output!.dir!, 'server')
    const files = readdirSync(root, { recursive: true, encoding: 'utf8' }).filter(file => file.endsWith('.mjs'))
    // The first module is the entry
    files.sort((a, b) => Number(b === 'index.mjs') - Number(a === 'index.mjs'))
    mf = new Miniflare(convertV4MiniflareOptions({
      name: 'nuxt-icon',
      modulesRoot: root,
      modules: files.map(file => ({ type: 'ESModule' as const, path: join(root, file) })),
      compatibilityDate,
      compatibilityFlags: ['nodejs_compat'],
      outboundService: async () => {
        requested.resolve(true)
        await released.promise
        return Response.json(collection)
      },
    }))
    url = await mf.ready
  })

  afterAll(() => mf?.dispose())

  it('loads an icon after the request that first asked for it was aborted', async () => {
    // Only the icon should still have to load
    await fetch(new URL('/', url)).then(r => r.text())

    const socket = connect(Number(url.port), url.hostname)
    socket.on('error', () => {})
    socket.write(`GET /icon HTTP/1.1\r\nHost: ${url.host}\r\n\r\n`)
    await requested.promise
    // workerd only cancels the request on a connection reset
    socket.resetAndDestroy()
    await new Promise(resolve => setTimeout(resolve, 200))
    released.resolve(true)

    const html = await fetch(new URL('/icon', url)).then(r => r.text())
    expect(html).toContain('data:image/svg+xml')
  })
})

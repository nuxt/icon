import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, expect, it } from 'vitest'
import type { CustomCollection } from '../src/core/types'
import { NuxtIconModuleContext } from '../src/context'

const SVG = '<svg viewBox="0 0 24 24" width="24" height="24"><path d="M0 0h24v24H0z"/></svg>'

function writeIcon(dir: string, name: string) {
  mkdirSync(dir, { recursive: true })
  writeFileSync(join(dir, `${name}.svg`), SVG)
}

interface Layer {
  cwd: string
  customCollections?: CustomCollection[]
  serverBundleCollections?: CustomCollection[]
}

// Nuxt clones layer configs when merging them into `nuxt.options`, so the
// merged `customCollections` are structurally equal to, but never the same
// objects as, the ones on the layer configs. The fixture copies them the same
// way so the module cannot cheat by comparing references.
function createContext(rootDir: string, layers: Layer[], collections: CustomCollection[]) {
  const nuxt = {
    options: {
      rootDir,
      dev: false,
      nitro: {},
      _layers: layers.map(layer => ({
        cwd: layer.cwd,
        config: {
          icon: structuredClone({
            customCollections: layer.customCollections,
            serverBundle: { collections: layer.serverBundleCollections },
          }),
        },
      })),
    },
  }
  return new NuxtIconModuleContext(nuxt as never, {
    provider: 'server',
    serverBundle: { collections: [] },
    customCollections: structuredClone(collections),
  } as never)
}

let root: string
const appDir = () => join(root, 'app')
const layerDir = () => join(root, 'layer')
const outsideDir = () => join(root, 'outside')

beforeAll(() => {
  root = mkdtempSync(join(tmpdir(), 'nuxt-icon-custom-collections-'))
  // Same relative path in both, with a different icon in each, so a `dir`
  // resolved against the wrong base still finds a directory and the test fails
  // on the icon names rather than on an empty result.
  writeIcon(join(appDir(), 'app/assets/icons'), 'app-only')
  writeIcon(join(layerDir(), 'app/assets/icons'), 'logo')
  writeIcon(outsideDir(), 'outside')
})

afterAll(() => {
  rmSync(root, { recursive: true, force: true })
})

it('resolves a layer collection `dir` against the layer, not the app rootDir', async () => {
  const collection: CustomCollection = { prefix: 'layer-icons', dir: './app/assets/icons' }
  const context = createContext(
    appDir(),
    [{ cwd: appDir() }, { cwd: layerDir(), customCollections: [collection] }],
    [collection],
  )

  const [loaded] = await context.loadCustomCollection()

  expect(Object.keys(loaded!.icons)).toEqual(['logo'])
})

it('includes a layer collection in the server bundle', async () => {
  const collection: CustomCollection = { prefix: 'layer-icons', dir: './app/assets/icons' }
  const context = createContext(
    appDir(),
    [{ cwd: appDir() }, { cwd: layerDir(), customCollections: [collection] }],
    [collection],
  )

  const bundle = await context.resolveServerBundle()
  const resolved = bundle.collections.find(c => typeof c !== 'string' && c.prefix === 'layer-icons')

  expect(resolved).toBeTruthy()
  expect(Object.keys((resolved as { icons: object }).icons)).toEqual(['logo'])
})

it('keeps resolving an app collection `dir` from rootDir', async () => {
  const collection: CustomCollection = { prefix: 'app-icons', dir: './app/assets/icons' }
  const context = createContext(
    appDir(),
    [{ cwd: appDir(), customCollections: [collection] }, { cwd: layerDir() }],
    [collection],
  )

  const [loaded] = await context.loadCustomCollection()

  expect(Object.keys(loaded!.icons)).toEqual(['app-only'])
})

it('gives each layer its own directory when two layers declare the same collection', async () => {
  const collection: CustomCollection = { prefix: 'icons', dir: './app/assets/icons' }
  const context = createContext(
    appDir(),
    [
      { cwd: appDir(), customCollections: [collection] },
      { cwd: layerDir(), customCollections: [collection] },
    ],
    [collection, collection],
  )

  const loaded = await context.loadCustomCollection()

  expect(loaded.map(c => Object.keys(c.icons))).toEqual([['app-only'], ['logo']])
})

it('does not match a layer collection against a server bundle declaration from another layer', async () => {
  const collection: CustomCollection = { prefix: 'icons', dir: './app/assets/icons' }
  const context = createContext(
    appDir(),
    [
      { cwd: appDir(), serverBundleCollections: [collection] },
      { cwd: layerDir(), customCollections: [collection] },
    ],
    [collection],
  )

  const [loaded] = await context.loadCustomCollection()

  expect(Object.keys(loaded!.icons)).toEqual(['logo'])
})

it('leaves an absolute `dir` alone', async () => {
  const collection: CustomCollection = { prefix: 'absolute-icons', dir: outsideDir() }
  const context = createContext(
    appDir(),
    [{ cwd: appDir() }, { cwd: layerDir(), customCollections: [collection] }],
    [collection],
  )

  const [loaded] = await context.loadCustomCollection()

  expect(Object.keys(loaded!.icons)).toEqual(['outside'])
})

it('falls back to rootDir for a collection that no layer declared', async () => {
  // e.g. another module pushing onto `icon.customCollections` after the merge
  const context = createContext(
    appDir(),
    [{ cwd: appDir() }, { cwd: layerDir() }],
    [{ prefix: 'programmatic', dir: './app/assets/icons' }],
  )

  const [loaded] = await context.loadCustomCollection()

  expect(Object.keys(loaded!.icons)).toEqual(['app-only'])
})

it('optimizes local SVGs only for collections that enable SVGO', async () => {
  const dir = 'artwork'
  mkdirSync(join(root, dir))
  writeFileSync(join(root, dir, 'logo.svg'), '<svg viewBox="0 0 32 16"><metadata>editor data</metadata><path fill="#ff0000" stroke="#0000ff" d="M0 0h32v16H0z"/></svg>')

  const context = createContext(root, [], [
    { prefix: 'original', dir },
    { prefix: 'optimized', dir, svgo: true },
    {
      prefix: 'monochrome',
      dir,
      svgo: {
        plugins: [{ name: 'convertColors', params: { currentColor: true } }],
      },
    },
  ])

  const [original, optimized, monochrome] = await context.loadCustomCollection()

  expect(original!.icons.logo!.body).toContain('<metadata>')
  expect(optimized!.icons.logo!.body).not.toContain('<metadata>')
  expect(optimized!.icons.logo).toMatchObject({ width: 32, height: 16 })
  expect(monochrome!.icons.logo!.body).toContain('fill="currentColor"')
  expect(monochrome!.icons.logo!.body).toContain('stroke="currentColor"')
  expect(monochrome).not.toHaveProperty('svgo')
})

it('keeps valid siblings when SVGO reduces an icon to an empty SVG', async () => {
  const dir = join(root, 'mixed')
  writeIcon(dir, 'logo')
  writeFileSync(join(dir, 'empty.svg'), '<svg viewBox="0 0 24 24"><g/></svg>')
  const context = createContext(root, [], [{ prefix: 'mixed', dir, svgo: true }])

  const [loaded] = await context.loadCustomCollection()

  expect(Object.keys(loaded!.icons)).toEqual(['logo'])
})

it('keeps valid siblings when SVGO cannot parse an icon', async () => {
  const dir = join(root, 'malformed')
  writeIcon(dir, 'logo')
  writeFileSync(join(dir, 'broken.svg'), '<svg viewBox="0 0 24 24"><path></svg>')
  const context = createContext(root, [], [{ prefix: 'malformed', dir, svgo: true }])

  const [loaded] = await context.loadCustomCollection()

  expect(Object.keys(loaded!.icons)).toEqual(['logo'])
})

it('still rejects an invalid SVGO configuration', async () => {
  const dir = join(root, 'misconfigured')
  writeIcon(dir, 'logo')
  const context = createContext(root, [], [
    { prefix: 'misconfigured', dir, svgo: { plugins: ['notAPlugin' as never] } },
  ])

  await expect(context.loadCustomCollection()).rejects.toThrow('notAPlugin')
})

it('rejects SVGO data URI output because icons require SVG markup', async () => {
  const context = createContext(root, [], [
    // @ts-expect-error JavaScript callers can still request data URI output
    { prefix: 'encoded', dir: outsideDir(), svgo: { datauri: 'base64' } },
  ])

  await expect(context.loadCustomCollection()).rejects.toThrow('datauri')
})

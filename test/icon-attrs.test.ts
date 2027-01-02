import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { $fetch, createPage, setup, url } from '@nuxt/test-utils/e2e'

describe('icon attributes', async () => {
  await setup({
    rootDir: fileURLToPath(new URL('./fixtures/icon-attrs', import.meta.url)),
    build: true,
    server: true,
    browser: true,
  })

  async function openPage() {
    const page = await createPage()
    await page.goto(url('/'), { waitUntil: 'networkidle' })
    await page.waitForFunction(() => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const nuxtApp = (document.querySelector('#__nuxt') as any)?.__vue_app__?.config.globalProperties.$nuxt
      return nuxtApp && !nuxtApp.isHydrating
    })
    return page
  }

  it('renders the icon from `name` during SSR', async () => {
    const svg = (await $fetch<string>('/')).match(/<svg[^>]+id="svg"[\s\S]*?<\/svg>/)?.[0]
    expect(svg).toContain('<path')
    expect(svg).not.toContain('<text>')
  })

  it('renders the icon from `name` after hydration', async () => {
    const page = await openPage()
    const svg = await page.innerHTML('#svg')
    expect(svg).toContain('<path')
    expect(svg).not.toContain('<text>')
    await page.close()
  })

  it('passes other attributes to the svg', async () => {
    const svg = (await $fetch<string>('/')).match(/<svg[^>]+id="svg"[^>]*>/)?.[0]
    expect(svg).toContain('class="iconify iconify--ph custom"')
    expect(svg).toMatch(/style="[^"]*color:\s*red/)
    expect(svg).toContain('width="2em"')
    expect(svg).toContain('aria-label="Acorn"')
    expect(svg).toContain('data-test="svg"')
  })

  it('does not read icons from other payload entries', async () => {
    const page = await openPage()
    const styles = await page.$$eval('style', els => els.map(el => el.textContent).join('\n'))
    expect(styles).toContain('i-ph\\:acorn-bold')
    expect(styles).not.toContain('i-note-1')
    await page.click('button')
    await page.waitForSelector('#note', { state: 'attached' })
    expect(await page.innerHTML('#note')).not.toContain('<text>')
    await page.close()
  })
})

import { getIcon as _getIcon, addIcon as _addIcon, loadIcon as _loadIcon, addAPIProvider, _api, setCustomIconsLoader } from '@iconify/vue'
import type { IconifyIcon } from '@iconify/types'
import { init as initClientBundle } from '#build/nuxt-icon-client-bundle'
import { getIconData, stringToIcon } from '@iconify/utils'
import { applyIconifyConfig, getIconifyConfig } from '../iconify-config'

export { initClientBundle }
export { useResolvedName, resolveCustomizeFn } from './name'
export type { IconifyIconCustomizeCallback } from './name'

export function setupIconify() {
  applyIconifyConfig({ addAPIProvider, _api, setCustomIconsLoader })
}

export async function loadIcon(name: string, timeout: number): Promise<Required<IconifyIcon> | null | undefined> {
  if (!name)
    return null
  initClientBundle(_addIcon)
  setupIconify()
  const _icon = _getIcon(name)
  if (_icon)
    return _icon

  let timeoutWarn: ReturnType<typeof setTimeout>
  const load = (import.meta.server ? loadServerIcon(name) : _loadIcon(name))
    .then((icon) => {
      // Only completed loads are shared. `@iconify/vue` keeps unfinished loads in a
      // shared pending list, and a serverless runtime that cancels an aborted request
      // never clears that entry, so the icon stays stuck for every later request.
      if (import.meta.server) {
        if (icon)
          _addIcon(name, icon)
        else
          console.warn(`[Icon] failed to load icon \`${name}\``)
      }
      return icon
    })
    .catch(() => {
      console.warn(`[Icon] failed to load icon \`${name}\``)
      return null
    })

  if (timeout > 0)
    await Promise.race([
      load,
      new Promise<void>((resolve) => {
        timeoutWarn = setTimeout(() => {
          console.warn(`[Icon] loading icon \`${name}\` timed out after ${timeout}ms`)
          resolve()
        }, timeout)
      })])
      .finally(() => clearTimeout(timeoutWarn))
  else
    await load

  return _getIcon(name)
}

// Match Iconify's loader: start the next resource after two seconds so a stalled
// endpoint cannot block the configured fallback for the whole request timeout.
const SERVER_RESOURCE_TIMEOUT = 2000

async function withServerResourceTimeout<T>(task: Promise<T>): Promise<T | null> {
  let timer: ReturnType<typeof setTimeout> | undefined
  try {
    return await Promise.race([
      task,
      new Promise<null>((resolve) => {
        timer = setTimeout(() => resolve(null), SERVER_RESOURCE_TIMEOUT)
      }),
    ])
  }
  finally {
    if (timer)
      clearTimeout(timer)
  }
}

/**
 * Load one icon on the server without sharing an unfinished load between requests.
 * The request is made per call; only a completed icon is added to Iconify's storage
 * (and a missing icon is marked missing), so a cancelled or failed load leaves
 * nothing behind and the next request tries again.
 */
async function loadServerIcon(name: string): Promise<IconifyIcon | null | undefined> {
  const icon = stringToIcon(name, true)
  const config = getIconifyConfig()
  // Names with an explicit provider keep the Iconify loader.
  if (!icon || !config || icon.provider)
    return _loadIcon(name)

  // A stored `null` marks the icon as missing. Do not request it again.
  if (_getIcon(name) === null)
    return null

  if (config.customCollections.includes(icon.prefix)) {
    const data = await config.customIconsLoader([icon.name], icon.prefix, icon.provider)
    return (data && getIconData(data, icon.name)) || null
  }

  for (const [index, resource] of config.resources.entries()) {
    const last = index === config.resources.length - 1
    let data
    try {
      const request = (async () => {
        const response = await config.fetch(`${resource.replace(/\/+$/, '')}/${icon.prefix}.json?icons=${encodeURIComponent(icon.name)}`)
        return response.ok ? await response.json() : null
      })()
      // The last resource has no fallback to start, so let the outer timeout
      // handle a slow response there. Earlier resources yield after the deadline.
      data = last ? await request : await withServerResourceTimeout(request)
      if (!data)
        continue
    }
    catch {
      // Try the next resource when this one rejects or returns invalid JSON.
      continue
    }
    const iconData = getIconData(data, icon.name)
    if (iconData)
      return iconData
    if (Array.isArray(data?.not_found) && data.not_found.includes(icon.name)) {
      _addIcon(name, null)
      return null
    }
  }
  return null
}

import { toStandardJsonSchema } from '@valibot/to-json-schema'
import * as v from 'valibot'

const iconProvider = v.picklist(['server', 'iconify', 'none'])

const options = v.object({
  size: v.pipe(
    v.optional(v.string()),
    v.title('Icon Size'),
    v.description('Set the default icon size.'),
    v.metadata({ 'x-studio-icon': 'material-symbols:format-size-rounded' }),
  ),
  class: v.pipe(
    v.optional(v.string(), ''),
    v.title('CSS Class'),
    v.description('Set the default CSS class.'),
    v.metadata({ 'x-studio-icon': 'material-symbols:css' }),
  ),
  attrs: v.pipe(
    v.optional(v.record(v.string(), v.union([v.string(), v.number(), v.boolean()])), { 'aria-hidden': true }),
    v.title('Default Attributes'),
    v.description('Attributes applied to every icon component.'),
    v.metadata({ 'x-studio-icon': 'material-symbols:settings' }),
  ),
  mode: v.pipe(
    v.optional(v.picklist(['css', 'svg']), 'css'),
    v.title('Default Rendering Mode'),
    v.description('Set the default rendering mode for the icon component'),
    v.metadata({ 'x-studio-icon': 'material-symbols:move-down-rounded' }),
  ),
  aliases: v.pipe(
    v.optional(v.record(v.string(), v.string()), {}),
    v.title('Icon aliases'),
    v.description('Define Icon aliases to update them easily without code changes.'),
    v.metadata({ 'x-studio-icon': 'material-symbols:star-rounded' }),
  ),
  cssSelectorPrefix: v.pipe(
    v.optional(v.string(), 'i-'),
    v.title('CSS Selector Prefix'),
    v.description('Set the default CSS selector prefix.'),
    v.metadata({ 'x-studio-icon': 'material-symbols:format-textdirection-l-to-r' }),
  ),
  cssLayer: v.pipe(
    v.optional(v.string()),
    v.title('CSS Layer Name'),
    v.description('Set the default CSS `@layer` name.'),
    v.metadata({ 'x-studio-icon': 'material-symbols:layers' }),
  ),
  cssWherePseudo: v.pipe(
    v.optional(v.boolean(), true),
    v.title('Use CSS `:where()` Pseudo Selector'),
    v.description('Use CSS `:where()` pseudo selector to reduce specificity.'),
    v.metadata({ 'x-studio-icon': 'material-symbols:low-priority' }),
  ),
  collections: v.pipe(
    v.optional(v.nullable(v.array(v.string())), null),
    v.title('Icon Collections'),
    v.description([
      'List of known icon collections name. Used to resolve collection name ambiguity.',
      'e.g. `simple-icons-github` -> `simple-icons:github` instead of `simple:icons-github`',
      '',
      'When not provided, will use the full Iconify collection list.',
    ].join('\n')),
    v.metadata({ 'x-studio-icon': 'material-symbols:format-list-bulleted' }),
  ),
  customCollections: v.pipe(
    v.optional(v.nullable(v.array(v.string()))),
    v.title('Custom Icon Collections'),
    v.metadata({ 'x-studio-icon': 'material-symbols:format-list-bulleted' }),
  ),
  provider: v.pipe(
    v.optional(v.union([iconProvider, v.object({ server: iconProvider, client: iconProvider })])),
    v.title('Icon Provider'),
    v.description([
      'Provider to use for fetching icons',
      '',
      '- `server` - Fetch icons with a server handler',
      '- `iconify` - Fetch icons with Iconify API, purely client-side',
      '- `none` - Do not fetch icons (use client bundle only)',
      '',
      '`server` by default; `iconify` when `ssr: false`',
      '',
      'Use `{ server, client }` to set a different provider for SSR and for the browser,',
      'e.g. `{ server: \'server\', client: \'iconify\' }`. A string is the same as setting both sides.',
      'Both `server` and `client` are required in the object form.',
    ].join('\n')),
    v.metadata({ 'x-studio-icon': 'material-symbols:cloud' }),
  ),
  iconifyApiEndpoint: v.pipe(
    v.optional(v.string(), 'https://api.iconify.design'),
    v.title('Iconify API Endpoint URL'),
    v.description('Define a custom Iconify API endpoint URL. Useful if you want to use a self-hosted Iconify API. Learn more: https://iconify.design/docs/api.'),
    v.metadata({ 'x-studio-icon': 'material-symbols:api' }),
  ),
  fallbackToApi: v.pipe(
    v.optional(v.union([v.boolean(), v.picklist(['server-only', 'client-only'])]), true),
    v.title('Fallback to Iconify API'),
    v.description('Fallback to Iconify API if server provider fails to found the collection.'),
    v.metadata({ 'x-studio-icon': 'material-symbols:public' }),
  ),
  localApiEndpoint: v.pipe(
    v.optional(v.string(), '/api/_nuxt_icon'),
    v.title('Local API Endpoint Path'),
    v.description('Define a custom path for the local API endpoint.'),
    v.metadata({ 'x-studio-icon': 'material-symbols:api' }),
  ),
  fetchTimeout: v.pipe(
    v.optional(v.number(), 1500),
    v.title('Fetch Timeout'),
    v.description('Set the timeout for fetching icons.'),
    v.metadata({ 'x-studio-icon': 'material-symbols:timer' }),
  ),
})

/**
 * Schema of `appConfig.icon`, registered with `updateAppConfig()`.
 *
 * `customize` is left out: a function has no JSON Schema representation. Its type is
 * declared in `NuxtIconRuntimeOptions`, along with the rest of the options.
 */
export const schema = toStandardJsonSchema(v.pipe(
  options,
  v.title('Nuxt Icon'),
  v.description('Configure Nuxt Icon module preferences.'),
  v.metadata({ 'x-studio-icon': 'material-symbols:star' }),
))

export const schemaKeys: ReadonlySet<string> = new Set(Object.keys(options.entries))

/** Defaults of the options that can also be set in the module options. */
export const schemaDefaults = v.getDefaults(v.omit(options, ['customCollections']))

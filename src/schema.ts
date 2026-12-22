import { z } from 'zod'

const iconProvider = z.enum(['server', 'iconify', 'none'])

/**
 * Schema of `appConfig.icon`, registered with `updateAppConfig()`.
 *
 * `customize` is left out: a function has no JSON Schema representation. Its type is
 * declared in `NuxtIconRuntimeOptions`, along with the rest of the options.
 */
export const schema = z.object({
  size: z.string().optional().meta({
    'title': 'Icon Size',
    'description': 'Set the default icon size.',
    'x-studio-icon': 'material-symbols:format-size-rounded',
  }),
  class: z.string().default('').meta({
    'title': 'CSS Class',
    'description': 'Set the default CSS class.',
    'x-studio-icon': 'material-symbols:css',
  }),
  attrs: z.record(z.string(), z.union([z.string(), z.number(), z.boolean()])).default({ 'aria-hidden': true }).meta({
    'title': 'Default Attributes',
    'description': 'Attributes applied to every icon component.',
    'x-studio-icon': 'material-symbols:settings',
  }),
  mode: z.enum(['css', 'svg']).default('css').meta({
    'title': 'Default Rendering Mode',
    'description': 'Set the default rendering mode for the icon component',
    'x-studio-icon': 'material-symbols:move-down-rounded',
  }),
  aliases: z.record(z.string(), z.string()).default({}).meta({
    'title': 'Icon aliases',
    'description': 'Define Icon aliases to update them easily without code changes.',
    'x-studio-icon': 'material-symbols:star-rounded',
  }),
  cssSelectorPrefix: z.string().default('i-').meta({
    'title': 'CSS Selector Prefix',
    'description': 'Set the default CSS selector prefix.',
    'x-studio-icon': 'material-symbols:format-textdirection-l-to-r',
  }),
  cssLayer: z.string().optional().meta({
    'title': 'CSS Layer Name',
    'description': 'Set the default CSS `@layer` name.',
    'x-studio-icon': 'material-symbols:layers',
  }),
  cssWherePseudo: z.boolean().default(true).meta({
    'title': 'Use CSS `:where()` Pseudo Selector',
    'description': 'Use CSS `:where()` pseudo selector to reduce specificity.',
    'x-studio-icon': 'material-symbols:low-priority',
  }),
  collections: z.array(z.string()).nullable().default(null).meta({
    'title': 'Icon Collections',
    'description': [
      'List of known icon collections name. Used to resolve collection name ambiguity.',
      'e.g. `simple-icons-github` -> `simple-icons:github` instead of `simple:icons-github`',
      '',
      'When not provided, will use the full Iconify collection list.',
    ].join('\n'),
    'x-studio-icon': 'material-symbols:format-list-bulleted',
  }),
  customCollections: z.array(z.string()).nullable().optional().meta({
    'title': 'Custom Icon Collections',
    'x-studio-icon': 'material-symbols:format-list-bulleted',
  }),
  provider: z.union([iconProvider, z.object({ server: iconProvider, client: iconProvider })]).optional().meta({
    'title': 'Icon Provider',
    'description': [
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
    ].join('\n'),
    'x-studio-icon': 'material-symbols:cloud',
  }),
  iconifyApiEndpoint: z.string().default('https://api.iconify.design').meta({
    'title': 'Iconify API Endpoint URL',
    'description': 'Define a custom Iconify API endpoint URL. Useful if you want to use a self-hosted Iconify API. Learn more: https://iconify.design/docs/api.',
    'x-studio-icon': 'material-symbols:api',
  }),
  fallbackToApi: z.union([z.boolean(), z.enum(['server-only', 'client-only'])]).default(true).meta({
    'title': 'Fallback to Iconify API',
    'description': 'Fallback to Iconify API if server provider fails to found the collection.',
    'x-studio-icon': 'material-symbols:public',
  }),
  localApiEndpoint: z.string().default('/api/_nuxt_icon').meta({
    'title': 'Local API Endpoint Path',
    'description': 'Define a custom path for the local API endpoint.',
    'x-studio-icon': 'material-symbols:api',
  }),
  fetchTimeout: z.number().default(1500).meta({
    'title': 'Fetch Timeout',
    'description': 'Set the timeout for fetching icons.',
    'x-studio-icon': 'material-symbols:timer',
  }),
}).meta({
  'title': 'Nuxt Icon',
  'description': 'Configure Nuxt Icon module preferences.',
  'x-studio-icon': 'material-symbols:star',
})

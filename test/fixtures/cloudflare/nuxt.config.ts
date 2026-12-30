import Module from '../../../src/module'

export default defineNuxtConfig({
  modules: [Module],
  nitro: {
    preset: 'cloudflare-module',
  },
})

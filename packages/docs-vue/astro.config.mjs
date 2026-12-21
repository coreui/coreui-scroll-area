import { fileURLToPath } from 'node:url'
import mdx from '@astrojs/mdx'
import vue from '@astrojs/vue'
import { coreuiDocs } from '@coreui/astro-docs/integration'
import { defineConfig } from 'astro/config'

const api = fileURLToPath(new URL('src/api', import.meta.url))

export default defineConfig({
  integrations: [vue(), ...coreuiDocs(), mdx()],
  vite: {
    resolve: {
      alias: {
        '@api': api,
      },
    },
  },
})

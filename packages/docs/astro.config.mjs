import { fileURLToPath } from 'node:url'
import mdx from '@astrojs/mdx'
import { coreuiDocs } from '@coreui/astro-docs/integration'
import { defineConfig } from 'astro/config'

const api = fileURLToPath(new URL('src/api', import.meta.url))

export default defineConfig({
  integrations: [...coreuiDocs(), mdx()],
  vite: {
    resolve: {
      alias: {
        '@api': api,
      },
    },
  },
})

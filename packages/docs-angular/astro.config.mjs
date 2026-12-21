import { fileURLToPath } from 'node:url'
import angular from '@analogjs/astro-angular'
import mdx from '@astrojs/mdx'
import { coreuiDocs } from '@coreui/astro-docs/integration'
import { defineConfig } from 'astro/config'

const api = fileURLToPath(new URL('src/api', import.meta.url))

export default defineConfig({
  integrations: [
    angular({
      transformFilter: (_code, id) => id.includes('/examples/'),
    }),
    ...coreuiDocs(),
    mdx(),
  ],
  vite: {
    oxc: {},
    resolve: {
      alias: {
        '@api': api,
        '@coreui/angular-scroll-area': fileURLToPath(
          new URL('.angular/adapter/index.js', import.meta.url),
        ),
      },
    },
  },
})

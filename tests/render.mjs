import '@angular/compiler'
import { provideServerRendering, renderApplication } from '@angular/platform-server'
import { renderToString as react } from 'react-dom/server'
import { renderToString as vue } from 'vue/server-renderer'
import { view as angularApp } from './apps/angular.mjs'
import { view as reactApp } from './apps/react.mjs'
import { view as vueApp } from './apps/vue.mjs'

const html = (content) =>
  `<!doctype html><html><head></head><body><h1 id="heading">History</h1><app-root>${content}</app-root></body></html>`

export const render = {
  angular: () =>
    renderApplication((context) => angularApp(context, [provideServerRendering()]), {
      document: html(''),
      url: 'https://scroll-area.test/',
      allowedHosts: ['scroll-area.test'],
    }),
  react: () => html(react(reactApp())),
  vue: async () => html(await vue(vueApp())),
}

import '@angular/compiler'
import { Component, signal, ViewChild } from '@angular/core'
import { bootstrapApplication, provideClientHydration } from '@angular/platform-browser'
import { ScrollAreaComponent } from '@coreui/angular-scroll-area'

class App {
  options = signal({
    ariaLabel: 'Activity',
    autoHide: true,
    autoHideDelay: 600,
    orientation: 'both',
    overflowEdgeThreshold: 0,
    scrollbarGutter: 'overlay',
  })
  recordEdge(name, edge) {
    window.edges.push(name + ':' + edge)
  }
  record(event) {
    window.events.push(event)
  }
}

ViewChild(ScrollAreaComponent)(App.prototype, 'area')
Component({
  selector: 'app-root',
  imports: [ScrollAreaComponent],
  template: `<c-scroll-area class="panel" style="height:120px"
    [ariaLabel]="options().ariaLabel" [ariaLabelledby]="options().ariaLabelledby"
    [orientation]="options().orientation" [autoHide]="options().autoHide"
    [overflowEdgeThreshold]="options().overflowEdgeThreshold" [scrollbarGutter]="options().scrollbarGutter"
    [visibility]="options().visibility" [autoHideDelay]="options().autoHideDelay"
    (edgeReached)="recordEdge('reached',$event)" (edgeLeft)="recordEdge('left',$event)"
    (viewportScroll)="record($event)"><p>First</p></c-scroll-area>`,
})(App)

export function view(context, providers = []) {
  return bootstrapApplication(App, { providers: [provideClientHydration(), ...providers] }, context)
}

export async function hydrate() {
  const app = await view()
  await app.whenStable()
  const component = app.components[0]
  return {
    handle: () => component.instance.area,
    change: async (options) => {
      component.instance.options.update((previous) => ({ ...previous, ...options }))
      await app.whenStable()
    },
    unmount: () => app.destroy(),
  }
}

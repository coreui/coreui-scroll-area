import '@angular/compiler'
import { ChangeDetectionStrategy, Component, signal, ViewChild } from '@angular/core'
import { bootstrapApplication, provideClientHydration } from '@angular/platform-browser'
import { ScrollAreaComponent } from '@coreui/angular-scroll-area'

class App {
  options = signal({
    ariaLabel: 'Activity',
    autoHideDelay: 600,
    maxThumbSize: 0,
    minThumbSize: 24,
    thumbDrag: true,
    trackClick: true,
    orientation: 'both',
    overflowEdgeThreshold: 0,
    scrollbarGutter: 'overlay',
    visibility: 'hover',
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
    [orientation]="options().orientation"
    [overflowEdgeThreshold]="options().overflowEdgeThreshold" [scrollbarGutter]="options().scrollbarGutter"
    [minThumbSize]="options().minThumbSize" [maxThumbSize]="options().maxThumbSize"
    [thumbDrag]="options().thumbDrag" [trackClick]="options().trackClick"
    [visibility]="options().visibility" [autoHideDelay]="options().autoHideDelay"
    (edgeReached)="recordEdge('reached',$event)" (edgeLeft)="recordEdge('left',$event)"
    (viewportScroll)="record($event)"><p>First</p></c-scroll-area>`,
})(App)

export function view(context, providers = []) {
  return bootstrapApplication(App, { providers: [provideClientHydration(), ...providers] }, context)
}

export async function mountDefaults() {
  class Parent {
    checks = 0
    ngDoCheck() {
      this.checks++
    }
  }
  Component({
    selector: 'app-root',
    imports: [ScrollAreaComponent],
    changeDetection: ChangeDetectionStrategy.Default,
    template: '<c-scroll-area style="height:120px"><p>First</p></c-scroll-area>',
  })(Parent)
  const app = await bootstrapApplication(Parent)
  try {
    await app.whenStable()
    const parent = app.components[0].instance
    const before = parent.checks
    document.querySelector('.scroll-area-viewport').dispatchEvent(new Event('scroll'))
    await app.whenStable()
    return {
      checks: parent.checks - before,
      visibility: document.querySelector('.scroll-area').dataset.scrollbarVisibility,
    }
  } finally {
    app.destroy()
  }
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

import {expect, it} from 'vitest'
import {Timeline411HtmlView} from '../view/htmlView'
import {createTimeline} from '../core/timeline'

it('resolves host labels without changing object identity or interpreting HTML', () => {
  const timeline = createTimeline({id: 'labels'})
  timeline.composition('level').object('stable-id', {position: {x: 0}})
  const host = document.createElement('div')
  document.body.append(host)
  let label = 'Cube'
  const view = new Timeline411HtmlView(timeline, 'level', {getObjectLabel: () => label})
  const before = timeline.stringify()
  view.mount(host)
  expect(host.textContent).toContain('Cube')
  label = '<img src=x onerror=alert(1)> (missing)'
  view.refreshLabels()
  expect(host.textContent).toContain(label)
  expect(host.querySelector('img')).toBeNull()
  expect(timeline.stringify()).toBe(before)
  view.dispose()
  timeline.dispose()
  host.remove()
})

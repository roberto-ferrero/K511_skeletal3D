import {afterEach, describe, expect, it} from 'vitest'
import {createTimeline, Timeline411} from '../core/timeline'
import {registerTimelineObjectPropertyCatalog} from '../core/propertyCatalog'
import {Timeline411HtmlView} from '../view/htmlView'

function fixture() {
  const timeline = createTimeline({id: 'initial-keys'})
  const object = timeline.composition('Scene').object('Cube', {position: {x: 0, y: 0, z: 0}})
  const catalog = registerTimelineObjectPropertyCatalog(object, {
    objectType: 'object3d', initialKeyframe: true,
    properties: [{path: ['position'], read: () => ({x: 4, y: 5, z: 6})}],
  })
  timeline.player.seek(2)
  catalog.activate(catalog.entries[0].id)
  const track = timeline.editor.getTrackFor(object.props.position.x)!
  const address = {...track.address, keyframeId: track.snapshot.keyframes[0].id}
  return {timeline, object, catalog, track, address}
}

afterEach(() => document.body.replaceChildren())

describe('protected initial keys', () => {
  it('captures all local channels at zero regardless of cursor, with atomic undo/redo', () => {
    const {timeline, object} = fixture()
    for (const [axis, value] of [['x', 4], ['y', 5], ['z', 6]] as const) {
      expect(timeline.editor.getTrackFor(object.props.position[axis])!.snapshot.keyframes)
        .toMatchObject([{position: 0, value, initial: true}])
    }
    expect(timeline.document.sheetsById.Scene.staticOverrides.byObject.Cube?.position).toBeUndefined()
    timeline.store.undo()
    expect(timeline.editor.getTrackFor(object.props.position.x)).toBeUndefined()
    timeline.store.redo()
    expect(timeline.editor.getTrackFor(object.props.position.x)!.snapshot.keyframes).toHaveLength(1)
    timeline.dispose()
  })

  it('protects time and deletion through both APIs, but edits value and permits channel removal', () => {
    const {timeline, object, catalog, track, address} = fixture()
    timeline.store.transaction('Attempt removal', tx => tx.removeKeyframe(address))
    timeline.editor.transaction(tx => {
      tx.updateKeyframe(address, {position: 1, value: 42})
      tx.removeKeyframe(address)
    })
    expect(track.snapshot.keyframes).toMatchObject([{position: 0, value: 42, initial: true}])
    const restored = new Timeline411(JSON.parse(timeline.stringify()))
    restored.store.transaction('Attempt removal after JSON roundtrip', tx => tx.removeKeyframe(address))
    expect(restored.stringify()).toContain('"initial": true')
    restored.dispose()
    catalog.deactivate(catalog.entries[0].id)
    expect(timeline.editor.getTrackFor(object.props.position.x)).toBeUndefined()
    timeline.store.undo()
    expect(timeline.editor.getTrackFor(object.props.position.x)!.snapshot.keyframes[0].initial).toBe(true)
    timeline.dispose()
  })

  it('preserves the initial key when later keys move to zero or are deleted', () => {
    const {timeline, track, address} = fixture()
    const later = timeline.editor.transaction(tx => tx.addKeyframe(track, {position: 1, value: 10}))
    timeline.editor.transaction(tx => tx.updateKeyframe(later, {position: 0}))
    expect(track.snapshot.keyframes.map(key => key.position)).toEqual([0, 1])
    timeline.editor.transaction(tx => {tx.removeKeyframe(later); tx.removeKeyframe(address)})
    expect(track.snapshot.keyframes).toMatchObject([{position: 0, initial: true}])
    timeline.dispose()
  })

  it('rejects malformed initial times and collisions instead of migrating them', () => {
    const {timeline, track} = fixture()
    const invalid = JSON.parse(timeline.stringify())
    const keys = invalid.sheetsById.Scene.sequence.tracksByObject.Cube.trackData[track.address.trackId].keyframes
    keys[0].position = 1
    expect(() => new Timeline411(invalid)).toThrow(/frame 0/)
    keys[0].position = 0
    keys.push({...keys[0], id: 'duplicate-zero', initial: false})
    expect(() => new Timeline411(invalid)).toThrow(/compartir su tiempo/)
    timeline.dispose()
  })

  it('disables time/delete controls and dragging while allowing value editing at zero', () => {
    globalThis.ResizeObserver = class {observe() {} unobserve() {} disconnect() {}} as unknown as typeof ResizeObserver
    document.body.innerHTML = '<div id="initial-test"></div>'
    const {timeline, track} = fixture()
    const view = new Timeline411HtmlView(timeline, 'Scene')
    view.mount('#initial-test')
    timeline.player.seek(0)
    const toggle = document.querySelector<HTMLButtonElement>('[aria-label="Keyframe inicial de x"]')!
    expect(toggle.disabled).toBe(true)
    const key = document.querySelector<HTMLButtonElement>('[title="x: 0.000s · Inicial (tiempo fijo)"]')!
    key.click()
    const time = document.querySelector<HTMLInputElement>('.k411-timeline-keyframe-time-input')!
    expect(time.disabled).toBe(true)
    key.dispatchEvent(new MouseEvent('pointerdown', {button: 0, clientX: 0, bubbles: true}))
    window.dispatchEvent(new MouseEvent('pointermove', {clientX: 200, bubbles: true}))
    window.dispatchEvent(new MouseEvent('pointerup', {bubbles: true}))
    const root = document.querySelector<HTMLElement>('[data-timeline411-view]')!
    root.dispatchEvent(new KeyboardEvent('keydown', {key: 'Delete', bubbles: true}))
    expect(track.snapshot.keyframes).toMatchObject([{position: 0, value: 4, initial: true}])
    const value = document.querySelector<HTMLInputElement>('[aria-label="Editar valor de x"]')!
    expect(value.disabled).toBe(false)
    value.value = '15'
    value.dispatchEvent(new Event('input', {bubbles: true}))
    value.dispatchEvent(new KeyboardEvent('keydown', {key: 'Enter', bubbles: true}))
    expect(track.snapshot.keyframes[0].value).toBe(15)
    timeline.player.seek(1)
    expect(document.querySelector<HTMLButtonElement>('[aria-label="Añadir keyframe a x"]')!.disabled).toBe(false)
    view.dispose()
    timeline.dispose()
  })

  it('moves and deletes ordinary keys in a mixed selection without touching initial keys', () => {
    globalThis.ResizeObserver = class {observe() {} unobserve() {} disconnect() {}} as unknown as typeof ResizeObserver
    document.body.innerHTML = '<div id="mixed-test"></div>'
    const {timeline, track} = fixture()
    timeline.editor.transaction(tx => tx.addKeyframe(track, {position: 1, value: 10}))
    const view = new Timeline411HtmlView(timeline, 'Scene')
    view.mount('#mixed-test')
    view.viewport.setMetrics(3, 30, 300)
    const button = (title: string) => document.querySelector<HTMLButtonElement>(`[title="${title}"]`)!
    button('x: 0.000s · Inicial (tiempo fijo)').click()
    button('x: 1.000s').dispatchEvent(new MouseEvent('click', {bubbles: true, ctrlKey: true}))
    button('x: 1.000s').dispatchEvent(new MouseEvent('pointerdown', {bubbles: true, button: 0, clientX: 100}))
    window.dispatchEvent(new MouseEvent('pointermove', {bubbles: true, button: 0, clientX: 200}))
    window.dispatchEvent(new MouseEvent('pointerup', {bubbles: true, button: 0, clientX: 200}))
    expect(track.snapshot.keyframes.map(key => key.position)).toEqual([0, 2])
    document.querySelector<HTMLElement>('[data-timeline411-view]')!
      .dispatchEvent(new KeyboardEvent('keydown', {key: 'Delete', bubbles: true}))
    expect(track.snapshot.keyframes).toMatchObject([{position: 0, initial: true}])
    timeline.store.undo()
    expect(track.snapshot.keyframes.map(key => key.position)).toEqual([0, 2])
    view.dispose()
    timeline.dispose()
  })
})

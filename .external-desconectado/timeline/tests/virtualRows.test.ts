import {expect, it} from 'vitest'
import {createTimeline} from '../core/timeline'
import {Timeline411HtmlView} from '../view/htmlView'

it('renders a bounded row window while retaining all data and editing after scrolling', () => {
  const timeline = createTimeline({id: 'large-clip'})
  const sheet = timeline.composition('clip')
  for (let i = 0; i < 80; i++) {
    const object = sheet.object('bone-' + String(i).padStart(3, '0'), {x: 0})
    timeline.editor.transaction(tx => tx.sequence(object.props.x))
  }
  const before = timeline.stringify()
  const host = document.createElement('div')
  document.body.append(host)
  const view = new Timeline411HtmlView(timeline, 'clip', {virtualizeRows: true, showEvents: false})
  view.mount(host)
  expect(host.querySelectorAll('.k411-timeline-lane').length).toBeLessThan(20)
  expect(host.textContent).toContain('bone-000')
  const scroller = host.querySelector<HTMLElement>('.k411-timeline-scroll')!
  scroller.scrollTop = 2800
  scroller.dispatchEvent(new Event('scroll'))
  expect(host.querySelectorAll('.k411-timeline-lane').length).toBeLessThan(20)
  expect(host.textContent).not.toContain('bone-000')
  expect(timeline.stringify()).toBe(before)
  const input = host.querySelector<HTMLInputElement>('[aria-label="Editar valor de x"]')!
  input.value = '4'
  input.dispatchEvent(new Event('input', {bubbles: true}))
  input.dispatchEvent(new KeyboardEvent('keydown', {key: 'Enter', bubbles: true}))
  expect(sheet.getObjects().some(object => object.value.x === 4)).toBe(true)
  timeline.editor.history.undo()
  expect(sheet.getObjects().every(object => object.value.x === 0)).toBe(true)
  view.dispose()
  timeline.dispose()
  host.remove()
})

it('reveals external object selections without changing keyframe selection or the document', () => {
  const timeline = createTimeline({id: 'external-selection'})
  const sheet = timeline.composition('clip')
  for (let i = 0; i < 60; i++) {
    const object = sheet.object('item-' + String(i).padStart(3, '0'), {x: 0})
    timeline.editor.transaction(tx => tx.addKeyframeAt(object.props.x, {position: 0.5, value: 2}))
  }
  const host = document.createElement('div')
  document.body.append(host)
  const view = new Timeline411HtmlView(timeline, 'clip', {virtualizeRows: true, showEvents: false})
  view.mount(host)
  host.querySelector<HTMLButtonElement>('button.k411-timeline-keyframe')!.click()
  const selection = view.selection
  expect(selection.selection).toBeDefined()
  const before = timeline.stringify()
  view.setActiveObject('item-059', {reveal: true})
  expect(host.querySelector('.k411-timeline-tree-row[data-active-object="true"]')?.textContent).toContain('item-059')
  expect(host.querySelector('.k411-timeline-lane[data-active-object="true"]')).not.toBeNull()
  expect(host.querySelector<HTMLElement>('.k411-timeline-scroll')!.scrollTop).toBeGreaterThan(0)
  expect(timeline.stringify()).toBe(before)
  expect(view.selection).toEqual(selection)
  view.refreshLabels()
  expect(host.querySelector('.k411-timeline-tree-row[data-active-object="true"]')?.textContent).toContain('item-059')
  view.setActiveObject()
  expect(host.querySelector('[data-active-object="true"]')).toBeNull()
  view.dispose(); timeline.dispose(); host.remove()
})

it('starts with collapsed objects and groups, mounting descendants only while expanded', () => {
 const timeline=createTimeline({id:'lazy'}),sheet=timeline.composition('clip')
 for(let i=0;i<80;i++) {
  const object=sheet.object('part-'+String(i).padStart(3,'0'),{position:{x:0,y:0,z:0}})
  timeline.editor.transaction(tx=>{tx.addKeyframeAt(object.props.position.x,{position:0,value:0});tx.addKeyframeAt(object.props.position.y,{position:1,value:2})})
 }
 const host=document.createElement('div');document.body.append(host)
 const view=new Timeline411HtmlView(timeline,'clip',{showEvents:false,virtualizeRows:true,initiallyCollapsed:true,deferCollapsedContent:true})
 view.mount(host)
 const before=timeline.stringify()
 expect(host.querySelectorAll('.k411-timeline-tree-row--track')).toHaveLength(0)
 expect(host.querySelectorAll('.k411-timeline-keyframe')).toHaveLength(0)
 expect(host.querySelectorAll('.k411-timeline-tree-row').length).toBeLessThan(20)
 host.querySelector<HTMLButtonElement>('[aria-label="Desplegar objeto part-000"]')!.click()
 expect(host.querySelectorAll('.k411-timeline-tree-row--track')).toHaveLength(0)
 host.querySelector<HTMLButtonElement>('[aria-label="Desplegar grupo position"]')!.click()
 expect(host.querySelectorAll('.k411-timeline-tree-row--track')).toHaveLength(2)
 host.querySelector<HTMLButtonElement>('[aria-label="Colapsar objeto part-000"]')!.click()
 expect(host.querySelectorAll('.k411-timeline-tree-row--track')).toHaveLength(0)
 expect(host.querySelectorAll('.k411-timeline-keyframe')).toHaveLength(0)
 expect(timeline.stringify()).toBe(before)
 view.dispose();timeline.dispose();host.remove()
})

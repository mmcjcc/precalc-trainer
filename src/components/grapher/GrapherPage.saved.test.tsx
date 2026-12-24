// @vitest-environment jsdom
/**
 * The grapher's page saves exactly what it saved before its working part became GrapherView: the texts below were written
 * by the page as it was then, doing the same things.
 */
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { resetWindowSize, setWindowSize, WINDOWS } from '@/components/layoutTesting'
import { resetKeypadForTests } from '@/components/keypadStore'
import { GRAPH_STORAGE_KEY } from '@/grapher/state'
import { GrapherPage } from '@/pages/Grapher'
import { resetStoreForTests } from '@/store'
import { installFakeCanvas, type FakeCanvas } from './canvasTesting'
import { flushGraphSave, resetGraphStoreForTests, useGraphStore } from './graphStore'

let canvas: FakeCanvas
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

beforeEach(() => {
  resetStoreForTests()
  resetKeypadForTests()
  localStorage.clear()
  resetGraphStoreForTests()
  canvas = installFakeCanvas()
})
afterEach(() => {
  canvas.restore()
  resetWindowSize()
})

const SAVED = JSON.stringify({
  version: 1,
  rows: [
    { id: 'r1', text: 'y = a(x - 2)^2 - 3', color: 'navy', hidden: false },
    { id: 'r2', text: '12*3.5', color: 'red', hidden: false },
    { id: 'r4', text: 'b = 4', color: 'purple', hidden: false },
    { id: 'r3', text: 'y = sin(x)', color: 'green', hidden: true },
  ],
  sliders: { a: { value: 2.5, min: -10, max: 10, step: 0.1 } },
  window: { xMin: -6, xMax: 4, yMin: -6, yMax: 4 },
  mode: 'deg',
  table: { rowId: null, start: 0, step: 30 },
  nextId: 5,
})

it.each(['phone', 'wide'] as const)('on a %s window', { timeout: 120_000 }, async (name) => {
  setWindowSize(WINDOWS[name][0], WINDOWS[name][1], { coarse: false })
  render(
    <MemoryRouter initialEntries={['/graph']}>
      <Routes>
        <Route path="/graph" element={<GrapherPage />} />
      </Routes>
    </MemoryRouter>,
  )
  const row = (n: number) => screen.getByLabelText(`Row ${n}`)
  const type = (n: number, value: string) => fireEvent.change(row(n), { target: { value } })
  const press = (label: string | RegExp) => fireEvent.click(screen.getByRole('button', { name: label }))

  type(1, 'y = a(x - 2)^2 - 3')
  await waitFor(() => expect(document.querySelectorAll('[data-slider]')).toHaveLength(1))
  fireEvent.change(screen.getByRole('slider', { name: /^a, slider/ }), { target: { value: '2.5' } })
  fireEvent.keyDown(row(1), { key: 'Enter' })
  type(2, '12*3.5')
  await waitFor(() => expect(document.querySelector('[data-row-value]')?.textContent).toContain('= 42'))
  press('+ Add a row')
  type(3, 'y = sin(x)')
  press('+ Add a row')
  type(4, 'b = 4')
  press('Row 4 options')
  fireEvent.click(within(screen.getByRole('dialog', { name: 'Row 4' })).getByRole('button', { name: 'Move up' }))
  press('Row 4 on the graph (green)')
  press('DEGREE')
  press('Zoom in')
  const plane = document.querySelector<HTMLElement>('[data-graph-plane]')!
  fireEvent.pointerDown(plane, { pointerId: 1, clientX: 200, clientY: 150, button: 0 })
  fireEvent.pointerMove(plane, { pointerId: 1, clientX: 240, clientY: 120 })
  fireEvent.pointerUp(plane, { pointerId: 1, clientX: 240, clientY: 120 })
  fireEvent.change(screen.getByLabelText('Table step'), { target: { value: '30' } })
  fireEvent.blur(screen.getByLabelText('Table step'))
  await act(() => wait(300))
  flushGraphSave()
  expect(useGraphStore.getState().rows).toHaveLength(4)
  expect(localStorage.getItem(GRAPH_STORAGE_KEY)).toBe(SAVED)
})

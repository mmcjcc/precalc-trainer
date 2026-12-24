// @vitest-environment jsdom
/** In the dev build React runs every effect twice (StrictMode): the plane must draw all the same. */
import { StrictMode } from 'react'
import { act, render } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { resetWindowSize, setWindowSize, WINDOWS } from '@/components/layoutTesting'
import { resetKeypadForTests } from '@/components/keypadStore'
import { GrapherPage } from '@/pages/Grapher'
import { resetStoreForTests } from '@/store'
import { installFakeCanvas, type FakeCanvas } from './canvasTesting'
import { resetGraphStoreForTests } from './graphStore'

let canvas: FakeCanvas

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

it('draws after its effects ran twice', async () => {
  setWindowSize(WINDOWS.phone[0], WINDOWS.phone[1], { coarse: false })
  render(
    <StrictMode>
      <MemoryRouter initialEntries={['/graph']}>
        <Routes>
          <Route path="/graph" element={<GrapherPage />} />
        </Routes>
      </MemoryRouter>
    </StrictMode>,
  )
  await act(() => new Promise((r) => setTimeout(r, 200)))
  expect(canvas.calls.some((c) => c.op === 'clearRect')).toBe(true)
  expect(canvas.lastFrame().length).toBeGreaterThan(10)
})

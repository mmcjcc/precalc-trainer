// @vitest-environment jsdom
/** A graph whose code does not load (docs/progress/app-safety.md): the page stays, and she can ask for it again. */
import { act, fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { Graph } from './Graph'

const loader = vi.hoisted(() => ({ works: false, drawn: 0 }))
vi.mock('@/lazyRetry', async (original) => {
  const real = await original<typeof import('@/lazyRetry')>()
  return {
    ...real,
    importWithRetry: () => (loader.works ? Promise.resolve({ default: () => (loader.drawn += 1) }) : Promise.reject(new real.ChunkError(new Error('gone')))),
  }
})

it('says so, offers the graph again, and speaks of a reload only after the problem is checked', async () => {
  render(<Graph spec={{ kind: 'function', f: 'x^2' }} />)
  const again = await screen.findByRole('button', { name: 'Try the graph again' })
  expect(screen.getByRole('alert').textContent).toContain('Your work is not affected')
  expect(document.body.textContent).not.toMatch(/reload/i)
  await act(async () => void fireEvent.click(again))
  expect(screen.getByText(/Finish and check this problem first\. Then reload the page\./)).toBeTruthy()
  loader.works = true
  await act(async () => void fireEvent.click(screen.getByRole('button', { name: 'Try the graph again' })))
  expect(loader.drawn).toBe(1)
  expect(screen.queryByRole('alert')).toBeNull()
})

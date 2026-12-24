// @vitest-environment jsdom
/** The calculator's file did not come: the question stays, and she can try again. */
import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { CalculatorPanel } from './CalculatorPanel'

const loader = vi.hoisted(() => ({ works: false }))
vi.mock('@/lazyRetry', async (original) => {
  const real = await original<typeof import('@/lazyRetry')>()
  return {
    ...real,
    importWithRetry: () => (loader.works ? Promise.resolve({ GrapherView: () => <p>the grapher</p> }) : Promise.reject(new real.ChunkError(new Error('gone'), 'Calculator'))),
    reloadPage: () => Promise.resolve(false),
  }
})

it('says so in the panel, with Try again', async () => {
  const onClose = vi.fn()
  render(<CalculatorPanel number={3} clock={null} onClose={onClose} />)
  expect((await screen.findByRole('alert')).textContent).toMatch(/The calculator did not load\. Your question is still there\./)
  fireEvent.click(screen.getByRole('button', { name: 'Reload the page' }))
  expect(await screen.findByText(/There is no connection right now/)).toBeTruthy()
  loader.works = true
  fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
  expect(await screen.findByText('the grapher')).toBeTruthy()
  expect(screen.queryByRole('alert')).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Close the calculator' }))
  expect(onClose).toHaveBeenCalledOnce()
})

// @vitest-environment jsdom
/** The shared sheet holds the keyboard: Tab goes round inside it, and focus on the page behind comes back in. */
import { act, fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { resetStoreForTests } from '@/store'
import { BottomSheet } from './BottomSheet'

const noop = () => {}

function Page() {
  return (
    <>
      <button type="button">Behind</button>
      <BottomSheet open onClose={noop} title="Sheet">
        <input aria-label="Box" />
        <details>
          <summary>More</summary>
          <button type="button">Folded away</button>
        </details>
      </BottomSheet>
    </>
  )
}

beforeEach(() => resetStoreForTests())

describe('BottomSheet', () => {
  it('Tab from the last control goes to the first, Shift+Tab from the first to the last', () => {
    render(<Page />)
    const dialog = screen.getByRole('dialog', { name: 'Sheet' })
    const close = dialog.querySelector<HTMLElement>('button[aria-label="Close"]')!
    const last = screen.getByText('More')
    act(() => last.focus())
    fireEvent.keyDown(last, { key: 'Tab' })
    expect(document.activeElement).toBe(close)
    fireEvent.keyDown(close, { key: 'Tab', shiftKey: true })
    expect(document.activeElement).toBe(last)
    // In the middle the browser moves focus itself.
    const box = screen.getByLabelText('Box')
    act(() => box.focus())
    expect(fireEvent.keyDown(box, { key: 'Tab' })).toBe(true)
    // From the panel itself (where focus starts), Shift+Tab does not leave either.
    act(() => dialog.focus())
    fireEvent.keyDown(dialog, { key: 'Tab', shiftKey: true })
    expect(document.activeElement).toBe(last)
  })

  it('takes focus back from the page behind, but not from another dialog on top', () => {
    render(
      <>
        <Page />
        <div role="dialog" aria-modal="true" aria-label="On top">
          <button type="button">In front</button>
        </div>
      </>,
    )
    act(() => screen.getByRole('button', { name: 'Behind' }).focus())
    expect(screen.getByRole('dialog', { name: 'Sheet' }).contains(document.activeElement)).toBe(true)
    const front = screen.getByRole('button', { name: 'In front' })
    act(() => front.focus())
    expect(document.activeElement).toBe(front)
  })
})

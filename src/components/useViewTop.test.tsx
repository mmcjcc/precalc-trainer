// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react'
import { readFileSync } from 'node:fs'
import { afterEach, describe, expect, it } from 'vitest'
import { installView, removeView } from './keypadTesting'
import { useViewTop } from './useViewTop'

function Page() {
  useViewTop()
  return null
}

const top = () => document.documentElement.style.getPropertyValue('--view-top')

afterEach(() => {
  cleanup()
  removeView()
})

describe('--view-top: an iPhone moves the screen down the page for its keyboard', () => {
  it('says how far, and goes away with it', () => {
    const move = installView()
    const { unmount } = render(<Page />)
    expect(top()).toBe('')
    move({ offsetTop: 33.4, height: 480 }, 'resize')
    expect(top()).toBe('33px')
    move({ offsetTop: 0, height: 874 })
    expect(top()).toBe('')
    move({ offsetTop: 12 })
    unmount()
    expect(top()).toBe('')
  })

  it('leaves a page zoomed with two fingers alone', () => {
    const move = installView()
    render(<Page />)
    move({ scale: 2, offsetTop: 200 })
    expect(top()).toBe('')
  })

  it('needs no visual viewport (old browsers)', () => {
    render(<Page />)
    expect(top()).toBe('')
  })

  it('the band under the clock and the problem strip follow it', () => {
    const css = readFileSync('src/index.css', 'utf8')
    expect(css).toMatch(/#root::before \{ top: var\(--view-top, 0px\)/)
    expect(css).toMatch(/\.pinned-problem \{ top: calc\(env\(safe-area-inset-top, 0px\) \+ var\(--view-top, 0px\)\)/)
  })
})

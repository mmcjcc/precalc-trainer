import { useEffect } from 'react'

/**
 * `--view-top` on the root: how far (px) an iPhone has moved the screen down the page to show a box above its own keyboard.
 * iOS does not make the page shorter for the keyboard, so what sticks to the top edge (the band under the clock, the problem
 * strip) would slide up under the clock; index.css puts it back by this much. A page zoomed with two fingers moves, too,
 * and is left alone. Everywhere else the screen stays at the page's top edge, and the variable is not there.
 */
export function useViewTop(): void {
  useEffect(() => {
    const view = window.visualViewport
    if (!view) return
    const root = document.documentElement
    const update = () => {
      const top = view.scale > 1.01 ? 0 : Math.round(view.offsetTop)
      if (top > 0) root.style.setProperty('--view-top', `${top}px`)
      else root.style.removeProperty('--view-top')
    }
    update()
    view.addEventListener('resize', update)
    view.addEventListener('scroll', update)
    return () => {
      view.removeEventListener('resize', update)
      view.removeEventListener('scroll', update)
      root.style.removeProperty('--view-top')
    }
  }, [])
}

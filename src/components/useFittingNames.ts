import { useLayoutEffect, type RefObject } from 'react'

/** On the bar: how much of the wanted text size its names take, from 0 to 1. Unset while they fit as they are. */
export const NAME_FIT = '--name-fit'

/**
 * The names under a row of icons grow with the phone's text size (Android's goes to 200 %), but only as far as each one
 * fits whole in its own place: "Settings", not "Setti…". They are measured in bold, as the current one is drawn, so
 * that they have the same size on every page. The names are the `[data-name]` in `bar`, each one cut (`truncate`) at the
 * width it has, its text size multiplied by `var(--name-fit, 1)`.
 */
export function useFittingNames(bar: RefObject<HTMLElement | null>): void {
  useLayoutEffect(() => {
    const fit = () => {
      const el = bar.current
      if (!el) return
      const names = [...el.querySelectorAll<HTMLElement>('[data-name]')]
      el.style.removeProperty(NAME_FIT)
      for (const name of names) name.style.fontWeight = '700'
      const share = Math.min(1, ...names.map((name) => (name.scrollWidth > name.clientWidth && name.clientWidth > 0 ? name.clientWidth / name.scrollWidth : 1)))
      for (const name of names) name.style.fontWeight = ''
      // Rounded down: the browser's own widths are whole pixels.
      if (share < 1) el.style.setProperty(NAME_FIT, (Math.floor(share * 100 - 1) / 100).toFixed(2))
    }
    fit()
    window.addEventListener('resize', fit)
    return () => window.removeEventListener('resize', fit)
  }, [bar])
}

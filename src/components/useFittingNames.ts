import { useLayoutEffect, type RefObject } from 'react'

/** On the bar: how much of the wanted text size its names take, from 0 to 1. Unset while they fit as they are. */
export const NAME_FIT = '--name-fit'

/**
 * The names under a row of icons grow with the phone's text size (Android's goes to 200 %), but only as far as each one
 * fits whole in its own place: "Settings", not "Setti…". They are measured in bold, as the current one is drawn, so
 * that they have the same size on every page. The names are the `[data-name]` in `bar`, each one centered in its parent.
 */
export function useFittingNames(bar: RefObject<HTMLElement | null>): void {
  useLayoutEffect(() => {
    const fit = () => {
      const el = bar.current
      if (!el) return
      const names = [...el.querySelectorAll<HTMLElement>('[data-name]')]
      el.style.removeProperty(NAME_FIT)
      for (const name of names) name.style.fontWeight = '700'
      const shares = names.map((name) => {
        const place = name.parentElement?.clientWidth ?? 0
        return place > 0 && name.offsetWidth > place ? place / name.offsetWidth : 1
      })
      for (const name of names) name.style.fontWeight = ''
      const share = Math.min(1, ...shares)
      if (share < 1) el.style.setProperty(NAME_FIT, (Math.floor(share * 100) / 100).toFixed(2))
    }
    fit()
    window.addEventListener('resize', fit)
    return () => window.removeEventListener('resize', fit)
  }, [bar])
}

/**
 * The classes of such a name. It is drawn smaller as a whole (`scale`) instead of given a smaller font: a web view has a
 * smallest letter, and at 200 % that is 16 px, too wide for "Monsters" in a tab. Its line is as much lower.
 */
export const FITTING_NAME = 'whitespace-nowrap leading-[calc(1.25*var(--name-fit,1))] [scale:var(--name-fit,1)]'

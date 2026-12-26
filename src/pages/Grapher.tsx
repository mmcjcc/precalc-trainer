import { useLayoutEffect, useRef, useState, type RefObject } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import type { GraphFromState } from '@/components/grapher/GraphItButton'
import { GrapherView } from '@/components/grapher/GrapherView'
import { ModeSwitch } from '@/components/grapher/ModeSwitch'
import { useKeypadStore } from '@/components/keypadStore'
import { TABLET_LAYOUT_MIN_HEIGHT, useBreakpoint, useSideways } from '@/components/useBreakpoint'

/**
 * The page fills the screen between its top and whatever covers the bottom (the tab bar, or the keypad while it is
 * up), so the plane and the rows share the screen instead of scrolling past each other. Returns its height and the
 * margin that cancels the page's own bottom padding.
 */
function useFillHeight(ref: RefObject<HTMLElement | null>, low: boolean): { height: number; pad: number } {
  const [size, setSize] = useState({ height: 600, pad: 0 })
  const keypadH = useKeypadStore((s) => (s.target ? s.height : 0))
  useLayoutEffect(() => {
    const measure = () => {
      const el = ref.current
      if (!el) return
      const top = el.getBoundingClientRect().top + window.scrollY
      const view = window.visualViewport?.height ?? window.innerHeight
      const bar = document.querySelector('[data-tab-bar]')?.getBoundingClientRect().height ?? 0
      const main = el.closest('main')
      const pad = main ? Number.parseFloat(getComputedStyle(main).paddingBottom) || 0 : 0
      // While she types on a phone's side: her box with its formula, no more (Safari's bars can leave 75 px).
      const least = low ? (keypadH > 0 ? 72 : 120) : view < TABLET_LAYOUT_MIN_HEIGHT ? 200 : 300
      const height = Math.max(least, Math.floor(view - top - Math.max(keypadH, bar) - 8))
      setSize((s) => (s.height === height && s.pad === pad ? s : { height, pad }))
    }
    measure()
    window.addEventListener('resize', measure)
    window.visualViewport?.addEventListener('resize', measure)
    return () => {
      window.removeEventListener('resize', measure)
      window.visualViewport?.removeEventListener('resize', measure)
    }
  }, [ref, keypadH, low])
  return size
}

/**
 * The grapher (/graph, the Graph tab): an expression list typed on the math keypad, and the plane. On a phone the plane
 * is on top (about 55% of the screen) with the rows under it; on a wide screen the rows are on the left and the plane
 * on the right, and so they are on a phone on its side, where the title makes room, too. Rows, sliders, the window and the
 * angle mode stay on the device (pct.graph). From a problem's "Graph it" it opens with that function and the problem's
 * window, and "Back to the problem" returns to her work.
 */
export function GrapherPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const from = (location.state as GraphFromState | null)?.graphFrom
  const phone = useBreakpoint() === 'mobile'
  const low = useSideways()
  const keypadOpen = useKeypadStore((s) => s.target !== null && s.height > 0)
  const bare = low && (!from || keypadOpen)
  const rootRef = useRef<HTMLDivElement>(null)
  const { height, pad } = useFillHeight(rootRef, low)

  const back = () => {
    if (location.key !== 'default') navigate(-1)
    else if (from) navigate(from)
  }

  return (
    <div ref={rootRef} data-grapher="" className="flex flex-col gap-2" style={{ height, marginBottom: -pad + 8 }}>
      <header className={bare ? 'sr-only' : 'flex flex-wrap items-center gap-x-3 gap-y-1'}>
        {from && !bare && (
          <button type="button" onClick={back} className="flex min-h-11 items-center gap-1 rounded-lg px-1 font-semibold text-navy underline hover:bg-navy-50">
            <span aria-hidden>←</span> Back to the problem
          </button>
        )}
        <h1 className={low ? 'sr-only' : 'text-xl font-semibold text-navy'}>Graph</h1>
        {!low && (
          <div className="ml-auto">
            <ModeSwitch />
          </div>
        )}
      </header>

      <GrapherView
        height={height}
        stacked={phone && !low}
        low={low}
        tools={
          low && (
            <div className="ml-auto">
              <ModeSwitch />
            </div>
          )
        }
      />
    </div>
  )
}

export default GrapherPage

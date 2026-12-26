import { useLayoutEffect, useRef, useState, type RefObject } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import type { GraphFromState } from '@/components/grapher/GraphItButton'
import { GrapherView } from '@/components/grapher/GrapherView'
import { ModeSwitch } from '@/components/grapher/ModeSwitch'
import { useKeypadStore } from '@/components/keypadStore'
import { TABLET_LAYOUT_MIN_HEIGHT, useBreakpoint } from '@/components/useBreakpoint'

/**
 * The page fills the screen between its top and whatever covers the bottom (the tab bar, or the keypad while it is
 * up), so the plane and the rows share the screen instead of scrolling past each other. Returns its height and the
 * margin that cancels the page's own bottom padding.
 */
function useFillHeight(ref: RefObject<HTMLElement | null>): { height: number; pad: number } {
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
      const height = Math.max(view < TABLET_LAYOUT_MIN_HEIGHT ? 200 : 300, Math.floor(view - top - Math.max(keypadH, bar) - 8))
      setSize((s) => (s.height === height && s.pad === pad ? s : { height, pad }))
    }
    measure()
    window.addEventListener('resize', measure)
    window.visualViewport?.addEventListener('resize', measure)
    return () => {
      window.removeEventListener('resize', measure)
      window.visualViewport?.removeEventListener('resize', measure)
    }
  }, [ref, keypadH])
  return size
}

/**
 * The grapher (/graph, the Graph tab): an expression list typed on the math keypad, and the plane. On a phone the plane
 * is on top (about 55% of the screen) with the rows under it; on a wide screen the rows are on the left and the plane
 * on the right. Rows, sliders, the window and the angle mode stay on the device (pct.graph). From a problem's "Graph
 * it" it opens with that function and the problem's window, and "Back to the problem" returns to her work.
 */
export function GrapherPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const from = (location.state as GraphFromState | null)?.graphFrom
  const phone = useBreakpoint() === 'mobile'
  const rootRef = useRef<HTMLDivElement>(null)
  const { height, pad } = useFillHeight(rootRef)

  const back = () => {
    if (location.key !== 'default') navigate(-1)
    else if (from) navigate(from)
  }

  return (
    <div ref={rootRef} data-grapher="" className="flex flex-col gap-2" style={{ height, marginBottom: -pad + 8 }}>
      <header className="flex flex-wrap items-center gap-x-3 gap-y-1">
        {from && (
          <button type="button" onClick={back} className="flex min-h-11 items-center gap-1 rounded-lg px-1 font-semibold text-navy underline hover:bg-navy-50">
            <span aria-hidden>←</span> Back to the problem
          </button>
        )}
        <h1 className="text-xl font-semibold text-navy">Graph</h1>
        <div className="ml-auto">
          <ModeSwitch />
        </div>
      </header>

      <GrapherView height={height} stacked={phone} />
    </div>
  )
}

export default GrapherPage

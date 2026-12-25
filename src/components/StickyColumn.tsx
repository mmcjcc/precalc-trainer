import { useEffect, useRef, useState, type HTMLAttributes } from 'react'

/**
 * The short column of a two-column page: it stays in view while the long one beside it scrolls, so a wide window never
 * shows half a page of nothing. A column taller than the window scrolls until its end is on the screen and stays there:
 * nothing in it is out of reach. (`--ad-banner-h` is the store app's banner; the website has none.)
 */
export function StickyColumn({ children, ...rest }: HTMLAttributes<HTMLDivElement>) {
  const ref = useRef<HTMLDivElement>(null)
  const [height, setHeight] = useState(0)
  useEffect(() => {
    const column = ref.current
    if (!column || typeof ResizeObserver !== 'function') return
    const sizes = new ResizeObserver(() => setHeight(column.offsetHeight))
    sizes.observe(column)
    return () => sizes.disconnect()
  }, [])
  const top = 'env(safe-area-inset-top, 0px) + 1rem'
  const bottom = 'env(safe-area-inset-bottom, 0px) + var(--ad-banner-h, 0px) + 1rem'
  return (
    <div {...rest} ref={ref} style={height > 0 ? { position: 'sticky', top: `min(${top}, 100dvh - ${height}px - (${bottom}))` } : undefined}>
      {children}
    </div>
  )
}

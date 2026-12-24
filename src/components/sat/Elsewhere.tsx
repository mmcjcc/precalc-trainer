import { useEffect, useRef } from 'react'

/** Another window went on with the run she has open: this one stops saving, or it would write over her newer answers. */
export function Elsewhere({ test = false, onUse, onLeave }: { test?: boolean; onUse: () => void; onLeave: () => void }) {
  // It comes by itself, in place of what she was on: the heading takes the focus, so that a screen reader says it.
  const headingRef = useRef<HTMLHeadingElement>(null)
  useEffect(() => headingRef.current?.focus(), [])
  return (
    <div className="mx-auto max-w-md space-y-3 py-8" data-sat-elsewhere="">
      <h1 ref={headingRef} tabIndex={-1} className="text-2xl font-semibold text-navy shadow-none! outline-none!">
        This {test ? 'test' : 'set'} is open in another window
      </h1>
      <p className="text-navy/80">Go on there, or use it here with everything you have answered so far.</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={onUse} className="min-h-11 rounded-xl bg-navy px-4 font-semibold text-white hover:bg-navy-600">
          Use it here
        </button>
        <button type="button" onClick={onLeave} className="min-h-11 rounded-xl border border-navy-100 bg-white px-4 font-semibold text-navy hover:bg-navy-50">
          Leave it there
        </button>
      </div>
    </div>
  )
}

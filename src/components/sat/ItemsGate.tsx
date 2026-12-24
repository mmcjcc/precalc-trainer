import type { ReactNode } from 'react'
import { useSatItems } from './useSatItems'

/** Shows `children` once the questions are there; says so while they load, and when they would not. */
export function ItemsGate({ children, saved = false }: { children: () => ReactNode; saved?: boolean }) {
  const items = useSatItems()
  if (items.status === 'ready') return <>{children()}</>
  if (items.status === 'loading') {
    return (
      <p role="status" className="py-6 text-navy/70">
        Getting your questions…
      </p>
    )
  }
  return (
    <div role="alert" className="space-y-3 rounded-2xl border border-navy-100 bg-white p-4">
      <p className="text-navy">
        The questions did not load. Check that you are online, then try again.{saved ? ' Your place is saved.' : ''}
      </p>
      <button type="button" onClick={items.retry} className="min-h-11 rounded-xl bg-navy px-4 font-semibold text-white hover:bg-navy-600">
        Try again
      </button>
    </div>
  )
}

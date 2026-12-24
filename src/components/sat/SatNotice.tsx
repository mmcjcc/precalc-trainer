import { SAT_NOTICE } from '@/appInfo'

/** Whose name SAT is, and whose questions these are. At the foot of every SAT page. */
export function SatNotice() {
  return (
    <p className="text-sm text-navy/70" data-sat-notice="">
      {SAT_NOTICE} Every question here is our own.
    </p>
  )
}

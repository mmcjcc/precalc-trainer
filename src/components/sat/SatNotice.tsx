/** Whose name SAT is, and whose questions these are. At the foot of every SAT page. */
export const SAT_NOTICE =
  'SAT is a trademark registered by the College Board, which is not affiliated with, and does not endorse, this app. Every question here is our own.'

export function SatNotice() {
  return (
    <p className="text-sm text-navy/70" data-sat-notice="">
      {SAT_NOTICE}
    </p>
  )
}

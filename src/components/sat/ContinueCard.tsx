import { useId, useState } from 'react'
import { Link } from 'react-router-dom'
import { satOpen } from '@/content/sat/gate'
import { loadRun, runPosition, type SatRunState } from '@/session/sat/run'
import { runTitle } from './words'

/** "Quick 10, Math · question 4 of 10": where she is in a run. */
export function whereText(run: SatRunState): string {
  const { number, total } = runPosition(run)
  return `${runTitle(run, run.modules[0]?.slots[0]?.skill)}, question ${number} of ${total}`
}

/** The SAT set she left open: on Home, whichever class is chosen (so the hub, which is on Home, has it on top too). */
export function SatContinueCard({ primary }: { primary: boolean }) {
  const titleId = useId()
  const [run] = useState(() => (satOpen() ? loadRun() : null))
  if (!run || run.finishedAt !== undefined) return null
  return (
    <section aria-labelledby={titleId} className="rounded-2xl border border-gold bg-gold-100 p-4" data-sat-continue="">
      <p className="text-xs font-semibold uppercase tracking-wide text-gold-text">Pick up where you left off</p>
      <h2 id={titleId} className="mt-1 text-lg font-semibold text-navy">
        SAT practice
      </h2>
      <p className="mt-1 text-sm text-navy/80">{whereText(run)}</p>
      <Link
        to="/sat/run"
        className={`mt-3 inline-flex min-h-11 items-center gap-1 rounded-xl px-4 font-semibold ${
          primary ? 'bg-navy text-white hover:bg-navy-600' : 'border border-navy-100 bg-white text-navy hover:bg-navy-50'
        }`}
      >
        Continue <span aria-hidden>→</span>
      </Link>
    </section>
  )
}

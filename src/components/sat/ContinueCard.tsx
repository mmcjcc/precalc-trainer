import { useId, useState } from 'react'
import { Link } from 'react-router-dom'
import { EXAM } from '@/appInfo'
import { satOpen } from '@/content/sat/gate'
import { loadRun, runPosition, timeLeft, timeUp, type SatRunState } from '@/session/sat/run'
import { clockText, runTitle, SECTION_TITLE } from './words'

/** "Quick 10, Math, question 4 of 10", "Full practice test: Math, module 1, question 9 of 22, 21:40 left": where she is in a run. */
export function whereText(run: SatRunState, now = Date.now()): string {
  const { number, total } = runPosition(run)
  const title = runTitle(run, run.modules[0]?.slots[0]?.skill)
  if (run.mode !== 'test') return `${title}, question ${number} of ${total}`
  const module = run.modules[run.at.module]!
  const section = SECTION_TITLE[module.section]
  const test = run.kind === 'full' ? `${title}: ${section}` : title
  if (run.view === 'between') return `${test}, module 1 is in and module ${module.stage} is next`
  if (run.view === 'break') {
    const ends = run.breakEndsAt ?? 0
    const at = new Date(ends).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
    return ends > now ? `${title}: on the break until ${at}, then ${section}` : `${title}: the break is over and ${section} is next`
  }
  if (timeUp(run)) return `${test}, module ${module.stage}: the time is up`
  return `${test}, module ${module.stage}, question ${number} of ${total}, ${module.overtime ? 'in extra time' : `${clockText(Math.ceil(timeLeft(run) ?? 0))} left`}`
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
        {EXAM.practice}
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

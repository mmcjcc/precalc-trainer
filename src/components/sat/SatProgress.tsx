/**
 * "SAT practice" on Progress: how much she has done, each section over the last four weeks beside the four before, what to
 * work on, and every result. Counts only: two sets of questions are never equally hard, so nothing here says "up" or "down".
 */
import { useId, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { EXAM } from '@/appInfo'
import { satOpen } from '@/content/sat/gate'
import { getSatSkill, satSkillIds } from '@/content/sat/skills'
import type { SatSection } from '@/content/sat/types'
import { SECTION_ORDER } from '@/session/sat/plan'
import { nextSkills } from '@/session/sat/stats'
import { isShown, useStore, type SatResult } from '@/store'
import { ResultLink } from './ResultLink'
import { lastText, SECTION_TITLE } from './words'

const FOUR_WEEKS_MS = 28 * 86_400_000
/** So many results stand open; the others are one tap away. */
const SHOWN = 5

/** Right and asked in a section, in the results that ended from `from` up to `to`. */
export function sectionCount(results: readonly SatResult[], section: SatSection, from: number, to: number): { right: number; asked: number } {
  const modules = results.filter((r) => r.kind !== 'earlier' && r.endedAt > from && r.endedAt <= to).flatMap((r) => r.modules.filter((m) => m.section === section))
  return { right: modules.reduce((n, m) => n + m.right, 0), asked: modules.reduce((n, m) => n + m.asked, 0) }
}

const countText = ({ right, asked }: { right: number; asked: number }) => (asked === 0 ? 'none' : `${right} of ${asked} right (${Math.round((100 * right) / asked)}%)`)

export function SatProgress() {
  const all = useStore((s) => s.satResults)
  const results = useMemo(() => all.filter(isShown), [all])
  return satOpen() && results.length > 0 ? <Section results={results} /> : null
}

function Section({ results }: { results: readonly SatResult[] }) {
  const titleId = useId()
  const now = Date.now()
  const newest = useMemo(() => [...results].sort((a, b) => b.endedAt - a.endedAt), [results])
  const weak = useMemo(() => nextSkills(results, satSkillIds()).filter((n) => n.why === 'weak'), [results])
  const answered = results.filter((r) => r.kind !== 'earlier').reduce((n, r) => n + r.modules.reduce((k, m) => k + m.asked - m.blank, 0), 0)
  const sections = SECTION_ORDER.map((s) => ({
    s,
    // A clock that was set back may leave a result in the future: it counts as recent.
    recent: sectionCount(results, s, now - FOUR_WEEKS_MS, Infinity),
    before: sectionCount(results, s, now - 2 * FOUR_WEEKS_MS, now - FOUR_WEEKS_MS),
  })).filter((x) => x.recent.asked + x.before.asked > 0)
  const list = (some: readonly SatResult[]) => (
    <ul className="space-y-2">
      {some.map((r) => (
        <li key={r.id}>
          <ResultLink result={r} />
        </li>
      ))}
    </ul>
  )
  return (
    <section aria-labelledby={titleId} className="space-y-4 rounded-2xl border border-navy-100 bg-white p-4" data-sat-progress="">
      <div>
        <h2 id={titleId} className="text-lg font-semibold text-navy">
          {EXAM.practice}
        </h2>
        {answered > 0 && (
          <p className="mt-0.5 text-navy">
            <strong>{answered}</strong> {answered === 1 ? 'question' : 'questions'} answered
          </p>
        )}
      </div>
      {sections.length > 0 && (
        <dl className="divide-y divide-navy-100" data-sat-weeks="">
          {sections.map(({ s, recent, before }) => (
            <div key={s} className="py-2">
              <dt className="font-semibold text-navy">{SECTION_TITLE[s]}</dt>
              <dd className="text-navy">Last four weeks: {countText(recent)}</dd>
              <dd className="text-sm text-navy/80">The four weeks before: {countText(before)}</dd>
            </div>
          ))}
        </dl>
      )}
      {weak.length > 0 && (
        <div>
          <h3 className="font-semibold text-navy">Work on next</h3>
          <ul>
            {weak.map((n) => (
              <li key={n.skill} className="flex flex-wrap items-center justify-between gap-x-3">
                <Link to={`/sat/skill/${n.skill}`} className="inline-flex min-h-11 min-w-0 items-center font-semibold text-navy underline">
                  {getSatSkill(n.skill)?.title ?? n.skill}
                </Link>
                <span className="text-sm text-navy/80">{lastText(n)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      <div className="space-y-2">
        <h3 className="font-semibold text-navy">Your results</h3>
        {list(newest.slice(0, SHOWN))}
        {newest.length > SHOWN && (
          <details className="rounded-xl border border-navy-100">
            <summary className="flex min-h-11 cursor-pointer items-center px-3 font-semibold text-navy">{newest.length - SHOWN} earlier ones</summary>
            <div className="px-3 pb-3">{list(newest.slice(SHOWN))}</div>
          </details>
        )}
      </div>
    </section>
  )
}

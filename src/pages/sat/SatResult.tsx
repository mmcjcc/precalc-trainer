/**
 * How a run went (`/sat/result/:id`), right after it or any time later: the count, each skill against the test's pace,
 * what to do next, and every question with its explanation. Never a score.
 */
import { useId, useMemo, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { Choices } from '@/components/sat/Choices'
import { Explain, RightAnswer } from '@/components/sat/Explain'
import { ItemsGate } from '@/components/sat/ItemsGate'
import { ItemView } from '@/components/sat/ItemView'
import { SatNotice } from '@/components/sat/SatNotice'
import { useStartRun } from '@/components/sat/useStartRun'
import { clockText, minutesText, runTitle, scoreText, SECTION_TITLE, totals } from '@/components/sat/words'
import { satOpen } from '@/content/sat/gate'
import { getSatSkill, SAT_DOMAINS } from '@/content/sat/skills'
import type { SatSkillId } from '@/content/sat/types'
import { openMisses, practiceSkills } from '@/session/sat/assemble'
import { PACE_SECS, PRACTICE_COUNT } from '@/session/sat/plan'
import { slotItem } from '@/session/sat/run'
import { ALL_DOMAINS, domainOfSkill, meanSecs, nextSkills } from '@/session/sat/stats'
import { relativeDays, rewardsViewOf, useRewardsOn, useStore, type SatResult, type SatResultRow } from '@/store'
import { lastText } from './SatHub'

const card = 'space-y-3 rounded-2xl border border-navy-100 bg-white p-4'
const outlined = 'inline-flex min-h-11 shrink-0 items-center justify-center rounded-xl border border-navy-100 bg-white px-4 font-semibold text-navy hover:bg-navy-50'

export default function SatResultPage() {
  const { id = '' } = useParams()
  const result = useStore((s) => s.satResults.find((r) => r.id === id))
  if (!satOpen() || !result) return <Navigate to="/c/sat" replace />
  return <ResultScreen key={id} result={result} />
}

function ResultScreen({ result }: { result: SatResult }) {
  const { blank } = totals(result)
  const used = result.modules.reduce((n, m) => n + m.usedSecs, 0)
  return (
    <div className="mx-auto max-w-3xl space-y-4" data-sat-result={result.kind}>
      <Link to="/c/sat" className="-ml-1 inline-flex min-h-11 items-center px-1 font-semibold text-navy">
        <span aria-hidden>←&nbsp;</span>SAT practice
      </Link>
      <header className="space-y-1">
        <p className="text-sm font-semibold uppercase tracking-wide text-coral-700">
          {runTitle(result, result.rows?.[0]?.k)} · {relativeDays(result.endedAt)}
        </p>
        <h1 className="text-3xl font-semibold text-navy">{scoreText(result)}</h1>
        {result.modules.length > 1 && (
          <p className="text-navy">{result.modules.map((m) => `${SECTION_TITLE[m.section]}: ${m.right} of ${m.asked}`).join(' · ')}</p>
        )}
        <p className="text-sm text-navy/80">
          {[
            used > 0 ? `${minutesText(used)} of work` : '',
            blank > 0 ? `${blank} left blank` : '',
            result.seenBefore > 0 ? `${result.seenBefore} of these you had seen before` : '',
          ]
            .filter(Boolean)
            .join(' · ')}
        </p>
        <XpLine id={result.id} />
      </header>

      {result.kind === 'earlier' ? <EarlierDomains result={result} /> : <SkillTable rows={result.rows ?? []} />}
      <ItemsGate>
        {() => (
          <>
            <NextUp />
            {result.rows && <Questions rows={result.rows} />}
          </>
        )}
      </ItemsGate>

      <p className="text-navy/80">
        This is not a score. For one, take a free official practice test in the College Board's own app, then come back and practise what you missed.
      </p>
      <SatNotice />
    </div>
  )
}

/** With rewards on: what this run paid, and where today stands. Nothing once its answers have left the log. */
function XpLine({ id }: { id: string }) {
  const on = useRewardsOn()
  const events = useStore((s) => s.events)
  const line = useMemo(() => {
    if (!on) return null
    const view = rewardsViewOf({ ...useStore.getState(), events })
    const xp = view.awards.filter((a) => a.attemptId?.startsWith(`${id}.`)).reduce((n, a) => n + a.xp, 0)
    return xp > 0 ? { xp, today: view.today } : null
  }, [on, events, id])
  if (!line) return null
  return (
    <p className="font-semibold text-gold-text" data-sat-xp="">
      +{line.xp} XP · today {line.today.xp} of {line.today.target}
    </p>
  )
}

function EarlierDomains({ result }: { result: SatResult }) {
  return (
    <section className={card}>
      <p className="text-navy/80">A set from before SAT practice had questions of its own. It shows here for your records and does not steer what you get next.</p>
      <ul className="space-y-1 text-navy">
        {result.earlier?.map((e) => (
          <li key={e.domain}>
            <strong>{SAT_DOMAINS.find((d) => d.id === e.domain)?.title ?? e.domain}</strong>: {e.right} of {e.finished}
          </li>
        ))}
      </ul>
    </section>
  )
}

/** Each skill of the run: right of asked, and the time a question took against the time the test gives. */
function SkillTable({ rows }: { rows: readonly SatResultRow[] }) {
  const titleId = useId()
  const counted = rows.filter((r) => !r.void)
  const domains = ALL_DOMAINS.map((d) => ({ d, skills: [...new Set(counted.map((r) => r.k))].filter((k) => domainOfSkill(k) === d) })).filter((x) => x.skills.length > 0)
  if (domains.length === 0) return null
  const one = (k: SatSkillId, pace: number) => {
    const mine = counted.filter((r) => r.k === k)
    const right = mine.filter((r) => r.ok).length
    const secs = meanSecs(mine) ?? 0
    return (
      <li key={k} className="space-y-1">
        <div className="flex flex-wrap justify-between gap-x-3 text-ink">
          <span className="font-semibold text-navy">{getSatSkill(k)?.title}</span>
          <span>
            {right} of {mine.length} · {secs} s each{secs > pace ? ', over the pace' : ''}
          </span>
        </div>
        <div aria-hidden className="h-2 overflow-hidden rounded-full bg-navy-50">
          <div className="h-full rounded-full bg-navy" style={{ width: `${(100 * right) / mine.length}%` }} />
        </div>
      </li>
    )
  }
  return (
    <section aria-labelledby={titleId} className={card}>
      <h2 id={titleId} className="text-lg font-semibold text-navy">
        Skill by skill
      </h2>
      <p className="text-sm text-navy/80">
        The test gives you about{' '}
        {[...new Set(domains.map((x) => x.d.section))].map((s) => `${PACE_SECS[s]} seconds a question in ${SECTION_TITLE[s]}`).join(' and ')}.
      </p>
      {domains.map(({ d, skills }) => (
        <div key={d.id}>
          <h3 className="text-sm font-semibold text-navy/80">{d.title}</h3>
          <ul className="mt-1 space-y-2">{skills.map((k) => one(k, PACE_SECS[d.section]))}</ul>
        </div>
      ))}
    </section>
  )
}

function NextUp() {
  const titleId = useId()
  const results = useStore((s) => s.satResults)
  const { start, dialog } = useStartRun()
  const next = useMemo(() => nextSkills(results, practiceSkills()), [results])
  const missed = useMemo(() => openMisses(results).length, [results])
  return (
    <section aria-labelledby={titleId} className={card}>
      <h2 id={titleId} className="text-lg font-semibold text-navy">
        What to do next
      </h2>
      {missed > 0 && (
        <button type="button" onClick={() => start('missed')} data-primary-action="" className="min-h-12 w-full rounded-xl bg-navy px-4 font-semibold text-white hover:bg-navy-600">
          {missed === 1 ? 'Redo the one I missed' : missed > PRACTICE_COUNT ? `Redo the last ${PRACTICE_COUNT} I missed` : `Redo the ${missed} I missed`}
        </button>
      )}
      <ul className="space-y-2">
        {next.map((n) => {
          const title = getSatSkill(n.skill)?.title ?? n.skill
          return (
            <li key={n.skill} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
              <span className="min-w-0 flex-1 basis-40">
                <span className="block font-semibold text-navy">{title}</span>
                <span className="block text-sm text-navy/80">{lastText(n)}</span>
              </span>
              <button type="button" onClick={() => start('skill', { skill: n.skill })} aria-label={`Practise ${title}`} className={outlined}>
                Practise
              </button>
            </li>
          )
        })}
      </ul>
      {dialog}
    </section>
  )
}

type Filter = 'all' | 'missed' | 'marked'

function Questions({ rows }: { rows: readonly SatResultRow[] }) {
  const titleId = useId()
  const [filter, setFilter] = useState<Filter>('all')
  const [open, setOpen] = useState<number | null>(null)
  const numbered = rows.map((row, i) => ({ row, n: i + 1 }))
  const of: Record<Filter, typeof numbered> = {
    all: numbered,
    missed: numbered.filter(({ row }) => !row.ok && !row.void),
    marked: numbered.filter(({ row }) => row.flag),
  }
  const words: Record<Filter, string> = { all: 'All', missed: 'Missed', marked: 'Marked' }
  return (
    <section aria-labelledby={titleId} className={card}>
      <h2 id={titleId} className="text-lg font-semibold text-navy">
        Every question
      </h2>
      <div role="group" aria-label="Which questions" className="flex flex-wrap gap-2">
        {(['all', 'missed', 'marked'] as const).map((f) => (
          <button
            key={f}
            type="button"
            aria-pressed={filter === f}
            onClick={() => setFilter(f)}
            className={`min-h-11 rounded-xl px-3 text-sm font-semibold ${filter === f ? 'bg-navy text-white' : 'border border-navy-100 bg-white text-navy hover:bg-navy-50'}`}
          >
            {words[f]} ({of[f].length})
          </button>
        ))}
      </div>
      <ul className="space-y-2">
        {of[filter].map(({ row, n }) => (
          <QuestionRow key={n} row={row} n={n} open={open === n} onToggle={() => setOpen((o) => (o === n ? null : n))} />
        ))}
      </ul>
      {of[filter].length === 0 && <p className="text-navy/80">{filter === 'missed' ? 'Nothing missed here.' : 'You marked none.'}</p>}
    </section>
  )
}

function QuestionRow({ row, n, open, onToggle }: { row: SatResultRow; n: number; open: boolean; onToggle: () => void }) {
  const bodyId = useId()
  const item = row.void ? null : slotItem({ ref: row.r, sig: row.g })
  const state = row.void ? 'does not count' : row.ok ? 'right' : row.a === null ? 'blank' : 'wrong'
  return (
    <li className="rounded-xl border border-navy-100" data-sat-row={state}>
      <button type="button" aria-expanded={open} aria-controls={bodyId} onClick={onToggle} className="flex min-h-12 w-full items-center gap-3 px-3 py-2 text-left hover:bg-navy-50">
        <span aria-hidden className={`w-5 shrink-0 text-center font-bold ${row.ok ? 'text-ok' : 'text-bad'}`}>
          {row.void ? '·' : row.ok ? '✓' : '✗'}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-semibold text-navy">
            Question {n}
            <span className="sr-only">, {state}</span>
            {row.flag ? ' · marked' : ''}
          </span>
          <span className="block text-sm text-navy/80">
            {getSatSkill(row.k)?.title} · {clockText(row.s)}
          </span>
        </span>
        {!row.void && (
          <span className="shrink-0 text-sm text-navy">
            {row.a === null ? 'Blank' : row.a.replace('-', '−')}
          </span>
        )}
      </button>
      {open && (
        <div id={bodyId} className="space-y-4 border-t border-navy-100 p-3">
          {item ? (
            <ItemView item={item}>
              {(questionId) => (
                <>
                  {item.format === 'mc' ? (
                    <Choices item={item} name={bodyId} labelledBy={questionId} answer={row.a} struck={[]} shown />
                  ) : (
                    <p className="text-ink">
                      Your answer: <strong className="font-mono">{row.a?.replace('-', '−') ?? 'blank'}</strong>. Right answer:{' '}
                      <strong className="font-mono">
                        <RightAnswer item={item} />
                      </strong>
                    </p>
                  )}
                  <Explain item={item} answer={row.a} />
                </>
              )}
            </ItemView>
          ) : (
            <p className="text-navy">{row.void ? 'This question was updated while you were in the set, so it does not count.' : 'This question has been updated since, so its text is not shown.'}</p>
          )}
        </div>
      )}
    </li>
  )
}

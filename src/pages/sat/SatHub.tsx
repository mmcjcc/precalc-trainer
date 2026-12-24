/**
 * The SAT class on Home: a quick set, what to work on next, what she missed, every skill, and her last results. The set
 * she left open stands above it (components/sat/ContinueCard, on Home whichever class is chosen).
 */
import { useEffect, useId, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ItemsGate } from '@/components/sat/ItemsGate'
import { skillLessons } from '@/components/sat/Explain'
import { useStartRun } from '@/components/sat/useStartRun'
import { minutesText, runTitle, scoreText, SECTION_TITLE } from '@/components/sat/words'
import { getSatSkill } from '@/content/sat/skills'
import type { SatSection, SatSkillId } from '@/content/sat/types'
import { APP_ITEMS, openMisses, practiceSkills } from '@/session/sat/assemble'
import { PACE_SECS, PRACTICE_COUNT } from '@/session/sat/plan'
import { settleRun } from '@/session/sat/run'
import { ALL_DOMAINS, domainOfSkill, nextSkills, skillStats, type SkillStat } from '@/session/sat/stats'
import { relativeDays, useStore, type SatResult } from '@/store'

const outlined = 'inline-flex min-h-11 shrink-0 items-center justify-center rounded-xl border border-navy-100 bg-white px-4 font-semibold text-navy hover:bg-navy-50'
const outlinedRow = 'flex min-h-14 w-full items-center justify-between gap-3 rounded-xl border border-navy-100 bg-white px-4 text-left font-semibold text-navy hover:bg-navy-50'
const card = 'space-y-3 rounded-2xl border border-navy-100 bg-white p-4'

/** "7 of last 12", "2 of 3 so far", "Not tried yet". */
export function lastText(s: Pick<SkillStat, 'asked' | 'right'>): string {
  if (s.asked === 0) return 'Not tried yet'
  return s.asked < 4 ? `${s.right} of ${s.asked} so far` : `${s.right} of last ${s.asked}`
}

/** One result as a link: what it was, how it went, when. */
export function ResultLink({ result }: { result: SatResult }) {
  return (
    <Link to={`/sat/result/${result.id}`} className="flex min-h-12 items-center justify-between gap-3 rounded-xl border border-navy-100 bg-white px-4 py-2 text-navy hover:bg-navy-50">
      <span className="min-w-0">
        <span className="block font-semibold">{runTitle(result, result.rows?.[0]?.k)}</span>
        <span className="block text-sm text-navy/80">
          {scoreText(result)} · {relativeDays(result.endedAt)}
        </span>
      </span>
      <span aria-hidden className="text-lg">
        ›
      </span>
    </Link>
  )
}

export default function SatHub({ section = 'both' }: { section?: SatSection | 'both' }) {
  return <ItemsGate>{() => <Hub asked={section} />}</ItemsGate>
}

function Hub({ asked }: { asked: SatSection | 'both' }) {
  const results = useStore((s) => s.satResults)
  const { start, dialog } = useStartRun()
  const skills = useMemo(() => practiceSkills(), [])
  const reading = skills.some((k) => domainOfSkill(k)?.section === 'rw')
  const [picked, setPicked] = useState<SatSection | 'both'>(asked)
  const section = reading ? picked : 'math'
  const stat = useMemo(() => skillStats(results), [results])
  const next = useMemo(() => nextSkills(results, skills), [results, skills])
  const missed = useMemo(() => openMisses(results).length, [results])
  const quickId = useId()
  const nextId = useId()
  const allId = useId()
  const lastId = useId()

  // A run that ended while the app was closing: its result belongs in the list below.
  useEffect(() => {
    void settleRun()
  }, [])

  const pace = section === 'both' ? (PACE_SECS.math + PACE_SECS.rw) / 2 : PACE_SECS[section]
  const recent = [...results].sort((a, b) => b.endedAt - a.endedAt).slice(0, 5)

  return (
    <div className="space-y-4" data-sat-hub="">
      <section aria-labelledby={quickId} className={card}>
        <h2 id={quickId} className="text-lg font-semibold text-navy">
          Quick 10
        </h2>
        <p className="text-sm text-navy/80">
          Ten questions like the ones on the test, a bit more from the skills you miss. You check each answer as you go. About {minutesText(PRACTICE_COUNT * pace)}.
        </p>
        {reading && (
          <div role="radiogroup" aria-label="Which section" className="flex flex-wrap gap-2">
            {(['both', 'math', 'rw'] as const).map((s) => (
              <label
                key={s}
                className={`flex min-h-11 cursor-pointer items-center rounded-xl border-2 px-3 text-sm font-semibold has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-navy ${
                  section === s ? 'border-navy bg-navy-50 text-navy' : 'border-navy-100 bg-white text-navy hover:bg-navy-50'
                }`}
              >
                <input type="radio" name={`${quickId}-section`} value={s} checked={section === s} onChange={() => setPicked(s)} className="sr-only" />
                {s === 'both' ? 'Both' : SECTION_TITLE[s]}
              </label>
            ))}
          </div>
        )}
        <button
          type="button"
          onClick={() => start('quick', { section })}
          data-primary-action=""
          className="btn-chunky flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl bg-navy px-4 text-lg font-semibold text-white hover:bg-navy-600"
        >
          Start Quick 10 <span aria-hidden>→</span>
        </button>
      </section>

      {next.length > 0 && (
        <section aria-labelledby={nextId} className={card}>
          <h2 id={nextId} className="text-lg font-semibold text-navy">
            Work on next
          </h2>
          <ul className="space-y-2">
            {next.map((n) => {
              const title = getSatSkill(n.skill)?.title ?? n.skill
              return (
                <li key={n.skill} className="flex flex-wrap items-center justify-between gap-x-3">
                  <span className="min-w-0 flex-1 basis-40">
                    <Link to={`/sat/skill/${n.skill}`} className="inline-flex min-h-11 items-center font-semibold text-navy underline">
                      {title}
                    </Link>
                    <span className="block text-sm text-navy/80">{lastText(n)}</span>
                  </span>
                  <button type="button" onClick={() => start('skill', { skill: n.skill })} aria-label={`Practise ${title}`} className={outlined}>
                    Practise
                  </button>
                </li>
              )
            })}
          </ul>
        </section>
      )}

      {missed > 0 && (
        <button type="button" onClick={() => start('missed')} className={outlinedRow} data-sat-redo="">
          <span>Redo what I missed ({missed})</span>
          <span aria-hidden className="text-lg">
            ›
          </span>
        </button>
      )}

      <section aria-labelledby={allId} className={card}>
        <h2 id={allId} className="text-lg font-semibold text-navy">
          All skills
        </h2>
        {(['math', 'rw'] as const)
          .filter((s) => ALL_DOMAINS.some((d) => d.section === s && skillsOf(d).length > 0))
          .map((s) => (
            <div key={s} className="space-y-2">
              <h3 className="font-semibold text-navy">{SECTION_TITLE[s]}</h3>
              {ALL_DOMAINS.filter((d) => d.section === s).map((d) => (
                <details key={d.id} className="rounded-xl border border-navy-100">
                  <summary className="flex min-h-12 cursor-pointer flex-wrap items-center justify-between gap-x-3 px-3 py-2">
                    <span className="font-semibold text-navy">{d.title}</span>
                    <span className="text-sm text-navy/80">{d.shareLabel} of the section</span>
                  </summary>
                  <ul className="divide-y divide-navy-100 px-3 pb-2">
                    {skillsOf(d).map((skill) => (
                      <SkillRow key={skill} skill={skill} stat={stat(skill)} onStart={skills.includes(skill) ? () => start('skill', { skill }) : null} />
                    ))}
                  </ul>
                </details>
              ))}
            </div>
          ))}
      </section>

      {recent.length > 0 && (
        <section aria-labelledby={lastId} className={card}>
          <h2 id={lastId} className="text-lg font-semibold text-navy">
            Your last results
          </h2>
          <ul className="space-y-2">
            {recent.map((r) => (
              <li key={r.id}>
                <ResultLink result={r} />
              </li>
            ))}
          </ul>
        </section>
      )}
      {dialog}
    </div>
  )
}

/** The skills of a domain this edition has (the store app: math only). */
function skillsOf(domain: (typeof ALL_DOMAINS)[number]): SatSkillId[] {
  return APP_ITEMS.skills().filter((k) => domainOfSkill(k) === domain)
}

function SkillRow({ skill, stat, onStart }: { skill: SatSkillId; stat: SkillStat; onStart: (() => void) | null }) {
  const title = getSatSkill(skill)?.title ?? skill
  return (
    <li className="py-2">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <span className="min-w-0 flex-1 basis-40">
          <span className="block font-semibold text-navy">{title}</span>
          {onStart && <span className="block text-sm text-navy/80">{lastText(stat)}</span>}
        </span>
        {onStart && (
          <button type="button" onClick={onStart} aria-label={`Practise ${title}`} className={outlined}>
            Practise
          </button>
        )}
      </div>
      <LessonLinks skill={skill} />
    </li>
  )
}

/** "Lesson: Factoring": the class lessons behind a skill. */
export function LessonLinks({ skill }: { skill: SatSkillId }) {
  const lessons = skillLessons(skill)
  if (lessons.length === 0) return null
  return (
    <p className="flex flex-wrap gap-x-4">
      {lessons.map((l) => (
        <Link key={l.id} to={`/m/${l.id}`} className="inline-flex min-h-11 items-center text-sm font-semibold text-navy underline">
          Lesson: {l.title}
        </Link>
      ))}
    </p>
  )
}

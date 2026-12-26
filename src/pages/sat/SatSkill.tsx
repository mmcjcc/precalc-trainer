/** One SAT skill (`/sat/skill/:skillId`): how she does in it, its lessons, and a set of it. It starts nothing by itself. */
import { useMemo, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { EXAM } from '@/appInfo'
import { ItemsGate } from '@/components/sat/ItemsGate'
import { SatNotice } from '@/components/sat/SatNotice'
import { useStartRun } from '@/components/sat/useStartRun'
import { lastText, LEVEL_WORD, questionsText, SECTION_TITLE } from '@/components/sat/words'
import { randomSeed } from '@/content/rng'
import { satOpen } from '@/content/sat/gate'
import { getSatSkill, satSkillIds } from '@/content/sat/skills'
import type { SatSkillId } from '@/content/sat/types'
import { assemble } from '@/session/sat/assemble'
import { domainOfSkill, LAST_ANSWERS, skillAnswers, skillStats } from '@/session/sat/stats'
import { useStore } from '@/store'
import { LessonLinks } from './SatHub'

export default function SatSkillPage() {
  const { skillId = '' } = useParams()
  const skill = satSkillIds().find((k) => k === skillId)
  const def = skill && getSatSkill(skill)
  if (!satOpen() || !skill || !def) return <Navigate to="/c/sat" replace />
  const domain = domainOfSkill(skill)
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <Link to="/c/sat" className="-ml-1 inline-flex min-h-11 items-center px-1 font-semibold text-navy">
        <span aria-hidden>←&nbsp;</span>{EXAM.practice}
      </Link>
      <header>
        <p className="text-sm font-semibold uppercase tracking-wide text-coral-700">
          {SECTION_TITLE[def.section]} · {domain?.title}
        </p>
        <h1 className="mt-1 text-2xl font-semibold text-navy">{def.title}</h1>
      </header>
      <ItemsGate>{() => <SkillBody key={skill} skill={skill} />}</ItemsGate>
      <LessonLinks skill={skill} />
      <SatNotice />
    </div>
  )
}

function SkillBody({ skill }: { skill: SatSkillId }) {
  const results = useStore((s) => s.satResults)
  const { start, dialog } = useStartRun()
  const stat = useMemo(() => skillStats(results)(skill), [results, skill])
  const last = useMemo(() => skillAnswers(results, skill).slice(-LAST_ANSWERS), [results, skill])
  // Not every skill has ten: a bank has what it has, and some templates have few passages. So the run she would get is
  // built here, and its seed goes with the button: the number on it is the number she gets.
  const [seed] = useState(randomSeed)
  const count = useMemo(() => assemble('skill', { skill }, results, seed).modules.reduce((n, m) => n + m.slots.length, 0), [results, seed, skill])
  if (count === 0) return <p className="rounded-2xl border border-navy-100 bg-white p-4 text-navy">There are no questions for this skill yet.</p>
  return (
    <section className="space-y-3 rounded-2xl border border-navy-100 bg-white p-4">
      <p className="text-navy">
        <strong>{lastText(stat)}</strong>
        {stat.asked > 0 && `. Your next ones are ${LEVEL_WORD[stat.level]}.`}
      </p>
      {last.length > 0 && (
        <ol aria-label="Your last answers, oldest first" className="flex flex-wrap gap-1.5">
          {last.map((r, i) => (
            <li
              key={i}
              className={`flex h-8 w-8 items-center justify-center rounded-lg text-sm font-semibold ${r.ok ? 'bg-ok-100 text-ok' : 'border-2 border-navy-100 text-navy/80'}`}
            >
              <span aria-hidden>{r.ok ? '✓' : '✗'}</span>
              <span className="sr-only">{r.ok ? 'right' : 'wrong'}</span>
            </li>
          ))}
        </ol>
      )}
      <button
        type="button"
        onClick={() => start('skill', { skill, seed })}
        data-primary-action=""
        className="btn-chunky flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl bg-navy px-4 text-lg font-semibold text-white hover:bg-navy-600"
      >
        Start {questionsText(count)} <span aria-hidden>→</span>
      </button>
      {dialog}
    </section>
  )
}

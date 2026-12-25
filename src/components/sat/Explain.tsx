import { useId } from 'react'
import { Link } from 'react-router-dom'
import { CaughtBanner, MistakeAvatar } from '@/components/monsters/MonsterTag'
import { proseMath } from '@/components/proseMath'
import { getModule, hasModule } from '@/content/registry'
import { richToPlain } from '@/content/sat/rich'
import { getSatSkill } from '@/content/sat/skills'
import type { SatItem, SatSkillId } from '@/content/sat/types'
import { ERROR_PATTERNS } from '@/engine/matchers/catalog'
import { judge } from '@/session/sat/run'
import type { ErrorPatternId } from '@/shared/types'
import { RichText, ScrollLine } from './RichText'

/**
 * The class lessons behind a skill: "Lesson: Factoring". Where the skill needs a single problem type of a lesson, that type
 * names it: "Slopes and equations" says more about a linear function than "Parallel lines and transversals".
 */
export function skillLessons(skill: SatSkillId): { id: string; title: string }[] {
  const out = new Map<string, string>()
  for (const { moduleId, templateIds } of getSatSkill(skill)?.types ?? []) {
    if (!hasModule(moduleId) || out.has(moduleId)) continue
    const lesson = getModule(moduleId)
    const only = templateIds.length === 1 ? lesson.templates.find((t) => t.id === templateIds[0]) : undefined
    out.set(moduleId, (lesson.templates.length > 1 && only?.title) || lesson.title)
  }
  return [...out].map(([id, title]) => ({ id, title }))
}

const link = 'inline-flex min-h-11 items-center font-semibold text-navy underline'

/** The right answer in words: a choice's letter and text, or the number. */
export function RightAnswer({ item }: { item: SatItem }) {
  if (item.format === 'typed') return <>{item.accept[0]?.replace('-', '−')}</>
  const right = item.choices.find((c) => c.right)
  return right ? (
    <>
      {right.id}, <RichText rich={right.text} />
    </>
  ) : null
}

/**
 * What a question teaches once her answer is in: whether it was right, the mistake behind a wrong one (with its monster
 * the first time), the worked solution, and why the other choices are wrong for whoever wants to know.
 */
export function Explain({ item, answer }: { item: SatItem; answer: string | null }) {
  const headId = useId()
  const j = judge(item, answer)
  const pattern = j.slip !== undefined ? ERROR_PATTERNS[j.slip as ErrorPatternId] : undefined
  const others = item.format === 'mc' ? item.choices.filter((c) => !c.right && c.id !== answer) : []
  const right = item.format === 'mc' ? item.choices.find((c) => c.right) : undefined
  const lessons = skillLessons(item.skill)
  return (
    <section aria-labelledby={headId} className="space-y-4 rounded-2xl border border-navy-100 bg-white p-4" data-sat-explain={j.ok ? 'right' : 'wrong'}>
      <div role="status" aria-live="polite" className="space-y-2">
        <h2 id={headId} className={`flex items-center gap-2 text-lg font-semibold ${j.ok ? 'text-ok' : 'text-navy'}`}>
          {j.ok ? (
            <>
              <span aria-hidden>✓</span> That is right.
            </>
          ) : (
            <>
              <MistakeAvatar pattern={j.slip} />
              <span>{answer === null ? 'You left this one blank.' : pattern ? <>Not quite: {proseMath(pattern.title)}</> : 'Not quite.'}</span>
            </>
          )}
        </h2>
        {!j.ok && j.slip && <CaughtBanner pattern={j.slip} />}
        {j.why && (
          <p className="leading-relaxed text-ink" data-sat-why="">
            <ScrollLine>
              <RichText rich={j.why} />
            </ScrollLine>
          </p>
        )}
        {j.ok && right && (
          <p className="leading-relaxed text-ink">
            <ScrollLine>
              <RichText rich={right.why} />
            </ScrollLine>
          </p>
        )}
        {!j.ok && (
          <p className="text-ink">
            <ScrollLine>
              The right answer is{' '}
              <strong>
                <RightAnswer item={item} />
              </strong>
              {item.format === 'mc' ? '' : '.'}
            </ScrollLine>
          </p>
        )}
      </div>

      <div>
        <h3 className="font-semibold text-navy">How to solve it</h3>
        {/* The numbers are text: a list's own marks stand outside the line, where a box that scrolls cuts them off. */}
        <ol role="list" className="mt-1 space-y-1.5 leading-relaxed text-ink">
          {item.solution.map((step, i) => (
            <li key={i} className="flex gap-2">
              <span className="shrink-0 font-semibold text-navy">{i + 1}.</span>
              <span className="min-w-0 flex-1">
                <ScrollLine>
                  <RichText rich={step} />
                </ScrollLine>
              </span>
            </li>
          ))}
        </ol>
      </div>

      {others.length > 0 && (
        <details className="rounded-xl border border-navy-100">
          <summary className="flex min-h-11 cursor-pointer items-center px-3 font-semibold text-navy">Why not the others</summary>
          <dl className="space-y-2 px-3 pb-3">
            {others.map((c) => (
              <div key={c.id}>
                <dt className="font-semibold text-navy" aria-label={`${c.id}, ${richToPlain(c.text)}`}>
                  <ScrollLine>
                    {c.id}. <RichText rich={c.text} />
                  </ScrollLine>
                </dt>
                <dd className="text-ink">
                  <ScrollLine>
                    <RichText rich={c.why} />
                  </ScrollLine>
                </dd>
              </div>
            ))}
          </dl>
        </details>
      )}

      {!j.ok && pattern && (
        <details className="rounded-xl border border-navy-100">
          <summary className="flex min-h-11 cursor-pointer items-center px-3 font-semibold text-navy">More about this mistake</summary>
          <div className="space-y-1 px-3 pb-3 text-ink">
            <p>{proseMath(pattern.lesson)}</p>
            <p className="text-navy/80">{proseMath(pattern.example)}</p>
          </div>
        </details>
      )}

      {lessons.length > 0 && (
        <p className="flex flex-wrap gap-x-4">
          {lessons.map((l) => (
            <Link key={l.id} to={`/m/${l.id}`} className={link}>
              Lesson: {l.title}
            </Link>
          ))}
        </p>
      )}
    </section>
  )
}

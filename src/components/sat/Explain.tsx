import { useId } from 'react'
import { Link } from 'react-router-dom'
import { CaughtBanner, MistakeAvatar } from '@/components/monsters/MonsterTag'
import { getModule, hasModule } from '@/content/registry'
import { richToPlain } from '@/content/sat/rich'
import { getSatSkill } from '@/content/sat/skills'
import type { SatItem, SatSkillId } from '@/content/sat/types'
import { ERROR_PATTERNS } from '@/engine'
import { judge } from '@/session/sat/run'
import type { ErrorPatternId } from '@/shared/types'
import { RichText } from './RichText'

/** The class lessons behind a skill: "Lesson: Factoring". */
export function skillLessons(skill: SatSkillId): { id: string; title: string }[] {
  const ids = [...new Set((getSatSkill(skill)?.types ?? []).map((t) => t.moduleId))]
  return ids.filter((id) => hasModule(id)).map((id) => ({ id, title: getModule(id).title }))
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
              <span>{answer === null ? 'You left this one blank.' : pattern ? `Not quite: ${pattern.title}` : 'Not quite.'}</span>
            </>
          )}
        </h2>
        {!j.ok && j.slip && <CaughtBanner pattern={j.slip} />}
        {j.why && (
          <p className="overflow-x-auto leading-relaxed text-ink" data-sat-why="">
            <RichText rich={j.why} />
          </p>
        )}
        {j.ok && right && (
          <p className="overflow-x-auto leading-relaxed text-ink">
            <RichText rich={right.why} />
          </p>
        )}
        {!j.ok && (
          <p className="overflow-x-auto text-ink">
            The right answer is{' '}
            <strong>
              <RightAnswer item={item} />
            </strong>
            {item.format === 'mc' ? '' : '.'}
          </p>
        )}
      </div>

      <div>
        <h3 className="font-semibold text-navy">How to solve it</h3>
        <ol className="mt-1 list-decimal space-y-1.5 pl-5 leading-relaxed text-ink">
          {item.solution.map((step, i) => (
            <li key={i} className="overflow-x-auto">
              <RichText rich={step} />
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
                <dt className="overflow-x-auto font-semibold text-navy" aria-label={`${c.id}, ${richToPlain(c.text)}`}>
                  {c.id}. <RichText rich={c.text} />
                </dt>
                <dd className="overflow-x-auto text-ink">
                  <RichText rich={c.why} />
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
            <p>{pattern.lesson}</p>
            <p className="text-navy/80">{pattern.example}</p>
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

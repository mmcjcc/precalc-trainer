/** How a test went, module by module, in counts and words. Never a score, and never one test against another. */
import { useId } from 'react'
import { MonsterArt } from '@/components/monsters/MonsterArt'
import { isMonster } from '@/components/monsters/species'
import { ERROR_PATTERNS } from '@/engine'
import { PACE_SECS, SECTION_ORDER } from '@/session/sat/plan'
import type { ErrorPatternId } from '@/shared/types'
import type { SatResult, SatResultModule, SatResultRow } from '@/store'
import { clockText, minutesText, questionsText, SECTION_TITLE } from './words'

const card = 'space-y-3 rounded-2xl border border-navy-100 bg-white p-4'

/** Which second module she got, and why. The 60 percent are `routeFor` in session/sat/plan.ts. */
export function routeText(route: 'easier' | 'harder'): string {
  const why = route === 'harder' ? 'You got the harder second module: 60% or more of the first was right in time.' : 'You got the easier second module: less than 60% of the first was right in time.'
  return `${why} That cut-off is ours; the College Board does not publish its own.`
}

/** "Paused 2 times, 14 minutes in all." Null when she stayed. */
export function awayText({ pauses, awaySecs }: Pick<SatResult, 'pauses' | 'awaySecs'>): string | null {
  if (awaySecs < 10) return null
  if (pauses === 0) return `Away for ${minutesText(awaySecs)} in all.`
  return `Paused ${pauses === 1 ? 'once' : `${pauses} times`}, ${minutesText(awaySecs)} in all.`
}

/** A test that ended before its last module was handed in: how far it goes. */
export function stoppedText(result: Pick<SatResult, 'kind' | 'modules'>): string | null {
  const planned = result.kind === 'full' ? 4 : 2
  const handedIn = result.modules.filter((m) => !m.partial).length
  const open = result.modules.find((m) => m.partial)
  if (handedIn === planned) return null
  const answers = open ? `${open.asked} ${open.asked === 1 ? 'answer' : 'answers'}` : ''
  if (handedIn === 0) return `This test ended in its first module, after ${answers}. The count above is of those alone.`
  const so = `This test has ${handedIn} of its ${planned} modules.`
  return open ? `${so} It ended in the next one, after ${answers}: they are below, and not in the count above.` : so
}

function ModuleLine({ module }: { module: SatResultModule }) {
  const { asked, right, rightLate, blank, limitSecs, usedSecs, partial } = module
  const late = limitSecs !== null && usedSecs > limitSecs ? usedSecs - limitSecs : 0
  return (
    <li data-sat-module={`${module.section}-${module.stage}`}>
      <p className="text-navy">
        <strong>Module {module.stage}</strong>: {right} of {asked} right{rightLate !== undefined ? ' in time' : ''}
        {partial ? ', not handed in' : ''}
      </p>
      {rightLate !== undefined && (
        <p className="text-navy">
          With extra time: {rightLate} of {asked}
        </p>
      )}
      <p className="text-sm text-navy/80">
        {[
          late > 0 ? `all ${minutesText(limitSecs ?? 0)}, and ${clockText(late)} of extra time` : `${clockText(usedSecs)}${limitSecs !== null ? ` of ${clockText(limitSecs)}` : ''} used`,
          blank > 0 ? `${blank} blank${rightLate !== undefined ? ' when the time was up' : ''}` : '',
        ]
          .filter(Boolean)
          .join(' · ')}
      </p>
      {module.route && <p className="mt-1 text-sm text-navy">{routeText(module.route)}</p>}
    </li>
  )
}

function SectionCard({ section, modules }: { section: SatResultModule['section']; modules: readonly SatResultModule[] }) {
  const titleId = useId()
  const whole = modules.filter((m) => !m.partial)
  const sum = (of: (m: SatResultModule) => number) => whole.reduce((n, m) => n + of(m), 0)
  const answered = sum((m) => m.asked - m.blank)
  // The pace of the time the test gives: extra time stays out, as in the count.
  const pace = answered > 0 ? Math.round(sum((m) => Math.min(m.usedSecs, m.limitSecs ?? m.usedSecs)) / answered) : null
  return (
    <section aria-labelledby={titleId} className={card} data-sat-section={section}>
      <h2 id={titleId} className="text-lg font-semibold text-navy">
        {SECTION_TITLE[section]}
        {whole.length > 1 && `: ${sum((m) => m.right)} of ${sum((m) => m.asked)}`}
      </h2>
      <ul className="space-y-3">
        {modules.map((m) => (
          <ModuleLine key={m.stage} module={m} />
        ))}
      </ul>
      {pace !== null && (
        <p className="text-sm text-navy/80">
          About {pace} seconds for each question you answered. The test gives you about {PACE_SECS[section]}.
        </p>
      )}
    </section>
  )
}

export function TestSummary({ result }: { result: SatResult }) {
  const asked = result.modules.reduce((n, m) => n + m.asked, 0)
  const filled = result.modules.reduce((n, m) => n + (m.filled ?? 0), 0)
  const stopped = stoppedText(result)
  const lines = [
    stopped,
    awayText(result),
    // Counted when the modules were drawn: one she never began may be in it.
    result.seenBefore > 0
      ? `You had met ${stopped ? `up to ${Math.min(result.seenBefore, asked)}` : result.seenBefore} of these ${questionsText(asked)} before, so the count may look a little better than it would on new ones.`
      : null,
    filled > 0
      ? `${questionsText(filled)} ${filled === 1 ? 'was' : 'were'} a little easier or harder than planned, because there were not enough new ones of the right level. The skills are the planned ones.`
      : null,
  ].filter((line) => line !== null)
  return (
    <div className="space-y-4" data-sat-summary="">
      {lines.length > 0 && (
        <div className="space-y-1 text-navy/80">
          {lines.map((line) => (
            <p key={line}>{line}</p>
          ))}
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-[repeat(auto-fit,minmax(16rem,1fr))]">
        {SECTION_ORDER.map((s) => ({ s, modules: result.modules.filter((m) => m.section === s) }))
          .filter((x) => x.modules.length > 0)
          .map(({ s, modules }) => (
            <SectionCard key={s} section={s} modules={modules} />
          ))}
      </div>
    </div>
  )
}

/** The mistakes with a name behind the wrong answers of a test, the most frequent first, each with its monster. */
export function NamedMistakes({ rows }: { rows: readonly SatResultRow[] }) {
  const titleId = useId()
  const counts = new Map<string, number>()
  for (const { p, void: gone } of rows) if (p !== undefined && !gone && p in ERROR_PATTERNS) counts.set(p, (counts.get(p) ?? 0) + 1)
  if (counts.size === 0) return null
  return (
    <section aria-labelledby={titleId} className={card} data-sat-mistakes="">
      <h2 id={titleId} className="text-lg font-semibold text-navy">
        Mistakes caught
      </h2>
      <ul className="space-y-2">
        {[...counts]
          .sort((a, b) => b[1] - a[1])
          .map(([id, n]) => (
            <li key={id} className="flex items-center gap-3">
              <span className="flex w-[36px] shrink-0 justify-center">{isMonster(id) && <MonsterArt id={id} size={36} />}</span>
              <span className="min-w-0 flex-1 text-navy">{ERROR_PATTERNS[id as ErrorPatternId].title}</span>
              <span className="shrink-0 font-semibold text-navy">
                {n}
                <span aria-hidden>×</span>
                <span className="sr-only"> {n === 1 ? 'time' : 'times'}</span>
              </span>
            </li>
          ))}
      </ul>
    </section>
  )
}

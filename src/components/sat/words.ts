/** Words the SAT screens share. */
import { getSatSkill } from '@/content/sat/skills'
import type { SatLevel, SatSection } from '@/content/sat/types'
import { PRACTICE_COUNT } from '@/session/sat/plan'
import type { SatRunState } from '@/session/sat/run'
import type { SkillStat } from '@/session/sat/stats'
import type { SatResult } from '@/store'

export const SECTION_TITLE: Record<SatSection, string> = { math: 'Math', rw: 'Reading and Writing' }
export const LEVEL_WORD: Record<SatLevel, string> = { 1: 'easier', 2: 'medium', 3: 'harder' }

/** "4:07", and "1:02:09" from an hour on. */
export function clockText(secs: number): string {
  const s = Math.max(0, Math.floor(secs))
  const two = (n: number) => String(n).padStart(2, '0')
  return s >= 3600 ? `${Math.floor(s / 3600)}:${two(Math.floor(s / 60) % 60)}:${two(s % 60)}` : `${Math.floor(s / 60)}:${two(s % 60)}`
}

/** "about 1½ hours": halves up to ten, then whole ones. */
function aboutText(n: number, unit: string): string {
  const halves = n < 10 ? Math.round(n * 2) / 2 : Math.round(n)
  return `about ${Math.floor(halves)}${halves % 1 > 0 ? '½' : ''} ${unit}`
}

/** "40 seconds", "14 minutes", and for a test left overnight "about 11 hours" or "about 2 days". */
export function minutesText(secs: number): string {
  if (secs < 60) return `${Math.round(secs)} ${Math.round(secs) === 1 ? 'second' : 'seconds'}`
  const m = Math.round(secs / 60)
  if (m >= 36 * 60) return aboutText(m / (24 * 60), 'days')
  if (m >= 90) return aboutText(m / 60, 'hours')
  return `${m} ${m === 1 ? 'minute' : 'minutes'}`
}

export const questionsText = (n: number): string => `${n} ${n === 1 ? 'question' : 'questions'}`

/** "2 h 14 min", "64 min": how long something is allowed to take. */
export function limitText(secs: number): string {
  const m = Math.round(secs / 60)
  return m < 90 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 > 0 ? ` ${m % 60} min` : ''}`
}

/** "7 of last 12", "2 of 3 so far", "Not tried yet". */
export function lastText(s: Pick<SkillStat, 'asked' | 'right'>): string {
  if (s.asked === 0) return 'Not tried yet'
  return s.asked < 4 ? `${s.right} of ${s.asked} so far` : `${s.right} of last ${s.asked}`
}

/** What the button that redoes her misses gives: ten at a time. */
export function redoText(missed: number): string {
  if (missed === 1) return 'Redo the one I missed'
  return missed > PRACTICE_COUNT ? `Redo ${PRACTICE_COUNT} of the ${missed} I missed` : `Redo the ${missed} I missed`
}

/** A test without an answer in it, but with a module handed in: that is a result all the same. */
export function handedInText(run: Pick<SatRunState, 'modules'>): string {
  const n = run.modules.filter((m) => m.done).length
  return `You handed in ${n === 1 ? 'module 1' : `${n} modules`} with no answers`
}

type Kinded = Pick<SatRunState | SatResult, 'kind'> & { modules: readonly { section: SatSection }[] }

/** What a run is called: "Quick 10, Math", "Percentages", "What I missed". */
export function runTitle(run: Kinded, skill?: string): string {
  const sections = [...new Set(run.modules.map((m) => m.section))]
  const one = sections.length === 1 ? SECTION_TITLE[sections[0]!] : null
  switch (run.kind) {
    case 'quick':
      return one ? `Quick 10, ${one}` : 'Quick 10'
    case 'skill':
      return (skill && getSatSkill(skill)?.title) || 'One skill'
    case 'missed':
      return 'What I missed'
    case 'section':
      return one ? `Practice test, ${one}` : 'Practice test'
    case 'full':
      return 'Full practice test'
    case 'earlier':
      return 'Earlier practice set'
  }
}

/**
 * Right and asked over the whole result. A module she ended a test in is left out: it has only the questions she answered.
 * When it is all there is, it is what counts.
 */
export function totals(result: Pick<SatResult, 'modules'>): { right: number; asked: number; blank: number } {
  const whole = result.modules.filter((m) => !m.partial)
  const sum = (of: (m: SatResult['modules'][number]) => number) => (whole.length > 0 ? whole : result.modules).reduce((n, m) => n + of(m), 0)
  return { right: sum((m) => m.right), asked: sum((m) => m.asked), blank: sum((m) => m.blank) }
}

/** "7 of 10 right"; a set from before SAT practice counted first tries. */
export function scoreText(result: Pick<SatResult, 'modules' | 'kind'>): string {
  const { right, asked } = totals(result)
  return `${right} of ${asked} right${result.kind === 'earlier' ? ' first try' : ''}`
}

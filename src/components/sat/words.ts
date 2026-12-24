/** Words the SAT screens share. */
import { getSatSkill } from '@/content/sat/skills'
import type { SatLevel, SatSection } from '@/content/sat/types'
import type { SatRunState } from '@/session/sat/run'
import type { SatResult } from '@/store'

export const SECTION_TITLE: Record<SatSection, string> = { math: 'Math', rw: 'Reading and Writing' }
export const LEVEL_WORD: Record<SatLevel, string> = { 1: 'easier', 2: 'medium', 3: 'harder' }

/** "4:07", and "1:02:09" from an hour on. */
export function clockText(secs: number): string {
  const s = Math.max(0, Math.floor(secs))
  const two = (n: number) => String(n).padStart(2, '0')
  return s >= 3600 ? `${Math.floor(s / 3600)}:${two(Math.floor(s / 60) % 60)}:${two(s % 60)}` : `${Math.floor(s / 60)}:${two(s % 60)}`
}

/** "about 2 minutes", "40 seconds". */
export function minutesText(secs: number): string {
  if (secs < 60) return `${Math.round(secs)} ${Math.round(secs) === 1 ? 'second' : 'seconds'}`
  const m = Math.round(secs / 60)
  return `${m} ${m === 1 ? 'minute' : 'minutes'}`
}

export const questionsText = (n: number): string => `${n} ${n === 1 ? 'question' : 'questions'}`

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

/** Right and asked over the whole result. */
export function totals(result: Pick<SatResult, 'modules'>): { right: number; asked: number; blank: number } {
  const sum = (of: (m: SatResult['modules'][number]) => number) => result.modules.reduce((n, m) => n + of(m), 0)
  return { right: sum((m) => m.right), asked: sum((m) => m.asked), blank: sum((m) => m.blank) }
}

/** "7 of 10 right"; a set from before SAT practice counted first tries. */
export function scoreText(result: Pick<SatResult, 'modules' | 'kind'>): string {
  const { right, asked } = totals(result)
  return `${right} of ${asked} right${result.kind === 'earlier' ? ' first try' : ''}`
}

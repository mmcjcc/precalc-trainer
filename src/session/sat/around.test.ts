/** What the rest of the app makes of SAT practice: quests, sounds, titles, classes and mastery. */
import { afterEach, describe, expect, it } from 'vitest'
import { satMoment } from '@/components/juice/useJuice'
import { practicePath, skillTitle } from '@/components/rewards/words'
import { courseOfSkill, getCourse } from '@/content'
import { setSatGateForTests } from '@/content/sat/gate'
import { satSkillIds } from '@/content/sat/skills'
import { compact, inMasteryWindow } from '@/store/compaction'
import { addDays, computeRewards } from '@/store/rewards'
import { emptyRewards, type Ev } from '@/store/types'
import { questCount, questCourse, questSpecs } from '../quests'
import { cleanProblem, dayTime, questInput } from '../questTesting'

afterEach(() => setSatGateForTests(null))

const DAY = '2026-12-21'
const done = (i: number, ok: boolean, at = dayTime(DAY, 9, i)): Extract<Ev, { t: 'problem_done' }> => ({
  t: 'problem_done',
  at,
  attemptId: `r.0.${i}`,
  skill: 'sat:geo.circles',
  moduleId: 'sat',
  steps: 0,
  firstTryRate: ok ? 1 : 0,
  hints: 0,
  revealed: 0,
  finalCorrect: ok,
  mode: 'normal',
  secs: 60,
})

describe('quests', () => {
  it('"finish problems" counts a SAT question only when it is right', () => {
    const events = [done(0, true), done(1, false), done(2, true), ...cleanProblem('p', dayTime(DAY, 12), 1)]
    const awards = computeRewards(events, emptyRewards(), 60).awards
    expect(questCount({ kind: 'problems', target: 5 }, DAY, { events, awards }, new Set())).toBe(3)
  })
  it('"a type you have not mastered" is not a SAT question: no skill of it is ever mastered', () => {
    const events = [done(0, true)]
    const awards = computeRewards(events, emptyRewards(), 60).awards
    expect(questCount({ kind: 'unmastered', target: 1 }, DAY, { events, awards }, new Set())).toBe(0)
  })
  it('the SAT class is one when it is live, and asks for nothing its hub cannot start', () => {
    setSatGateForTests(false)
    expect(questCourse([], 'satrw')?.id).toBe('satrw')
    setSatGateForTests(true)
    expect(questCourse([], 'satrw')?.id).toBe('sat')
    const events = cleanProblem('p', dayTime(DAY, 9), 1)
    for (let i = 0; i < 60; i++) {
      const kinds = questSpecs(addDays(DAY, i), questInput(events, 60, { courseId: 'sat' })).map((q) => q.kind)
      expect(kinds).toHaveLength(3)
      expect(kinds).not.toContain('unmastered')
      expect(kinds).not.toContain('pathStop')
    }
  })
})

describe('sounds', () => {
  const answer: Ev = { t: 'final_answer', at: 1, attemptId: 'r.0.0', skill: 'sat:geo.circles', correct: false }
  it('one checked question is an answer, without the fanfare of a finished problem', () => {
    expect(satMoment([answer, done(0, false)])).toEqual({ heard: [answer], many: false })
  })
  it('homework sounds as it did, and a whole test is one finish', () => {
    const work = cleanProblem('p', 1, 1)
    expect(satMoment(work).heard).toEqual(work)
    expect(satMoment([answer, done(0, false), answer, done(1, true)])).toMatchObject({ many: true, heard: [done(0, false), done(1, true)] })
  })
})

describe('names and places', () => {
  it('every SAT skill has a title, a page and a class', () => {
    for (const id of satSkillIds()) {
      expect(skillTitle(`sat:${id}`)).not.toContain('sat:')
      expect(practicePath(`sat:${id}`)).toBe(`/sat/skill/${id}`)
      expect(courseOfSkill(`sat:${id}`)?.course.id).toBe(id.startsWith('rw.') ? 'satrw' : 'sat')
    }
    expect(practicePath('sat:nope')).toBeNull()
    expect(courseOfSkill('sat:nope')).toBeNull()
  })
  it('the class is called SAT Prep only once it is', () => {
    setSatGateForTests(false)
    expect(getCourse('sat')!.title).toBe('SAT Math Prep')
    setSatGateForTests(true)
    expect(getCourse('sat')!.title).toBe('SAT Prep')
  })
})

it('old SAT answers do not hold back the log: they are folded by age alone', () => {
  const now = dayTime(DAY, 12)
  const events = Array.from({ length: 10 }, (_, i) => done(i, true, now - 90 * 86_400_000 + i))
  expect(events.some(inMasteryWindow)).toBe(false)
  expect(compact(events, {}, now).events).toHaveLength(0)
})

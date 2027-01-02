import { useEffect, useId, useRef, useState } from 'react'
import { APP_NAME } from '@/appInfo'
import { focusPageHeading } from '@/components/PageAnnouncer'
import { BrandMark } from '@/components/today/BrandMark'
import { Chevron, ClassBadge } from '@/components/today/icons'
import { COURSES, unitsWithModules, type CourseDef } from '@/content'
import { satOpen } from '@/content/sat/gate'
import { classTypes } from '@/session/buildSet'
import { CALC_LABEL, type CalcId } from '@/shared/types'
import { useSettings, useStore } from '@/store'

/** The classes with problems, in Home's order. */
function readyCourses(): CourseDef[] {
  // One SAT class has both sections (pages/Home.tsx).
  return COURSES.filter((course) => classTypes(course).length > 0 && !(course.id === 'satrw' && satOpen()))
}

/** SAT practice: there is no class to keep up with, so the picker does not ask which unit it is on. */
function isTest(course: CourseDef): boolean {
  return course.id === 'sat' || course.id === 'satrw'
}

/** "Functions and their graphs, polynomial and rational functions, ...": what a class covers, from its units. */
export function courseBlurb(course: CourseDef): string {
  // One class for both sections, whose own units are math alone.
  if (course.id === 'sat' && satOpen()) return 'Math, and Reading and Writing: short sets, every skill, and timed practice tests'
  const units = unitsWithModules(course)
  if (units.length === 0) {
    return course.units.map((u) => u.title).join(', ')
  }
  // The test's domains are names: they keep their capitals.
  if (isTest(course)) return units.map((u) => u.title).join(', ')
  const titles = units.map((u, i) => (i === 0 ? u.title : u.title.charAt(0).toLowerCase() + u.title.slice(1)))
  return titles.join(', ')
}

const CALC_IDS = Object.keys(CALC_LABEL) as CalcId[]

/** The same choice as in Settings, saved as it is tapped. It has an answer from the start, so it can be left alone. */
function CalculatorChoice() {
  const calculator = useSettings().calculator
  const setSettings = useStore((s) => s.setSettings)
  const name = useId()
  return (
    <fieldset className="rounded-3xl bg-navy-50 p-4">
      <legend className="float-left w-full font-semibold text-navy">Which calculator do you use?</legend>
      <p className="clear-both pt-0.5 text-sm text-navy/80">Calculator steps show its keys. Not sure, or neither? Leave it: you can change it in Settings.</p>
      <div className="mt-2 grid grid-cols-2 gap-1 rounded-xl bg-white p-1">
        {CALC_IDS.map((id) => {
          const checked = calculator === id
          return (
            <label
              key={id}
              className={`flex min-h-11 cursor-pointer items-center justify-center gap-1 rounded-lg px-2 py-1 text-center text-sm font-semibold has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-gold ${
                checked ? 'bg-navy text-white' : 'text-navy hover:bg-navy-50'
              }`}
            >
              <input type="radio" name={name} value={id} checked={checked} onChange={() => setSettings({ calculator: id })} className="sr-only" />
              {checked && <span aria-hidden>✓</span>}
              {CALC_LABEL[id]}
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}

/**
 * The first screen for someone new, in both editions (no class chosen, nothing done yet): which calculator and which
 * class, then which unit her class is on (when the class has module units). It saves the choice the way Home's class and
 * unit buttons do (settings.courseId, unitByCourse), so Home opens on it and a first set comes from that unit. Home can
 * change both any time.
 */
export function Welcome() {
  const setSettings = useStore((s) => s.setSettings)
  const [course, setCourse] = useState<CourseDef | null>(null)
  const courses = readyCourses()

  // The two steps are one address: moving between them puts focus on the new step's heading, never on the first load.
  const step = useRef(course)
  useEffect(() => {
    if (step.current === course) return
    step.current = course
    focusPageHeading(true)
  }, [course])

  function choose(targetCourse: CourseDef, unitId?: string) {
    const current = useStore.getState().settings
    const resolvedUnit = unitId ?? targetCourse.units[0]?.id
    setSettings({
      courseId: targetCourse.id,
      unitByCourse: resolvedUnit ? { ...current.unitByCourse, [targetCourse.id]: resolvedUnit } : current.unitByCourse,
    })
  }

  function pickCourse(c: CourseDef) {
    const units = unitsWithModules(c)
    if (units.length === 0 || isTest(c)) choose(c, (units[0] ?? c.units[0])?.id)
    else setCourse(c)
  }

  if (!course) {
    return (
      <section aria-labelledby="welcome-title" className="mx-auto max-w-md space-y-5">
        {/* The first thing a new student sees: the app's colour and its mark, then two short questions. */}
        <header className="home-hero space-y-3">
          <BrandMark size={44} onDark />
          <h1 id="welcome-title" className="text-2xl font-bold text-white">
            Welcome to {APP_NAME}
          </h1>
          <p className="text-white/90">
            Practice that checks your work as you go and names a mistake the moment it happens.
          </p>
        </header>
        <CalculatorChoice />
        <h2 className="mb-2 text-lg font-semibold text-navy">Which class are you practicing for?</h2>
        <ul className="space-y-3">
          {courses.map((c) => (
            <li key={c.id}>
              <button
                type="button"
                onClick={() => pickCourse(c)}
                className="flex min-h-16 w-full items-center gap-3 rounded-3xl bg-navy-50 p-3 pr-4 text-left hover:bg-navy-100"
              >
                <ClassBadge courseId={c.id} />
                <span className="min-w-0 flex-1">
                  <span className="block text-lg font-semibold text-navy">{c.title}</span>
                  {/* What the class covers, all of it for a screen reader; the eye gets two lines. */}
                  <span className="line-clamp-2 text-sm text-navy/80">{courseBlurb(c)}</span>
                </span>
                <span className="text-navy">
                  <Chevron />
                </span>
              </button>
            </li>
          ))}
        </ul>
      </section>
    )
  }

  const units = unitsWithModules(course)
  return (
    <section aria-labelledby="welcome-unit-title" className="mx-auto max-w-md space-y-5">
      <header className="space-y-2">
        <button type="button" onClick={() => setCourse(null)} className="-ml-1 inline-flex min-h-11 items-center px-1 font-semibold text-navy">
          <span aria-hidden>←&nbsp;</span>Back
        </button>
        <h1 id="welcome-unit-title" className="text-2xl font-semibold text-navy">
          Which unit is your class on?
        </h1>
        <p className="text-navy/80">{course.title}. Your first set of problems comes from it, and you can change it any time on Home.</p>
      </header>
      {units[0] && (
        <button
          type="button"
          onClick={() => choose(course, units[0]!.id)}
          className="btn-chunky flex min-h-14 w-full items-center justify-center rounded-2xl bg-navy px-4 text-lg font-semibold text-white hover:bg-navy-600"
        >
          Not sure? Start at the beginning
        </button>
      )}
      <ul className="space-y-2">
        {units.map((u) => (
          <li key={u.id}>
            <button
              type="button"
              onClick={() => choose(course, u.id)}
              aria-label={`${u.label}: ${u.title}`}
              className="block min-h-14 w-full rounded-2xl bg-navy-50 px-4 py-2.5 text-left text-navy hover:bg-navy-100"
            >
              <span className="block text-xs font-bold uppercase tracking-wide text-navy/80">{u.label}</span>
              <span className="block font-semibold leading-snug">{u.title}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}

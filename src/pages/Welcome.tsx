import { useState } from 'react'
import { COURSES, unitsWithModules, type CourseDef } from '@/content'
import { satOpen } from '@/content/sat/gate'
import { classTypes } from '@/session/buildSet'
import { useStore } from '@/store'

/** The classes with problems, in Home's order. */
function readyCourses(): CourseDef[] {
  // One SAT class has both sections (pages/Home.tsx).
  return COURSES.filter((course) => classTypes(course).length > 0 && !(course.id === 'satrw' && satOpen()))
}

/** "Functions and their graphs, polynomial and rational functions, ...": what a class covers, from its units. */
export function courseBlurb(course: CourseDef): string {
  const units = unitsWithModules(course)
  if (units.length === 0) {
    return course.units.map((u) => u.title).join(', ')
  }
  const titles = units.map((u, i) => (i === 0 ? u.title : u.title.charAt(0).toLowerCase() + u.title.slice(1)))
  return titles.join(', ')
}

/**
 * The store app's first screen for someone new (no class chosen, nothing done yet): which class, then which unit her
 * class is on (when the class has module units). It saves the choice the way Home's class and unit buttons do
 * (settings.courseId, unitByCourse), so Home opens on it and a first set comes from that unit. Home can change both any time.
 */
export function Welcome() {
  const setSettings = useStore((s) => s.setSettings)
  const [course, setCourse] = useState<CourseDef | null>(null)
  const courses = readyCourses()

  function choose(targetCourse: CourseDef, unitId?: string) {
    const current = useStore.getState().settings
    const resolvedUnit = unitId ?? targetCourse.units[0]?.id
    setSettings({
      courseId: targetCourse.id,
      unitByCourse: resolvedUnit ? { ...current.unitByCourse, [targetCourse.id]: resolvedUnit } : current.unitByCourse,
    })
  }

  function pickCourse(c: CourseDef) {
    if (unitsWithModules(c).length === 0) {
      choose(c, c.units[0]?.id)
      return
    }
    setCourse(c)
  }

  if (!course) {
    return (
      <section aria-labelledby="welcome-title" className="mx-auto max-w-md space-y-5">
        <header className="space-y-2">
          <h1 id="welcome-title" className="text-2xl font-semibold text-navy">
            Welcome to Math Trainer
          </h1>
          <p className="text-navy/80">
            Practice that checks every line you write and names the mistake the moment it happens. Which class are you
            practicing for?
          </p>
        </header>
        <ul className="space-y-3">
          {courses.map((c) => (
            <li key={c.id}>
              <button
                type="button"
                onClick={() => pickCourse(c)}
                className="flex min-h-16 w-full flex-col items-start gap-1 rounded-2xl border-2 border-navy-100 bg-white px-4 py-3 text-left hover:border-navy hover:bg-navy-50"
              >
                <span className="text-lg font-semibold text-navy">{c.title}</span>
                <span className="text-sm text-navy/80">{courseBlurb(c)}</span>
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
      <ul className="space-y-2">
        {units.map((u) => (
          <li key={u.id}>
            <button
              type="button"
              onClick={() => choose(course, u.id)}
              aria-label={`${u.label}: ${u.title}`}
              className="flex min-h-14 w-full items-center gap-2 rounded-2xl border-2 border-navy-100 bg-white px-4 py-2 text-left font-semibold text-navy hover:border-navy hover:bg-navy-50"
            >
              <span className="shrink-0">{u.label}</span>
              <span aria-hidden className="text-navy/40">
                ·
              </span>
              <span className="font-medium">{u.title}</span>
            </button>
          </li>
        ))}
      </ul>
      {units[0] && (
        <button type="button" onClick={() => choose(course, units[0]!.id)} className="inline-flex min-h-11 items-center font-semibold text-navy underline">
          Not sure? Start at the beginning
        </button>
      )}
    </section>
  )
}

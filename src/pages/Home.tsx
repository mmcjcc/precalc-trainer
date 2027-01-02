import { Suspense, useCallback, useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { APP_NAME } from '@/appInfo'
import { A2HSCard } from '@/components/A2HSCard'
import { focusPageHeading } from '@/components/PageAnnouncer'
import { SaveNotice } from '@/components/SaveNotice'
import { STORE } from '@/edition'
import { ErrorBoundary } from '@/components/ErrorBoundary'
import { PageScreen } from '@/components/ErrorScreens'
import { UnitPath } from '@/components/path/UnitPath'
import { TodayHero, TodayTasks } from '@/components/rewards/TodayCard'
import { SatContinueCard } from '@/components/sat/ContinueCard'
import { SatNotice } from '@/components/sat/SatNotice'
import { ResumeSetCard, StartSetButton } from '@/components/set/TodaySet'
import { StickyColumn } from '@/components/StickyColumn'
import { BrandMark } from '@/components/today/BrandMark'
import { ClassSwitcher } from '@/components/today/ClassSwitcher'
import { Chevron, ClassBadge, Icon, IconBadge } from '@/components/today/icons'
import { UnitCard } from '@/components/today/UnitCard'
import { UnitPicker } from '@/components/today/UnitPicker'
import { useBreakpoint } from '@/components/useBreakpoint'
import {
  COURSES,
  courseOfModule,
  courseOfSkill,
  DEFAULT_SAT_REVIEW_COUNT,
  getModule,
  getReview,
  unitReviewId,
  getTemplate,
  hasModule,
  modulesInUnit,
  randomSeed,
  SAT_DOMAIN_REVIEW_COUNT,
  SAT_DOMAINS,
  SAT_PRACTICE_REVIEW_ID,
  SAT_REVIEW_COUNTS,
  skillsInDomain,
  shownUnits,
  unitsWithModules,
  type CourseDef,
  type ModuleDef,
  type SatDomainDef,
  type SatReviewCount,
  type TemplateDef,
  type UnitDef,
} from '@/content'
import { satOpen } from '@/content/sat/gate'
import {
  createReviewSession,
  loadReview,
  SAT_FULL_MODULE_COUNT,
  SAT_FULL_MODULE_MINUTES,
  satTimerMinutes,
  saveReview,
} from '@/pages/review/session'
import { lazyRetry } from '@/lazyRetry'
import { prefetchAround, prefetchClass } from '@/pages/prefetch'
import { startSet } from '@/pages/set/startSet'
import { attemptListed } from '@/problem/attemptListed'
import { attemptPath } from '@/problem/ownUrl'
import { stepByStepModule } from '@/problem/solveStyle'
import { defaultKnobs, flagsFromKnobs, problemPath } from '@/problem/url'
import { loadActiveSet, resumePosition, resumeSet, sameSetProblem, setFinished, type ActiveSet } from '@/session/activeSet'
import { classTypes, setSizeFor } from '@/session/buildSet'
import { defaultUnit, isNewStudent, startsAtFirstUnit } from '@/session/firstRun'
import {
  mastery,
  pickWeakSpot,
  relativeDays,
  useAttempt,
  useDrillAccuracy,
  useEvents,
  useRewardsOn,
  useSettings,
  useStore,
  weakSpotWeights,
  type Attempt,
  type Ev,
} from '@/store'
import { useTutorStatus } from '@/tutor/useTutorStatus'
import { Welcome } from './Welcome'

const SatHub = lazyRetry(() => import('./sat/SatHub'), 'SatHub')

function percent(rate: number): string {
  return `${Math.round(rate * 100)}%`
}

/**
 * An action's look on Home: outlined. The page has one filled action, "Start a set", in gold on the Today card
 * (docs/progress/phone-look.md); everything else is quiet beside it, in both layouts.
 */
const QUIET = 'border border-navy-100 bg-white text-navy hover:bg-navy-50'

/** A fresh seed with the template's default difficulty. */
function randomProblemPath(moduleId: string, template: TemplateDef): string {
  return problemPath(moduleId, template.id, randomSeed(), flagsFromKnobs(defaultKnobs(template.knobs)))
}

function templateTitle(moduleId: string, templateId: string): string {
  if (!hasModule(moduleId)) return templateId
  try {
    return getTemplate(moduleId, templateId).title
  } catch {
    return templateId
  }
}

/** Home has one SAT class with both sections: work, a link or a choice in the reading class opens it too. */
function homeClass(id: string): string {
  return id === 'satrw' && satOpen() ? 'sat' : id
}

/** Courses that have something to practise. A course with no problem types stays hidden. */
function visibleCourses(): CourseDef[] {
  return COURSES.filter((course) => homeClass(course.id) === course.id && (unitsWithModules(course).length > 0 || classTypes(course).length > 0))
}

function eventCourseId(event: Ev): string | null {
  if (event.t === 'problem_done') {
    const byModule = courseOfModule(event.moduleId)
    if (byModule) return byModule.course.id
  }
  return 'skill' in event ? (courseOfSkill(event.skill)?.course.id ?? null) : null
}

/** Class of the latest event that belongs to a registered module, if there is one. */
function latestClassId(events: Ev[]): string | null {
  let bestAt = Number.NEGATIVE_INFINITY
  let bestIndex = -1
  let bestId: string | null = null
  for (let index = 0; index < events.length; index++) {
    const event = events[index]!
    const id = eventCourseId(event)
    if (!id) continue
    if (bestId === null || event.at > bestAt || (event.at === bestAt && index > bestIndex)) {
      bestAt = event.at
      bestIndex = index
      bestId = id
    }
  }
  return bestId
}

function resolveSelection(input: {
  routeCourseId?: string
  routeUnitId?: string
  courseId?: string
  unitByCourse?: Record<string, string>
  events: Ev[]
  fromTheFirst: boolean
}): { course: CourseDef; unit: UnitDef } | null {
  const courses = visibleCourses()
  if (courses.length === 0) return null
  const find = (id: string | null | undefined) => (id ? courses.find((c) => c.id === homeClass(id)) : undefined)
  const routeCourse = find(input.routeCourseId)
  const savedCourse = find(input.courseId)
  const course = routeCourse ?? savedCourse ?? find(latestClassId(input.events)) ?? courses[0]!
  const routeUnit = routeCourse && input.routeUnitId ? shownUnits(course).find((u) => u.id === input.routeUnitId) : undefined
  const savedUnitId = input.unitByCourse?.[course.id]
  const savedUnit = savedUnitId ? shownUnits(course).find((u) => u.id === savedUnitId) : undefined
  // A deep link's unit wins. An unknown unit id is ignored and the saved (or default) unit is used.
  const unit = routeUnit ?? savedUnit ?? defaultUnit(course, input.fromTheFirst)
  return { course, unit }
}

function courseTemplates(course: CourseDef): { module: ModuleDef; template: TemplateDef }[] {
  const out: { module: ModuleDef; template: TemplateDef }[] = []
  if (unitsWithModules(course).length > 0) {
    for (const unit of course.units) {
      for (const module of modulesInUnit(unit)) {
        for (const template of module.templates) out.push({ module, template })
      }
    }
    return out
  }
  for (const ct of classTypes(course)) {
    if (!hasModule(ct.moduleId)) continue
    const module = getModule(ct.moduleId)
    const template = module.templates.find((t) => t.id === ct.templateId)
    if (template) out.push({ module, template })
  }
  return out
}

function ContinueCard({ attempt }: { attempt: Attempt }) {
  const k = attempt.steps.length
  // Her own problem reopens on its own route (`/own/...`), named as hers.
  const href = attemptPath(attempt)
  const last = Date.parse(attempt.lastActiveAt)
  const titleId = useId()
  return (
    <section aria-labelledby={titleId} className="rounded-2xl border border-gold bg-gold-100 p-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-gold-text">Pick up where you left off</p>
      <h2 id={titleId} className="mt-1 text-lg font-semibold text-navy">
        {attempt.own !== undefined ? `Your own problem · ${templateTitle(attempt.moduleId, attempt.templateId)}` : templateTitle(attempt.moduleId, attempt.templateId)}
      </h2>
      <p className="mt-1 text-sm text-navy/80">
        {k === 0 ? 'Not started yet' : `${k} ${k === 1 ? 'step' : 'steps'} done`}
        {Number.isFinite(last) ? ` · ${k === 0 ? 'opened' : 'last worked on'} ${relativeDays(last)}` : ''}
      </p>
      <Link to={href} className={`mt-3 inline-flex min-h-11 items-center gap-1 rounded-xl px-4 font-semibold ${QUIET}`}>
        Continue <span aria-hidden>→</span>
      </Link>
    </section>
  )
}

/** Hidden unless the tutor is configured, the same rule as the Ask tab on a problem. */
function AskAnythingCard() {
  const tutor = useTutorStatus()
  if (!tutor.status?.configured) return null
  return (
    <Link to="/ask" className="flex min-h-14 items-center gap-3 rounded-3xl bg-navy-50 p-2.5 pr-4 text-navy hover:bg-navy-100">
      <IconBadge tone="navy" small>
        <Icon name="chat" size={20} />
      </IconBadge>
      <span className="min-w-0 flex-1 font-semibold">Ask about any problem: type a problem from your homework</span>
      <Chevron />
    </Link>
  )
}

/** A tile under the unit (the phone's Practice page, the tablet layout's class column): two stand side by side, one alone takes the row. */
const TILE = 'flex min-h-24 w-full flex-col items-start gap-1.5 rounded-3xl bg-navy-50 p-4 text-left text-navy hover:bg-navy-100 only:col-span-2'

/** One problem from the selected class, most often of a type that trips her up: a tile, beside the unit's review. */
function WeakSpots({ course }: { course: CourseDef }) {
  const events = useEvents()
  const navigate = useNavigate()
  const entries = useMemo(() => courseTemplates(course), [course])
  const weakest = useMemo(() => {
    let best: { title: string; rate: number } | null = null
    for (const { template } of entries) {
      const info = mastery(events, template.id)
      // A type she gets right every time is not a weak spot, mastered or not.
      if (info.rate === null || info.mastered || info.rate >= 1) continue
      if (!best || info.rate < best.rate) best = { title: template.title, rate: info.rate }
    }
    return best
  }, [entries, events])

  if (entries.length === 0) return null

  function go() {
    const weights = weakSpotWeights(
      events,
      entries.map((e) => e.template.id),
    )
    const skill = pickWeakSpot(weights, Math.random())
    const entry = entries.find((e) => e.template.id === skill) ?? entries[0]!
    navigate(randomProblemPath(entry.module.id, entry.template))
  }

  return (
    <button type="button" onClick={go} data-weak-spots="" className={TILE}>
      <IconBadge tone="coral" small>
        <Icon name="target" size={20} />
      </IconBadge>
      <span className="block font-semibold">Practice weak spots</span>
      <span className="block text-sm text-navy/80">{weakest ? `Hardest lately: ${weakest.title}` : 'A problem of a type that trips you up'}</span>
    </button>
  )
}

function DrillSummary() {
  const acc = useDrillAccuracy()
  if (acc.denominator === 0 || acc.rate === null) {
    return <span className="block text-sm text-navy/80">Not started — ten quick “legal or illegal?” calls at a time.</span>
  }
  return (
    <span className="block text-sm text-navy">
      Drill so far:{' '}
      <strong>
        {acc.numerator} of {acc.denominator} right
      </strong>{' '}
      ({percent(acc.rate)})
    </span>
  )
}

/** The unit's mixed review (a set for the unit's test): a tile, beside the weak spots. */
function ReviewCard({ reviewId, unitLabel }: { reviewId: string; unitLabel: string }) {
  const review = getReview(reviewId)
  const session = useMemo(() => (review ? loadReview(review.id) : null), [review])
  if (!review) return null
  const inProgress = session != null && session.index < session.problems.length
  const finished = session != null && session.index >= session.problems.length
  return (
    <Link to={`/review/${review.id}`} data-unit-review="" className={TILE}>
      <IconBadge tone="gold" small>
        <Icon name="flag" size={20} />
      </IconBadge>
      <span className="block font-semibold">{review.title}</span>
      <span className="block text-sm text-navy/80">
        {inProgress ? `Continue: problem ${session.index + 1} of ${session.problems.length}` : finished ? 'See the last set' : `A mixed set for the ${unitLabel} test`}
      </span>
    </Link>
  )
}

function SatPracticeSetCard() {
  const navigate = useNavigate()
  const settings = useSettings()
  const saved = useMemo(() => loadReview(SAT_PRACTICE_REVIEW_ID), [])
  const [count, setCount] = useState<SatReviewCount>(DEFAULT_SAT_REVIEW_COUNT)
  const [timed, setTimed] = useState<boolean>(settings.testMode)
  const titleId = useId()
  const timedLabelId = useId()
  const timedDescId = useId()
  const targetMins = satTimerMinutes(count)
  const inProgress = saved != null && saved.index < saved.problems.length

  function startMixedSet() {
    const session = createReviewSession(SAT_PRACTICE_REVIEW_ID, { count, timed })
    saveReview(session)
    navigate(`/review/${SAT_PRACTICE_REVIEW_ID}`)
  }

  return (
    <section aria-labelledby={titleId} data-sat-practice-set="" className="space-y-4 rounded-2xl border border-coral bg-white p-4">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-coral-700">Mixed practice</p>
        <h2 id={titleId} className="mt-1 text-xl font-semibold text-navy">
          SAT practice set
        </h2>
        <p className="mt-1 text-sm text-navy/80">
          8, 12 or 22 problems drawn from all four domains weighted like the test (35% Algebra, 35% Advanced Math, 15%
          Problem-Solving and Data Analysis, 15% Geometry and Trigonometry, with at least one problem from each domain).
        </p>
      </div>

      <fieldset>
        <legend className="text-sm font-semibold text-navy">How many problems</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {SAT_REVIEW_COUNTS.map((n) => {
            const checked = count === n
            return (
              <label
                key={n}
                className={`flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-xl px-4 text-base font-semibold has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-gold ${
                  checked ? 'bg-navy text-white' : 'border border-navy-100 bg-white text-navy hover:bg-navy-50'
                }`}
              >
                <input
                  type="radio"
                  name="sat-practice-count"
                  value={n}
                  checked={checked}
                  onChange={() => setCount(n)}
                  className="sr-only"
                />
                {n}
              </label>
            )
          })}
        </div>
      </fieldset>

      <div className="flex items-start justify-between gap-4 border-t border-navy-100 pt-3">
        <div className="min-w-0">
          <p id={timedLabelId} className="font-semibold text-navy">
            Optional timer
          </p>
          <p id={timedDescId} className="mt-0.5 text-sm text-navy/80">
            {targetMins} minutes for {count} problems
            {count < SAT_FULL_MODULE_COUNT
              ? `, scaled from the test's ${SAT_FULL_MODULE_MINUTES} minutes for ${SAT_FULL_MODULE_COUNT}`
              : ', as on the test'}
            . The timer only shows the time; it never stops you.
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={timed}
          aria-labelledby={timedLabelId}
          aria-describedby={timedDescId}
          onClick={() => setTimed((v) => !v)}
          className={`min-h-11 min-w-20 shrink-0 rounded-full px-3 text-sm font-semibold ${
            timed ? 'bg-navy text-white hover:bg-navy-600' : 'border-2 border-navy-100 bg-white text-navy hover:bg-navy-50'
          }`}
        >
          {timed ? (
            <>
              <span aria-hidden>✓ </span>On
            </>
          ) : (
            'Off'
          )}
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={startMixedSet}
          className={`min-h-11 rounded-xl px-4 font-semibold ${QUIET}`}
        >
          Start SAT practice set
        </button>
        {inProgress && (
          <Link
            to={`/review/${SAT_PRACTICE_REVIEW_ID}`}
            className="inline-flex min-h-11 items-center rounded-xl border border-navy-100 bg-white px-4 font-semibold text-navy hover:bg-navy-50"
          >
            Continue — problem {saved.index + 1} of {saved.problems.length}
          </Link>
        )}
      </div>
    </section>
  )
}

function SatDomainCard({ domain, selected }: { domain: SatDomainDef; selected: boolean }) {
  const navigate = useNavigate()
  const titleId = useId()
  const skills = useMemo(() => skillsInDomain(domain.id), [domain.id])

  function startDomainPractice() {
    const session = createReviewSession(domain.reviewId, {
      count: SAT_DOMAIN_REVIEW_COUNT,
      timed: false,
    })
    saveReview(session)
    navigate(`/review/${domain.reviewId}`)
  }

  return (
    <section
      aria-labelledby={titleId}
      data-sat-domain={domain.id}
      data-selected-domain={selected ? 'true' : undefined}
      className={`space-y-3 rounded-2xl border bg-white p-4 ${selected ? 'border-navy' : 'border-navy-100'}`}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id={titleId} className="text-lg font-semibold text-navy">
          {domain.title}
        </h2>
        <span className="text-sm font-semibold text-coral-700">{domain.shareLabel} of the test</span>
      </div>

      <ul aria-label={`${domain.title} skills`} className="divide-y divide-navy-100">
        {skills.map((skill) => (
          <li key={skill.id} data-sat-skill={skill.id} className="flex items-center justify-between gap-3 py-2 text-sm">
            <span className="text-navy">{skill.title}</span>
            {/* These sets draw on the class lessons, and no class teaches this one. */}
            {skill.types.length === 0 && <span className="shrink-0 text-xs text-navy/80">Not in these sets</span>}
          </li>
        ))}
      </ul>

      <button
        type="button"
        onClick={startDomainPractice}
        className={`min-h-11 rounded-xl px-4 font-semibold ${QUIET}`}
      >
        Practice {domain.title}
      </button>
    </section>
  )
}

function SatPrepSection({ selectedUnitId }: { selectedUnitId: string }) {
  const headerId = useId()

  // A container: when the class column is wide enough (a desktop window), the About and practice-set cards sit
  // side by side and the four domain cards go two by two; on a phone or a tablet everything stays one column.
  return (
    <div className="@container space-y-4" data-sat-home="">
      <div className="grid gap-4 @4xl:grid-cols-2">
        <section aria-labelledby={headerId} className="space-y-2 rounded-2xl border border-navy-100 bg-white p-4">
          <h2 id={headerId} className="text-lg font-semibold text-navy">
            About the SAT Math section
          </h2>
          <p className="text-sm text-navy/80">
            The digital SAT&apos;s math section is 44 questions in 70 minutes, in two adaptive modules of 22 questions
            and 35 minutes each, with a Desmos calculator and a reference sheet throughout. About three quarters of the
            questions are multiple choice and a quarter are typed answers. They cover four content domains: Algebra
            (about 35%), Advanced Math (about 35%), Problem-Solving and Data Analysis (about 15%), and Geometry and
            Trigonometry (about 15%).
          </p>
        </section>

        <SatPracticeSetCard />
      </div>

      <div className="grid gap-4 @4xl:grid-cols-2" data-sat-domains="">
        {SAT_DOMAINS.map((domain) => (
          <SatDomainCard key={domain.id} domain={domain} selected={domain.unitId === selectedUnitId} />
        ))}
      </div>
    </div>
  )
}

/**
 * "Topics in this unit", under the path: a compact list of links to each module page, where the rule cards, every
 * type with its difficulty, and the mastery explanation stay. The properties drill (no problem types, so no stretch of
 * the path) is here too, with how the drill is going.
 */
function UnitModules({ modules }: { modules: ModuleDef[] }) {
  const titleId = useId()
  const drillId = useId()
  return (
    <section aria-labelledby={titleId} className="space-y-2" data-unit-modules="">
      <h2 id={titleId} className="text-lg font-semibold text-navy">
        Topics in this unit
      </h2>
      <ul className="grid gap-2 sm:grid-cols-2">
        {modules.map((m) => {
          const drill = m.id === 'propertiesDrill'
          return (
            <li key={m.id}>
              <Link
                to={`/m/${m.id}`}
                aria-label={m.title}
                aria-describedby={drill ? drillId : undefined}
                className="flex min-h-12 items-center justify-between gap-3 rounded-xl border border-navy-100 bg-white px-4 py-2 text-navy hover:bg-navy-50"
              >
                <span className="min-w-0">
                  <span className="block font-semibold">{m.title}</span>
                  {drill && (
                    <span id={drillId} className="block">
                      <DrillSummary />
                    </span>
                  )}
                </span>
                <span aria-hidden className="shrink-0 text-lg">
                  ›
                </span>
              </Link>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

/**
 * Home, or for someone new (no class chosen, nothing done yet) the first-run picker: which calculator, which class, then
 * which unit (pages/Welcome.tsx). A /c/... link chooses the class itself, so it never shows the picker.
 */
export function Home() {
  const { courseId: routeCourseId } = useParams()
  const firstRun = useStore(isNewStudent)
  const welcome = firstRun && !routeCourseId
  // Her last choice in the picker opens Home on the same address: focus goes to its heading, as after a navigation.
  const before = useRef(welcome)
  useEffect(() => {
    if (before.current && !welcome) focusPageHeading(true)
    before.current = welcome
  }, [welcome])
  // She has no class yet: the small pages. HomeScreen asks for the class it shows.
  useEffect(() => {
    if (welcome) prefetchAround(undefined)
  }, [welcome])
  return welcome ? <Welcome /> : <HomeScreen />
}

function HomeScreen() {
  const attempt = useAttempt()
  const events = useEvents()
  const settings = useSettings()
  const setSettings = useStore((s) => s.setSettings)
  const rewards = useRewardsOn()
  const navigate = useNavigate()
  const { courseId: routeCourseId, unitId: routeUnitId } = useParams()
  const { pathname } = useLocation()
  const plainHeroId = useId()
  const fromTheFirst = useStore(startsAtFirstUnit)
  // On a phone Home is two pages (docs/progress/phone-look.md): today (`/`: one card with the day's goal and "Start a
  // set", what she can resume, her unit in a few lines, the quests and the mistakes) and the class (`/c...`, the Practice
  // tab: the units, the path, the topics). The tablet layout has both side by side on either address.
  const phone = useBreakpoint() === 'mobile'
  const classPage = pathname === '/c' || pathname.startsWith('/c/')
  // The set she left (read once per visit: the set page is where it changes).
  const [activeSet] = useState<ActiveSet | null>(() => {
    const set = loadActiveSet()
    return set && !setFinished(set) ? set : null
  })

  const remember = useCallback(
    (courseId: string, unitId: string) => {
      const current = useStore.getState().settings
      if (current.courseId === courseId && current.unitByCourse?.[courseId] === unitId) return
      setSettings({
        courseId,
        unitByCourse: { ...current.unitByCourse, [courseId]: unitId },
      })
    },
    [setSettings],
  )

  // A real /c/:courseId link is remembered. An unknown id is ignored (Home falls back, no error page).
  useEffect(() => {
    if (!routeCourseId || !visibleCourses().some((c) => c.id === homeClass(routeCourseId))) return
    const current = useStore.getState().settings
    const sel = resolveSelection({
      routeCourseId,
      routeUnitId,
      courseId: current.courseId,
      unitByCourse: current.unitByCourse,
      events: useStore.getState().events,
      fromTheFirst: startsAtFirstUnit(useStore.getState()),
    })
    if (!sel || sel.course.id !== homeClass(routeCourseId)) return
    remember(sel.course.id, sel.unit.id)
  }, [routeCourseId, routeUnitId, remember])

  const selection = resolveSelection({
    routeCourseId,
    routeUnitId,
    courseId: settings.courseId,
    unitByCourse: settings.unitByCourse,
    events,
    fromTheFirst,
  })

  const shownClass = selection?.course.id
  useEffect(() => {
    if (shownClass) prefetchClass(shownClass)
  }, [shownClass])

  if (!selection) {
    return <p className="text-navy">No classes are ready yet.</p>
  }
  const { course, unit } = selection
  const courses = visibleCourses()
  const modules = modulesInUnit(unit)
  const isSat = course.id === 'sat'
  // The new SAT practice in place of the old sets: its hub has its own way to start, so nothing here starts a class set.
  const satHub = isSat && satOpen()
  const satSection = (routeCourseId ?? settings.courseId ?? latestClassId(events)) === 'satrw' ? 'rw' : 'both'
  const reviewId = isSat ? undefined : unitReviewId(unit)

  function selectCourse(id: string) {
    const next = courses.find((c) => c.id === id)
    if (!next) return
    const saved = useStore.getState().settings.unitByCourse?.[id]
    const nextUnit = shownUnits(next).find((u) => u.id === saved) ?? defaultUnit(next, fromTheFirst)
    remember(next.id, nextUnit.id)
    if (routeCourseId !== undefined && (routeCourseId !== next.id || routeUnitId !== nextUnit.id)) {
      navigate(`/c/${next.id}/${nextUnit.id}`, { replace: true })
    }
  }

  function selectUnit(unitId: string) {
    remember(course.id, unitId)
    if (routeCourseId !== undefined && (routeCourseId !== course.id || routeUnitId !== unitId)) {
      navigate(`/c/${course.id}/${unitId}`, { replace: true })
    }
  }

  const setCount = setSizeFor(course)
  /** "Start a set": three problems for her from the selected class. It starts something, so no break here. */
  // One problem solved line by line: the unit's first step-by-step module (else the class's), a random type of it.
  const stepModule =
    modulesInUnit(unit).find((m) => stepByStepModule(m.id) && m.templates.length > 0) ??
    course.units.flatMap((u) => modulesInUnit(u)).find((m) => stepByStepModule(m.id) && m.templates.length > 0) ??
    (() => {
      const hit = classTypes(course).find((t) => t.steps && hasModule(t.moduleId))
      return hit && hasModule(hit.moduleId) ? getModule(hit.moduleId) : undefined
    })()

  function solveStepByStep() {
    if (!stepModule) return
    const template = stepModule.templates[Math.floor(Math.random() * stepModule.templates.length)]!
    navigate(randomProblemPath(stepModule.id, template))
  }

  function startASet() {
    // With no history in this class, the set comes from the unit Home shows (the first-run picker's choice).
    if (startSet(course, unit.id)) navigate('/set')
  }
  // The unfinished problem has a card of its own unless it is the set problem she is on ("Resume your set" is that).
  const attemptInSet = Boolean(
    activeSet && attempt && activeSet.status[activeSet.index] === 'pending' && sameSetProblem(attempt, activeSet.problems[activeSet.index]!),
  )
  const resumed = activeSet ? resumeSet(activeSet) : null

  // Home's one main action, in gold on the Today card. The exam's practice starts on its own page (the hub).
  const startButton = setCount > 0 && !satHub ? <StartSetButton count={setCount} onStart={startASet} /> : null
  const stepLink = startButton && stepModule && (
    <button
      type="button"
      onClick={solveStepByStep}
      data-step-link=""
      className="inline-flex min-h-11 w-full items-center justify-center font-semibold text-navy underline"
    >
      Or solve one problem step by step
    </button>
  )
  /**
   * Today (docs/progress/phone-look.md): one card in the primary colour with the day's goal, the streak, the week and
   * the page's one main action (`main`), then what she can go on with. The phone's Home page and the tablet layout's
   * left column are both made of it. `top`: the class, the way the layout shows it on the card.
   */
  const todayPart = (top: ReactNode, main: ReactNode) => (
    <>
      <SaveNotice />
      <div className="space-y-1">
        {rewards ? (
          <TodayHero top={top} restDays={!phone}>
            {main}
          </TodayHero>
        ) : main == null ? null : (
          // Rewards off: the card says what its button starts. With no button (the exam class in the tablet layout,
          // whose own page is beside it) there is nothing for it to say.
          <section aria-labelledby={plainHeroId} data-home-hero="" className="home-hero space-y-4">
            {top}
            <div className="space-y-1">
              <h2 id={plainHeroId} className="text-2xl font-bold text-white">
                Today’s practice
              </h2>
              <p className="text-sm text-white/90">Every line you write is checked as you go.</p>
            </div>
            {main}
          </section>
        )}
        {stepLink}
      </div>
      <SatContinueCard />
      {activeSet && resumed && <ResumeSetCard position={resumePosition(activeSet)} total={activeSet.problems.length} status={resumed.status} />}
      {/* A saved attempt this build cannot open (a retired module or template) is not offered (attemptListed.ts). */}
      {attempt && !attemptInSet && attemptListed(attempt) && <ContinueCard attempt={attempt} />}
    </>
  )
  // The class: which one and which unit, two things to practise in it, then the unit as a road and its topics. The
  // phone's Practice page and the tablet layout's right column.
  const classPart = (
    <>
      {/* A container: the class tiles follow this column's width, not the window's. */}
      <div className="@container space-y-3">
        {phone ? (
          // The phone: the class and the unit on one card, each a row that opens its list (a sheet).
          <div className="divide-y-2 divide-navy-100 overflow-hidden rounded-2xl border-2 border-navy-100 bg-white" data-class-unit="">
            <div>
              <ClassSwitcher courses={courses} course={course} onSelect={selectCourse} look="row" />
            </div>
            {!satHub && (
              <div>
                <UnitPicker course={course} unit={unit} onSelect={selectUnit} />
              </div>
            )}
          </div>
        ) : (
          <>
            {/* A wide screen has room for the classes themselves, one click each, with the class's picture: equal
                tiles, all in one row where the column is wide enough, two by two where it is not (a long name takes
                two lines). A row that scrolled sideways hid half of them behind a scroll bar. */}
            <div
              role="group"
              aria-label="Classes"
              className="grid grid-cols-2 gap-2 @[40rem]:auto-cols-fr @[40rem]:grid-flow-col @[40rem]:grid-cols-none"
            >
              {courses.map((c) => {
                const selected = c.id === course.id
                return (
                  <button
                    key={c.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => selectCourse(c.id)}
                    className={`flex min-h-12 w-full items-center gap-2.5 rounded-2xl py-1.5 pl-1.5 pr-3 text-left font-semibold leading-tight ${
                      selected ? 'bg-navy text-white' : 'bg-navy-50 text-navy hover:bg-navy-100'
                    }`}
                  >
                    <ClassBadge courseId={c.id} small />
                    <span className="min-w-0">{c.title}</span>
                  </button>
                )
              })}
            </div>
            {/* The unit is one row that opens the list of units (a dialog in this layout), each with how much of it is solid. */}
            {!satHub && (
              <div className="overflow-hidden rounded-2xl border-2 border-navy-100 bg-white" data-class-unit="">
                <UnitPicker course={course} unit={unit} onSelect={selectUnit} />
              </div>
            )}
          </>
        )}

        <AskAnythingCard />
      </div>

      {!satHub && (
        <div className="grid grid-cols-2 gap-3" data-class-actions="">
          <WeakSpots course={course} />
          {reviewId && <ReviewCard reviewId={reviewId} unitLabel={unit.label} />}
        </div>
      )}

      {satHub ? (
        // A boundary of its own: when the hub or its questions do not load, the classes above stay, to choose another.
        <ErrorBoundary resetKey={satSection} fallback={(error, reset) => <PageScreen error={error} reset={reset} />}>
          <Suspense fallback={<p role="status">Getting the practice questions…</p>}>
            <SatHub key={satSection} section={satSection} />
          </Suspense>
        </ErrorBoundary>
      ) : isSat && !STORE ? (
        <SatPrepSection selectedUnitId={unit.id} />
      ) : modules.length > 0 ? (
        <>
          {/* The unit as a road she walks (components/path), then the module pages. Keyed: the path decides on mount
              which of this unit's stops levelled up since she last saw them. */}
          <UnitPath key={`${course.id}/${unit.id}`} course={course} unit={unit} phone={phone} onShowUnit={selectUnit} />
          <UnitModules modules={modules} />
        </>
      ) : (
        <p className="rounded-2xl border border-navy-100 bg-white p-4 text-navy/80">
          Nothing to practice here yet: this unit is being built.
        </p>
      )}

      {(isSat || course.id === 'satrw') && <SatNotice />}
      <p>
        <Link to="/about" className="inline-flex min-h-11 items-center text-sm font-semibold text-navy underline">
          {STORE ? 'About this app' : 'About this app, your privacy, and reporting a problem'}
        </Link>
      </p>
    </>
  )
  if (phone) {
    const classPill = <ClassSwitcher courses={courses} course={course} onSelect={selectCourse} look="pill" />
    // With no set to start here (the exam class), the card's button opens the Practice page.
    const openPractice = (
      <Link
        to={`/c/${course.id}/${unit.id}`}
        data-primary-action=""
        className="btn-chunky flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl bg-gold px-4 text-lg font-bold text-navy hover:bg-gold-100"
      >
        Open the practice <span aria-hidden>→</span>
      </Link>
    )
    return classPage ? (
      <div className="mx-auto max-w-4xl space-y-4" data-columns={1} data-home-page="class">
        <header>
          <h1 className="text-3xl font-semibold text-navy">Practice</h1>
        </header>
        {classPart}
      </div>
    ) : (
      <div className="mx-auto max-w-4xl space-y-4" data-columns={1} data-home-page="today">
        <header>
          <h1 className="flex items-center gap-2.5 text-xl font-bold text-navy">
            <BrandMark />
            {APP_NAME}
          </h1>
        </header>
        {todayPart(classPill, startButton ?? openPractice)}
        {/* The exam's practice has its own page: the card above already opens it. */}
        {!satHub && <UnitCard course={course} unit={unit} />}
        {rewards && <TodayTasks />}
        {/* An installed phone app has no "add to home screen" step. */}
        {!STORE && <A2HSCard quiet />}
      </div>
    )
  }
  // The tablet layout (840 px and more, docs/progress/phone-look.md): today beside the class, the same parts in two
  // columns under the rail. The app's mark is on the rail; the classes are buttons in the other column, so the card
  // only names the class whose set its button starts.
  return (
    <div className="mx-auto grid max-w-[88rem] grid-cols-[minmax(0,22rem)_minmax(0,1fr)] items-start gap-8" data-columns={2}>
      <StickyColumn className="space-y-4" data-home-column="today">
        <header>
          <h1 className="text-2xl font-bold text-navy">{APP_NAME}</h1>
        </header>
        {todayPart(
          <p className="text-sm font-semibold text-white/90" data-hero-class="">
            {course.title}
          </p>,
          startButton,
        )}
        {rewards && <TodayTasks />}
        {!STORE && <A2HSCard quiet />}
      </StickyColumn>
      <div className="space-y-4" data-home-column="class">
        {classPart}
      </div>
    </div>
  )
}

export default Home

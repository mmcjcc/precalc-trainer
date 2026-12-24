/**
 * Around every problem screen (pages/Problem.tsx, docs/progress/app-safety.md): a problem that throws leaves the page
 * with something to do next, and a problem finished in another tab says so instead of standing there dead.
 */
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { randomSeed } from '@/content/rng'
import type { ProblemInstance } from '@/content/types'
import { ErrorBoundary } from '@/components/ErrorBoundary'
import { ChunkScreen, FailureHeading } from '@/components/ErrorScreens'
import { ChunkError } from '@/lazyRetry'
import { useReviewChrome } from '@/pages/review/chrome'
import { useSetChrome } from '@/pages/set/chrome'
import { ownBuilderPath } from '@/problem/ownUrl'
import { problemPath } from '@/problem/url'
import { useStore, type Attempt } from '@/store'

const MAIN = 'min-h-11 rounded-xl bg-navy px-4 font-semibold text-white hover:bg-navy-600'
const SECOND = 'min-h-11 rounded-xl border border-navy-100 bg-white px-4 font-semibold text-navy hover:bg-navy-50'

function Card({ title, what, children, role }: { title: string; what: string; children: ReactNode; role: 'alert' | 'status' }) {
  return (
    <section className="mx-auto max-w-xl space-y-3 rounded-2xl border border-navy-100 bg-white p-4">
      <FailureHeading title={title} role={role}>
        <p className="text-navy">{what}</p>
      </FailureHeading>
      {children}
    </section>
  )
}

/** What names a problem: its link's parts. `seed` in base 36; `own` when she typed it herself. */
interface Named {
  moduleId: string
  templateId: string
  seed: string
  flags: string
  own?: string | undefined
}

/** The open attempt is this problem's (never close another one, with her work in it). */
function isNamed(a: Attempt, p: Named): boolean {
  if (a.moduleId !== p.moduleId || a.templateId !== p.templateId || a.difficulty !== p.flags) return false
  return p.own !== undefined ? a.own === p.own : a.own === undefined && a.seed === p.seed
}

/** The way on inside a set or a review: past a finished problem, or skipping an open one. Null outside both. */
function useWayOn(finished: boolean): { label: string; go: () => void; skips: boolean } | null {
  const set = useSetChrome()
  const review = useReviewChrome()
  if (set) {
    return finished || set.status[set.index] === 'done'
      ? { label: set.nextLabel, go: set.onNext, skips: false }
      : { label: 'Skip it', go: set.onSkip, skips: true }
  }
  if (review) return finished ? { label: 'Next', go: review.onNext, skips: false } : { label: 'Skip it', go: review.onSkip, skips: true }
  return null
}

/** `built`: false when the problem could not even be made from its link (in a set or a review). */
export function ProblemSnag({ problem, finished, built = true }: { problem: Named; finished: boolean; built?: boolean }) {
  const navigate = useNavigate()
  const wayOn = useWayOn(finished)
  const { moduleId, templateId, seed, flags, own } = problem
  // The problem is closed whichever way she goes on (Back and the navigation too): a "Continue" would only lead back
  // into the snag.
  const openHere = useStore((s) => (s.attempt && isNamed(s.attempt, problem) ? s.attempt.id : null))
  useEffect(() => {
    if (openHere) useStore.getState().leaveAttempt()
  }, [openHere])
  const goHome = () => {
    // The set or the review would open on this problem again.
    if (wayOn?.skips) wayOn.go()
    navigate('/')
  }
  return (
    <Card
      title="This problem hit a snag"
      role="alert"
      what={
        finished
          ? 'It is not your work. You finished this problem, and that is saved.'
          : built
            ? 'It is not your work: the app could not show this problem. What you did in it counts as unfinished, not as wrong.'
            : 'It is not your work: the app could not make this problem. Skip it and go on. It counts as skipped, not as wrong.'
      }
    >
      <div className="flex flex-wrap gap-2">
        {wayOn ? (
          <button type="button" onClick={wayOn.go} className={MAIN}>
            {wayOn.label}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => navigate(own !== undefined ? ownBuilderPath(moduleId) : problemPath(moduleId, templateId, randomSeed(), flags))}
            className={MAIN}
          >
            {own !== undefined ? 'Type another problem' : 'Another one like it'}
          </button>
        )}
        <button type="button" onClick={goHome} className={SECOND}>
          Home
        </button>
      </div>
      <p className="break-all text-xs text-navy/80">
        If you tell someone about it, this names the problem: {moduleId}/{templateId}/{seed}
        {flags && `?d=${flags}`}
      </p>
    </Card>
  )
}

function ClosedCard({ why, onAgain }: { why: 'finished' | 'reset'; onAgain: () => void }) {
  const navigate = useNavigate()
  const wayOn = useWayOn(why === 'finished')
  return (
    <Card
      title={why === 'finished' ? 'You finished this problem in another tab' : 'Your progress was reset in another tab'}
      role="status"
      what={
        why === 'finished'
          ? 'It is saved and counted once. You can close this tab, or go on here.'
          : 'This problem was closed with it. You can start it again here.'
      }
    >
      <div className="flex flex-wrap gap-2">
        {why === 'finished' && wayOn && (
          <button type="button" onClick={wayOn.go} className={MAIN}>
            {wayOn.label}
          </button>
        )}
        <button type="button" onClick={onAgain} className={why === 'finished' && wayOn ? SECOND : MAIN}>
          Start it again
        </button>
        <button type="button" onClick={() => navigate('/')} className={SECOND}>
          Home
        </button>
      </div>
    </Card>
  )
}

/**
 * One problem that throws. Inside the page around its flow, and around the whole page as well (pages/Problem.tsx,
 * pages/OwnProblem.tsx): whatever part fails, the card can close the problem and go on.
 */
export function ProblemBoundary({ instance, flags, completed = false, children }: { instance: ProblemInstance; flags: string; completed?: boolean; children: ReactNode }) {
  const [openedAt] = useState(() => Date.now())
  const finishedHere = () =>
    useStore.getState().events.some((e) => e.t === 'problem_done' && e.at >= openedAt && e.attemptId.startsWith(`${instance.id}#`))
  return (
    <ErrorBoundary
      resetKey={instance.id}
      fallback={(error, reset) =>
        error instanceof ChunkError ? (
          <ChunkScreen error={error} reset={reset} />
        ) : (
          <ProblemSnag
            problem={{
              moduleId: instance.moduleId,
              templateId: instance.templateId,
              seed: (instance.seed >>> 0).toString(36),
              flags,
              own: instance.own,
            }}
            finished={completed || finishedHere()}
          />
        )
      }
    >
      {children}
    </ErrorBoundary>
  )
}

/**
 * `children` is the problem's flow. `attempt` is the one on screen (kept there after its finish), `live` whether it is
 * still open here, `restart` starts this problem fresh.
 */
export function ProblemGuard({
  instance,
  flags,
  attempt,
  live,
  completed,
  restart,
  children,
}: {
  instance: ProblemInstance
  flags: string
  attempt: Attempt | null
  live: boolean
  completed: boolean
  restart: () => void
  children: ReactNode
}) {
  const closed = useStore((s) => s.closedElsewhere)
  const other = useStore((s) => s.otherAttemptId)
  const told = useRef<string | null>(null)
  useEffect(() => {
    if (!live || !other || told.current === other) return
    told.current = other
    useStore.getState().toast('You opened another problem in a different tab.', {
      detail: 'Every problem you finish is saved in both. Only one unfinished problem is kept, so finish this one before you close or reload this tab.',
    })
  }, [live, other])
  if (!live && !completed && attempt && closed?.attemptId === attempt.id) return <ClosedCard why={closed.why} onAgain={restart} />
  return (
    <ProblemBoundary instance={instance} flags={flags} completed={completed}>
      {children}
    </ProblemBoundary>
  )
}

/** A problem link this build cannot open: Home, with a word about it. */
export function useBadLinkToast(bad: boolean): void {
  const told = useRef(false)
  useEffect(() => {
    if (!bad || told.current) return
    told.current = true
    useStore.getState().toast('That problem link did not work.', {
      detail: 'It may be cut off, or from an older version of the app. Your progress is safe. Pick a problem here instead.',
    })
  }, [bad])
}

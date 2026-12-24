import { createElement, Suspense, use, useMemo, useRef, type ReactNode } from 'react'
import { Navigate, useParams, useSearchParams } from 'react-router-dom'
import { Loading, ProblemGate } from '@/components/ContentGate'
import { generateProblem, getTemplate, hasModule } from '@/content'
import { throwIfNotLoaded } from '@/content/outline'
import type { ProblemInstance } from '@/content/types'
import { useStore, type Attempt } from '@/store'
import { attemptResolves } from '@/problem/attemptResolves'
import { useAttemptLifecycle, useCompletion } from '@/problem/useAttempt'
import { useActiveClock } from '@/problem/useIdleNudge'
import { flowFileOf, flowOf } from '@/problem/flowFiles'
import { assertGeometryQuestion } from '@/problem/geometryQuestions'
import { knobsFromFlags, parseSeedParam } from '@/problem/url'
import { loadFlow } from '@/session/loadContent'
import { LeaveProblemSheet } from './flows/LeaveProblemSheet'
import { ProblemBoundary, ProblemGuard, ProblemSnag, useBadLinkToast } from './flows/ProblemGuard'
import { useReviewChrome } from './review/chrome'
import { useSetChrome } from './set/chrome'
import '@/pages/flows/now'
import type { FlowProps } from './flows/types'

interface Resolved {
  instance: ProblemInstance
  templateTitle: string
}

function resolve(moduleId: string | undefined, templateId: string | undefined, seedParam: string | undefined, flags: string): Resolved | null {
  if (!moduleId || !templateId || !hasModule(moduleId)) return null
  const seed = parseSeedParam(seedParam)
  if (seed === null) return null
  try {
    const template = getTemplate(moduleId, templateId)
    return { instance: generateProblem(moduleId, templateId, seed, knobsFromFlags(flags)), templateTitle: template.title }
  } catch (error) {
    throwIfNotLoaded(error)
    console.error('A problem link could not be opened.', moduleId, templateId, seedParam, error)
    return null
  }
}

/**
 * The problem screen, from ids rather than the route. The review page wraps this so the flows
 * stay the ones each module already uses.
 */
export function ProblemView({
  moduleId,
  templateId,
  seed,
  flags = '',
}: {
  moduleId: string | undefined
  templateId: string | undefined
  seed: string | undefined
  flags?: string
}) {
  const resolved = useMemo(() => resolve(moduleId, templateId, seed, flags), [moduleId, templateId, seed, flags])
  // In a set or a review there is no link to blame, and Home would only offer the same problem again: it can be skipped.
  const running = [useSetChrome(), useReviewChrome()].some((chrome) => chrome !== null)
  useBadLinkToast(!resolved && !running)
  // "Continue" on Home may have led here: a saved problem that cannot be made is not offered again.
  const saved = resolved ? null : useStore.getState().attempt
  if (saved) attemptResolves(saved)
  if (!resolved) {
    if (!running) return <Navigate to="/" replace />
    return <ProblemSnag problem={{ moduleId: moduleId ?? '', templateId: templateId ?? '', seed: seed ?? '', flags }} finished={false} built={false} />
  }
  if (resolved.instance.kind === 'drill') return <Navigate to="/drill" replace />
  return (
    <ProblemBoundary key={`${resolved.instance.id}?${flags}`} instance={resolved.instance} flags={flags}>
      <ProblemBody instance={resolved.instance} flags={flags} templateTitle={resolved.templateTitle} />
    </ProblemBoundary>
  )
}

/** Problem page (route /p/:moduleId/:templateId/:seed?d=<flags>). Unknown module, template, or seed goes home. */
export function ProblemPage() {
  const { moduleId, templateId, seed } = useParams()
  const [search] = useSearchParams()
  return (
    <ProblemGate modules={[moduleId]}>
      <ProblemView moduleId={moduleId} templateId={templateId} seed={seed} flags={search.get('d') ?? ''} />
    </ProblemGate>
  )
}

/** One problem's screen: the attempt, its flow, and the leave sheet. Her own problem (pages/OwnProblem.tsx) uses it too. */
export function ProblemBody({ instance, flags, templateTitle }: { instance: ProblemInstance; flags: string; templateTitle: string }) {
  const takeSecs = useRef<() => number>(() => 0)
  const { completion, finish } = useCompletion(instance, templateTitle, () => takeSecs.current())
  const { attempt: live, leaveQuestion, restart } = useAttemptLifecycle(instance, flags, !completion)
  // Active seconds run for the whole open attempt (the idle nudge firing does not stop them); the
  // unreported tail is handed to finishAttempt.
  const addActiveSecs = useStore((s) => s.addActiveSecs)
  takeSecs.current = useActiveClock(Boolean(live) && !completion, addActiveSecs)
  // finishAttempt clears the stored attempt; keep the last one so the finished work stays on screen.
  const snapshot = useRef<Attempt | null>(null)
  if (live) snapshot.current = live
  const attempt = live ?? (completion ? snapshot.current : null)
  const props: FlowProps = { instance, attempt, flags, templateTitle, completion, finish }

  return (
    <>
      <ProblemGuard
        instance={instance}
        flags={flags}
        attempt={live ?? snapshot.current}
        live={Boolean(live)}
        completed={completion !== null}
        restart={restart}
      >
        <Suspense fallback={<Loading />}>
          <Flow {...props} />
        </Suspense>
      </ProblemGuard>
      {/* Another problem has her work in it: the page asks before this one starts. */}
      <LeaveProblemSheet question={leaveQuestion} />
    </>
  )
}

/**
 * The screen for this kind of problem (problem/flowFiles.ts). A component, so that what throws while it picks the screen
 * is caught as well (flows/ProblemGuard.tsx).
 */
function Flow(props: FlowProps): ReactNode {
  const { kind, answer } = props.instance
  const file = flowFileOf(kind)
  if (file === null) return <Navigate to="/" replace />
  if (answer.type === 'geometry') assertGeometryQuestion(answer.question)
  const flow = flowOf(kind)
  // The gate has waited for it, except when a module's outline does not tell that it needs this one.
  if (flow === null) use(loadFlow(file))
  return createElement((flow ?? flowOf(kind))!, props)
}

export default ProblemPage

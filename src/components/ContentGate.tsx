/**
 * Waiting for lessons (docs/progress/content-on-demand.md). A module's problems and rule cards are in files of their
 * own; before those are here the registry has only its outline. So every screen that makes a problem, or reads anything
 * of a module but its titles, stands inside a ContentGate. Read the module inside the gate, with `getModule()`: one
 * handed in from above may still be the outline.
 */
import { Suspense, use, useEffect, type ReactNode } from 'react'
import { useParams } from 'react-router-dom'
import { contentLoaded, goesWithout, loadContent, loadOrGoWithout, loadProblems, problemsLoaded } from '@/session/loadContent'
import { useStore } from '@/store'

export function Loading() {
  return (
    <p role="status" className="py-10 text-center text-navy/70">
      Loading…
    </p>
  )
}

type Ids = readonly (string | null | undefined)[]

const known = (ids: Ids) => ids.filter((id): id is string => Boolean(id))

function Gate({ ids, problems, children }: { ids: readonly string[]; problems: boolean; children: ReactNode }) {
  if (problems) {
    if (!ids.every(problemsLoaded)) use(loadProblems(ids))
  } else if (!ids.every(contentLoaded)) use(loadContent(ids))
  return children
}

/**
 * `children` once these modules are loaded; "Loading…" until then. A file that does not load throws a `ChunkError`.
 * `problems`: the screens their problems are worked on as well (ProblemGate).
 */
export function ContentGate({ modules, problems = false, children }: { modules: Ids; problems?: boolean; children: ReactNode }) {
  const ids = known(modules)
  return (
    // By module: a problem of another lesson shows "Loading…" at once, not the old problem until its files are here
    // (components/PageRoutes.tsx says why).
    <Suspense key={ids.join(' ')} fallback={<Loading />}>
      <Gate ids={ids} problems={problems}>
        {children}
      </Gate>
    </Suspense>
  )
}

/**
 * The gate around a problem. The other problem she has open counts too: before this one starts, the app makes that one
 * again to ask whether she wants to leave it (problem/useAttempt.ts, LeaveProblemSheet). When only that one's files
 * cannot be had, this problem opens all the same, and the question names the other one without its statement.
 */
export function ProblemGate({ modules, children }: { modules: Ids; children: ReactNode }) {
  const open = useStore((s) => s.attempt?.moduleId)
  return (
    <ContentGate modules={modules} problems>
      <OpenProblemGate moduleId={open}>{children}</OpenProblemGate>
    </ContentGate>
  )
}

function OpenProblemGate({ moduleId, children }: { moduleId: string | undefined; children: ReactNode }) {
  if (moduleId && !contentLoaded(moduleId) && !goesWithout(moduleId)) use(loadOrGoWithout(moduleId))
  return children
}

/**
 * Around a page that shows problems, in App.tsx: "Loading…" as soon as she taps, and the lesson's files fetched beside
 * the page's own instead of after them. `modules` when the address does not name one. Give each route its own `key`.
 */
export function ProblemRoute({ modules, children }: { modules?: () => Ids; children: ReactNode }) {
  const { moduleId } = useParams()
  useEffect(() => {
    const ids = known(modules?.() ?? [moduleId])
    const open = useStore.getState().attempt?.moduleId
    // A failure is the gate's to show, when the page is here.
    if (!ids.every(problemsLoaded)) loadProblems(ids).catch(() => {})
    if (open !== undefined && !contentLoaded(open)) loadContent([open]).catch(() => {})
    // Only when the address changes: the page itself follows what happens in it.
  }, [moduleId])
  return <Suspense fallback={<Loading />}>{children}</Suspense>
}

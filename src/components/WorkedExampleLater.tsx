/**
 * The worked example, loaded when she asks for one (or before that, while she reads the problem: pages/prefetch.ts). It
 * works out a whole problem line by line, so it brings many graders. When its file cannot be had, one line says so in
 * its place, and the problem she is working on stays as it is. The tests have WorkedExample.tsx in this file's place.
 */
import { Suspense } from 'react'
import type { ProblemInstance } from '@/content/types'
import { ChunkError, fetchPage, lazyRetry } from '@/lazyRetry'
import { ErrorBoundary } from './ErrorBoundary'
import { ChunkLine } from './ErrorScreens'

const load = () => import('./WorkedExample').then((m) => ({ default: m.WorkedExample }))
const Example = lazyRetry(load, 'WorkedExample')

/** Ahead of time. */
export const fetchWorkedExample = (): Promise<void> => fetchPage(load, 'WorkedExample')

export function WorkedExample({ instance }: { instance: ProblemInstance }) {
  return (
    <ErrorBoundary
      fallback={(error) => {
        if (!(error instanceof ChunkError)) throw error
        // Without the part's name: the page must not reload by itself while she works, only when she says so.
        return <ChunkLine error={new ChunkError(error)} what="The example" />
      }}
    >
      <Suspense
        fallback={
          <p role="status" className="text-navy/80">
            Loading…
          </p>
        }
      >
        <Example instance={instance} />
      </Suspense>
    </ErrorBoundary>
  )
}

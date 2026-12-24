import type { ReactNode } from 'react'
import { ErrorBoundary } from '@/components/ErrorBoundary'
import { PageScreen } from '@/components/ErrorScreens'
import { useSatItems } from './useSatItems'

function Loaded({ children }: { children: () => ReactNode }) {
  if (useSatItems()) return <>{children()}</>
  return (
    <p role="status" className="py-6 text-navy/70">
      Getting your questions…
    </p>
  )
}

/** Shows `children` once the questions are there, says so while they load, and shows the error screen when they would not. */
export function ItemsGate({ children }: { children: () => ReactNode }) {
  return (
    <ErrorBoundary fallback={(error, reset) => <PageScreen error={error} reset={reset} />}>
      <Loaded>{children}</Loaded>
    </ErrorBoundary>
  )
}

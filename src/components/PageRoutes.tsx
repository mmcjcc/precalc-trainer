/**
 * The app's routes, each page with a "Loading…" of its own. A tap changes the page inside a React transition, and a
 * transition keeps the old page on the screen for as long as the new one's file is on its way: on a slow line the tap
 * would seem to do nothing. A boundary that is new shows "Loading…" at once, so each page gets its own by its `key`.
 */
import { Suspense, useEffect, type ReactNode } from 'react'
import { createRoutesFromChildren, matchRoutes, useLocation, useRoutes } from 'react-router-dom'
import { prefetchAround } from '@/pages/prefetch'
import { Loading } from './ContentGate'

/** Home and its class and unit links are one page: choosing a class there must not start it again. */
const pageOf = (path: string) => (path === '/c' || path.startsWith('/c/') ? '/' : path)

/** In place of `<Routes>`, with the same children. */
export function PageRoutes({ children }: { children: ReactNode }) {
  const routes = createRoutesFromChildren(children)
  const match = matchRoutes(routes, useLocation())?.at(-1)
  const page = pageOf(match?.route.path ?? '')
  return (
    <Suspense key={page} fallback={<Loading />}>
      {useRoutes(routes)}
      {/* Home asks by itself (pages/Home.tsx): only it knows which class it shows. */}
      {page !== '/' && <FetchAhead moduleId={match?.params.moduleId} />}
    </Suspense>
  )
}

/** Its effect runs when the page is here, not while its file is loading. */
function FetchAhead({ moduleId }: { moduleId: string | undefined }) {
  useEffect(() => prefetchAround(moduleId), [moduleId])
  return null
}

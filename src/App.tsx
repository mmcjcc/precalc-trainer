import { useEffect, type ReactNode } from 'react'
import { HashRouter, Link, Navigate, Route, useLocation, useNavigationType, useParams } from 'react-router-dom'
import { isFullScreenPath, isStudyRound, useDockedComposerShown, useFullScreenPageShown } from '@/components/appChrome'
import { ProblemRoute } from '@/components/ContentGate'
import { ErrorBoundary } from '@/components/ErrorBoundary'
import { PageScreen } from '@/components/ErrorScreens'
import { MathKeypad } from '@/components/MathKeypad'
import { useKeypadStore } from '@/components/keypadStore'
import { JuiceLayers } from '@/components/juice/JuiceLayers'
import { useJuice } from '@/components/juice/useJuice'
import { useMonsterCatches } from '@/components/monsters/catchMoment'
import { NavRail } from '@/components/NavRail'
import { navItems, tabItems } from '@/components/navItems'
import { PageAnnouncer } from '@/components/PageAnnouncer'
import { PageRoutes } from '@/components/PageRoutes'
import { useAppliedTheme } from '@/components/quests/theme'
import { useRewardTicks } from '@/components/rewards/haptics'
import { TabBar } from '@/components/TabBar'
import { Toasts } from '@/components/Toast'
import { useLayout, useSideways } from '@/components/useBreakpoint'
import { useViewTop } from '@/components/useViewTop'
import { lazyRetry } from '@/lazyRetry'
import { Home } from '@/pages/Home'
import {
  ProgressPage,
  SettingsPage,
  StudyFlashPage,
  StudyImportPage,
  StudyLearnPage,
  StudyMatchPage,
  StudyPage,
  StudySetPage,
  StudyTestPage,
  TutorLogPage,
} from '@/pages/lazyPages'
import { ModulePage } from '@/pages/Module'
import { MorePage } from '@/pages/More'
import { PinPage } from '@/pages/Pin'

import { loadActiveSet } from '@/session/activeSet'
import { useStore } from '@/store'
import { useTutorStatus } from '@/tutor/useTutorStatus'

// Heavy routes (KaTeX, the workspace flows, the engine playground) load on demand.
const ProblemPage = lazyRetry(() => import('./pages/Problem'), 'Problem')
const ReviewPage = lazyRetry(() => import('./pages/Review'), 'Review')
const SetPage = lazyRetry(() => import('./pages/SetPage'), 'SetPage')
const DrillPage = lazyRetry(() => import('./pages/Drill'), 'Drill')
// Any monster's card can be opened there, so the texts of all mistakes come with it.
const MonstersPage = lazyRetry(async () => {
  const [page] = await Promise.all([import('./pages/Monsters'), import('./content/mistakeTexts').then((m) => m.loadMistakeTexts())])
  return page
}, 'Monsters')
const DashPage = lazyRetry(() => import('./pages/Dash'), 'Dash')
const GrapherPage = lazyRetry(() => import('./pages/Grapher'), 'Grapher')
const OwnBuilderPage = lazyRetry(() => import('./pages/OwnBuilder'), 'OwnBuilder')
const OwnProblemPage = lazyRetry(() => import('./pages/OwnProblem'), 'OwnProblem')
const SatRunPage = lazyRetry(() => import('./pages/sat/SatRun'), 'SatRun')
const SatSkillPage = lazyRetry(() => import('./pages/sat/SatSkill'), 'SatSkill')
const SatResultPage = lazyRetry(() => import('./pages/sat/SatResult'), 'SatResult')
const SandboxPage = lazyRetry(() => import('./pages/Sandbox'), 'Sandbox')
const AskPage = lazyRetry(() => import('./pages/AskAnything'), 'AskAnything')
const AboutPage = lazyRetry(() => import('./pages/About'), 'About')
// Every kind of lesson figure on one page. Development builds only: the published app leaves the page and its code out.
const FigureGallery = import.meta.env.DEV ? lazyRetry(() => import('./components/figures/FigureGallery'), 'FigureGallery') : null

/** SHA-256 hex from public/config.js (regenerated from APP_PIN in the container). Empty = no gate. */
function configuredPinHash(): string {
  if (typeof window === 'undefined') return ''
  return (window.__PRECALC_CONFIG__?.pinHash ?? '').trim().toLowerCase()
}

function SkipLink() {
  return (
    <button
      type="button"
      onClick={() => document.getElementById('main')?.focus()}
      className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded-lg focus:bg-white focus:px-3 focus:py-2 focus:font-semibold focus:text-navy"
    >
      Skip to content
    </button>
  )
}

/** The lessons of the set she has open, for its route: the address does not name them. */
const setModules = () => loadActiveSet()?.problems.map((p) => p.moduleId) ?? []

/** Old spike links (`/g/...`) keep working: same module/template/seed, same query string. */
function LegacyGeneratedRedirect() {
  const { moduleId = '', templateId = '', seed = '' } = useParams()
  const { search } = useLocation()
  return <Navigate to={`/p/${moduleId}/${templateId}/${seed}${search}`} replace />
}

/**
 * A new page opens at its top. Without this, a page opened from far down another one (Settings to Privacy,
 * a module card to its problem) opened scrolled to the middle, which on a phone hides its title and its
 * problem. Back (a POP) keeps whatever position the browser restores.
 */
function ScrollToTopOnNavigate() {
  const { pathname } = useLocation()
  const type = useNavigationType()
  useEffect(() => {
    if (type !== 'POP') window.scrollTo(0, 0)
  }, [pathname, type])
  return null
}

/** Something drawn around the page. If it fails, it is gone until the next page, and her page stays. */
function Layer({ fallback = null, children }: { fallback?: ReactNode; children: ReactNode }) {
  const { pathname } = useLocation()
  return (
    <ErrorBoundary resetKey={pathname} fallback={() => fallback}>
      {children}
    </ErrorBoundary>
  )
}

/** Instead of a navigation that failed. */
function PlainNav() {
  return (
    <nav aria-label="Main" className="px-4 py-2">
      <Link to="/" className="inline-flex min-h-11 items-center font-semibold text-navy underline">
        Home
      </Link>
    </nav>
  )
}

/**
 * The math keypad failed. With no keypad there, math boxes use the phone's own keyboard (`useMathKeypadOn`); a focused
 * box keeps the one it opened with, so it is focused again.
 */
function PhoneKeyboard() {
  useEffect(() => {
    const target = useKeypadStore.getState().target
    if (!target) return
    useKeypadStore.getState().deactivate(target.id)
    if (document.activeElement !== target.el) return
    target.el.setAttribute('inputmode', target.inputMode)
    target.el.blur()
    target.el.focus({ preventScroll: true })
  }, [])
  return null
}

/** What happens around her work without drawing anything itself. If it fails, only this is gone. */
function Effects() {
  // Rewards on and "Vibrate" on: a light tick on a right line or part, and when the goal is met.
  useRewardTicks()
  // Sounds (the chime, the nope, the arpeggio...), the "+10" floats, the goal's confetti and the streak milestones.
  useJuice()
  // Mistake Monsters: the first time she makes a mistake, the verdict shows its monster, caught (once per mistake).
  useMonsterCatches()
  // The colour theme a daily chest gave her, when she picked it in Settings (rewards on): the navy tokens on <html>.
  useAppliedTheme()
  return null
}

/**
 * The unlocked app: navigation, routes, keypad, toasts. The layout follows the window's width (components/useBreakpoint):
 * - the tablet layout (840 px and more: a tablet on its side, a large tablet, a computer): the navigation rail down the
 *   left on every screen (Home, Monsters, Graph, Progress, Settings, then Ask where the app has it);
 * - the phone layout (below 840 px): a bottom tab bar on menu screens (the five, the class and module pages, the drill,
 *   Ask...), and a problem screen or a running set has none: it is full screen with its own compact header. From 600 px
 *   (a tablet held upright, a phone on its side) the page is a wider reading column (42rem), still one column.
 */
function UnlockedShell() {
  const { pathname } = useLocation()
  const tutor = useTutorStatus()
  const items = navItems(Boolean(tutor.status?.configured))
  const phone = useLayout() === 'phone'
  const fullScreenPage = useFullScreenPageShown()
  const dockedComposer = useDockedComposerShown()
  const round = isStudyRound(pathname)
  const tabs = phone && !fullScreenPage && !isFullScreenPath(pathname) && !round
  // The phone's composer sits right on the keypad (or the bottom of the screen): no padding under the page.
  const bottom = tabs || (phone && round) ? 'pb-6' : phone && dockedComposer ? 'pb-0' : 'pb-24'
  // Home is a dashboard of cards, so on a desktop it gets a wider page (its cards then pair up side by side);
  // reading pages (a problem, a review, Settings) keep the book-ish 6xl measure. Review 2026-10-26: at 1900 px
  // a third of the window was empty gutter while Home's class column was squeezed to 720 px.
  const home = pathname === '/' || pathname === '/c' || pathname.startsWith('/c/')
  const problem = fullScreenPage || isFullScreenPath(pathname)
  // On a phone on its side the grapher (its rows beside the plane) and a study round take the whole width.
  const column = useSideways() && (pathname === '/graph' || round) ? 'px-4 pt-2' : 'max-w-2xl px-4 pt-4'
  return (
    <>
      <ScrollToTopOnNavigate />
      {/* The tab's title, and focus on a new page's heading. */}
      <PageAnnouncer />
      <SkipLink />
      {!phone && (
        <Layer fallback={<PlainNav />}>
          <NavRail items={items} />
        </Layer>
      )}
      <main
        id="main"
        tabIndex={-1}
        data-layout={phone ? 'phone' : 'tablet'}
        className={`mx-auto w-full flex-1 outline-none ${phone ? column : home || problem ? 'max-w-[88rem] px-6 pt-6' : 'max-w-6xl px-6 pt-6'} ${bottom}`}
      >
        {/* A page that fails takes only itself down: the navigation stays, and going anywhere else clears it. */}
        <ErrorBoundary resetKey={pathname} fallback={(error, reset) => <PageScreen error={error} reset={reset} />}>
          <PageRoutes>
            <Route path="/" element={<Home />} />
            <Route path="/c/:courseId/:unitId" element={<Home />} />
            <Route path="/c/:courseId" element={<Home />} />
            <Route path="/c" element={<Home />} />
            <Route path="/m/:moduleId" element={<ModulePage />} />
            <Route path="/p/:moduleId/:templateId/:seed" element={<ProblemRoute key="p"><ProblemPage /></ProblemRoute>} />
            <Route path="/g/:moduleId/:templateId/:seed" element={<LegacyGeneratedRedirect />} />
            <Route path="/own/:moduleId" element={<OwnBuilderPage />} />
            <Route path="/own/:moduleId/:templateId/:statement" element={<ProblemRoute key="own"><OwnProblemPage /></ProblemRoute>} />
            <Route path="/review/:reviewId" element={<ReviewPage />} />
            <Route path="/set" element={<ProblemRoute key="set" modules={setModules}><SetPage /></ProblemRoute>} />
            <Route path="/sat" element={<Navigate to="/c/sat" replace />} />
            <Route path="/sat/run" element={<SatRunPage />} />
            <Route path="/sat/skill/:skillId" element={<SatSkillPage />} />
            <Route path="/sat/result/:id" element={<SatResultPage />} />
            <Route path="/study" element={<StudyPage />} />
            <Route path="/study/import" element={<StudyImportPage />} />
            <Route path="/study/:setId" element={<StudySetPage />} />
            <Route path="/study/:setId/flash" element={<StudyFlashPage />} />
            <Route path="/study/:setId/learn" element={<StudyLearnPage />} />
            <Route path="/study/:setId/match" element={<StudyMatchPage />} />
            <Route path="/study/:setId/test" element={<StudyTestPage />} />
            <Route path="/drill" element={<ProblemRoute key="drill" modules={() => ['propertiesDrill']}><DrillPage /></ProblemRoute>} />
            <Route path="/monsters" element={<MonstersPage />} />
            <Route path="/dash" element={<DashPage />} />
            <Route path="/graph" element={<GrapherPage />} />
            <Route path="/progress" element={<ProgressPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="/more" element={<MorePage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/ask" element={<AskPage />} />
            <Route path="/tutor-log" element={<TutorLogPage />} />
            <Route path="/sandbox" element={<SandboxPage />} />
            {FigureGallery && <Route path="/dev/figures" element={<FigureGallery />} />}
            <Route path="*" element={<Navigate to="/" replace />} />
          </PageRoutes>
        </ErrorBoundary>
      </main>
      {tabs && (
        <Layer fallback={<PlainNav />}>
          <TabBar items={tabItems()} />
        </Layer>
      )}
      {/* One math keypad for every page; it only ever opens on a touch screen, for a math box. */}
      <Layer fallback={<PhoneKeyboard />}>
        <MathKeypad />
      </Layer>
      <Layer>
        <Toasts />
      </Layer>
      {/* Confetti, the "+10" floats and the streak milestone banner (components/juice). */}
      <Layer>
        <JuiceLayers />
      </Layer>
    </>
  )
}

/** Everything inside the router: PIN gate, navigation, routes, toast host. Tests mount this in a MemoryRouter. */
export function AppShell() {
  useViewTop()
  const unlocked = useStore((s) => s.auth.ok)
  const pinHash = configuredPinHash()
  return (
    <>
      {pinHash && !unlocked ? (
        <>
          <PinPage expected={pinHash} />
          <Layer>
            <Toasts />
          </Layer>
        </>
      ) : (
        <UnlockedShell />
      )}
      <Layer>
        <Effects />
      </Layer>
    </>
  )
}

export default function App() {
  return (
    <HashRouter>
      <AppShell />
    </HashRouter>
  )
}

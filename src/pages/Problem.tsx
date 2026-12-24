import { useMemo, useRef, type ReactNode } from 'react'
import { Navigate, useParams, useSearchParams } from 'react-router-dom'
import { generateProblem, getTemplate, hasModule } from '@/content'
import type { ProblemInstance } from '@/content/types'
import { useStore, type Attempt } from '@/store'
import { useAttemptLifecycle, useCompletion } from '@/problem/useAttempt'
import { useActiveClock } from '@/problem/useIdleNudge'
import { knobsFromFlags, parseSeedParam } from '@/problem/url'
import { LeaveProblemSheet } from './flows/LeaveProblemSheet'
import { ProblemBoundary, ProblemGuard, ProblemSnag, useBadLinkToast } from './flows/ProblemGuard'
import { useReviewChrome } from './review/chrome'
import { useSetChrome } from './set/chrome'
import { AtomFlow } from './flows/AtomFlow'
import { CompositionFlow } from './flows/CompositionFlow'
import { FunctionOpsFlow } from './flows/FunctionOpsFlow'
import { DiffQuotientFlow } from './flows/DiffQuotientFlow'
import { DomainRangeFlow } from './flows/DomainRangeFlow'
import { PiecewiseRateFlow } from './flows/PiecewiseRateFlow'
import { PolyDivisionFlow } from './flows/PolyDivisionFlow'
import { PolyZerosFlow } from './flows/PolyZerosFlow'
import { FactoringFlow } from './flows/FactoringFlow'
import { RationalFnsFlow } from './flows/RationalFnsFlow'
import { SignChartsFlow } from './flows/SignChartsFlow'
import { ComplexNumsFlow } from './flows/ComplexNumsFlow'
import { ExpLogEquationsFlow, LogPropertiesFlow } from './flows/LogLineFlow'
import { LogFormsFlow } from './flows/LogFormsFlow'
import { ExpLogGraphsFlow, ExpModelsFlow } from './flows/ExpLogPartsFlow'
import { AngleMeasureFlow, InverseTrigFlow, OtherTrigGraphsFlow, RightTriangleFlow, SinusoidsFlow, TrigEquationsFlow, TrigFormulasFlow, UnitCircleFlow } from './flows/TrigFlow'
import { TrigIdentitiesFlow } from './flows/TrigIdentitiesFlow'
import { ObliqueFlow } from './flows/ObliqueFlow'
import { OptimizationFlow } from './flows/OptimizationFlow'
import { GeometryFlow } from './flows/GeometryFlow'
import { assertGeometryQuestion } from '@/problem/tutorContext'
import { PeriodicFlow } from './flows/PeriodicFlow'
import { NomenclatureFlow } from './flows/NomenclatureFlow'
import { SatRwFlow } from './flows/SatRwFlow'
import { IonicBondingFlow } from './flows/IonicBondingFlow'
import { CovalentBondingFlow } from './flows/CovalentBondingFlow'
import { MoleFlow } from './flows/MoleFlow'
import { ReactionsFlow } from './flows/ReactionsFlow'
import { PartsFlow } from './flows/PartsFlow'
import { QuadraticsFlow } from './flows/QuadraticsFlow'
import { TransformationFlow } from './flows/TransformationFlow'
import { GraphFeaturesFlow } from './flows/GraphFeaturesFlow'
import { EvenOddFlow } from './flows/EvenOddFlow'
import { InequalityFlow } from './flows/InequalityFlow'
import { InverseFlow } from './flows/InverseFlow'
import { NumberLineFlow } from './flows/NumberLineFlow'
import { ElectronFlow } from './flows/ElectronFlow'
import { SigFigFlow } from './flows/SigFigFlow'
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
  return <ProblemView moduleId={moduleId} templateId={templateId} seed={seed} flags={search.get('d') ?? ''} />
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
        <Flow {...props} />
      </ProblemGuard>
      {/* Another problem has her work in it: the page asks before this one starts. */}
      <LeaveProblemSheet question={leaveQuestion} />
    </>
  )
}

/** A component, so that what throws while it picks the flow is caught as well (flows/ProblemGuard.tsx). */
function Flow(props: FlowProps): ReactNode {
  const { instance } = props
  switch (instance.kind) {
    case 'inequality':
      return <InequalityFlow {...props} />
    case 'numberLine':
      return <NumberLineFlow {...props} />
    case 'evenOdd':
      return <EvenOddFlow {...props} />
    case 'inverse':
      return <InverseFlow {...props} />
    case 'sigFigs':
      return <SigFigFlow {...props} />
    case 'atoms':
      return <AtomFlow {...props} />
    case 'electrons':
      return <ElectronFlow {...props} />
    case 'diffQuotient':
      return <DiffQuotientFlow {...props} />
    case 'graphFeatures':
      return <GraphFeaturesFlow {...props} />
    case 'domainRange':
      return <DomainRangeFlow {...props} />
    case 'composition':
      return <CompositionFlow {...props} />
    case 'functionOps':
      return <FunctionOpsFlow {...props} />
    case 'transformations':
      return <TransformationFlow {...props} />
    case 'piecewiseRate':
      return <PiecewiseRateFlow {...props} />
    case 'quadratics':
      return <QuadraticsFlow {...props} />
    case 'optimization':
      return <OptimizationFlow {...props} />
    case 'polyDivision':
      return <PolyDivisionFlow {...props} />
    case 'polyZeros':
      return <PolyZerosFlow {...props} />
    case 'factoring':
      return <FactoringFlow {...props} />
    case 'rationalFns':
      return <RationalFnsFlow {...props} />
    case 'signCharts':
      return <SignChartsFlow {...props} />
    case 'complexNums':
      return <ComplexNumsFlow {...props} />
    case 'logForms':
      return <LogFormsFlow {...props} />
    case 'logProperties':
      return <LogPropertiesFlow {...props} />
    case 'expLogEquations':
      return <ExpLogEquationsFlow {...props} />
    case 'expLogGraphs':
      return <ExpLogGraphsFlow {...props} />
    case 'expModels':
      return <ExpModelsFlow {...props} />
    case 'angleMeasure':
      return <AngleMeasureFlow {...props} />
    case 'rightTriangle':
      return <RightTriangleFlow {...props} />
    case 'unitCircle':
      return <UnitCircleFlow {...props} />
    case 'sinusoids':
      return <SinusoidsFlow {...props} />
    case 'otherTrigGraphs':
      return <OtherTrigGraphsFlow {...props} />
    case 'inverseTrig':
      return <InverseTrigFlow {...props} />
    case 'trigIdentities':
      return <TrigIdentitiesFlow {...props} />
    case 'trigFormulas':
      return <TrigFormulasFlow {...props} />
    case 'trigEquations':
      return <TrigEquationsFlow {...props} />
    case 'obliqueTriangles':
      return <ObliqueFlow {...props} />
    case 'geometry':
      if (instance.answer.type === 'geometry') assertGeometryQuestion(instance.answer.question)
      return <GeometryFlow {...props} />
    case 'periodic':
    case 'quantumNumbers':
      return <PeriodicFlow {...props} />
    case 'nomenclature':
      return <NomenclatureFlow {...props} />
    case 'satrw':
      return <SatRwFlow {...props} />
    case 'ionicBonding':
      return <IonicBondingFlow {...props} />
    case 'covalentBonding':
      return <CovalentBondingFlow {...props} />
    case 'mole':
      return <MoleFlow {...props} />
    case 'reactions':
      return <ReactionsFlow {...props} />
    case 'parts':
      return <PartsFlow {...props} />
    default:
      return <Navigate to="/" replace />
  }
}

export default ProblemPage

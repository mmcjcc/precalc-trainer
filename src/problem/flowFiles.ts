/**
 * The screens problems are worked on (pages/flows), each in a file of its own that loads with the first problem that
 * needs it (docs/progress/content-on-demand.md). The gate around a problem waits for the screen as it does for the
 * lesson (session/loadContent.ts), so pages/Problem.tsx finds it here. A new kind of problem gets a line in FLOW_OF.
 * The tests have every screen at once: pages/flows/now.sync.ts.
 */
import type { ComponentType } from 'react'
import { isPartsType } from '@/content/partsTypes'
import { getModule, hasModule } from '@/content/registry'
import type { ProblemKind } from '@/content/types'
import type { FlowProps } from '@/pages/flows/types'

// The store app has no chemistry and no reading and writing: its build leaves their screens out (content/packs.ts says how).
const store = import.meta.env.VITE_EDITION === 'store'
const leftOut = () => Promise.reject(new Error('This edition does not have it'))

const FILES = {
  AtomFlow: store ? leftOut : () => import('@/pages/flows/AtomFlow'),
  ComplexNumsFlow: () => import('@/pages/flows/ComplexNumsFlow'),
  CompositionFlow: () => import('@/pages/flows/CompositionFlow'),
  CovalentBondingFlow: store ? leftOut : () => import('@/pages/flows/CovalentBondingFlow'),
  DiffQuotientFlow: () => import('@/pages/flows/DiffQuotientFlow'),
  DomainRangeFlow: () => import('@/pages/flows/DomainRangeFlow'),
  ElectronFlow: store ? leftOut : () => import('@/pages/flows/ElectronFlow'),
  EvenOddFlow: () => import('@/pages/flows/EvenOddFlow'),
  ExpLogPartsFlow: () => import('@/pages/flows/ExpLogPartsFlow'),
  FactoringFlow: () => import('@/pages/flows/FactoringFlow'),
  FunctionOpsFlow: () => import('@/pages/flows/FunctionOpsFlow'),
  GeometryFlow: () => import('@/pages/flows/GeometryFlow'),
  GraphFeaturesFlow: () => import('@/pages/flows/GraphFeaturesFlow'),
  InequalityFlow: () => import('@/pages/flows/InequalityFlow'),
  InverseFlow: () => import('@/pages/flows/InverseFlow'),
  IonicBondingFlow: store ? leftOut : () => import('@/pages/flows/IonicBondingFlow'),
  LogFormsFlow: () => import('@/pages/flows/LogFormsFlow'),
  LogLineFlow: () => import('@/pages/flows/LogLineFlow'),
  MoleFlow: store ? leftOut : () => import('@/pages/flows/MoleFlow'),
  NomenclatureFlow: store ? leftOut : () => import('@/pages/flows/NomenclatureFlow'),
  NumberLineFlow: () => import('@/pages/flows/NumberLineFlow'),
  ObliqueFlow: () => import('@/pages/flows/ObliqueFlow'),
  OptimizationFlow: () => import('@/pages/flows/OptimizationFlow'),
  PartsFlow: () => import('@/pages/flows/PartsFlow'),
  PeriodicFlow: store ? leftOut : () => import('@/pages/flows/PeriodicFlow'),
  PiecewiseRateFlow: () => import('@/pages/flows/PiecewiseRateFlow'),
  PolyDivisionFlow: () => import('@/pages/flows/PolyDivisionFlow'),
  PolyZerosFlow: () => import('@/pages/flows/PolyZerosFlow'),
  QuadraticsFlow: () => import('@/pages/flows/QuadraticsFlow'),
  RationalFnsFlow: () => import('@/pages/flows/RationalFnsFlow'),
  ReactionsFlow: store ? leftOut : () => import('@/pages/flows/ReactionsFlow'),
  SatRwFlow: store ? leftOut : () => import('@/pages/flows/SatRwFlow'),
  SigFigFlow: store ? leftOut : () => import('@/pages/flows/SigFigFlow'),
  SignChartsFlow: () => import('@/pages/flows/SignChartsFlow'),
  TransformationFlow: () => import('@/pages/flows/TransformationFlow'),
  TrigFlow: () => import('@/pages/flows/TrigFlow'),
  TrigIdentitiesFlow: () => import('@/pages/flows/TrigIdentitiesFlow'),
}

export type FlowFile = keyof typeof FILES
export const FLOW_FILES = Object.keys(FILES) as FlowFile[]

type Kind = Exclude<ProblemKind, 'drill'>

/** The file of each kind's screen, and its name in there when that is not the file's. */
const FLOW_OF: Record<Kind, readonly [FlowFile, string?]> = {
  inequality: ['InequalityFlow'],
  numberLine: ['NumberLineFlow'],
  evenOdd: ['EvenOddFlow'],
  inverse: ['InverseFlow'],
  sigFigs: ['SigFigFlow'],
  atoms: ['AtomFlow'],
  electrons: ['ElectronFlow'],
  diffQuotient: ['DiffQuotientFlow'],
  graphFeatures: ['GraphFeaturesFlow'],
  domainRange: ['DomainRangeFlow'],
  composition: ['CompositionFlow'],
  functionOps: ['FunctionOpsFlow'],
  transformations: ['TransformationFlow'],
  piecewiseRate: ['PiecewiseRateFlow'],
  quadratics: ['QuadraticsFlow'],
  optimization: ['OptimizationFlow'],
  polyDivision: ['PolyDivisionFlow'],
  polyZeros: ['PolyZerosFlow'],
  factoring: ['FactoringFlow'],
  rationalFns: ['RationalFnsFlow'],
  signCharts: ['SignChartsFlow'],
  complexNums: ['ComplexNumsFlow'],
  logForms: ['LogFormsFlow'],
  logProperties: ['LogLineFlow', 'LogPropertiesFlow'],
  expLogEquations: ['LogLineFlow', 'ExpLogEquationsFlow'],
  expLogGraphs: ['ExpLogPartsFlow', 'ExpLogGraphsFlow'],
  expModels: ['ExpLogPartsFlow', 'ExpModelsFlow'],
  angleMeasure: ['TrigFlow', 'AngleMeasureFlow'],
  rightTriangle: ['TrigFlow', 'RightTriangleFlow'],
  unitCircle: ['TrigFlow', 'UnitCircleFlow'],
  sinusoids: ['TrigFlow', 'SinusoidsFlow'],
  otherTrigGraphs: ['TrigFlow', 'OtherTrigGraphsFlow'],
  inverseTrig: ['TrigFlow', 'InverseTrigFlow'],
  trigIdentities: ['TrigIdentitiesFlow'],
  trigFormulas: ['TrigFlow', 'TrigFormulasFlow'],
  trigEquations: ['TrigFlow', 'TrigEquationsFlow'],
  obliqueTriangles: ['ObliqueFlow'],
  geometry: ['GeometryFlow'],
  periodic: ['PeriodicFlow'],
  quantumNumbers: ['PeriodicFlow'],
  nomenclature: ['NomenclatureFlow'],
  satrw: ['SatRwFlow'],
  ionicBonding: ['IonicBondingFlow'],
  covalentBonding: ['CovalentBondingFlow'],
  mole: ['MoleFlow'],
  reactions: ['ReactionsFlow'],
  parts: ['PartsFlow'],
}

/** The kind of a module's own problems, where that is not the module's id. Lessons of the parts kit need no line. */
const KIND_OF: Record<string, ProblemKind> = {
  propertiesDrill: 'drill',
  inequalities: 'inequality',
  inverses: 'inverse',
  ionicNames: 'nomenclature',
  molecularAcids: 'nomenclature',
  moles: 'mole',
  chemFormulas: 'mole',
}
const KIND_OF_SUBJECT: Record<string, ProblemKind> = { Geometry: 'geometry', English: 'satrw' }

/** The files a module's problems are shown with, known from its outline. flowFiles.test.ts makes one problem of every type. */
export function flowFilesOf(moduleId: string): FlowFile[] {
  if (!hasModule(moduleId)) return []
  const { subject, templates } = getModule(moduleId)
  const parts = templates.filter((t) => isPartsType(t.id)).length
  const kinds: string[] = [
    ...(parts < templates.length ? [KIND_OF[moduleId] ?? KIND_OF_SUBJECT[subject ?? ''] ?? moduleId] : []),
    ...(parts > 0 ? ['parts'] : []),
  ]
  return [...new Set(kinds.flatMap((k) => (Object.hasOwn(FLOW_OF, k) ? [FLOW_OF[k as Kind][0]] : [])))]
}

/** The files that are here. */
const here = new Map<FlowFile, Record<string, unknown>>()

export function putFlowFile(file: FlowFile, exports: Record<string, unknown>): void {
  here.set(file, exports)
}

export const flowFileHere = (file: FlowFile): boolean => here.has(file)

/** Starts loading one. session/loadContent.ts tries twice and remembers what is on its way; nothing else calls this. */
export async function importFlowFile(file: FlowFile): Promise<void> {
  putFlowFile(file, await FILES[file]())
}

/** The file of this kind's screen; null for a kind that has none. */
export function flowFileOf(kind: ProblemKind): FlowFile | null {
  return Object.hasOwn(FLOW_OF, kind) ? FLOW_OF[kind as Kind][0] : null
}

/** This kind's screen, once its file is here. */
export function flowOf(kind: ProblemKind): ComponentType<FlowProps> | null {
  const file = flowFileOf(kind)
  if (file === null) return null
  const name = FLOW_OF[kind as Kind][1] ?? file
  return (here.get(file)?.[name] as ComponentType<FlowProps> | undefined) ?? null
}

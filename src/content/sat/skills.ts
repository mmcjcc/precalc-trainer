/**
 * The SAT skill map. Math: the four content domains and their 19 skills. Reading and Writing: its four domains and 11
 * skills, in lists of their own, because the class sets, the reviews and the quests walk the math lists.
 * The questions of a skill are the item files in content/sat/items; `types` only names the class lessons behind it.
 *
 * The family site calls the domains and skills what the College Board calls them, so that they match a score report. The
 * store app has names of its own (courses.store.test.ts); "Algebra", "Area and volume" and "Circles" are plain words.
 */
import { STORE } from '@/edition'
import type { ModuleId } from '@/shared/types'
import { getModule, hasModule } from '../registry'
import type { SatMathSkillId, SatRwSkillId, SatSkillId } from './types'

export type SatDomainId = 'algebra' | 'advanced-math' | 'data-analysis' | 'geometry-trig'

export interface SatDomainDef {
  id: SatDomainId
  /** Matching unit id on the `sat` course in `src/content/courses.ts`. */
  unitId: string
  /** Review id for the 8-problem domain practice set. */
  reviewId: string
  title: string
  /** Share of the SAT Math section (sums to 1). */
  share: number
  /** Human-readable share label shown on the domain card and header. */
  shareLabel: string
}

export interface SatTypeRef {
  moduleId: ModuleId
  templateIds: readonly string[]
}

export interface SatSkillDef {
  id: SatMathSkillId
  section: 'math'
  domainId: SatDomainId
  title: string
  /** The class lessons behind this skill, in curriculum (`ModuleDef.order`) order; empty when no class teaches it. */
  types: readonly SatTypeRef[]
}

export type SatRwDomainId = 'craft' | 'info' | 'conventions' | 'expression'

export interface SatRwDomainDef {
  id: SatRwDomainId
  /** Matching unit id on the `satrw` course in `src/content/courses.ts`. */
  unitId: string
  title: string
  /** Share of the Reading and Writing section (sums to 1). */
  share: number
  shareLabel: string
}

export interface SatRwSkillDef {
  id: SatRwSkillId
  section: 'rw'
  domainId: SatRwDomainId
  title: string
  types: readonly SatTypeRef[]
}

export type AnySatSkillDef = SatSkillDef | SatRwSkillDef

export const SAT_DOMAINS: readonly SatDomainDef[] = [
  {
    id: 'algebra',
    unitId: 'sat-algebra',
    reviewId: 'sat-algebra',
    title: 'Algebra',
    share: 0.35,
    shareLabel: 'About 35%',
  },
  {
    id: 'advanced-math',
    unitId: 'sat-advanced-math',
    reviewId: 'sat-advanced-math',
    title: STORE ? 'Quadratics and functions' : 'Advanced Math',
    share: 0.35,
    shareLabel: 'About 35%',
  },
  {
    id: 'data-analysis',
    unitId: 'sat-data-analysis',
    reviewId: 'sat-data-analysis',
    title: STORE ? 'Percents, data and chance' : 'Problem-Solving and Data Analysis',
    share: 0.15,
    shareLabel: 'About 15%',
  },
  {
    id: 'geometry-trig',
    unitId: 'sat-geometry-trig',
    reviewId: 'sat-geometry-trig',
    title: STORE ? 'Geometry and trig' : 'Geometry and Trigonometry',
    share: 0.15,
    shareLabel: 'About 15%',
  },
]

/**
 * The College Board skills of the digital SAT Math section and the class lessons that teach them. Review
 * 2026-10-23: only what the SAT tests counts. Precalculus-only types are left out even where they touch a skill: logs
 * and log models, inverse functions, the difference quotient, even and odd functions, sign charts, the rational root
 * theorem, synthetic division, inverse trig and proofs.
 */
export const SAT_SKILLS: readonly SatSkillDef[] = [
  // Algebra (~35%)
  {
    id: 'alg.linear-eq-1v',
    section: 'math',
    domainId: 'algebra',
    title: STORE ? 'Solving linear equations' : 'Linear equations in one variable',
    types: [],
  },
  {
    id: 'alg.linear-functions',
    section: 'math',
    domainId: 'algebra',
    title: STORE ? 'Lines and linear functions' : 'Linear functions',
    // Slopes of parallel and perpendicular lines, equations of lines.
    types: [
      { moduleId: 'geoParallel', templateIds: ['gl3.slopes'] },
    ],
  },
  {
    id: 'alg.linear-eq-2v',
    section: 'math',
    domainId: 'algebra',
    title: STORE ? 'Linear equations with x and y' : 'Linear equations in two variables',
    types: [
      { moduleId: 'geoParallel', templateIds: ['gl3.slopes'] },
    ],
  },
  {
    id: 'alg.systems-linear',
    section: 'math',
    domainId: 'algebra',
    title: STORE ? 'Systems of equations' : 'Systems of two linear equations in two variables',
    types: [
      { moduleId: 'linearSystems', templateIds: ['sy.two', 'sy.words'] },
    ],
  },
  {
    id: 'alg.linear-inequalities',
    section: 'math',
    domainId: 'algebra',
    title: STORE ? 'Inequalities' : 'Linear inequalities in one or two variables',
    types: [
      { moduleId: 'inequalities', templateIds: ['ineq.linear', 'ineq.distribute', 'ineq.fraction', 'ineq.compound'] },
    ],
  },

  // Advanced Math (~35%)
  {
    id: 'adv.equivalent-expressions',
    section: 'math',
    domainId: 'advanced-math',
    title: STORE ? 'Rewriting expressions' : 'Equivalent expressions',
    types: [
      { moduleId: 'composition', templateIds: ['comp.expr'] },
      { moduleId: 'factoring', templateIds: ['fa.gcf', 'fa.squares', 'fa.cubes', 'fa.trinomial', 'fa.grouping', 'fa.complete'] },
      { moduleId: 'quadratics', templateIds: ['cs.form'] },
    ],
  },
  {
    id: 'adv.nonlinear-equations',
    section: 'math',
    domainId: 'advanced-math',
    title: STORE ? 'Quadratic and other equations' : 'Nonlinear equations in one variable and systems of equations in two variables',
    types: [
      { moduleId: 'polyZeros', templateIds: ['pz.zeros'] },
      { moduleId: 'rationalFns', templateIds: ['rf.equation'] },
      { moduleId: 'linearSystems', templateIds: ['sy.nonlinear'] },
    ],
  },
  {
    id: 'adv.nonlinear-functions',
    section: 'math',
    domainId: 'advanced-math',
    title: STORE ? 'Curves: quadratic, exponential and more' : 'Nonlinear functions (quadratic, exponential, polynomial, rational, radical, absolute value)',
    types: [
      { moduleId: 'graphFeatures', templateIds: ['gf.features'] },
      { moduleId: 'composition', templateIds: ['comp.value'] },
      { moduleId: 'functionOps', templateIds: ['ops.table', 'ops.graph', 'ops.formula'] },
      { moduleId: 'transformations', templateIds: ['tr.describe', 'tr.formula', 'tr.point', 'tr.equation', 'tr.steps'] },
      { moduleId: 'quadratics', templateIds: ['cs.vertex'] },
      { moduleId: 'optimization', templateIds: ['opt.wall', 'opt.pens', 'opt.numbers', 'opt.revenue'] },
    ],
  },

  // Problem-Solving and Data Analysis (~15%)
  {
    id: 'psda.ratios-rates',
    section: 'math',
    domainId: 'data-analysis',
    title: STORE ? 'Ratios, rates and units' : 'Ratios, rates, proportional relationships and units',
    types: [
      { moduleId: 'geoRatios', templateIds: ['gr.proportion'] },
    ],
  },
  {
    id: 'psda.percentages',
    section: 'math',
    domainId: 'data-analysis',
    title: STORE ? 'Percents' : 'Percentages',
    types: [],
  },
  {
    id: 'psda.one-var-data',
    section: 'math',
    domainId: 'data-analysis',
    title: STORE ? 'Averages and spread' : 'One-variable data (distributions, center and spread)',
    types: [],
  },
  {
    id: 'psda.two-var-data',
    section: 'math',
    domainId: 'data-analysis',
    title: STORE ? 'Scatterplots and trends' : 'Two-variable data (models and scatterplots)',
    types: [],
  },
  {
    id: 'psda.probability',
    section: 'math',
    domainId: 'data-analysis',
    title: STORE ? 'Probability' : 'Probability and conditional probability',
    types: [],
  },
  {
    id: 'psda.inference',
    section: 'math',
    domainId: 'data-analysis',
    title: STORE ? 'Samples and margin of error' : 'Inference from sample statistics and margin of error',
    types: [],
  },
  {
    id: 'psda.claims',
    section: 'math',
    domainId: 'data-analysis',
    title: STORE ? 'Studies and experiments' : 'Evaluating statistical claims (observational studies and experiments)',
    types: [],
  },

  // Geometry and Trigonometry (~15%)
  {
    id: 'geo.area-volume',
    section: 'math',
    domainId: 'geometry-trig',
    title: 'Area and volume',
    types: [
      { moduleId: 'geoPolygonArea', templateIds: ['ar.basic'] },
      { moduleId: 'geoCircleArea', templateIds: ['ca.circle'] },
      { moduleId: 'geoPrismsPyramids', templateIds: ['sv.prism', 'sv.pyramid'] },
    ],
  },
  {
    id: 'geo.lines-angles-triangles',
    section: 'math',
    domainId: 'geometry-trig',
    title: STORE ? 'Angles and triangles' : 'Lines, angles and triangles',
    types: [
      { moduleId: 'geoSegments', templateIds: ['gs.addition', 'gs.midpoint', 'gs.coord'] },
      { moduleId: 'geoAngles', templateIds: ['ga.addition', 'ga.bisector', 'ga.pairs', 'ga.words'] },
      { moduleId: 'geoParallel', templateIds: ['gl3.pairs', 'gl3.solve'] },
      { moduleId: 'geoPolygonAngles', templateIds: ['gpa.triangle', 'gpa.polygon'] },
      { moduleId: 'geoCongruence', templateIds: ['gc.solve'] },
      { moduleId: 'geoIsosceles', templateIds: ['gi.solve'] },
      { moduleId: 'geoRatios', templateIds: ['gr.polygons'] },
      { moduleId: 'geoSimilarTriangles', templateIds: ['gt.solve'] },
      { moduleId: 'geoProportionalParts', templateIds: ['gp.splitter', 'gp.bisector'] },
    ],
  },
  {
    id: 'geo.right-triangles-trig',
    section: 'math',
    domainId: 'geometry-trig',
    title: STORE ? 'Right triangles and trig' : 'Right triangles and trigonometry',
    types: [
      { moduleId: 'rightTriangle', templateIds: ['rt.ratios', 'rt.special', 'rt.side', 'rt.angle'] },
      { moduleId: 'unitCircle', templateIds: ['uc.exact'] },
      { moduleId: 'geoRightSimilar', templateIds: ['rs.altitude'] },
      { moduleId: 'geoPythagorean', templateIds: ['py.side', 'py.classify', 'py.apply'] },
      { moduleId: 'geoSpecialRight', templateIds: ['sp.special'] },
      { moduleId: 'geoTrigRatios', templateIds: ['tr.ratio', 'tr.side', 'tr.angle'] },
    ],
  },
  {
    id: 'geo.circles',
    section: 'math',
    domainId: 'geometry-trig',
    title: 'Circles',
    types: [
      { moduleId: 'angleMeasure', templateIds: ['am.convert', 'am.arc'] },
      { moduleId: 'geoTangentChords', templateIds: ['tc.arcs'] },
      { moduleId: 'geoCircleAngles', templateIds: ['ia.inscribed'] },
      { moduleId: 'geoCircleMeasures', templateIds: ['cm.equation'] },
      { moduleId: 'geoCircleArea', templateIds: ['ca.sector'] },
    ],
  },
]

/** In test order. */
export const SAT_RW_DOMAINS: readonly SatRwDomainDef[] = [
  { id: 'craft', unitId: 'satrw-craft', title: STORE ? 'Words and how texts work' : 'Craft and Structure', share: 0.28, shareLabel: 'About 28%' },
  { id: 'info', unitId: 'satrw-info', title: STORE ? 'What a text says' : 'Information and Ideas', share: 0.26, shareLabel: 'About 26%' },
  { id: 'conventions', unitId: 'satrw-conventions', title: STORE ? 'Grammar and punctuation' : 'Standard English Conventions', share: 0.26, shareLabel: 'About 26%' },
  { id: 'expression', unitId: 'satrw-expression', title: STORE ? 'Putting ideas together' : 'Expression of Ideas', share: 0.2, shareLabel: 'About 20%' },
]

/** The skills of the Reading and Writing section, in test order. The order inside a domain is ours. */
export const SAT_RW_SKILLS: readonly SatRwSkillDef[] = [
  { id: 'rw.wic', section: 'rw', domainId: 'craft', title: STORE ? 'The word that fits' : 'Words in context', types: [] },
  { id: 'rw.tsp', section: 'rw', domainId: 'craft', title: STORE ? 'How a text is built, and why' : 'Text structure and purpose', types: [] },
  { id: 'rw.ctc', section: 'rw', domainId: 'craft', title: STORE ? 'Two texts on one topic' : 'Cross-text connections', types: [] },
  { id: 'rw.cid', section: 'rw', domainId: 'info', title: STORE ? 'Main ideas and details' : 'Central ideas and details', types: [] },
  { id: 'rw.coe-text', section: 'rw', domainId: 'info', title: STORE ? 'Evidence from a text' : 'Command of evidence: texts', types: [] },
  { id: 'rw.coe-data', section: 'rw', domainId: 'info', title: STORE ? 'Evidence from a table or graph' : 'Command of evidence: tables and graphs', types: [] },
  { id: 'rw.inf', section: 'rw', domainId: 'info', title: STORE ? 'What follows from a text' : 'Inferences', types: [] },
  { id: 'rw.boundaries', section: 'rw', domainId: 'conventions', title: STORE ? 'Punctuating sentences' : 'Boundaries', types: [{ moduleId: 'rwBoundaries' as ModuleId, templateIds: ['rb.join', 'rb.inside'] }] },
  { id: 'rw.form', section: 'rw', domainId: 'conventions', title: STORE ? 'Verbs, pronouns and agreement' : 'Form, structure and sense', types: [{ moduleId: 'rwFormSense' as ModuleId, templateIds: ['rf.agree', 'rf.pronoun'] }] },
  { id: 'rw.trans', section: 'rw', domainId: 'expression', title: STORE ? 'Transition words' : 'Transitions', types: [{ moduleId: 'rwTransitions' as ModuleId, templateIds: ['rt.pick'] }] },
  { id: 'rw.rs', section: 'rw', domainId: 'expression', title: STORE ? 'From notes to a sentence' : 'Rhetorical synthesis', types: [] },
]

/** Any skill of either section. */
export function getSatSkill(id: string): AnySatSkillDef | undefined {
  return SAT_SKILLS.find((k) => k.id === id) ?? SAT_RW_SKILLS.find((k) => k.id === id)
}

/** Every skill, math first. */
export function satSkillIds(): SatSkillId[] {
  return [...SAT_SKILLS, ...SAT_RW_SKILLS].map((k) => k.id)
}

export function getSatDomain(id: string): SatDomainDef | undefined {
  return SAT_DOMAINS.find((d) => d.id === id)
}

export function getSatDomainByUnit(unitId: string): SatDomainDef | undefined {
  return SAT_DOMAINS.find((d) => d.unitId === unitId)
}

export function getSatDomainByReview(reviewId: string): SatDomainDef | undefined {
  return SAT_DOMAINS.find((d) => d.reviewId === reviewId)
}

export function skillsInDomain(domainId: SatDomainId): SatSkillDef[] {
  return SAT_SKILLS.filter((s) => s.domainId === domainId)
}

/**
 * Deduplicated `(moduleId, templateIds)` refs across all skills in a domain,
 * sorted by curriculum order (`ModuleDef.order`) with templates in module order.
 */
export function domainTypeRefs(domainId: SatDomainId): SatTypeRef[] {
  const byModule = new Map<ModuleId, Set<string>>()
  for (const skill of skillsInDomain(domainId)) {
    for (const ref of skill.types) {
      if (!hasModule(ref.moduleId)) continue
      let set = byModule.get(ref.moduleId)
      if (!set) {
        set = new Set<string>()
        byModule.set(ref.moduleId, set)
      }
      for (const id of ref.templateIds) set.add(id)
    }
  }
  const modules = [...byModule.keys()].map((id) => getModule(id))
  modules.sort((a, b) => a.order - b.order || a.id.localeCompare(b.id))
  const out: SatTypeRef[] = []
  for (const mod of modules) {
    const wanted = byModule.get(mod.id)!
    const templateIds = mod.templates.map((t) => t.id).filter((id) => wanted.has(id))
    if (templateIds.length > 0) out.push({ moduleId: mod.id, templateIds })
  }
  return out
}

export function domainTemplateIds(domainId: SatDomainId): string[] {
  const out: string[] = []
  for (const ref of domainTypeRefs(domainId)) {
    for (const id of ref.templateIds) out.push(id)
  }
  return out
}

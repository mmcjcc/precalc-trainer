/**
 * Content registry — public API of the content layer (see docs/BUILD_GUIDE.md §6).
 */
export { makeRng, mixSeed, mulberry32, randomSeed, seedFromBase36, seedToBase36 } from './rng'
export type * from './types'
export {
  MODULES,
  allTemplates,
  generateDrill,
  generateProblem,
  getModule,
  getTemplate,
  hasModule,
  problemId,
  registerDrillGenerator,
  registerModule,
  retireTemplate,
  retiredTemplate,
  type RetiredTemplate,
} from './registry'

import '@/content/boot'

export {
  DEFAULT_REVIEW_COUNT,
  DEFAULT_SAT_REVIEW_COUNT,
  REVIEW_COUNTS,
  SAT_DOMAIN_REVIEW_COUNT,
  SAT_PRACTICE_REVIEW_ID,
  SAT_REVIEW_COUNTS,
  getReview,
  resolveReview,
  satReviews,
  unitReviewId,
  unitReviews,
  type ReviewCount,
  type ReviewDef,
  type ReviewTopicRef,
  type ResolvedTemplate,
  type ResolvedTopic,
  type SatReviewCount,
} from './reviews'
export {
  COURSES,
  courseOfModule,
  courseOfSkill,
  getCourse,
  modulesInUnit,
  shownUnits,
  unitsWithModules,
  type CourseDef,
  type UnitDef,
} from './courses'
export {
  SAT_DOMAINS,
  SAT_RW_DOMAINS,
  SAT_RW_SKILLS,
  SAT_SKILLS,
  domainTemplateIds,
  domainTypeRefs,
  getSatDomain,
  getSatDomainByReview,
  getSatDomainByUnit,
  getSatSkill,
  satSkillIds,
  skillsInDomain,
  type AnySatSkillDef,
  type SatDomainDef,
  type SatDomainId,
  type SatRwDomainDef,
  type SatRwDomainId,
  type SatRwSkillDef,
  type SatSkillDef,
  type SatTypeRef,
} from './sat/skills'

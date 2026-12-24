import type { ModuleId } from '@/shared/types'
import { mixSeed } from './rng'
import type { DifficultyKnobs, DrillItem, ModuleDef, ProblemInstance, TemplateDef } from './types'

const registry = new Map<ModuleId, ModuleDef>()
let drillGenerator: ((seed: number, count: number, family?: string) => DrillItem[]) | null = null

export const MODULES: ModuleDef[] = []

export function registerModule(def: ModuleDef): void {
  registry.set(def.id, def)
  const i = MODULES.findIndex((m) => m.id === def.id)
  if (i >= 0) MODULES.splice(i, 1)
  MODULES.push(def)
  MODULES.sort((a, b) => a.order - b.order)
}

export function registerDrillGenerator(fn: (seed: number, count: number, family?: string) => DrillItem[]): void {
  drillGenerator = fn
}

export function getModule(id: ModuleId): ModuleDef {
  const m = registry.get(id)
  if (!m) throw new Error(`Unknown module: ${id}`)
  return m
}

export function hasModule(id: string): id is ModuleId {
  return registry.has(id as ModuleId)
}

/**
 * A problem type that is no longer offered. It is in no list (the module page, sets, reviews, Progress rings), but its
 * id still builds: a saved problem, a link and the history keep working. `successor` is the type to practice instead.
 */
export interface RetiredTemplate {
  moduleId: ModuleId
  template: TemplateDef
  successor: string
}

const retired = new Map<string, RetiredTemplate>()

export function retireTemplate(def: RetiredTemplate): void {
  retired.set(def.template.id, def)
}

export function retiredTemplate(templateId: string): RetiredTemplate | undefined {
  return retired.get(templateId)
}

export function getTemplate(moduleId: ModuleId, templateId: string): TemplateDef {
  const old = retired.get(templateId)
  const t = getModule(moduleId).templates.find((x) => x.id === templateId) ?? (old?.moduleId === moduleId ? old.template : undefined)
  if (!t) throw new Error(`Unknown template: ${moduleId}/${templateId}`)
  return t
}

/**
 * A few types check every problem they build and refuse one now and then: the answer would show on a rule card, say. A
 * test has to hear of it, so there the refusal is thrown. A student gets another problem of the same type instead of an
 * error screen. It depends on the seed alone, so a saved problem, a link and a second device show the same one.
 */
export const redraw = { on: import.meta.env.MODE !== 'test' }

const REDRAWS = 8

export function generateProblem(
  moduleId: ModuleId,
  templateId: string,
  seed: number,
  knobs: DifficultyKnobs = {},
): ProblemInstance {
  const template = getTemplate(moduleId, templateId)
  const own = seed >>> 0
  try {
    return template.generate(own, knobs)
  } catch (error) {
    if (!redraw.on) throw error
    console.error(error)
    for (let k = 1; k <= REDRAWS; k++) {
      try {
        const next = template.generate(mixSeed(own, k), knobs)
        return { ...next, seed: own, id: `${next.id.slice(0, next.id.lastIndexOf('/') + 1)}${own.toString(36)}` }
      } catch {
        // Refused as well: the next one.
      }
    }
    throw error
  }
}

export function generateDrill(seed: number, count: number, family?: string): DrillItem[] {
  if (!drillGenerator) throw new Error('Drill generator not registered')
  return drillGenerator(seed >>> 0, count, family)
}

export function allTemplates(): { module: ModuleDef; template: TemplateDef }[] {
  return MODULES.flatMap((module) => module.templates.map((template) => ({ module, template })))
}

export function problemId(moduleId: ModuleId, templateId: string, version: number, seed: number): string {
  return `${moduleId}/${templateId}@${version}/${(seed >>> 0).toString(36)}`
}

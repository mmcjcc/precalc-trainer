import type { ModuleId } from '@/shared/types'
import { ContentNotLoaded } from './outline'
import { mixSeed } from './rng'
import type { DifficultyKnobs, DrillItem, ModuleDef, ProblemInstance, TemplateDef } from './types'

/** What the app reads: the module itself, or its outline from the generated catalog until its files are here. */
const registry = new Map<ModuleId, ModuleDef>()
/** Exactly what a module's own files registered. */
const loaded = new Map<ModuleId, ModuleDef>()
const outlines = new Map<ModuleId, ModuleDef>()
let drillGenerator: ((seed: number, count: number, family?: string) => DrillItem[]) | null = null

export const MODULES: ModuleDef[] = []

export function registerModule(def: ModuleDef): void {
  loaded.set(def.id, def)
  put(withOutline(def))
}

/** From catalog.ts, before any module loads. A module that is here already keeps its place. */
export function registerOutline(outline: ModuleDef): void {
  outlines.set(outline.id, outline)
  put(withOutline(loaded.get(outline.id) ?? outline))
}

/**
 * A module can be loaded before a lesson folder that adds problem types to it (a flow imports the module for its
 * grader). Until that folder is here too, the added types keep their outlines: no list may lose a line.
 */
function withOutline(def: ModuleDef): ModuleDef {
  const outline = outlines.get(def.id)
  if (!outline || outline === def || hasAll(def, outline)) return def
  const mine = new Map(def.templates.map((t) => [t.id, t]))
  const listed = new Set(outline.templates.map((t) => t.id))
  return { ...def, blurb: outline.blurb, templates: [...outline.templates.map((t) => mine.get(t.id) ?? t), ...def.templates.filter((t) => !listed.has(t.id))] }
}

function hasAll(def: ModuleDef, outline: ModuleDef): boolean {
  const mine = new Set(def.templates.map((t) => t.id))
  return outline.templates.every((t) => mine.has(t.id))
}

/** Are the module's own files here, and every problem type the catalog lists for it? */
export function moduleLoaded(id: string): boolean {
  const def = loaded.get(id as ModuleId)
  const outline = outlines.get(id as ModuleId)
  return def !== undefined && (outline === undefined || hasAll(def, outline))
}

/** The module as its own files registered it, for the lessons that add to it (parts/define.ts). */
export function loadedModule(id: ModuleId): ModuleDef {
  const def = loaded.get(id)
  if (!def) throw new Error(`Unknown module: ${id}${registry.has(id) ? ' (only its outline is here: import the module first)' : ''}`)
  return def
}

function put(def: ModuleDef): void {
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
    // A lesson whose files are not here yet has no problem at any seed: its screen has to wait for them.
    if (!redraw.on || error instanceof ContentNotLoaded) throw error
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

/** For the generated catalog, which lists them so that a saved problem of such a type is known at the start. */
export function retiredTypes(): RetiredTemplate[] {
  return [...retired.values()].sort((a, b) => (a.template.id < b.template.id ? -1 : 1))
}

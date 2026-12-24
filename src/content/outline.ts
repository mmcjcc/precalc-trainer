/**
 * What the app knows of a module before its files are loaded: its line in the generated catalog, and a ModuleDef made
 * from that line. Titles, descriptions and difficulty settings are the real ones, so every screen that only lists things
 * works as if the module were there. Asking such a module for a problem throws `ContentNotLoaded`: a screen that shows
 * problems waits for the module first (components/ContentGate.tsx).
 */
import type { ModuleId } from '@/shared/types'
import type { KnobDef, ModuleDef, TemplateDef } from './types'

/** The files that load together (modules/packs), or a parts-kit lesson, which loads by itself. */
export type PackId = 'math' | 'geometry' | 'chemistry' | 'readingWriting' | 'lesson'

export interface TemplateOutline {
  id: string
  title: string
  description: string
  version: number
  /** Without `default` when that is undefined: the setting is off. */
  knobs?: readonly (Omit<KnobDef, 'default'> & Partial<KnobDef>)[]
  /** Written with the parts kit. */
  parts?: true
}

/** A type that is no longer offered (registry.ts, `retireTemplate`): only saved problems, links and the history name it. */
export interface RetiredOutline extends TemplateOutline {
  moduleId: string
  /** The type to practice instead. */
  successor: string
}

export interface ModuleOutline {
  /** A ModuleId (three older ids are not in that list). */
  id: string
  subject?: string
  title: string
  blurb: string
  order: number
  pack: PackId
  /**
   * The lesson folders (content/lessons) it cannot do without: its own when it is a lesson, the ones that add problem
   * types to it, and the ones whose mistakes any of these name.
   */
  lessons?: readonly string[]
  /** How many rule cards it has. */
  ruleCount: number
  templates: readonly TemplateOutline[]
}

/** A problem, a rule card or a hint of a module whose files are not loaded yet: the screen has to wait for them. */
export class ContentNotLoaded extends Error {
  readonly moduleId: string
  constructor(moduleId: string, what = 'a problem') {
    super(`${moduleId}: asked for ${what} before its files were loaded. Put a ContentGate around the screen.`)
    this.name = 'ContentNotLoaded'
    this.moduleId = moduleId
  }
}

/** For the places that turn any other error into "this link does not work" or a plainer line. */
export function throwIfNotLoaded(error: unknown): void {
  if (error instanceof ContentNotLoaded) throw error
}

const notLoaded = (moduleId: string, what?: string) => (): never => {
  throw new ContentNotLoaded(moduleId, what)
}

export function outlineTemplate(moduleId: string, t: TemplateOutline): TemplateDef {
  return { id: t.id, title: t.title, description: t.description, version: t.version, knobs: (t.knobs ?? []).map((k) => ({ ...k, default: k.default })), generate: notLoaded(moduleId) }
}

export function outlineModule(o: ModuleOutline): ModuleDef {
  return {
    id: o.id as ModuleId,
    ...(o.subject !== undefined ? { subject: o.subject } : {}),
    title: o.title,
    blurb: o.blurb,
    order: o.order,
    templates: o.templates.map((t) => outlineTemplate(o.id, t)),
    ruleCards: [],
    progress: notLoaded(o.id, 'progress'),
    nextStep: notLoaded(o.id, 'a next step'),
  }
}

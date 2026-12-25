/**
 * `defineLesson` turns a lesson's description into a module of the app: it registers the module, its catalog entries
 * (and with them its monsters), and wraps every template in the draw loop, so a lesson never writes a generator.
 *
 * `extendModule` does the same for a lesson that only adds problem types to a module that already exists.
 *
 * One seed always gives one problem. The loop tries the seed's own random streams one after another until a draw passes
 * the gate in check.ts; the slip a seed promises is picked from the seed alone.
 */
import { registerLessonPatterns } from '@/engine'
import { lessonEntry, lessonOrder } from '@/shared/lessons'
import type { ErrorPatternId, ModuleId } from '@/shared/types'
import { throwIfNotLoaded } from '../outline'
import { notePartsType } from '../partsTypes'
import { getModule, loadedModule, problemId, registerModule } from '../registry'
import { makeRng, mixSeed } from '../rng'
import type { ModuleDef, ProblemInstance, TemplateDef } from '../types'
import { cardForMistake, issuesOf, type LessonWords } from './check'
import { showAnswer } from './grade'
import type { LessonDef, LessonMistake, ModuleExtension, Part, PartTrap, PartsAnswer, PartsDraft, PartsTemplate } from './types'

export { cardForMistake } from './check'

/** How many random streams a seed may try before the template is called broken. */
export const TRIES = 200

/** Keeps the choice of the promised slip apart from the draws, so an even spread over seeds does not lean on them. */
const PROMISE_SALT = 0x51ab

const lessons = new Map<string, LessonDef>()
/** By folder id and then by module: one folder may extend several modules. */
const extensions = new Map<string, Map<ModuleId, ModuleExtension>>()
/** What each parts template's problems may open and name, and the folder it belongs to. */
const owners = new Map<string, { id: string; words: LessonWords }>()

function own(t: PartsTemplate, id: string, words: LessonWords): void {
  owners.set(t.id, { id, words })
  notePartsType(t.id)
}

/** The slip this seed promises: the first wanted one the draw has, else any of the draw's slips, each as often. */
function promiseOf(draft: PartsDraft, seed: number): { part: Part; trap: PartTrap } | null {
  const all = draft.parts.flatMap((part) => part.traps.map((trap) => ({ part, trap })))
  if (all.length === 0) return null
  const rng = makeRng(mixSeed(seed, PROMISE_SALT))
  const oneOf = (id: ErrorPatternId) => rng.pick(all.filter((a) => a.trap.id === id))
  const wanted = draft.promise?.find((id) => all.some((a) => a.trap.id === id))
  // By id first: a slip that several parts share would otherwise come up more often than the others.
  return oneOf(wanted ?? rng.pick([...new Set(all.map((a) => a.trap.id))]))
}

/** The stored answer of a draft. */
export function assemble(draft: PartsDraft, def: LessonWords, seed: number): PartsAnswer {
  const promised = promiseOf(draft, seed)
  const ruleCards = [
    ...new Set([
      ...draft.parts.map((p) => p.ruleCard),
      ...draft.parts.flatMap((p) => p.traps.map((t) => cardForMistake(def, p, t.id))),
      ...(draft.cards ?? []),
    ]),
  ]
  return {
    type: 'parts',
    prompt: draft.prompt,
    ...(draft.display ? { display: draft.display } : {}),
    ...(draft.givens ? { givens: draft.givens } : {}),
    ...(draft.figures ? { figures: draft.figures } : {}),
    parts: draft.parts,
    ruleCards,
    expectedDisplay: draft.parts.map((p) => `${p.label}: ${showAnswerSafely(p)}`).join('; '),
    ...(draft.graphIt ? { graphIt: draft.graphIt } : {}),
    ...(draft.countAfter !== undefined ? { countAfter: draft.countAfter } : {}),
    ...(promised ? { trap: promised.trap.id, trapPart: promised.part.id, trapAnswer: promised.trap.answer } : {}),
  }
}

/** A malformed answer is for the gate to report, part by part; it must not stop the assembly before the gate looks. */
function showAnswerSafely(part: Part): string {
  try {
    return showAnswer(part)
  } catch {
    return typeof part.answer === 'string' ? part.answer : part.answer.join(', ')
  }
}

export interface Refusal {
  text: string
  /** The lesson is at fault, not the numbers (check.ts). */
  lesson: boolean
  params?: PartsDraft['params']
}

export interface Drawn {
  draft: PartsDraft
  answer: PartsAnswer
}

/** `moreTraps` never turn a draw down, so the ones the gate would have refused (a printed number, a later answer) go. */
function keepSoundSlips(answer: PartsAnswer, def: LessonWords, draft: PartsDraft): void {
  for (const part of answer.parts) {
    if (part.kind !== 'measured' || !part.moreTraps) continue
    const alone = (slip: PartTrap) => ({ ...answer, parts: answer.parts.map((p) => (p === part ? { ...p, traps: [slip] } : p)) })
    part.moreTraps = part.moreTraps.filter((slip) => issuesOf(alone(slip), def, { first: true, around: draft }).length === 0)
  }
}

/** One seed's search: the problem it settles on, and why every earlier draw was turned away. */
export function drawLesson(template: PartsTemplate, def: LessonWords, seed: number): { drawn: Drawn | null; refusals: Refusal[] } {
  const refusals: Refusal[] = []
  for (let k = 0; k < TRIES; k++) {
    let draft: PartsDraft | null = null
    try {
      draft = template.draw(makeRng(mixSeed(seed, k)), seed)
      if (!draft) {
        refusals.push({ text: 'the template turned its own numbers down', lesson: false })
        continue
      }
      const answer = assemble(draft, def, seed)
      const [issue] = issuesOf(answer, def, { first: true, around: draft })
      if (!issue) {
        keepSoundSlips(answer, def, draft)
        return { drawn: { draft, answer }, refusals }
      }
      refusals.push({ ...issue, params: draft.params })
    } catch (e) {
      throwIfNotLoaded(e)
      // A student should get the next draw rather than an error page; the lesson's tests fail on it.
      refusals.push({ text: `the draw threw: ${e instanceof Error ? e.message : String(e)}`, lesson: true, params: draft?.params })
    }
  }
  return { drawn: null, refusals }
}

/** The refusals by kind, most common first: "31 × a: the answer … can be read in the prompt". */
export function commonRefusals(refusals: readonly Refusal[], most = 3): string[] {
  const counts = new Map<string, { n: number; example: string }>()
  for (const r of refusals) {
    const key = r.text.replace(/“[^”]*”/g, '“…”').replace(/-?\d+(?:\.\d+)?/g, '#')
    const seen = counts.get(key)
    if (seen) seen.n++
    else counts.set(key, { n: 1, example: r.text })
  }
  return [...counts.values()].sort((a, b) => b.n - a.n).slice(0, most).map((c) => `${c.n} × ${c.example}`)
}

function defaultInstructions({ parts, countAfter }: PartsDraft): string {
  // When the number of parts is not told, a problem with one part must not say so either.
  if (parts.length > 1 || countAfter !== undefined) return 'Answer one part at a time.'
  const kind = parts[0]?.kind
  if (kind === 'choice') return 'Choose your answer, then check it.'
  if (kind === 'multi') return 'Choose every answer that applies, then check.'
  if (kind === 'order') return 'Put the cards in order, then check.'
  return 'Work it out, then check your answer.'
}

function templateOf(t: PartsTemplate, def: LessonWords, moduleId: ModuleId): TemplateDef {
  const version = t.version ?? 1
  return {
    id: t.id,
    title: t.title,
    description: t.description,
    version,
    knobs: [],
    generate: (seed, knobs): ProblemInstance => {
      const { drawn, refusals } = drawLesson(t, def, seed)
      if (!drawn) throw new Error(`${t.id}, seed ${seed}: no good problem in ${TRIES} draws. Most common: ${commonRefusals(refusals).join(' | ')}`)
      const { draft, answer } = drawn
      return {
        id: problemId(moduleId, t.id, version, seed),
        moduleId,
        templateId: t.id,
        skill: t.id,
        genVersion: version,
        seed,
        knobs,
        kind: 'parts',
        title: draft.title,
        instructions: draft.instructions ?? defaultInstructions(draft),
        statementText: answer.prompt,
        vars: [],
        start: null,
        canonical: [],
        answer,
        graph: { kind: 'none' },
        calc: draft.calc ?? { ti84: [], nspire: [] },
        params: { ...draft.params, trap: answer.trap ?? '' },
      }
    },
  }
}

function firstRepeat(ids: readonly string[]): string | undefined {
  return ids.find((id, i) => ids.indexOf(id) !== i)
}

/** Faults that would break the whole lesson, found when it loads rather than by a student. */
function definitionFault(def: LessonDef | ModuleExtension, base?: ModuleDef): string | null {
  const templateIds = def.templates.map((t) => t.id)
  const cardIds = [...(base?.ruleCards ?? []), ...def.cards].map((c) => c.id)
  const twice = firstRepeat([...(base?.templates ?? []).map((t) => t.id), ...templateIds]) ?? firstRepeat(cardIds)
  if (twice) return `${twice} is declared twice`
  for (const id of templateIds) {
    const owner = owners.get(id)
    if (owner && owner.id !== def.id) return `template ${id} already belongs to ${owner.id}`
  }
  const opened = [...Object.values(def.mistakes).map((m) => m.card), ...Object.values(def.cardFor ?? {})]
  const lost = opened.find((id) => id !== undefined && !cardIds.includes(id))
  return lost ? `rule card ${lost} is not in this lesson` : null
}

/** Registers a lesson and returns its module. Every lesson's index.ts ends with this. */
export function defineLesson(def: LessonDef): ModuleDef {
  const fault = definitionFault(def)
  if (fault) throw new Error(`Lesson ${def.id}: ${fault}`)
  const module: ModuleDef = {
    id: def.id as ModuleId,
    ...(def.subject ? { subject: def.subject } : {}),
    title: def.title,
    blurb: def.blurb,
    order: def.order,
    templates: def.templates.map((t) => templateOf(t, def, def.id as ModuleId)),
    ruleCards: def.cards,
    progress: () => ({ stage: 0, total: 1, label: 'answer each part', anchorIndex: -1, path: 'none' }),
    nextStep: () => null,
  }
  // The catalog goes first: it refuses an id that is taken, and then nothing of the lesson is registered.
  registerLessonPatterns(def.id, def.mistakes)
  lessons.set(def.id, def)
  for (const t of def.templates) own(t, def.id, def)
  registerModule(module)
  return module
}

/** An extended module as it was before any lesson added to it, and as it is now. */
const extended = new Map<ModuleId, { base: ModuleDef; now: ModuleDef }>()

/**
 * Adds a lesson's problem types to a module that is already registered, after the module's own. The folder's index.ts
 * imports that module first (`import '@/content/modules/polyZeros'`), then ends with this, once for each module it extends.
 */
export function extendModule(def: ModuleExtension): ModuleDef {
  const entry = lessonEntry(def.id)
  if (entry && !entry.extends?.includes(def.module)) throw new Error(`Lesson ${def.id}: shared/lessons.ts does not say that it extends ${def.module}`)
  const current = loadedModule(def.module)
  const was = extended.get(def.module)
  // A module registered anew since (hot reload, a test) starts over from its own templates.
  const base = was && was.now === current ? was.base : current
  const others = lessonExtensions().filter((x) => x.module === def.module && x.id !== def.id)
  const fault = definitionFault(def, { ...base, ruleCards: [...base.ruleCards, ...others.flatMap((x) => x.cards)] })
  if (fault) throw new Error(`Lesson ${def.id}: ${fault}`)

  const mine = new Map(extensions.get(def.id)).set(def.module, def)
  registerLessonPatterns(def.id, Object.assign({}, ...[...mine.values()].map((x) => x.mistakes)))
  extensions.set(def.id, mine)

  // Several folders may extend one module: their templates follow each other in the order of shared/lessons.ts.
  const all = byPlace([...others, def])
  const now: ModuleDef = {
    ...base,
    blurb: all.reduce((blurb, x) => x.blurb ?? blurb, base.blurb),
    templates: [...base.templates, ...all.flatMap((x) => x.templates.map((t) => templateOf(t, extensionWords(x, base), def.module)))],
    ruleCards: [...base.ruleCards, ...all.flatMap((x) => x.cards)],
  }
  for (const t of def.templates) own(t, def.id, extensionWords(def, base))
  extended.set(def.module, { base, now })
  registerModule(now)
  return now
}

/** An added problem type may open the module's own cards as well as the new ones. */
function extensionWords(def: ModuleExtension, base: ModuleDef): LessonWords {
  return { cards: [...base.ruleCards, ...def.cards], mistakes: def.mistakes, ...(def.cardFor ? { cardFor: def.cardFor } : {}) }
}

/** What a parts template's problems may open: its lesson's cards and mistakes. Undefined for a problem type without the kit. */
export function lessonOf(templateId: string): LessonWords | undefined {
  return owners.get(templateId)?.words
}

function byPlace<T extends { id: string }>(defs: T[]): T[] {
  const place = (def: T) => {
    const i = lessonOrder(def.id)
    return i < 0 ? Infinity : i
  }
  return defs.sort((a, b) => (place(a) === place(b) ? 0 : place(a) - place(b)))
}

/** Every lesson, in the order of shared/lessons.ts; a lesson only a test knows comes last. */
export function lessonDefs(): LessonDef[] {
  return byPlace([...lessons.values()])
}

/** Every extension of an existing module, in the order of shared/lessons.ts. */
export function lessonExtensions(): ModuleExtension[] {
  return byPlace([...extensions.values()].flatMap((m) => [...m.values()]))
}

/** The class a lesson's mistakes are from; an extension has the subject of the module it extends. Absent = precalculus. */
export function lessonSubject(id: string): ModuleDef['subject'] {
  const [first] = extensions.get(id)?.keys() ?? []
  return first ? getModule(first).subject : lessons.get(id)?.subject
}

export function lessonDef(id: string): LessonDef | undefined {
  return lessons.get(id)
}

/** Every mistake the lessons add, in lesson order and then as declared. */
export function lessonMistakes(): (LessonMistake & { id: ErrorPatternId; lessonId: string })[] {
  return byPlace<LessonDef | ModuleExtension>([...lessonDefs(), ...lessonExtensions()]).flatMap((def) => Object.entries(def.mistakes).map(([id, m]) => ({ ...m, id: id as ErrorPatternId, lessonId: def.id })))
}

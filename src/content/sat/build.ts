/**
 * From a template or a bank item to the question a screen shows, and the refs a run saves. Pure: the same ref gives the
 * same question. registry.ts finds the source of a ref; the tests of one item file use this without the registry.
 *
 * Refs: `t/<template id>.<version>/<seed36>/<level>/<m|t>/<t|p>` (multiple choice or typed; test or practice pool) and
 * `b/<bank id>.<version>/<salt36>` (the salt orders the choices).
 */
import { makeRng, mixSeed, seedToBase36 } from '../rng'
import { choiceValue } from './rich'
import type { SatBankItem, SatChoice, SatChoiceId, SatDraft, SatFormat, SatItem, SatLevel, SatPool, SatSection, SatSkillId, SatTemplate } from './types'

const LETTERS: readonly SatChoiceId[] = ['A', 'B', 'C', 'D']
/** Mixed into the seed so that the order of the choices never follows the template's own draws. */
const ORDER_SALT = 0x5a7

export type SatRef =
  | { kind: 'template'; id: string; version: number; seed: number; level: SatLevel; format: SatFormat; pool: SatPool }
  | { kind: 'bank'; id: string; version: number; salt: number }

export function sectionOfSkill(skill: SatSkillId): SatSection {
  return skill.startsWith('rw.') ? 'rw' : 'math'
}

export function templateRef(template: Pick<SatTemplate, 'id' | 'version'>, seed: number, level: SatLevel, format: SatFormat, pool: SatPool): string {
  return `t/${template.id}.${template.version}/${seedToBase36(seed)}/${level}/${format === 'mc' ? 'm' : 't'}/${pool === 'test' ? 't' : 'p'}`
}

export function bankRef(item: Pick<SatBankItem, 'id' | 'version'>, salt: number): string {
  return `b/${item.id}.${item.version}/${seedToBase36(salt)}`
}

export function parseRef(ref: string): SatRef | null {
  const t = /^t\/([^/]+)\.(\d+)\/([0-9a-z]{1,7})\/([123])\/([mt])\/([tp])$/.exec(ref)
  if (t) {
    return {
      kind: 'template',
      id: t[1]!,
      version: Number(t[2]),
      seed: parseInt(t[3]!, 36) >>> 0,
      level: Number(t[4]) as SatLevel,
      format: t[5] === 'm' ? 'mc' : 'typed',
      pool: t[6] === 't' ? 'test' : 'practice',
    }
  }
  const b = /^b\/([^/]+)\.(\d+)\/([0-9a-z]{1,7})$/.exec(ref)
  return b ? { kind: 'bank', id: b[1]!, version: Number(b[2]), salt: parseInt(b[3]!, 36) >>> 0 } : null
}

/** FNV-1a, 32 bits, in base 36. */
function hash(text: string): string {
  let h = 0x811c9dc5
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  return (h >>> 0).toString(36)
}

type Meta = Pick<SatItem, 'ref' | 'skill' | 'level' | 'pool' | 'sourceId'>

/** The draft with its choices in order. `seed` orders them. */
export function itemFromDraft(draft: SatDraft, meta: Meta, seed: number): SatItem {
  const base = {
    ...meta,
    section: sectionOfSkill(meta.skill),
    stimulus: draft.stimulus,
    question: draft.question,
    solution: draft.solution,
    ...(draft.family !== undefined ? { family: draft.family } : {}),
  }
  if (draft.format === 'typed') {
    const { accept, traps } = draft
    return { ...base, format: 'typed', accept, traps, sig: hash(JSON.stringify([draft.question, accept])) }
  }
  const raw: Omit<SatChoice, 'id'>[] = [
    { text: draft.right.text, right: true, why: draft.right.why },
    ...draft.wrong.map((w) => ({ text: w.text, right: false, slip: w.slip, why: w.why })),
  ]
  let ordered = makeRng(mixSeed(seed, ORDER_SALT)).shuffle(raw)
  // checkItem.ts refuses a choice without a number, so the shuffled order is only a fallback here.
  if (draft.order === 'ascending' && raw.every((c) => choiceValue(c.text) !== null)) {
    ordered = raw.slice().sort((a, b) => choiceValue(a.text)! - choiceValue(b.text)!)
  }
  const choices = ordered.map((c, i) => ({ id: LETTERS[i]!, ...c }))
  const sig = hash(JSON.stringify([draft.question, choices.map((c) => c.text), choices.findIndex((c) => c.right)]))
  return { ...base, format: 'mc', choices, ...(draft.forms ? { forms: draft.forms } : {}), sig }
}

/** Throws what the template throws; resolveSatItem catches it. */
export function templateItem(skill: SatSkillId, template: SatTemplate, seed: number, level: SatLevel, format: SatFormat, pool: SatPool): SatItem {
  const draft = template.make(makeRng(seed), level, format, pool)
  return itemFromDraft(draft, { ref: templateRef(template, seed, level, format, pool), skill, level, pool, sourceId: template.id }, seed)
}

export function bankItem(skill: SatSkillId, item: SatBankItem, salt: number): SatItem {
  return itemFromDraft(item, { ref: bankRef(item, salt), skill, level: item.level, pool: item.pool, sourceId: item.id }, salt)
}

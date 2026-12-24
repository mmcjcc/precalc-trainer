/**
 * Every SAT item in the app. Item files are found by their name (items/README.md), one chunk each, and load on the first
 * SAT screen: call `loadSatItems()` and wait for it before anything else here.
 */
import { includesSubject } from '@/edition'
import { bankItem, bankRef, parseRef, templateItem, templateRef } from './build'
import { readBank } from './bankJson'
import type { SatBankItem, SatItem, SatItemsDef, SatLevel, SatFormat, SatPool, SatSkillId, SatTemplate } from './types'


type Load<T> = Record<string, () => Promise<T>>

const mathFiles: Load<SatItemsDef> = import.meta.glob<SatItemsDef>('./items/math/*.items.ts', { import: 'default' })
// Written as a test of the edition itself, so the store build carries no reading chunk.
const store = import.meta.env.VITE_EDITION === 'store'
const rwFiles: Load<SatItemsDef> = store ? {} : import.meta.glob<SatItemsDef>('./items/rw/*.items.ts', { import: 'default' })
const bankFiles: Load<unknown> = store ? {} : import.meta.glob<unknown>('./items/rw/bank/*.json', { import: 'default' })

interface Loaded {
  templates: Map<string, { skill: SatSkillId; template: SatTemplate }>
  bank: Map<string, { skill: SatSkillId; item: SatBankItem }>
  /** What a test must fail on; the app leaves the item out and goes on. */
  problems: string[]
}

let loaded: Loaded | null = null
let loading: Promise<void> | null = null

/** The skill a file is named for: './items/math/alg.linear-eq-1v.2.items.ts' is alg.linear-eq-1v. */
export function skillOfFile(path: string): string {
  const name = path.slice(path.lastIndexOf('/') + 1).replace(/\.(?:items\.ts|json)$/, '')
  return name.split('.').slice(0, 2).join('.')
}

async function read(drafts: boolean): Promise<Loaded> {
  // The mistakes' texts come with the questions; Home, which reads a saved run through this file, needs neither. First
  // the language mistakes the class lessons already have (rw_comma_splice and its kin).
  await import('../modules/satrw/mistakes')
  const { SAT_SLIP_CLASHES } = await import('./slips')
  const out: Loaded = { templates: new Map(), bank: new Map(), problems: [...SAT_SLIP_CLASHES] }
  const reading = includesSubject('English')
  const all = async <T,>(files: Load<T>) => Promise.all(Object.entries(files).map(async ([path, load]) => [path, await load()] as const))
  const [defs, banks] = await Promise.all([all(reading ? { ...mathFiles, ...rwFiles } : mathFiles), all(reading ? bankFiles : {})])

  const add = (path: string, def: SatItemsDef) => {
    if (def.skill !== skillOfFile(path)) out.problems.push(`${path} holds ${def.skill}: name the file for its skill`)
    for (const template of def.templates ?? []) {
      if (out.templates.has(template.id)) out.problems.push(`${path}: template id ${template.id} is taken`)
      else out.templates.set(template.id, { skill: def.skill, template })
    }
    for (const item of def.bank ?? []) {
      if (out.bank.has(item.id)) out.problems.push(`${path}: bank id ${item.id} is taken`)
      else out.bank.set(item.id, { skill: def.skill, item })
    }
  }
  for (const [path, def] of defs) add(path, def)
  for (const [path, raw] of banks) {
    const { skill, items, problems } = readBank(raw, { drafts })
    out.problems.push(...problems.map((p) => `${path}: ${p}`))
    if (skill) add(path, { skill, bank: items })
  }
  return out
}

/**
 * Loads math, and reading where the edition has it. Safe to call again. It rejects when a chunk will not load (offline, or
 * a new release replaced it): say so with "Try again", which calls it once more. `drafts` also loads reading items nobody
 * has passed yet: for tests and for looking at a screen, never in the app.
 */
export function loadSatItems(opts: { drafts?: boolean } = {}): Promise<void> {
  if (loaded) return Promise.resolve()
  loading ??= read(opts.drafts ?? false).then(
    (all) => {
      loaded = all
    },
    (error: unknown) => {
      loading = null
      throw error
    },
  )
  return loading
}

/** Forget everything loaded (tests only). */
export function resetSatItemsForTests(): void {
  loaded = null
  loading = null
}

function need(): Loaded {
  if (!loaded) throw new Error('SAT items are not loaded yet: await loadSatItems() first')
  return loaded
}

/**
 * The question behind a ref, or null when its source is gone or has another version. Compare its `sig` with the saved one:
 * another hash means the item was changed without a new version, and it is treated like null.
 */
export function resolveSatItem(ref: string): SatItem | null {
  const { templates, bank } = need()
  const r = parseRef(ref)
  if (!r) return null
  if (r.kind === 'bank') {
    const hit = bank.get(r.id)
    return hit && hit.item.version === r.version ? bankItem(hit.skill, hit.item, r.salt) : null
  }
  const hit = templates.get(r.id)
  if (!hit || hit.template.version !== r.version) return null
  if (!hit.template.levels.includes(r.level) || !hit.template.formats.includes(r.format)) return null
  try {
    return templateItem(hit.skill, hit.template, r.seed, r.level, r.format, r.pool)
  } catch (error) {
    console.error(`SAT template ${r.id} failed on ${ref}`, error)
    return null
  }
}

/** One thing a run can draw from: `ref` makes the question's ref. */
export type SatSource =
  | {
      kind: 'template'
      id: string
      levels: readonly SatLevel[]
      formats: readonly SatFormat[]
      /** The pools it may be drawn for: ['practice'] when it is practice only. */
      pools: readonly SatPool[]
      ref: (seed: number, level: SatLevel, format: SatFormat, pool: SatPool) => string
    }
  | { kind: 'bank'; id: string; level: SatLevel; format: SatFormat; pool: SatPool; family?: string; ref: (salt: number) => string }

/** Everything one skill has. `pool` keeps what a test, or practice, may draw. In a fixed order. */
export function satPool(skill: SatSkillId, pool?: SatPool): SatSource[] {
  const { templates, bank } = need()
  const out: SatSource[] = []
  for (const { skill: s, template } of templates.values()) {
    if (s !== skill) continue
    const pools: SatPool[] = template.practiceOnly ? ['practice'] : ['test', 'practice']
    if (pool && !pools.includes(pool)) continue
    out.push({
      kind: 'template',
      id: template.id,
      levels: template.levels,
      formats: template.formats,
      pools,
      ref: (seed, level, format, from) => {
        if (!pools.includes(from)) throw new Error(`${template.id} is for practice only`)
        return templateRef(template, seed, level, format, from)
      },
    })
  }
  for (const { skill: s, item } of bank.values()) {
    if (s !== skill || (pool && item.pool !== pool)) continue
    out.push({
      kind: 'bank',
      id: item.id,
      level: item.level,
      format: item.format,
      pool: item.pool,
      ...(item.family !== undefined ? { family: item.family } : {}),
      ref: (salt) => bankRef(item, salt),
    })
  }
  return out
}

/** Clashing ids, misnamed files, broken bank rows: registry.test.ts fails on any. */
export function satItemProblems(): readonly string[] {
  return need().problems
}

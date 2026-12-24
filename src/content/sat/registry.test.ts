/** The registry with every item file and every bank file in it, reviewed or not. Each file's own test goes deeper. */
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { bankItem, itemFromDraft, parseRef, templateItem } from './build'
import { checkSatItem } from './checkItem'
import { loadSatItems, resetSatItemsForTests, resolveSatItem, satItemProblems, satPool, skillOfFile } from './registry'
import { getSatSkill, SAT_RW_SKILLS, SAT_SKILLS } from './skills'
import type { SatBankItem, SatItemsDef, SatMcDraft } from './types'

const SKILLS = [...SAT_SKILLS, ...SAT_RW_SKILLS].map((k) => k.id)
const root = join(process.cwd(), 'src', 'content', 'sat', 'items')

const draft: SatMcDraft = {
  format: 'mc',
  stimulus: [],
  question: 'Which?',
  right: { text: 'right', why: 'It is.' },
  wrong: [
    { text: 'one', slip: 'st_other_question', why: 'No.' },
    { text: 'two', slip: 'st_other_question', why: 'No.' },
    { text: 'three', slip: 'st_other_question', why: 'No.' },
  ],
  solution: ['Look.', 'It is right.'],
}

describe('before anything is loaded', () => {
  it('says what to do', () => {
    resetSatItemsForTests()
    expect(() => resolveSatItem('t/st.pc-part.1/1/1/m/p')).toThrow(/await loadSatItems\(\)/)
    expect(() => satPool('psda.percentages')).toThrow(/await loadSatItems\(\)/)
  })
})

describe('what the app loads', () => {
  it('leaves out reading items nobody has passed', async () => {
    resetSatItemsForTests()
    await loadSatItems()
    await loadSatItems()
    expect(satItemProblems()).toEqual([])
    const passed = readdirSync(join(root, 'rw', 'bank'))
      .filter((f) => f.endsWith('.json'))
      .flatMap((f) => JSON.parse(readFileSync(join(root, 'rw', 'bank', f), 'utf8')) as { id: string; v: number; review?: { status: string; v: number } }[])
      .filter((r) => r.review?.status === 'passed' && r.review.v === r.v)
    const bank = SKILLS.flatMap((k) => satPool(k).filter((s) => s.kind === 'bank'))
    expect(bank.map((b) => b.id).sort()).toEqual(passed.map((r) => r.id).sort())
  })
})

describe('all of it, drafts too', () => {
  beforeAll(async () => {
    resetSatItemsForTests()
    await loadSatItems({ drafts: true })
  }, 120_000)

  it('has no clashing ids, misnamed files or broken rows', () => {
    expect(satItemProblems()).toEqual([])
  })

  it('every item file is named for a skill and has its test beside it', () => {
    const missing: string[] = []
    for (const section of ['math', 'rw']) {
      const files = readdirSync(join(root, section))
      for (const f of files.filter((x) => x.endsWith('.items.ts'))) {
        if (!getSatSkill(skillOfFile(f))) missing.push(`${f}: "${skillOfFile(f)}" is no skill id`)
        const test = f.replace('.items.ts', '.test.ts')
        if (!files.includes(test)) missing.push(`${f}: no ${test}`)
        else if (!readFileSync(join(root, section, test), 'utf8').includes('testSatItems(def')) missing.push(`${test}: does not call testSatItems(def)`)
      }
    }
    expect(missing).toEqual([])
  })

  it('no item file loads the whole app (its tests would take minutes)', () => {
    const heavy: string[] = []
    for (const section of ['math', 'rw']) {
      for (const f of readdirSync(join(root, section)).filter((x) => x.endsWith('.ts'))) {
        const source = readFileSync(join(root, section, f), 'utf8')
        for (const m of source.matchAll(/from '(@\/(?:content|engine|notation|store|session|components|pages|problem)(?:\/index)?|@\/(?:store|session|components|pages|problem)\/[^']*)'/g)) heavy.push(`${f} imports ${m[1]}`)
      }
    }
    expect(heavy).toEqual([])
  })

  it('every source gives good questions through its ref, the same ones twice', { timeout: 120_000 }, () => {
    const problems: string[] = []
    let sources = 0
    for (const skill of SKILLS) {
      for (const source of satPool(skill)) {
        sources += 1
        const refs =
          source.kind === 'bank'
            ? [source.ref(1), source.ref(2)]
            : source.pools.flatMap((pool) =>
                source.levels.flatMap((level) => source.formats.flatMap((format) => Array.from({ length: 10 }, (_, k) => source.ref(1000 + 37 * k, level, format, pool)))),
              )
        for (const ref of refs) {
          const item = resolveSatItem(ref)
          if (!item) {
            problems.push(`${ref}: null`)
            continue
          }
          if (item.ref !== ref || item.skill !== skill || item.sourceId !== source.id) problems.push(`${ref}: came back as ${item.ref}, ${item.skill}, ${item.sourceId}`)
          if (JSON.stringify(resolveSatItem(ref)) !== JSON.stringify(item)) problems.push(`${ref}: another item the second time`)
          problems.push(...checkSatItem(item).map((p) => `${ref}: ${p}`))
        }
      }
    }
    expect(problems.slice(0, 20)).toEqual([])
    expect(sources).toBeGreaterThan(15)
  })

  it('gives null for a source that is gone, another version, a level or a format it does not have, and nonsense', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(resolveSatItem('t/st.pc-factor.1/5/3/m/p')).not.toBeNull()
    for (const ref of ['t/st.pc-factor.2/5/3/m/p', 't/st.pc-factor.1/5/2/m/p', 't/st.pc-factor.1/5/3/t/p', 't/st.gone.1/5/3/m/p', 'b/rw-wic-9999.1/1', 'b/rw-wic-0001.7/1', 'x', '']) {
      expect(resolveSatItem(ref), ref).toBeNull()
    }
    vi.restoreAllMocks()
  })

  it('practice-only types and practice items are not in the test pool', () => {
    expect(satPool('rw.trans').map((s) => s.id)).toContain('rw.trans.pick')
    expect(satPool('rw.trans', 'test').map((s) => s.id)).not.toContain('rw.trans.pick')
    const pick = satPool('rw.trans').find((s) => s.id === 'rw.trans.pick')!
    if (pick.kind !== 'template') throw new Error('a template')
    expect(() => pick.ref(1, 2, 'mc', 'test')).toThrow(/practice only/)
    expect(satPool('rw.wic', 'practice').map((s) => s.id)).toContain('rw-wic-0001')
    expect(satPool('rw.wic', 'test').map((s) => s.id)).not.toContain('rw-wic-0001')
    // Math has the same templates for both.
    expect(satPool('psda.percentages', 'test')).toHaveLength(satPool('psda.percentages', 'practice').length)
  })
})

describe('refs, order and hash', () => {
  it('a ref keeps everything it was made of', () => {
    expect(parseRef('t/st.le1-solve.12/k3j/2/t/t')).toEqual({ kind: 'template', id: 'st.le1-solve', version: 12, seed: parseInt('k3j', 36), level: 2, format: 'typed', pool: 'test' })
    expect(parseRef('b/rw-wic-0001.3/a')).toEqual({ kind: 'bank', id: 'rw-wic-0001', version: 3, salt: 10 })
  })

  it('the right letter is spread evenly when the choices are shuffled', () => {
    const item: SatBankItem = { id: 'x', version: 1, level: 1, pool: 'practice', ...draft }
    const counts: Record<string, number> = { A: 0, B: 0, C: 0, D: 0 }
    for (let salt = 1; salt <= 400; salt++) {
      const made = bankItem('rw.wic', item, salt)
      if (made.format === 'mc') counts[made.choices.find((c) => c.right)!.id]! += 1
    }
    for (const n of Object.values(counts)) {
      expect(n / 400).toBeGreaterThan(0.15)
      expect(n / 400).toBeLessThan(0.35)
    }
  })

  it('numbers go smallest first', () => {
    const texts = ['$\\frac{7}{2}$', '$-4$', '$12$', '$3.25$']
    const made = itemFromDraft(
      { ...draft, order: 'ascending', right: { text: texts[0]!, why: 'w' }, wrong: [1, 2, 3].map((i) => ({ text: texts[i]!, slip: 's', why: 'w' })) as SatMcDraft['wrong'] },
      { ref: 'r', skill: 'psda.percentages', level: 1, pool: 'practice', sourceId: 's' },
      9,
    )
    expect(made.format === 'mc' && made.choices.map((c) => c.text)).toEqual(['$-4$', '$3.25$', '$\\frac{7}{2}$', '$12$'])
  })

  it('the hash changes with the question, a choice or their order, and not with an explanation', () => {
    const sig = (d: SatMcDraft, salt = 1) => itemFromDraft(d, { ref: 'r', skill: 'rw.wic', level: 1, pool: 'practice', sourceId: 's' }, salt).sig
    const base = sig(draft)
    expect(sig({ ...draft, solution: ['Other.', 'Words.'], right: { text: 'right', why: 'Because.' } })).toBe(base)
    expect(sig({ ...draft, question: 'Which one?' })).not.toBe(base)
    expect(sig({ ...draft, right: { text: 'Right', why: 'It is.' } })).not.toBe(base)
    expect(new Set([1, 2, 3, 4, 5, 6].map((salt) => sig(draft, salt))).size).toBeGreaterThan(1)
  })

  it('the pool reaches the template and the ref', () => {
    const def: SatItemsDef = {
      skill: 'rw.form',
      templates: [{ id: 'rw.form.x', version: 1, title: 'x', levels: [1], formats: ['mc'], make: (_rng, _level, _format, pool) => ({ ...draft, family: `${pool}-frame` }) }],
    }
    const made = templateItem(def.skill, def.templates![0]!, 5, 1, 'mc', 'test')
    expect(made).toMatchObject({ family: 'test-frame', pool: 'test', ref: 't/rw.form.x.1/5/1/m/t' })
  })
})

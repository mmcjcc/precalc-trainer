/**
 * What the store app's build leaves out (packs.ts, mistakeTexts.ts, problem/flowFiles.ts): exactly the files that belong to
 * the subjects it does not have. The lists are written out by hand, because the build reads them before any code runs.
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import '@/content'
import { STORE_SKIPS_SUBJECTS } from '@/edition'
import { flowFilesOf } from '@/problem/flowFiles'
import { MODULE_OUTLINES } from './catalog.generated'

const source = (file: string) => readFileSync(join(process.cwd(), 'src', file), 'utf8')
const skipped = (subject: string | undefined) => subject !== undefined && STORE_SKIPS_SUBJECTS.includes(subject)

describe('the store build leaves out', () => {
  const uses = new Map<string, boolean[]>()
  for (const o of MODULE_OUTLINES) for (const id of o.lessons ?? []) uses.set(id, [...(uses.get(id) ?? []), skipped(o.subject)])
  const folders = [...uses].filter(([, out]) => out.every(Boolean)).map(([id]) => id).sort()

  it.each([
    ['content/packs.ts', 'index'],
    ['content/mistakeTexts.ts', 'mistakes'],
  ])('in %s the lesson folders of its missing subjects, and no other', (file, name) => {
    const list = new RegExp(`'!\\./lessons/\\{([^}]*)\\}/${name}\\.ts'`).exec(source(file))?.[1]?.split(',')
    expect(folders.length).toBeGreaterThan(15)
    expect(list).toEqual(folders)
  })

  it('the packs and the screens that only those subjects use', () => {
    const packs = [...source('content/packs.ts').matchAll(/^  (\w+): store \? leftOut : /gm)].map((m) => m[1])
    const packOut = (id: string) => MODULE_OUTLINES.filter((o) => o.pack === id).every((o) => skipped(o.subject))
    expect(packs).toEqual(['math', 'geometry', 'chemistry', 'readingWriting'].filter(packOut))
    const screens = [...source('problem/flowFiles.ts').matchAll(/^  (\w+): store \? leftOut : /gm)].map((m) => m[1]!).sort()
    const needed = new Set(MODULE_OUTLINES.filter((o) => !skipped(o.subject)).flatMap((o) => flowFilesOf(o.id)))
    const others = new Set(MODULE_OUTLINES.filter((o) => skipped(o.subject)).flatMap((o) => flowFilesOf(o.id)))
    expect(screens).toEqual([...others].filter((f) => !needed.has(f)).sort())
  })
})

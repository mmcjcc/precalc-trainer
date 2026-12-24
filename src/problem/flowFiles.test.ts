/** Each problem type says, before its lesson is loaded, which screen it is worked on (problem/flowFiles.ts). */
import { beforeAll, expect, it } from 'vitest'
import { generateProblem, MODULES } from '@/content'
import { RETIRED_TYPES } from '@/content/catalog.generated'
import type { ModuleId } from '@/shared/types'
import { FLOW_FILES, flowFileOf, flowFilesOf, flowOf, importFlowFile } from './flowFiles'

beforeAll(async () => {
  for (const file of FLOW_FILES) await importFlowFile(file)
}, 600_000)

const kindOf = (moduleId: string, templateId: string) => generateProblem(moduleId as ModuleId, templateId, 1, {}).kind

it('the files of a module are the ones its problems need, and no other', () => {
  for (const m of MODULES) {
    const needed = new Set(m.templates.map((t) => flowFileOf(kindOf(m.id, t.id))))
    expect([...needed].sort(), m.id).toEqual(flowFilesOf(m.id).sort())
  }
}, 300_000)

it('every kind of problem has its screen, also a type that is no longer offered', () => {
  const types = [...MODULES.flatMap((m) => m.templates.map((t) => [m.id, t.id] as const)), ...RETIRED_TYPES.map((t) => [t.moduleId, t.id] as const)]
  const screens = new Map(types.map(([moduleId, id]) => { const kind = kindOf(moduleId, id); return [kind, flowOf(kind)] }))
  for (const [kind, screen] of screens) expect(screen, kind).toBeTypeOf('function')
  // Every file is one that a problem uses.
  expect([...new Set([...screens.keys()].map(flowFileOf))].sort()).toEqual([...FLOW_FILES].sort())
  expect([flowFileOf('drill'), flowOf('drill'), flowFilesOf('propertiesDrill'), flowFilesOf('gone')]).toEqual([null, null, [], []])
}, 300_000)

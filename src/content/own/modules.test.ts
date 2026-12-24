import { expect, it } from 'vitest'
import { CONSTRUCTORS, hasOwnProblems, ownConstructor } from './index'
import { OWN_MODULES } from './modules'

it('lists the modules that have a constructor, in the same order', () => {
  expect(OWN_MODULES).toEqual(CONSTRUCTORS.map((c) => c.moduleId))
  for (const id of [...OWN_MODULES, 'numberLine', undefined]) expect(hasOwnProblems(id), String(id)).toBe(ownConstructor(id) !== null)
})

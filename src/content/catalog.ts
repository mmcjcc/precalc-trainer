/**
 * Puts the generated catalog (catalog.generated.ts) into the registry: an outline of every module and lesson, the
 * types that are no longer offered, which types are parts-kit types, and the names of the lessons' mistakes. Loading a module replaces its outline
 * (docs/progress/content-on-demand.md).
 */
import { listLessonMistakes } from '@/engine/matchers/mistakeNames'
import type { ModuleId } from '@/shared/types'
import { LESSON_MISTAKES, MODULE_OUTLINES, RETIRED_TYPES } from './catalog.generated'
import { outlineModule, outlineTemplate } from './outline'
import { notePartsType } from './partsTypes'
import { registerOutline, retiredTemplate, retireTemplate } from './registry'

for (const outline of MODULE_OUTLINES) {
  registerOutline(outlineModule(outline))
  for (const t of outline.templates) if (t.parts) notePartsType(t.id)
}
for (const t of RETIRED_TYPES) {
  if (t.parts) notePartsType(t.id)
  // The module's own call replaces it. One that is here already stays.
  if (!retiredTemplate(t.id)) retireTemplate({ moduleId: t.moduleId as ModuleId, template: outlineTemplate(t.moduleId, t), successor: t.successor })
}
listLessonMistakes(LESSON_MISTAKES)

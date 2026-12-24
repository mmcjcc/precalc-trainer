/**
 * Which problem types were written with the parts kit. The kit notes them when a lesson loads (parts/define.ts), and the
 * generated catalog lists them before that (catalog.ts), so Home does not need the kit to know how a type is solved.
 */
const known = new Set<string>()

export function notePartsType(templateId: string): void {
  known.add(templateId)
}

export function isPartsType(templateId: string): boolean {
  return known.has(templateId)
}

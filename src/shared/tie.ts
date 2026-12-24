/**
 * What must stay on one line with a formula. KaTeX draws a formula as a box, and a line may end on either side of a box:
 * "days since planting (" on one line and "x)" on the next. These marks belong to the formula: an opening one right
 * before it, the closing ones right after it, and the rest of a word like "-axis". Only a short formula is tied, so what
 * is tied always fits its line.
 */
const OPENING = /[([{“‘"']+$/
const CLOSING = /^(?:[)\]}”’"'.,;:?!%°]|-\p{L}+)+/u
const SHORT = 16

/** A unit right behind its number: "28 °C", "0.112 mol", "207.2 g/mol". */
const BEHIND_NUMBER = /(?<=\d) (?=(?:°[CF]|K|g|kg|mg|mol|L|mL|atm|kPa|Pa|mmHg|torr|M|J|kJ|V|A|m|cm|mm|nm|km|s|h|ft|mi|%)(?![\p{L}\d]))/gu

/** Words with every number and its unit on one line: the space between them becomes one that does not break. */
export function keepUnits(text: string): string {
  return text.replace(BEHIND_NUMBER, '\u00a0')
}

export interface TieInput {
  /** The formula, or null for words. */
  tex: string | null
  text: string
  /** Parts are tied only when they look the same (both underlined, both in italics). */
  look?: string
}

export interface Tie {
  /** Words: what is left of them. A formula: empty. */
  text: string
  /** A formula: the marks to draw before and after it, on its line. */
  lead: string
  tail: string
}

function isShort(tex: string): boolean {
  return tex.replace(/\\[a-zA-Z]+/g, 'm').replace(/[\\{}\s^_]/g, '').length <= SHORT
}

/** One entry for each part, in order. Put together again, they are the same text. */
export function ties(parts: readonly TieInput[]): Tie[] {
  const out: Tie[] = parts.map((p) => ({ text: p.tex === null ? p.text : '', lead: '', tail: '' }))
  parts.forEach((p, i) => {
    if (p.tex === null || !isShort(p.tex)) return
    const before = parts[i - 1]
    if (before?.tex === null && before.look === p.look) {
      const lead = OPENING.exec(out[i - 1]!.text)?.[0] ?? ''
      out[i]!.lead = lead
      out[i - 1]!.text = out[i - 1]!.text.slice(0, out[i - 1]!.text.length - lead.length)
    }
    const after = parts[i + 1]
    if (after?.tex === null && after.look === p.look) {
      const tail = CLOSING.exec(out[i + 1]!.text)?.[0] ?? ''
      out[i]!.tail = tail
      out[i + 1]!.text = out[i + 1]!.text.slice(tail.length)
    }
  })
  return out
}

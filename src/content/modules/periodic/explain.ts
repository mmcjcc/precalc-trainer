/**
 * The worked lines of one part (last hint, worked example, "How it works out"): the way to the answer with this problem's
 * own elements and numbers, the answer in the last line. "Find the element" asks period, group, block, class and family in
 * that order, so a line never names what a later part asks.
 */
import type { PtCheck, PtDirection, PtProperty } from '@/content/types'
import { elementByZ, type ElementInfo } from '@/engine/chem/elements'
import { counted, listed, raisedCounts } from '@/engine/chem/words'
import { chargeDisplay } from '@/engine/nomenclature/text'
import {
  blockOf,
  classOf,
  configurationOf,
  directed,
  familyOf,
  formatSymbols,
  isoOrder,
  orderByTrend,
  parseConfiguration,
  symbolOf,
  valenceOf,
  type Species,
  type WhyCase,
} from './facts'
import { WHY_TEXT } from './rules'

/** The atomic number each row of the table ends with. */
const ROW_ENDS = [2, 10, 18, 36, 54, 86] as const
const ROWS = `Row 1 goes up to atomic number 2, ${ROW_ENDS.slice(1, 5)
  .map((end, i) => `row ${i + 2} to ${end}`)
  .join(', ')} and row 6 to 86.`

function element(z: number): ElementInfo {
  const el = elementByZ(z)
  if (!el) throw new Error(`no element Z ${z}`)
  return el
}

const upper = (word: string) => word[0]!.toUpperCase() + word.slice(1)

function periodLines(el: ElementInfo): string[] {
  const past = ROW_ENDS[el.period - 2]
  const upTo = ROW_ENDS[el.period - 1]
  const between = [past === undefined ? '' : `past ${past}`, upTo === undefined ? '' : `not past ${upTo}`].filter(Boolean).join(' and ')
  return [ROWS, `${upper(el.name)} (${el.symbol}) is number ${el.z}. That is ${between}, so it is in row ${el.period}: period ${el.period}.`]
}

function groupLines(el: ElementInfo): string[] {
  const name = upper(el.name)
  const { group, period, z } = el
  if (group === null) {
    return ['Elements 57 to 71 and 89 to 103 are printed in two rows below the table, and those rows have no column numbers.', `${name} is number ${z}, so its group is none.`]
  }
  if (el.symbol === 'H') return ['Hydrogen is the first element, at the left end of row 1.', 'The left end is column 1: group 1.']
  if (el.symbol === 'He') return ['Row 1 has only two elements, and helium stands at its right end, in the last column.', 'The long table has 18 columns: group 18.']
  if (group === 18) return [`${name} is the last element of row ${period}, so it is in the last column.`, 'The long table has 18 columns: group 18.']
  if (group <= 12 && period < 6) {
    const before = element(ROW_ENDS[period - 2]!)
    return [`Row ${period} starts right after ${before.name} (number ${before.z}), and ${el.name} is number ${z}.`, `${z} − ${before.z} = ${z - before.z}, so it is in place ${group} of the row: group ${group}.`]
  }
  if (group <= 2) return [`Row ${period} starts right after xenon (number 54), and ${el.name} is number ${z}.`, `${z} − 54 = ${z - 54}, so it is in place ${group} of the row: group ${group}.`]
  const end = element(ROW_ENDS[period - 1]!)
  const steps = end.z - z
  return [`Row ${period} ends with ${end.name} (number ${end.z}) in column 18. ${name} is number ${z}, so it stands ${counted(steps, 'place')} before that.`, `18 − ${steps} = ${group}: group ${group}.`]
}

function blockLines(el: ElementInfo): string[] {
  const name = upper(el.name)
  const map = 'The block is the subshell that fills there: s in columns 1 and 2, d in columns 3 to 12, p in columns 13 to 18, f in the two rows below the table.'
  if (el.symbol === 'He') return [map, 'Helium is the exception. It stands in column 18, but its 2 electrons are both in 1s, so its block is s.']
  return [map, el.group === null ? `${name} is in one of the rows below the table, so its block is f.` : `${name} is in column ${el.group}, so its block is ${blockOf(el)}.`]
}

/** The metalloids of a column, which tell where the staircase passes. */
const METALLOIDS: Record<number, string[]> = { 13: ['B'], 14: ['Si', 'Ge'], 15: ['As', 'Sb'], 16: ['Te'] }

function classLines(el: ElementInfo): string[] {
  const name = upper(el.name)
  const what = classOf(el)
  if (what === 'metalloid') return ['Six elements along the staircase are the metalloids: B, Si, Ge, As, Sb and Te.', `${name} (${el.symbol}) is one of the six, so it is a metalloid.`]
  if (el.symbol === 'H') return ['Hydrogen stands on the left, above the metals of column 1, but it is the exception there.', 'It is a gas and does not conduct electricity as metals do, so it is a nonmetal.']
  if (el.symbol === 'Al') return ['Aluminum touches the staircase, but it is not one of the six metalloids (B, Si, Ge, As, Sb and Te).', 'It is shiny, bends and conducts electricity well, so it is a metal.']
  if (el.group === null) return ['The two rows below the table hold only metals.', `${name} is in one of them, so it is a metal.`]
  if (el.group <= 12) return ['Everything to the left of the staircase is a metal, except hydrogen.', `${name} is in column ${el.group}, to the left of the staircase, so it is a metal.`]
  if (el.group >= 17) return ['Columns 17 and 18 are to the right of the staircase.', `${name} is in column ${el.group}, so it is a nonmetal.`]
  const near = METALLOIDS[el.group]!
  const side = what === 'metal' ? 'below' : 'above'
  return [
    `In column ${el.group} the staircase passes the ${near.length === 1 ? 'metalloid' : 'metalloids'} ${listed(near)}.`,
    `${name} stands ${side} ${near.length === 1 ? 'it' : 'them'}, on the ${what} side, so it is a ${what}.`,
  ]
}

function familyLines(el: ElementInfo): string[] {
  const family = familyOf(el)
  if (!family) throw new Error(`Z ${el.z} has no family`)
  const map = {
    'alkali metals': 'Column 1, under hydrogen, is the alkali metals. The alkaline earth metals are column 2.',
    'alkaline earth metals': 'Column 1, under hydrogen, is the alkali metals. The alkaline earth metals are column 2.',
    halogens: 'The last column, 18, is the noble gases, and the column before it, 17, is the halogens.',
    'noble gases': 'The last column, 18, is the noble gases, and the column before it, 17, is the halogens.',
    'transition metals': 'The ten columns in the middle, 3 to 12, are the transition metals.',
  }[family]
  return [map, `${upper(el.name)} is in column ${el.group}, so its family is the ${family}.`]
}

/** "3s²" and "3p⁴": the subshells of the highest shell, and the electrons in them. */
function outer(config: string): { bits: string[]; electrons: number[]; shell: number; inner: string | undefined } {
  const read = parseConfiguration(config)
  if (!read) throw new Error(`unreadable configuration ${config}`)
  const all = read.text.split(' ')
  const bits = all.filter((bit) => bit.startsWith(String(read.period)))
  // A filled d subshell stands between the outer s and p: 4s2 3d10 4p2.
  const inner = all.slice(all.indexOf(bits[0]!)).find((bit) => !bits.includes(bit))
  return { bits: bits.map(raisedCounts), electrons: bits.map((bit) => Number(bit.slice(2))), shell: read.period, inner: inner && raisedCounts(inner) }
}

const sum = (parts: readonly number[]) => {
  const total = parts.reduce((a, b) => a + b, 0)
  return parts.length === 1 ? counted(total, 'valence electron') : `${parts.join(' + ')} = ${total} valence electrons`
}

function valenceLines(el: ElementInfo): string[] {
  const name = upper(el.name)
  if (el.symbol === 'He') return ['Helium has only 2 electrons, and both are in shell 1, its only shell.', 'So it has 2 valence electrons, not the 8 of the other elements in column 18.']
  const { bits, electrons } = outer(configurationOf(el.z).text)
  const group = el.group!
  if (group <= 2) return [`${name} is in column ${group}. In the first two columns the column number is the number of outer electrons.`, `The outer shell agrees: ${bits[0]} is ${sum(electrons)}.`]
  return [`${name} is in column ${group}. The ten columns in the middle do not count, so take 10 off: ${group} − 10 = ${group - 10}.`, `The outer shell agrees: ${bits.join(' ')} is ${sum(electrons)}.`]
}

function columnLines(group: number): string[] {
  const count = group <= 2 ? group : group - 10
  if (group <= 2) return ['In the first two columns the column number is the count of outer electrons.', `Column ${group} has ${raisedCounts(`s${group}`)} in the outer shell: ${counted(count, 'valence electron')}.`]
  return [`On the right side of the table the ten columns in the middle do not count, so take 10 off: ${group} − 10 = ${count}.`, `The outer shell agrees: 2 s electrons and ${counted(count - 2, 'p electron')}, and 2 + ${count - 2} = ${count} valence electrons.`]
}

interface Trend {
  name: string
  /** Down a column, and to the right in a row. */
  down: string
  right: string
  /** A step down or left makes it greater (radius, metallic character), or a step up or right does. */
  downGrows: boolean
  both: string
  least: string
  most: string
}

const TREND: Record<PtProperty, Trend> = {
  radius: {
    name: 'Atomic radius',
    down: 'Each row down adds a shell of electrons, so the atoms get larger going down.',
    right: 'Going right, more protons pull on the same shell, so the atoms get smaller.',
    downGrows: true,
    both: 'Atomic radius grows going down, where a shell is added, and going left, where fewer protons pull on the shell.',
    least: 'smallest',
    most: 'largest',
  },
  ionization: {
    name: 'First ionization energy',
    down: 'Each row down puts the outer electrons in a shell farther from the nucleus. They are easier to take away, so the energy falls going down.',
    right: 'Going right, more protons pull on the same shell. An electron is harder to take away, so the energy rises.',
    downGrows: false,
    both: 'First ionization energy grows going up, where the outer shell is closer to the nucleus, and going right, where more protons pull on it.',
    least: 'lowest',
    most: 'highest',
  },
  electronegativity: {
    name: 'Electronegativity',
    down: 'Each row down puts the outer shell farther from the nucleus. It pulls less on shared electrons, so electronegativity falls going down.',
    right: 'Going right, more protons pull on the same shell, and on shared electrons too, so electronegativity rises.',
    downGrows: false,
    both: 'Electronegativity grows going up, where the outer shell is closer to the nucleus, and going right, where more protons pull on it.',
    least: 'lowest',
    most: 'highest',
  },
  metallic: {
    name: 'Metallic character',
    down: 'Metals give electrons away easily. Each row down puts the outer electrons farther from the nucleus, so metallic character grows going down.',
    right: 'Metals give electrons away easily. Going right, more protons hold the same shell tighter, so metallic character falls.',
    downGrows: true,
    both: 'Metals give electrons away easily. That grows going down, where the outer shell is farther out, and going left, where fewer protons hold it.',
    least: 'least metallic',
    most: 'most metallic',
  },
}

function rankLines(property: PtProperty, direction: PtDirection, zs: readonly number[]): string[] {
  const t = TREND[property]
  const answer = formatSymbols(directed(orderByTrend(zs, property), direction))
  const first = `${upper(direction)} means ${direction === 'increasing' ? t.least : t.most} first`
  // The way through the table in the order asked: down and to the left, or up and to the right.
  const down = (direction === 'increasing') === t.downGrows
  const els = [...zs].sort((a, b) => a - b).map(element)
  const symbols = listed(els.map((el) => el.symbol))
  if (els.every((el) => el.group === els[0]!.group)) {
    return [`${symbols} are all in column ${els[0]!.group}, in rows ${listed(els.map((el) => el.period))}.`, t.down, `${first}, so read the column from the ${down ? 'top' : 'bottom'}: ${answer}.`]
  }
  if (els.every((el) => el.period === els[0]!.period)) {
    return [`${symbols} are all in row ${els[0]!.period}, in columns ${listed(els.map((el) => el.group!))}.`, t.right, `${first}, so read the row from the ${down ? 'right' : 'left'}: ${answer}.`]
  }
  return [
    t.both,
    `Their places: ${els.map((el) => `${el.symbol} row ${el.period}, column ${el.group}`).join('; ')}.`,
    `${first}. Each step then goes ${down ? 'down, to the left' : 'up, to the right'}, or both: ${answer}.`,
  ]
}

/** "Zn²⁺", "Cl⁻" */
export const ionShown = ({ z, charge }: Species) => `${symbolOf(z)}${chargeDisplay(charge)}`

/** Losing electrons shrinks the atom, gaining them swells it. */
function ionLines(z: number, charge: number): string[] {
  const symbol = symbolOf(z)
  const ion = ionShown({ z, charge })
  const q = Math.abs(charge)
  const start = `Both have ${counted(z, 'proton')}. ${symbol} has ${counted(z, 'electron')}, and ${ion}`
  if (charge < 0) return [`${start} has gained ${q}, so it has ${z + q}.`, `The same pull has to hold more electrons, and they push each other apart, so ${ion} is the larger one.`]
  if (z === q) return [`${start} has lost it.`, `With no electron left there is only the tiny nucleus, so ${symbol} is the larger one.`]
  return [`${start} has lost ${q}, so it has ${z - q}.`, `The same pull on fewer electrons draws the cloud in, so ${symbol} is the larger one.`]
}

function isoLines(ions: readonly Species[], direction: PtDirection): string[] {
  const electrons = ions[0]!.z - ions[0]!.charge
  const protons = [...ions].sort((a, b) => a.z - b.z).map((ion) => `${symbolOf(ion.z)} has ${ion.z}`)
  const up = direction === 'increasing'
  return [
    `Each ion has ${electrons} electrons, so only the protons differ: ${protons.join(', ')}.`,
    `More protons pull the same ${electrons} electrons in tighter, so the ion with the most protons is the smallest.`,
    `${upper(direction)} means ${up ? 'smallest' : 'largest'} first, so go from the ${up ? 'most protons to the fewest' : 'fewest protons to the most'}: ${isoOrder(ions, direction).map(ionShown).join(', ')}.`,
  ]
}

/** Why one of two neighbors in a row or a column is smaller, larger, or holds its electrons harder. */
export function explainWhy(item: WhyCase): string[] {
  const focus = element(item.focus)
  const other = element(item.other)
  const answer = `So the reason is: ${WHY_TEXT[item.reason]}.`
  if (item.reason === 'protons') {
    const effect = item.kind === 'period-radius' ? 'The stronger pull draws the shell in.' : 'The stronger pull makes an electron harder to take away.'
    return [
      `${other.symbol} and ${focus.symbol} are both in row ${focus.period}, so their outer electrons are in the same shell, shell ${focus.period}.`,
      `${focus.symbol} has ${focus.z} protons and ${other.symbol} has ${other.z}. ${effect}`,
      answer,
    ]
  }
  const place = `${focus.symbol} is below ${other.symbol} in column ${focus.group}: row ${focus.period} instead of row ${other.period}.`
  if (item.reason === 'shells') {
    return [
      place,
      `So its outer electrons are in shell ${focus.period}, farther from the nucleus than shell ${other.period}.`,
      'The inner electrons also shield the outer ones, so that choice counts too.',
      answer,
    ]
  }
  const inner = (el: ElementInfo) => el.z - valenceOf(el)!
  return [
    place,
    `${focus.symbol} has ${inner(focus)} electrons in its inner shells and ${other.symbol} has ${inner(other) || 'none'}. The more there are, the weaker the pull on an outer electron.`,
    'The added shell is part of the same thing, so that choice counts too.',
    answer,
  ]
}

export function explainPt(check: PtCheck): string[] {
  switch (check.kind) {
    case 'period':
      return periodLines(element(check.z))
    case 'group':
      return groupLines(element(check.z))
    case 'block':
      return blockLines(element(check.z))
    case 'class':
      return classLines(element(check.z))
    case 'family':
      return familyLines(element(check.z))
    case 'valence':
      return valenceLines(element(check.z))
    case 'valence-group':
      return columnLines(check.group)
    // The next parts ask the block and the period, so this one names the subshells and not the number of their shell.
    case 'config-valence': {
      const { bits, electrons, inner } = outer(check.config)
      return [`Valence electrons are in the outer shell, the one with the highest number: here ${listed(bits)}.${inner ? ` The ${inner} is in an inner shell and does not count.` : ''}`, `That makes ${sum(electrons)}.`]
    }
    case 'config-block': {
      const last = check.config.trim().split(/\s+/).pop()!
      return [`The last electron went into the subshell written last, ${raisedCounts(last)}.`, `Its letter is ${last[1]}, so this is the ${last[1]} block.`]
    }
    case 'config-period': {
      const { bits, shell } = outer(check.config)
      return ['The period is the number of the highest shell in the configuration.', `Here that is shell ${shell}, with ${listed(bits)}, so the period is ${shell}.`]
    }
    case 'rank':
      return rankLines(check.property, check.direction, check.zs)
    case 'larger':
      return ionLines(check.z, check.charge)
    case 'iso':
      return isoLines(check.ions, check.direction)
    case 'why':
      throw new Error('a reason is explained with its two elements: explainWhy')
    default: {
      const never: never = check
      return never
    }
  }
}

/**
 * The worked lines of one part (last hint, worked example, "How it works out") of the types about one molecule: the counting
 * with this molecule's own atoms, the answer in the last line. A line never says what a later part asks: the electrons in a
 * bond after its order, and why lone pairs matter after shape and angle.
 */
import type { CbCheck, CbShape } from '@/content/types'
import { formulaDisplay } from '@/engine'
import { counted } from '@/engine/chem/words'
import {
  angleOf,
  atomLonePairs,
  atomValence,
  bandOf,
  bondDiff,
  capName,
  cbElement,
  dotsAround,
  enDiff,
  enDiffText,
  enOf,
  IONIC_ABOVE,
  moleculeOf,
  moleculeShape,
  NONPOLAR_BELOW,
  shapeOf,
  sharedPairs,
  totalValence,
  unsharedPairs,
  type CbMolecule,
} from './facts'
import { BEND_RIGHT, BOND_TYPE_TEXT, DUET_RIGHT, ORDER_TEXT } from './rules'

const show = (m: CbMolecule) => formulaDisplay(m.formula)
const lower = (text: string) => text[0]!.toLowerCase() + text.slice(1)
/** Electrons that fill the outer shell: two for hydrogen, eight for every other atom of this chapter. */
const fullShell = (symbol: string) => (symbol === 'H' ? 2 : 8)
const value = (symbol: string) => enOf(symbol).toFixed(2)
/** "3.16 − 2.20 = 0.96", the larger value first. */
function difference(a: string, b: string): string {
  const [big, small] = enOf(a) >= enOf(b) ? [a, b] : [b, a]
  return `${value(big)} − ${value(small)} = ${enDiffText(a, b)}`
}

function sharedOrMovedLines(subject: 'molecule' | 'salt', formula: string): string[] {
  const [first, second] = formula.match(/[A-Z][a-z]?/g)!
  if (subject === 'salt') {
    return [`${first} is a metal and gives its outer electrons away. ${second} is a nonmetal and takes electrons in.`, `So the electrons are ${lower(BOND_TYPE_TEXT.transferred)}.`]
  }
  const who = second ? `${first} and ${second} are both nonmetals. Each pulls` : `Both atoms are ${first}, the same nonmetal. Each pulls`
  return [`${who} on the electrons, and neither gives them away.`, `So the electrons are ${lower(BOND_TYPE_TEXT.shared)}.`]
}

/** "N is in column 15 and brings 15 − 10 = 5 electrons.", with the total when there are several of the atom. */
function bringsLine(symbol: string, count: number): string {
  const group = cbElement(symbol).group!
  const each = atomValence(symbol)
  const brings = group > 2 ? `${group} − 10 = ${each} electrons` : counted(each, 'electron')
  if (count === 1) return `${symbol} is in column ${group} and brings ${brings}.`
  return `Each ${symbol} is in column ${group} and brings ${brings}. There are ${count} ${symbol}: ${count} × ${each} = ${count * each}.`
}

function totalLines(m: CbMolecule): string[] {
  const parts = [...(m.central ? [{ symbol: m.central, count: 1 }] : []), ...m.atoms]
  const total = totalValence(m)
  const lines = parts.map((part) => bringsLine(part.symbol, part.count))
  const sums = parts.map((part) => part.count * atomValence(part.symbol))
  return [...lines, `${sums.length > 1 ? `${sums.join(' + ')} = ${total}, so ` : 'So '}${show(m)} has ${total} valence electrons.`]
}

function bondingLines(m: CbMolecule): string[] {
  const center = m.central!
  const has = atomValence(center)
  const pairs = sharedPairs(m)
  return [
    `${center} has ${has} outer electrons and needs 8 around it, so ${8 - has} are missing.`,
    `Each shared pair brings it 1 more, so it takes ${pairs} bonding pairs: ${m.bondOrder} to each ${m.atoms[0]!.symbol}.`,
  ]
}

function loneLines(m: CbMolecule): string[] {
  const pairs = sharedPairs(m)
  const lone = m.lonePairsCentral!
  const start = `With 8 electrons around it, ${m.central} has 4 pairs.`
  if (lone === 0) return [start, `All ${pairs} of them are bonding pairs, so 0 lone pairs are left.`]
  return [start, `${pairs} of them are bonding pairs, and 4 − ${pairs} = ${lone}: ${counted(lone, 'lone pair')}.`]
}

function orderLines(m: CbMolecule): string[] {
  const order = m.bondOrder
  const answer = `a ${lower(ORDER_TEXT[order])} bond`
  const [x, y] = [m.atoms[0]!.symbol, m.atoms[1]?.symbol]
  if (!y) {
    const has = atomValence(x)
    return [
      `Each ${x} has ${counted(has, 'outer electron')} and needs ${fullShell(x)}, so each is missing ${fullShell(x)} − ${has} = ${order}.`,
      `A shared pair gives both atoms 1 more, so ${counted(order, 'pair')} ${order === 1 ? 'is' : 'are'} shared: ${answer}.`,
    ]
  }
  const [hasX, hasY] = [atomValence(x), atomValence(y)]
  if (fullShell(x) - hasX === order && fullShell(y) - hasY === order) {
    return [`${x} has ${counted(hasX, 'outer electron')} and needs ${fullShell(x)}. ${y} has ${hasY} and needs ${fullShell(y)}. Each is missing ${order}.`, `A shared pair gives both atoms 1 more, so ${counted(order, 'pair')} ${order === 1 ? 'is' : 'are'} shared: ${answer}.`]
  }
  // Carbon monoxide: the two atoms miss different numbers, so the pairs are counted.
  const pairs = totalValence(m) / 2
  return [
    `${x} brings ${hasX} electrons and ${y} brings ${hasY}. ${hasX} + ${hasY} = ${hasX + hasY}, and that is ${pairs} pairs.`,
    `Each atom needs 4 pairs around it, so there are 8 places to fill. A shared pair fills a place at both atoms.`,
    `8 − ${pairs} = ${order}, so ${order} pairs are shared: ${answer}.`,
  ]
}

/** The description in the prompt says how many pairs are shared and kept: these lines add them up over the molecule. */
function sharedLines(m: CbMolecule): string[] {
  const total = sharedPairs(m)
  const each = counted(m.bondOrder, 'pair')
  if (m.central) {
    const outer = m.atoms[0]!
    return [`Each ${outer.symbol} shares ${each} with the ${m.central}, and there are ${outer.count} ${outer.symbol}.`, `${outer.count} × ${m.bondOrder} = ${total}, so the molecule has ${counted(total, 'shared pair')}.`]
  }
  const [x, y] = [m.atoms[0]!.symbol, m.atoms[1]?.symbol]
  return [`${y ? `${x} and ${y}` : `The two ${x} atoms`} share ${each}. ${m.bondOrder === 1 ? 'It belongs' : 'Each of them belongs'} to both atoms, but it counts only once.`, `So the molecule has ${counted(total, 'shared pair')}.`]
}

function keptLines(m: CbMolecule): string[] {
  const total = unsharedPairs(m)
  const parts = [...(m.central ? [{ symbol: m.central, count: 1, own: m.lonePairsCentral! }] : []), ...m.atoms.map((a) => ({ ...a, own: atomLonePairs(a.symbol, m.bondOrder) }))]
  const said = parts.map(({ symbol, count, own }) => {
    const kept = own === 0 ? 'no pair' : counted(own, 'pair')
    if (count === 1) return `The ${symbol} keeps ${kept}.`
    return own === 0 ? `Each ${symbol} keeps ${kept}.` : `Each ${symbol} keeps ${kept}, and there are ${count} ${symbol}: ${count} × ${own} = ${count * own}.`
  })
  const sums = parts.map(({ count, own }) => count * own).filter((n) => n > 0)
  const end = `the molecule has ${counted(total, 'unshared pair')}.`
  return [said.join(' '), sums.length > 1 ? `${sums.join(' + ')} = ${total}, so ${end}` : `So ${end}`]
}

function aroundLines(m: CbMolecule, atom: string): string[] {
  const center = atom === m.central
  const shared = center ? sharedPairs(m) : m.bondOrder
  const own = center ? m.lonePairsCentral! : atomLonePairs(atom, m.bondOrder)
  const all = shared + own
  const electrons = dotsAround(m, atom)
  const one = !center && m.atoms.find((a) => a.symbol === atom)!.count > 1
  const kept = own === 0 ? 'no pair of its own' : `${counted(own, 'pair')} of its own: ${shared} + ${own} = ${all} pairs`
  return [`Around ${one ? 'one' : 'the'} ${atom} there ${shared === 1 ? 'is' : 'are'} ${counted(shared, 'shared pair')} and ${kept}.`, `Each pair counts with both of its electrons, shared or not: ${all} × 2 = ${electrons} electrons.`]
}

function bandLines(a: string, b: string): string[] {
  const diff = enDiffText(a, b)
  const band = lower(bandOf(enDiff(a, b)))
  if (enDiff(a, b) < NONPOLAR_BELOW) return [`${diff} is below ${NONPOLAR_BELOW}, the lower cutoff.`, `Both atoms pull almost equally hard and share evenly, so the bond is ${band}.`]
  if (enDiff(a, b) > IONIC_ABOVE) return [`${diff} is above ${IONIC_ABOVE}, the upper cutoff.`, `One atom pulls so much harder that it takes the electrons, so the bond is ${band}.`]
  return [`${diff} is above ${NONPOLAR_BELOW} and below ${IONIC_ABOVE}, so it lies between the two cutoffs.`, `The electrons are still shared, but one atom pulls harder, so the bond is ${band}.`]
}

/** What the shape does with the pulls of its equal bonds. */
const PULLS: Partial<Record<CbShape, string>> = {
  Linear: 'The two equal pulls point in opposite directions and cancel',
  Tetrahedral: 'The four equal pulls are spread evenly around the center and cancel',
  'Trigonal pyramidal': 'All three pulls lean to the same side and do not cancel',
  Bent: 'The two pulls lean to the same side and do not cancel',
}

function polarLines(m: CbMolecule): string[] {
  const end = (polar: boolean) => `so ${show(m)} is ${polar ? 'polar' : 'nonpolar'}.`
  const x = m.central ?? m.atoms[0]!.symbol
  const y = m.central ? m.atoms[0]!.symbol : m.atoms[1]?.symbol
  if (!y) return [`Both atoms are ${x} and pull equally hard, so the bond is not polar.`, `Nothing in the molecule pulls to one side, ${end(false)}`]
  const bond = `${x}–${y}`
  const gap = difference(x, y)
  if (bondDiff(m) < NONPOLAR_BELOW) return [`Bonds first: for ${bond} the difference is ${gap}. That is below ${NONPOLAR_BELOW}, so the bonds are not polar.`, `Without polar bonds nothing pulls to one side, ${end(false)}`]
  // Hydrogen fluoride is past the upper cutoff too, but two nonmetals still share.
  const far = bondDiff(m) > IONIC_ABOVE
  const polar = `Bonds first: for ${bond} the difference is ${gap}. That is ${far ? 'far ' : ''}above ${NONPOLAR_BELOW}, so ${m.central ? 'each bond' : 'the bond'} is ${far ? 'very ' : ''}polar.${far ? ` ${x} and ${y} are both nonmetals, so they still share the electrons.` : ''}`
  if (!m.central) return [polar, `There is only one bond, and nothing cancels its pull, ${end(true)}`]
  const shape = moleculeShape(m)
  return [polar, `Then the shape: ${lower(shape)}. ${PULLS[shape]!}, ${end(shape === 'Bent' || shape === 'Trigonal pyramidal')}`]
}

/** Where the electron groups go, and what the atoms alone draw. */
const PLACES: Record<CbShape, string> = {
  Linear: 'They get farthest apart on opposite sides of the center',
  'Trigonal planar': 'They get farthest apart in a flat triangle around the center',
  Tetrahedral: 'They get farthest apart when they point to the four corners of a tetrahedron',
  'Trigonal pyramidal': 'They point to the four corners of a tetrahedron. The 3 atoms are at three of them, and the center sits above those three like the tip of a low pyramid',
  Bent: 'They point to the four corners of a tetrahedron. The 2 atoms are at two of them, so the molecule has a bend at the center',
}

/** `m` is the molecule of the problem, or null when the problem states the pairs. */
export function shapeLines(m: CbMolecule | null, bonded: number, lone: number): string[] {
  const shape = shapeOf(bonded, lone)
  const pairs = lone === 0 ? 'no lone pair' : counted(lone, 'lone pair')
  let first = `The central atom has ${bonded} bonding pairs and ${pairs}.`
  if (m) {
    const has = atomValence(m.central!)
    const rest = lone === 0 ? `All ${has} of its outer electrons are in the bonds, so it has ${pairs}` : `Of its ${has} outer electrons ${sharedPairs(m)} are in the bonds, and the other ${2 * lone} are ${pairs}`
    first = `${m.central} is bonded to ${bonded} ${m.atoms[0]!.symbol} atoms. ${rest}.`
  }
  const groups = `${lone === 0 ? bonded : `${bonded} + ${lone} = ${bonded + lone}`} electron groups.`
  return [first, m && m.bondOrder > 1 ? `A double bond is one group, so that makes ${groups}` : `That makes ${groups}`, `${PLACES[shape]}: ${lower(shape)}.`]
}

/** Molecules whose measured angle is more than five degrees away from the simple model: the lines say so. */
export const MEASURED_ANGLE: Readonly<Partial<Record<string, number>>> = { H2S: 92, PH3: 94, PCl3: 100, Cl2O: 111 }

/** Why a lone pair makes the angle smaller is the next part's question, so this one says by how much the model shrinks it. */
export function angleLines(m: CbMolecule | null, bonded: number, lone: number): string[] {
  const angle = angleOf(bonded, lone)
  if (lone > 0) {
    const measured = m && MEASURED_ANGLE[m.formula]
    const estimate = measured ? ` That is only an estimate: measured in real ${show(m)}, the angle is about ${measured} degrees.` : ''
    return [
      `${bonded + lone} electron groups without a lone pair would be 109.5 degrees apart.`,
      `The model takes about 2.5 degrees off for each lone pair: 109.5 − ${lone === 1 ? '' : `${lone} × `}2.5 = ${angle} degrees.${estimate}`,
    ]
  }
  if (bonded === 2) return ['The two bonds point in opposite directions, so together they form a straight line.', `A straight line is ${angle} degrees.`]
  if (bonded === 3) return ['The three bonds lie flat and share a full turn of 360 degrees equally.', `360 ÷ 3 = ${angle} degrees.`]
  return ['On paper four bonds look 90 degrees apart, but in space they can spread wider.', `Pointing to the corners of a tetrahedron, they are ${angle} degrees apart.`]
}

export function lonePairLines(variant: number, bonded: number, lone: number): string[] {
  return [
    `The ${bonded + lone} electron groups are ${bonded} bonds and ${counted(lone, 'lone pair')}. A lone pair does not pull atoms over and does not vanish: it takes up room, as a bond does.`,
    `So the reason is: ${BEND_RIGHT[variant % BEND_RIGHT.length]!}.`,
  ]
}

export function explainCb(check: CbCheck): string[] {
  switch (check.kind) {
    case 'bond-type':
      return sharedOrMovedLines(check.subject, check.formula)
    case 'total-valence':
      return totalLines(moleculeOf(check.formula))
    case 'bonding-pairs':
      return bondingLines(moleculeOf(check.formula))
    case 'lone-pairs':
      return loneLines(moleculeOf(check.formula))
    case 'bond-order':
      return orderLines(moleculeOf(check.formula))
    case 'bond-electrons': {
      const order = moleculeOf(check.formula).bondOrder
      return [`A ${lower(ORDER_TEXT[order])} bond is ${counted(order, 'shared pair')}, and each pair is 2 electrons.`, `${order} × 2 = ${order * 2}, so the bond holds ${order * 2} electrons.`]
    }
    case 'shared-pairs':
      return sharedLines(moleculeOf(check.formula))
    case 'unshared-pairs':
      return keptLines(moleculeOf(check.formula))
    case 'atom-dots':
      return aroundLines(moleculeOf(check.formula), check.atom)
    case 'duet-why':
      return ['Eight electrons need a shell with room for eight. The one electron of hydrogen is in shell 1, and shell 1 is full with 2.', `So the reason is: ${DUET_RIGHT[check.variant % DUET_RIGHT.length]!}.`]
    case 'en-diff': {
      const [big, small] = enOf(check.a) >= enOf(check.b) ? [check.a, check.b] : [check.b, check.a]
      return ['Take the smaller value from the larger one, whichever comes first in the question.', `${capName(cbElement(big).name)} has the larger one, ${value(big)}, and ${cbElement(small).name} has ${value(small)}: ${difference(big, small)}.`]
    }
    case 'bond-class':
      return bandLines(check.a, check.b)
    case 'molecule-polar':
      return polarLines(moleculeOf(check.formula))
    case 'shape':
    case 'angle':
    case 'bend-why':
      throw new Error('the shape type brings its own lines: they need the molecule')
    case 'force':
    case 'boil':
      throw new Error('the type about forces brings its own lines')
    default: {
      const never: never = check
      return never
    }
  }
}

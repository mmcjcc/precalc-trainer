/**
 * The worked lines of one part (last hint, worked example, "How it works out") for counting atoms, balancing, kinds of
 * reaction and formulas from names: the way with this problem's own substances, the answer in the last line. Everything is
 * worked out from the formulas, so the lines hold for every row of the reaction table. A line never says what a later part asks.
 */
import type { RxCheck } from '@/content/types'
import { compoundOfName, formulaDisplay, greekPrefix, IDE_NAMES, ionDisplay, type NmIon } from '@/engine'
import { elementBySymbol } from '@/engine/chem/elements'
import { counted, listed } from '@/engine/chem/words'
import { balances, coefficientsOf, gcd } from './balance'
import { atomCounts, capName, elementalFormula, elementName, elementsOf, equationDisplay, formulaParts, isDiatomic, offElements, reactionOf, sideCounts, speciesOf, type RxReaction } from './facts'
import { TYPE_TEXT } from './rules'

const show = formulaDisplay
const lower = (text: string) => text[0]!.toLowerCase() + text.slice(1)
const total = (numbers: readonly number[]) => numbers.reduce((a, b) => a + b, 0)

// ---------------------------------------------------------------------------
// Counting
// ---------------------------------------------------------------------------

/** Atoms of one element in one unit, and where the number is read off. */
function unitLine(formula: string, element: string): string {
  const n = atomCounts(formula).get(element)!
  for (const part of formulaParts(formula)) {
    if (part.type !== 'group' || part.count === 1) continue
    const inside = part.parts.find((p) => p.type === 'element' && p.symbol === element)
    if (inside && inside.count * part.count === n) return `In ${show(formula)} the ${part.count} after the parentheses counts everything inside: ${part.count} × ${inside.count} = ${counted(n, `${element} atom`)} in one unit.`
  }
  return `One unit of ${show(formula)} has ${counted(n, `${element} atom`)}: ${n === 1 ? `no small number follows ${element}` : `the small number after ${element} counts them`}.`
}

/** "Mg 3 and 2, O 2 and 2": every element, left and right of the arrow. */
function tally(r: RxReaction, coefficients: readonly number[]): string {
  return elementsOf(r)
    .map((el) => {
      const { left, right } = sideCounts(r, coefficients, el)
      return `${el} ${left} and ${right}`
    })
    .join(', ')
}

/** "Al 2 × 2 = 4, O 3": the atoms on one side, each coefficient times the atoms in one formula. */
function sideTally(r: RxReaction, coefficients: readonly number[], side: 'left' | 'right'): string {
  const [species, own] = side === 'left' ? [r.reactants, coefficients] : [r.products, coefficients.slice(r.reactants.length)]
  return elementsOf(r)
    .map((el) => {
      const terms = species.flatMap((s, i) => {
        const n = atomCounts(s.formula).get(el)
        return n ? [{ text: own[i]! > 1 && n > 1 ? `${own[i]} × ${n}` : String(own[i]! * n), n: own[i]! * n }] : []
      })
      const sum = total(terms.map((t) => t.n))
      const work = terms.map((t) => t.text).join(' + ')
      return `${el} ${work === String(sum) ? sum : `${work} = ${sum}`}`
    })
    .join(', ')
}

function balancedLines(r: RxReaction, coefficients: readonly number[]): string[] {
  const left = `Count each element, coefficient times the atoms in one formula. Left: ${sideTally(r, coefficients, 'left')}.`
  if (balances(r, coefficients)) return [left, `Right: ${sideTally(r, coefficients, 'right')}.`, 'Every element has the same count on both sides, so the equation is balanced.']
  // The next part asks for the element that is off, so the right side is left to count.
  return [left, 'Count the right side the same way and compare. One element has another count there, so the equation is not balanced.']
}

function offLines(r: RxReaction, coefficients: readonly number[]): string[] {
  const [off] = offElements(r, coefficients)
  if (!off) return ['Look for an element with two different counts. There is none here, so the answer is none of them.']
  return [
    `The right side, counted the same way: ${sideTally(r, coefficients, 'right')}.`,
    `Side by side, left then right: ${tally(r, coefficients)}.`,
    `Only ${off} has two different counts, so the element that does not match is ${elementName(off)}.`,
  ]
}

// ---------------------------------------------------------------------------
// Balancing
// ---------------------------------------------------------------------------

/**
 * Balancing by hand, step by step. First an element that is in one formula on each side, one that never stands alone if
 * there is one; then every element with only one coefficient still open; elements standing alone last. A half doubles all.
 */
export function balanceWay(r: RxReaction): { start: string; steps: string[]; coefficients: number[] } {
  const species = speciesOf(r).map((s) => ({ name: show(s.formula), atoms: atomCounts(s.formula) }))
  const onLeft = (i: number) => i < r.reactants.length
  const elements = elementsOf(r)
  const holders = (el: string, left: boolean) => species.flatMap((s, i) => (onLeft(i) === left && s.atoms.has(el) ? [i] : []))
  /** Atoms in the formula where the element stands alone; 0 when it never does. */
  const alone = (el: string) => species.find((s) => s.atoms.size === 1 && s.atoms.has(el))?.atoms.get(el) ?? 0
  const pair = (el: string) => [species[holders(el, true)[0]!]!.atoms.get(el)!, species[holders(el, false)[0]!]!.atoms.get(el)!] as const
  const rank = (el: string) => {
    const [a, b] = pair(el)
    if (!alone(el)) return a === b ? 1 : 0
    return a % b !== 0 && b % a !== 0 ? 2 : a === b ? 4 : 3
  }
  const once = elements.filter((el) => holders(el, true).length === 1 && holders(el, false).length === 1)
  const first = once.sort((a, b) => rank(a) - rank(b) || alone(b) - alone(a))[0]!

  const found: (number | null)[] = species.map(() => null)
  const written = (i: number) => `${found[i]} ${species[i]!.name}`
  const [l, rr] = [holders(first, true)[0]!, holders(first, false)[0]!]
  const [a, b] = pair(first)
  const both = (a * b) / gcd(a, b)
  found[l] = both / a
  found[rr] = both / b
  const two = `${written(l)} and ${written(rr)}`
  const why = [
    `Start with ${first}: it is in one formula on each side and never stands alone. With ${two} there are ${both} on both sides.`,
    `Start with ${first}: it is in one formula on each side and never stands alone. It matches already, so take ${two} for now.`,
    `Start with ${first}, because ${a} and ${b} do not fit into each other. Both go into ${both}, so take ${two}.`,
    `Start with ${first}, because its two counts differ. With ${two} there are ${both} on both sides.`,
  ][rank(first)]!

  const steps: string[] = []
  while (found.includes(null)) {
    const open = (el: string) => species.flatMap((s, i) => (found[i] === null && s.atoms.has(el) ? [i] : []))
    const ready = elements.filter((el) => open(el).length === 1)
    const el = ready.find((e) => !alone(e)) ?? ready[0]
    if (!el) throw new Error(`reactions: ${r.id} is not balanced step by step`)
    const i = open(el)[0]!
    const amounts = (left: boolean) => holders(el, left).filter((j) => found[j] !== null).map((j) => ({ j, n: found[j]! * species[j]!.atoms.get(el)! }))
    const there = amounts(!onLeft(i))
    const here = amounts(onLeft(i))
    const all = total(there.map((x) => x.n))
    const need = all - total(here.map((x) => x.n))
    const each = species[i]!.atoms.get(el)!
    const times = each / gcd(need, each)
    const sum = there.length > 1 ? `${there.map((x) => x.n).join(' + ')} = ${all}` : `${all}`
    let text = `${steps.length === 0 ? 'Then' : 'Next'} ${el}: ${sum} on the ${onLeft(i) ? 'right' : 'left'}`
    if (here.length > 0) text += `. On the ${onLeft(i) ? 'left' : 'right'} ${listed(here.map((x) => written(x.j)))} already ${here.length > 1 ? 'have' : 'has'} ${all - need}, so ${need} more ${need === 1 ? 'is' : 'are'} needed`
    if (times > 1) for (let j = 0; j < found.length; j++) if (found[j] !== null) found[j] = found[j]! * times
    found[i] = (need * times) / each
    if (times > 1) {
      const known = species.flatMap((_, j) => (found[j] === null ? [] : [written(j)]))
      text += `. Each ${species[i]!.name} holds ${each} and ${each === 2 ? `${need} is odd` : `that does not go into ${need}`}, so ${times === 2 ? 'double everything' : `take everything ${times} times`}: ${listed(known)}.`
    } else if (each > 1) text += `. Each ${species[i]!.name} holds ${each}, so ${written(i)}.`
    else text += `${here.length > 0 ? ':' : ', so'} ${written(i)}.`
    steps.push(text)
  }
  return { start: why, steps, coefficients: found as number[] }
}

function balanceLines(r: RxReaction): string[] {
  const coefficients = coefficientsOf(r)
  const ones = speciesOf(r).map(() => 1)
  if (coefficients.every((n) => n === 1)) return [`Count the atoms as the equation stands, left and right: ${tally(r, ones)}.`, `Every pair is equal already, so every coefficient is 1: ${equationDisplay(r)}.`]
  const { start, steps } = balanceWay(r)
  return [`As written, left and right: ${tally(r, ones)}.`, start, steps.join(' '), `Check: ${tally(r, coefficients)}. Balanced: ${equationDisplay(r, coefficients)}.`]
}

// ---------------------------------------------------------------------------
// Kinds of reaction
// ---------------------------------------------------------------------------

function typeLines(r: RxReaction): string[] {
  const names = (side: RxReaction['reactants']) => listed(side.map((s) => show(s.formula)))
  const answer = lower(TYPE_TEXT[r.type])
  const symbols = (formula: string) => [...atomCounts(formula).keys()]
  switch (r.type) {
    case 'combination':
      return [`Count the substances: ${r.reactants.length} go in, ${names(r.reactants)}, and only 1 comes out, ${names(r.products)}.`, `They join into one, and that is a ${answer}.`]
    case 'decomposition':
      return [`Count the substances: only 1 goes in, ${names(r.reactants)}, and ${r.products.length} come out, ${names(r.products)}.`, `One substance breaks apart, and that is a ${answer}.`]
    case 'single': {
      const [lone, compound] = [r.reactants[0]!, r.reactants[1]!]
      const freed = r.products.find((s) => symbols(s.formula).length === 1)!
      const made = r.products.find((s) => s !== freed)!
      const [goesIn, comesOut] = [symbols(lone.formula)[0]!, symbols(freed.formula)[0]!]
      return [
        `${show(lone.formula)} goes in as an element and ${show(compound.formula)} as a compound. After the arrow ${show(freed.formula)} is the element, and ${goesIn} is in the compound ${show(made.formula)}.`,
        `${goesIn} has taken the place of ${comesOut}. One element is swapped for another: ${answer}.`,
      ]
    }
    case 'double': {
      const [x, y] = r.reactants.map((s) => symbols(s.formula)[0]!) as [string, string]
      const water = r.products.some((s) => s.formula === 'H2O') ? ' (H₂O is H with OH)' : ''
      return [`Two compounds go in, ${names(r.reactants)}, and two compounds come out, ${names(r.products)}${water}.`, `${x} and ${y} have traded partners: ${answer}.`]
    }
    case 'combustion':
      return [`${names(r.reactants.slice(0, 1))} is made of carbon and hydrogen only, and it reacts with O₂.`, `Its carbon ends up in CO₂ and its hydrogen in H₂O. A fuel that burns in oxygen like this: ${answer}.`]
  }
}

// ---------------------------------------------------------------------------
// Formulas from names
// ---------------------------------------------------------------------------

/** A free element: pairs for seven of them, else the symbol. */
export function elementLines(symbol: string): string[] {
  const name = capName(elementName(symbol))
  const formula = show(elementalFormula(symbol))
  if (isDiatomic(symbol)) return [`${name} is one of the seven elements that come in pairs when nothing else is with them (H, N, O, F, Cl, Br and I), so it is ${formula}.`]
  return [`${name} is an element and not one of the seven that come in pairs, so its symbol is enough: ${formula}.`]
}

/** Where the charge of an ion comes from: the name, the column, or the list of ions. */
function chargeText(ion: NmIon): string {
  if (ion.numeral !== null) return `the numeral in ${ion.name} is the charge, so it is ${ionDisplay(ion)}`
  const group = ion.symbol ? elementBySymbol(ion.symbol)!.group! : null
  if (group === null) return `${ion.name} is the ion ${ionDisplay(ion)}`
  // Zinc and silver: the two metals of the middle columns that are named without a numeral.
  return group > 2 && group < 13 ? `${ion.name} has no numeral, because ${ionDisplay(ion)} is its only common ion` : `${ion.name} (column ${group}) is ${ionDisplay(ion)}`
}

function ionicLines(cation: NmIon, x: number, anion: NmIon, y: number, formula: string): string[] {
  const [plus, minus] = [cation.charge, -anion.charge]
  const first = `${capName(chargeText(cation))}, and ${chargeText(anion)}.`
  const end = (text: string, so = ':') => `${text}${anion.kind === 'polyatomic' && y > 1 ? `. Parentheses keep each ${show(anion.formula)} whole:` : so} ${show(formula)}.`
  if (x === 1 && y === 1) return [first, end(`${plus} plus and ${minus} minus cancel, so one of each is enough`)]
  if (x === 1) return [first, end(`It takes ${y} ${ionDisplay(anion)} to cancel the ${plus} plus of one ${ionDisplay(cation)}`)]
  if (y === 1) return [first, end(`It takes ${x} ${ionDisplay(cation)} to cancel the ${minus} minus of one ${ionDisplay(anion)}`)]
  return [first, end(`${plus} and ${minus} both go into ${x * plus}: ${x} ${ionDisplay(cation)} bring ${x * plus} plus, and ${y} ${ionDisplay(anion)} bring ${y * minus} minus`, '. So it is')]
}

function namedLines(name: string, formula: string): string[] {
  const c = compoundOfName(name)
  if (!c) throw new Error(`reactions: ${name} is not a compound of the model`)
  if (c.kind === 'ionic') return ionicLines(c.cation, c.cationCount, c.anion, c.anionCount, formula)
  if (c.kind === 'acid') {
    const n = c.hydrogenCount
    const from = c.binary ? 'Hydro- in the name of an acid means no oxygen, only H and an ion in -ide' : 'An acid in -ic without hydro- is H with an ion in -ate'
    return [`${from}: here ${c.anion.name}, ${ionDisplay(c.anion)}.`, `${n} H⁺ ${n === 1 ? 'cancels' : 'cancel'} its ${-c.anion.charge} minus, and H is written first: ${show(formula)}.`]
  }
  if (c.kind !== 'molecular') throw new Error(`reactions: no worked lines for ${name}`)
  if (c.first !== 'H' && c.second !== 'H') {
    const prefix = `${greekPrefix(c.secondCount)}-`
    return [`${capName(elementName(c.first))} has no prefix, so there is 1 ${c.first}. The ${prefix} in ${prefix.slice(0, -1)}${IDE_NAMES[c.second]} means ${c.secondCount} ${c.second}: ${show(formula)}.`]
  }
  // Water, ammonia, methane: the name says nothing, the bonds of the central atom do.
  const center = c.first === 'H' ? c.second : c.first
  const outer = elementBySymbol(center)!.group! - 10
  return [
    `${capName(name)} is an everyday name: ${center} with H atoms. The name does not say how many, but the bonds do.`,
    `${center} has ${outer} outer electrons and needs 8, so it forms 8 − ${outer} = ${8 - outer} bonds.`,
    `Each bond holds one H: ${show(formula)}.`,
  ]
}

/** The lines of a check. Predicting products brings its own. */
export function explainRx(check: RxCheck, answer: string): string[] {
  switch (check.kind) {
    case 'atom-count': {
      const { formula, coefficient, element } = check
      const n = atomCounts(formula).get(element)!
      return [unitLine(formula, element), `The ${coefficient} in front means ${coefficient} units: ${coefficient} × ${n} = ${coefficient * n} ${element} atoms.`]
    }
    case 'is-balanced':
      return balancedLines(reactionOf(check.reaction), check.coefficients)
    case 'off-element':
      return offLines(reactionOf(check.reaction), check.coefficients)
    case 'balance':
      return balanceLines(reactionOf(check.reaction))
    case 'type':
      return typeLines(reactionOf(check.reaction))
    case 'element':
      return elementLines(check.symbol)
    case 'named-formula':
      return namedLines(check.name, answer)
    case 'ionic-product':
    case 'reacts':
    case 'combustion-product':
      throw new Error('predicting products brings its own lines')
    default: {
      const never: never = check
      return never
    }
  }
}

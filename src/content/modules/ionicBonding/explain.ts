/**
 * The worked lines of one part (last hint, worked example, "How it works out") of the types about ions and compounds: where
 * each count comes from, with this problem's own atoms, the answer in the last line. A line never says what a later part asks.
 */
import type { IbCheck } from '@/content/types'
import { formulaDisplay, ionicFormula } from '@/engine'
import type { ElementInfo } from '@/engine/chem/elements'
import { counted, raisedCounts } from '@/engine/chem/words'
import { atomConfigText, capName, chargeOf, dotsOf, ibElement, ibValence, ionConfigText, ionTextOf, ratioOf, transferCount } from './facts'
import { DOTS_STAND_TEXT, GAIN_LOSE_TEXT } from './rules'

/** What the problem gives: the element by name, its configuration only, or a metal and a nonmetal. */
export type IbGiven = 'name' | 'config' | 'pair'

const ion = (z: number) => formulaDisplay(ionTextOf(z))
const lower = (text: string) => text[0]!.toLowerCase() + text.slice(1)
/** "2 electrons move", "1 electron moves". */
const moving = (n: number) => `${counted(n, 'electron')} ${n === 1 ? 'moves' : 'move'}`

/** "in column 16. The ten columns in the middle do not count: 16 − 10 = 6": where the outer electrons are read off. */
function columnText(el: ElementInfo): string {
  const group = el.group!
  return group <= 2 ? `in column ${group}, and in the first two columns that is the number of outer electrons` : `in column ${group}. The ten columns in the middle do not count: ${group} − 10 = ${group - 10} outer electrons`
}

function valenceLines(el: ElementInfo, given: IbGiven): string[] {
  const v = ibValence(el)!
  if (given !== 'config') return [`${capName(el.name)} is ${columnText(el)}.`, `So ${el.name} has ${counted(v, 'valence electron')}.`]
  const all = atomConfigText(el.z).split(' ')
  const shell = Math.max(...all.map((bit) => Number(bit[0])))
  const outer = all.filter((bit) => bit[0] === String(shell))
  // 4s2 3d10 4p5: the filled d subshell stands between the outer ones.
  const between = all.slice(all.indexOf(outer[0]!)).find((bit) => !outer.includes(bit))
  const counts = outer.map((bit) => bit.slice(2))
  return [
    `The highest shell in the configuration is shell ${shell}, with ${outer.map(raisedCounts).join(' and ')}.${between ? ` The ${raisedCounts(between)} is in an inner shell and does not count.` : ''}`,
    counts.length === 1 ? `So the atom has ${counted(v, 'valence electron')}.` : `${counts.join(' + ')} = ${v}, so the atom has ${v} valence electrons.`,
  ]
}

function ionLines(el: ElementInfo, given: IbGiven): string[] {
  const { z } = el
  const charge = chargeOf(z)
  const n = Math.abs(charge)
  const v = ibValence(el)!
  if (given === 'pair') {
    const start = `${capName(el.name)} is ${columnText(el)}.`
    const written = `${n === 1 ? ', written without the 1' : ''}, so the ion is ${ion(z)}.`
    if (charge > 0) return [`${start} It gives ${n === 1 ? 'that one' : 'them all'} away.`, `Each electron that leaves takes a minus along. With ${n} gone the charge is ${n}+${written}`]
    return [start, `A full outer shell has 8, so it takes in 8 − ${v} = ${n}.`, `Each electron that comes in brings a minus. With ${n} more the charge is ${n}−${written}`]
  }
  const parts = atomConfigText(z).split(' ').map((bit) => bit.slice(2))
  const who = given === 'config' ? [`The configuration has ${parts.join(' + ')} = ${z} electrons, so the atom is element ${z}: ${el.name} (${el.symbol}).`] : []
  const electrons = z - charge
  if (charge > 0) return [...who, `${capName(el.name)} has ${z} protons. With ${counted(n, 'electron')} gone it has ${z} − ${n} = ${electrons} electrons.`, `${z} plus and ${electrons} minus leave ${n} plus, so the ion is ${ion(z)}.`]
  return [...who, `${capName(el.name)} has ${z} protons. With ${n} more ${n === 1 ? 'electron' : 'electrons'} it has ${z} + ${n} = ${electrons} electrons.`, `${electrons} minus and ${z} plus leave ${n} minus, so the ion is ${ion(z)}.`]
}

function dotLines(el: ElementInfo, charge: number): string[] {
  const start = `${capName(el.name)} is ${columnText(el)}.`
  const v = ibValence(el)!
  const dots = dotsOf(el.z, charge)
  if (charge === 0) return [start, `Each of them is one dot, so the symbol shows ${counted(dots, 'dot')}.`]
  const n = Math.abs(charge)
  const sign = charge > 0 ? (n === 1 ? 'plus' : `${n}+`) : n === 1 ? 'minus' : `${n}−`
  const means = charge > 0 ? `that ${n === 1 ? '1 electron is' : `${n} electrons are`} gone: ${v} − ${n} = ${dots}` : `${counted(n, 'extra electron')}: ${v} + ${n} = ${dots}`
  return [start, `The ${sign} in ${ion(el.z)} means ${means}, so the symbol shows ${counted(dots, 'dot')}.`]
}

function standLines(el: ElementInfo, charge: number): string[] {
  const dots = dotsOf(el.z, charge)
  const electrons = el.z - charge
  const answer = lower(DOTS_STAND_TEXT.valence)
  const who = charge === 0 ? capName(el.name) : ion(el.z)
  // Under row 2 there is one inner shell with 2 electrons, under the other rows there are more.
  const inside = (n: number) => (n === 2 ? 'the inner shell' : 'inner shells')
  if (charge > 0) return [`${who} still has ${electrons} electrons, but the symbol shows 0 dots, because ${electrons === 2 ? 'both' : `all ${electrons}`} are in ${inside(electrons)}.`, `The dots are ${answer}, and that shell is empty now.`]
  return [`${who} has ${electrons} electrons in all, but the symbol shows ${counted(dots, 'dot')}. The other ${electrons - dots} are in ${inside(electrons - dots)}.`, `So the dots are ${answer}, as it is now.`]
}

function ratioLines(cationZ: number, anionZ: number): string[] {
  const plus = chargeOf(cationZ)
  const minus = -chargeOf(anionZ)
  const { cations, anions } = ratioOf(cationZ, anionZ)
  const [cation, anion] = [ion(cationZ), ion(anionZ)]
  const both = `${cation} has ${plus} plus and ${anion} has ${minus} minus`
  const answer = `Cations first, that is ${cations}:${anions}.`
  if (plus === minus) return [`${both}, so one of each already cancels.`, answer]
  if (minus > plus && plus === 1) return [`${both}, so it takes ${minus} ${cation} to cancel one ${anion}.`, answer]
  if (plus > minus && minus === 1) return [`${both}, so it takes ${plus} ${anion} to cancel one ${cation}.`, answer]
  return [`${both}, so one of each does not cancel.`, `Criss-cross the two numbers: ${cations} ${cation} and ${anions} ${anion}. Now ${cations} × ${plus} plus cancels ${anions} × ${minus} minus.`, answer]
}

function unitOf(cationZ: number, anionZ: number): string {
  return formulaDisplay(ionicFormula(ionTextOf(cationZ), ionTextOf(anionZ)))
}

function formulaLines(cationZ: number, anionZ: number): string[] {
  const { cations, anions } = ratioOf(cationZ, anionZ)
  const [metal, nonmetal] = [ibElement(cationZ).symbol, ibElement(anionZ).symbol]
  const one = cations === 1 || anions === 1 ? ' A 1 is not written.' : ''
  return [`The ratio ${cations}:${anions} means ${cations} ${metal} and ${anions} ${nonmetal}.${one}`, `The metal comes first, and the charges are left out: ${unitOf(cationZ, anionZ)}.`]
}

function transferLines(cationZ: number, anionZ: number): string[] {
  const { cations, anions } = ratioOf(cationZ, anionZ)
  const plus = chargeOf(cationZ)
  const minus = -chargeOf(anionZ)
  const total = transferCount(cationZ, anionZ)
  const [metal, nonmetal] = [ibElement(cationZ).symbol, ibElement(anionZ).symbol]
  return [
    `${unitOf(cationZ, anionZ)} has ${cations} ${metal}, and each ${metal} loses ${plus}: ${cations} × ${plus} = ${total}.`,
    `It has ${anions} ${nonmetal}, and each ${nonmetal} takes in ${minus}: ${anions} × ${minus} = ${total}. Both sides agree, so ${moving(total)}.`,
  ]
}

export function explainIb(check: IbCheck, given: IbGiven): string[] {
  switch (check.kind) {
    case 'valence':
      return valenceLines(ibElement(check.z), given)
    // The next part asks how many move: this one says only which way is shorter.
    case 'gain-lose': {
      const el = ibElement(check.z)
      const v = ibValence(el)!
      const who = given === 'config' ? 'the atom' : el.name
      if (chargeOf(check.z) > 0) return [`The outer shell holds only ${counted(v, 'electron')}, and the shell under it is full. That is easier to empty than to fill up to 8.`, `So ${who} will ${lower(GAIN_LOSE_TEXT.lose)}.`]
      return [`The outer shell holds ${v} electrons and is full with 8. Taking in the few that are missing is easier than giving away all ${v}.`, `So ${who} will ${lower(GAIN_LOSE_TEXT.gain)}.`]
    }
    case 'move-count': {
      const v = ibValence(ibElement(check.z))!
      const n = Math.abs(chargeOf(check.z))
      if (chargeOf(check.z) > 0) return [`The whole outer shell empties. It holds ${counted(v, 'electron')}, so ${moving(n)}.`]
      return [`The outer shell has ${v} electrons and needs 8.`, `8 − ${v} = ${n}, so ${moving(n)}.`]
    }
    case 'ion':
      return ionLines(ibElement(check.z), given)
    case 'ion-config': {
      const electrons = check.z - chargeOf(check.z)
      const noble = ibElement(electrons)
      return [`${ion(check.z)} has ${electrons} electrons, as many as ${noble.name} (${noble.symbol}).`, `Nothing is left over to write after the noble gas, so the shorthand is ${ionConfigText(check.z)}.`]
    }
    case 'dots':
      return dotLines(ibElement(check.z), check.charge)
    case 'dots-stand':
      return standLines(ibElement(check.z), check.charge)
    case 'ratio':
      return ratioLines(check.cationZ, check.anionZ)
    case 'formula':
      return formulaLines(check.cationZ, check.anionZ)
    case 'transfer-count':
      return transferLines(check.cationZ, check.anionZ)
    case 'props':
    case 'sea':
      throw new Error(`the ${check.kind} types bring their own line`)
    default: {
      const never: never = check
      return never
    }
  }
}

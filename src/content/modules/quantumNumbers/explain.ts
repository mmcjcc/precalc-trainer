/**
 * The worked lines of one part (last hint, worked example, "How it works out"): the way to the answer with this problem's
 * own numbers, the answer in the last line. The first part of an allowed-set question never says which number is out of
 * range or which sublevel it is: the second part asks that.
 */
import type { OrbitalId, QnCheck } from '@/content/types'
import { counted, listed } from '@/engine/chem/words'
import {
  JOB,
  TELLS,
  VALUES_MS,
  VALUES_N,
  breaks,
  electronsInSublevel,
  formatInt,
  formatMs,
  formatSet,
  letterOf,
  mlValues,
  orbitalPretty,
  orbitalsInShell,
  orbitalsInSublevel,
  parsePair,
  partnerOf,
  sublevelsOf,
  type QNums,
} from './facts'

type Which = 'n' | 'l' | 'ml' | 'ms'

/** From the number to its job, from the job to the number, and how to remember the symbol. */
const NUMBER: Record<Which, { job: string[]; found: string[]; symbol: string }> = {
  n: {
    job: ['The principal quantum number is n, the number of the shell: 1, 2, 3 and so on.', 'A larger n means a higher energy level and a larger orbital.'],
    found: ['An energy level is a shell, and the shells are numbered n = 1, 2, 3 and so on. The orbitals grow with n.', 'n is the principal quantum number.'],
    symbol: 'The principal quantum number is the number of the shell, and the shells are numbered n = 1, 2, 3 and so on.',
  },
  l: {
    job: ['The angular momentum quantum number is l, the number behind the letter of a sublevel: 0 is s, 1 is p, 2 is d, 3 is f.', 'Each letter has its own shape: s is a sphere, p has two lobes.'],
    found: ['The sublevels s, p, d and f each have their own shape. The number behind those letters is l: 0, 1, 2 and 3.', 'l is the angular momentum quantum number.'],
    symbol: 'The angular momentum quantum number gives a sublevel its letter: l = 0 is s, l = 1 is p, l = 2 is d.',
  },
  ml: {
    job: ['The magnetic quantum number is ml. It counts the orbitals of one sublevel: −1, 0 and 1 for the three p orbitals.', 'Those orbitals have the same shape and point in different directions.'],
    found: ['The orbitals of one sublevel have the same shape and point in different directions. ml counts them: −1, 0 and 1 for the three p orbitals.', 'ml is the magnetic quantum number.'],
    symbol: 'Two symbols start with m, and the letter behind it tells them apart: ml goes with l, from −l to l, and ms goes with the spin.',
  },
  ms: {
    job: ['n, l and ml pick one orbital, and two electrons fit in it.', 'The spin quantum number is ms, and it tells those two apart: +1/2 or −1/2.'],
    found: ['Two electrons fit in one orbital, and only their spins differ. The spin is ms: +1/2 or −1/2.', 'ms is the spin quantum number.'],
    symbol: 'Two symbols start with m, and the letter behind it tells them apart: ml goes with l, from −l to l, and ms goes with the spin.',
  },
}

/** "l can only be 0", "l can be 0 or 1", "l goes from 0 to 3". */
function range(symbol: string, lo: number, hi: number): string {
  if (lo === hi) return `${symbol} can only be ${formatInt(lo)}`
  return hi - lo === 1 ? `${symbol} can be ${lo} or ${hi}` : `${symbol} goes from ${formatInt(lo)} to ${formatInt(hi)}`
}

const lRange = (n: number) => `With n = ${n}, ${range('l', 0, n - 1)}`
const mlRange = (l: number) => `With l = ${l}, ${range('ml', -l, l)}`

function sublevel(l: number): string {
  const letter = letterOf(l)
  if (!letter) throw new Error(`no letter for l = ${l}`)
  return letter
}

const article = (letter: string) => (letter === 's' || letter === 'f' ? 'An' : 'A')

function mlList(l: number, n?: number): string[] {
  const values = mlValues(l).map(formatInt).join(', ')
  if (n === undefined) return ['ml goes from −l to l in whole steps, and 0 is one of them.', `Here l = ${l}, so ml can be ${values}.`]
  return [`In ${n}${sublevel(l)} the letter ${sublevel(l)} means l = ${l}. The ${n} is only the shell.`, `ml goes from −l to l, and 0 is one of them: ${values}.`]
}

/** "A d sublevel has l = 2, so ml goes from −2 to 2." The orbitals are its values. */
function orbitals(l: number): string {
  return `${article(sublevel(l))} ${sublevel(l)} sublevel has l = ${l}, so ${range('ml', -l, l)}`
}

/** 1, 3, 5, ...: the orbitals in the sublevels of a shell. */
const perSublevel = (n: number) => Array.from({ length: n }, (_, l) => orbitalsInSublevel(l))

function allowedLines(q: QNums): string[] {
  if (breaks(q.n, q.l, q.ml, q.ms2)) {
    return [
      'Check the four numbers in order: n is 1 or more, l goes from 0 to n − 1, ml goes from −l to l, and ms is +1/2 or −1/2.',
      `Not all of n = ${q.n}, l = ${q.l}, ml = ${formatInt(q.ml)} and ms = ${formatMs(q.ms2)} fit. One misfit is enough, so the set is not allowed.`,
    ]
  }
  return [
    `n = ${q.n} fits: the shells are numbered 1, 2, 3 and so on.`,
    `${lRange(q.n)}, and here l = ${q.l}.`,
    `${mlRange(q.l)}, and here ml = ${formatInt(q.ml)}.`,
    `ms is +1/2 or −1/2, and here ms = ${formatMs(q.ms2)}. All four fit, so the set is allowed.`,
  ]
}

function breakLines(q: QNums): string[] {
  const why = breaks(q.n, q.l, q.ml, q.ms2)
  if (!why) throw new Error('which number breaks an allowed set')
  const answer = `So the number out of range is ${JOB[why]}.`
  if (why === 'n') return [`The shells are numbered 1, 2, 3 and so on. There is no shell ${q.n}, and here n = ${q.n}.`, answer]
  if (why === 'l') return [`n = ${q.n} fits: there is a shell ${q.n}.`, `${lRange(q.n)}, and here l = ${q.l}.`, answer]
  if (why === 'ml') return [`n = ${q.n} and l = ${q.l} fit: l is smaller than n.`, `${mlRange(q.l)}, and here ml = ${formatInt(q.ml)}.`, answer]
  return [
    `n = ${q.n}, l = ${q.l} and ml = ${formatInt(q.ml)} fit: l is smaller than n, and with l = ${q.l}, ${range('ml', -q.l, q.l)}.`,
    `ms is always a half, +1/2 or −1/2, and here ms = ${formatMs(q.ms2)}.`,
    answer,
  ]
}

function nameLines(n: number, l: number): string[] {
  const name = `${n}${sublevel(l)}`
  if (l >= n) {
    const real = sublevelsOf(n)
    return [
      `l has to be smaller than n. Here both are ${n}.`,
      `Shell ${n} has only l = ${listed(Array.from({ length: n }, (_, i) => i))}: the ${real.length === 1 ? 'sublevel' : 'sublevels'} ${listed(real)}.`,
      `So ${name} does not exist.`,
    ]
  }
  return [
    `l = ${l} is smaller than n = ${n}, so this sublevel exists.`,
    `The letters for l = 0, 1, 2 and 3 are s, p, d and f, so l = ${l} is ${sublevel(l)}.`,
    `The shell number goes in front: ${name}.`,
  ]
}

const AXES: Partial<Record<OrbitalId, string>> = { px: 'x', py: 'y', pz: 'z', dxy: 'x and y', dxz: 'x and z', dyz: 'y and z' }

/** The orbital in the picture. */
function pictureLines(id: OrbitalId): string[] {
  const name = orbitalPretty(id)
  if (id === 's') return ['The picture is round, the same from every side.', 'A p orbital has two lobes, and a d orbital has four lobes or a ring. The round one is s.']
  if (id === 'dx2y2') return ['Four lobes make it a d orbital.', `The lobes lie on the x and y axes, not between them. That one is ${name}.`]
  if (id === 'dz2') return ['Two lobes with a ring around the middle: only one d orbital looks like that.', `Its lobes lie along the z axis, and it is named after that axis: ${name}.`]
  if (id === 'px' || id === 'py' || id === 'pz') return ['Two lobes and no ring make it a p orbital.', `The lobes lie along the ${AXES[id]} axis, and a p orbital is named after its axis: ${name}.`]
  return ['Four lobes make it a d orbital.', `The lobes lie between the ${AXES[id]} axes, and the name says between which two: ${name}.`]
}

/** The orbital a sentence describes. */
function wordLines(ask: Extract<QnCheck, { kind: 'shape-words' }>['ask']): string[] {
  const between = 'A d orbital with its lobes between two axes is named after those two axes.'
  const p = 'Each p orbital lies along one axis and is named after it.'
  switch (ask) {
    case 'd-along-xy':
      return ['dxy, dxz and dyz have their lobes between two axes.', 'The d orbital with its lobes on the x and y axes themselves is dx²−y².']
    case 'd-between-xy':
      return [`${between} dx²−y² is the one with its lobes on the x and y axes.`, 'Between the x and y axes, so it is dxy.']
    case 'd-between-xz':
      return [between, 'Between the x and z axes, so it is dxz.']
    case 'd-between-yz':
      return [between, 'Between the y and z axes, so it is dyz.']
    case 'd-ring':
      return ['Only one d orbital has a ring, and it is named after the axis of its two lobes.', 'The lobes lie along the z axis, so it is dz².']
    case 'p-x':
      return [p, 'Along the x axis, so it is px.']
    case 'p-y':
      return [p, 'Along the y axis, so it is py.']
    case 'p-z':
      return [p, 'Along the z axis, so it is pz.']
    case 'sphere':
      return ['A p orbital has two lobes, and a d orbital has four lobes or a ring.', 'The orbital that is round on every side is s.']
    case 's-orientations':
      return ['An s orbital is a sphere: turn it any way, and it looks the same.', 'It has l = 0, so ml can only be 0. One value of ml is 1 orientation.']
  }
}

/** The pairs in the order shown, each with a number that differs; the pair that breaks the principle last. */
function pairLines(options: readonly string[]): string[] {
  const lines: string[] = []
  let same = ''
  for (const option of options) {
    const pair = parsePair(option)
    if (!pair) throw new Error(`unreadable pair ${option}`)
    const [a, b] = pair
    if (a.n !== b.n) lines.push(`${option}: n differs, ${a.n} and ${b.n}.`)
    else if (a.l !== b.l) lines.push(`${option}: l differs, ${a.l} and ${b.l}.`)
    else if (a.ml !== b.ml) lines.push(`${option}: ml differs, ${formatInt(a.ml)} and ${formatInt(b.ml)}.`)
    else if (a.ms2 !== b.ms2) lines.push(`${option}: ms differs, ${formatMs(a.ms2)} and ${formatMs(b.ms2)}.`)
    else same = option
  }
  return [...lines, `${same}: n, l, ml and ms are all the same, and no two electrons in an atom may share all four.`]
}

export function explainQn(check: QnCheck, options: readonly string[] = []): string[] {
  switch (check.kind) {
    case 'tells':
      return [...NUMBER[check.which].job, `So it tells you ${TELLS[check.which]}.`]
    case 'which-job':
      return NUMBER[check.which].found
    case 'symbol':
      return [NUMBER[check.which].symbol, `So the symbol for ${JOB[check.which]} is ${check.which}.`]
    case 'values-n':
      return ['n numbers the shells, and the shell closest to the nucleus is number 1. There is no shell 0 and no negative one.', `So n can be ${VALUES_N}`]
    case 'values-ms':
      return ['An electron has one of two opposite spins, and each is a half, never a whole number.', `So ms is ${VALUES_MS}.`]
    case 'values-l':
      return ['l starts at 0 and stays below n: it goes from 0 to n − 1.', `Here n = ${check.n} and ${check.n} − 1 = ${check.n - 1}, so l can be ${Array.from({ length: check.n }, (_, l) => l).join(', ')}.`]
    case 'values-ml':
      return mlList(check.l)
    case 'allowed':
      return allowedLines(check)
    case 'breaks':
      return breakLines(check)
    case 'sub-orbitals': {
      const count = orbitalsInSublevel(check.l)
      return [`${orbitals(check.l)}.`, `Each value of ml is one orbital: ${counted(count, 'orbital')}. That is 2 × ${check.l} + 1, twice l and one more.`]
    }
    case 'orbital-electrons':
      return ['Two electrons in the same orbital have the same n, l and ml, so their spins have to differ.', 'There are only two spins, +1/2 and −1/2, so one orbital holds 2 electrons.']
    case 'sub-electrons':
    case 'nl-electrons': {
      const count = orbitalsInSublevel(check.l)
      const first = check.kind === 'nl-electrons' ? `n = ${check.n} and l = ${check.l} are the ${check.n}${sublevel(check.l)} sublevel, and there ${range('ml', -check.l, check.l)}` : orbitals(check.l)
      return [`${first}. That is ${counted(count, 'orbital')}.`, `Each orbital holds 2 electrons: ${count} × 2 = ${electronsInSublevel(check.l)} electrons.`]
    }
    case 'shell-orbitals': {
      const count = orbitalsInShell(check.n)
      if (check.n === 1) return ['In the first shell l can only be 0, so there is one sublevel, 1s.', 'An s sublevel has 1 orbital, and n² gives the same: 1² = 1.']
      return [
        `In shell ${check.n}, ${range('l', 0, check.n - 1)}: ${check.n} sublevels.`,
        `They have ${listed(perSublevel(check.n))} orbitals, and ${perSublevel(check.n).join(' + ')} = ${count}.`,
        `The short way is n²: ${check.n}² = ${count} orbitals.`,
      ]
    }
    case 'shell-electrons': {
      const count = orbitalsInShell(check.n)
      return [`The ${check.n} sublevels of shell ${check.n} have ${perSublevel(check.n).join(' + ')} = ${count} orbitals. That is n², here ${check.n}².`, `Each orbital holds 2 electrons: ${count} × 2 = ${2 * count} electrons.`]
    }
    case 'ml-list':
    case 'read-ml':
      return mlList(check.l, check.n)
    case 'sublevels': {
      const names = sublevelsOf(check.n)
      if (names.length === 1) return ['In shell 1, l can only be 0, and the letter for l = 0 is s.', `The shell number goes in front: ${names[0]}.`]
      const ls = Array.from({ length: check.n }, (_, l) => l)
      return [`In shell ${check.n}, l can be ${listed(ls, 'or')}. The letters for those are ${listed(ls.map(sublevel))}.`, `The shell number goes in front: ${names.join(', ')}.`]
    }
    case 'nlm-electrons':
      return [`n = ${check.n}, l = ${check.l} and ml = ${formatInt(check.ml)} pick one orbital.`, 'Only the spin is still open, +1/2 or −1/2, so that is 2 electrons.']
    case 'name':
      return nameLines(check.n, check.l)
    case 'read-n':
      return ['The name of a sublevel is the shell number, then the letter.', `In ${check.n}${sublevel(check.l)} the shell number is ${check.n}, and that is the principal quantum number: n = ${check.n}.`]
    case 'read-l':
      return ['The letter tells l: s is 0, p is 1, d is 2, f is 3.', `In ${check.n}${sublevel(check.l)} the ${check.n} is the shell and the letter is ${sublevel(check.l)}, so l = ${check.l}.`]
    case 'shape':
      return pictureLines(check.orbital)
    case 'shape-words':
      return wordLines(check.ask)
    case 'partner': {
      const other = partnerOf(check)
      return [
        `The other electron is in the same orbital, so n = ${check.n}, l = ${check.l} and ml = ${formatInt(check.ml)} stay the same.`,
        `Two electrons in one orbital have opposite spins: this one has ${formatMs(check.ms2)}, so the other has ${formatMs(other.ms2)}.`,
        `The other electron is ${formatSet(other)}.`,
      ]
    }
    case 'pair':
      return pairLines(options)
    case 'set-count':
      return [`n = ${check.n}, l = ${check.l}, ml = ${formatInt(check.ml)} and ms = ${formatMs(check.ms2)} are all four quantum numbers.`, 'No two electrons in an atom have the same four, so only 1 electron can have this set.']
    default: {
      const unexpected: never = check
      throw new Error(`unknown quantum check ${String(unexpected)}`)
    }
  }
}

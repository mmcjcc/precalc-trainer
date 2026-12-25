/**
 * Is a typed word answer the right one with a letter slipped, or another answer? One changed letter is a slip in
 * "heisenburg", but not in "nitrite" for nitrate or "exterior" for interior: what tells two terms apart is never a slip.
 */

/** Beginnings that make another word of a word. '' is the word without one: congruent and incongruent, sine and cosine. */
const BEGINNINGS: readonly (readonly string[])[] = [
  ['in', 'ex', 'de'],
  ['inter', 'intra'],
  ['endo', 'exo'],
  ['endo', 'ecto'],
  ['hyper', 'hypo'],
  ['macro', 'micro'],
  ['com', 'sup'],
  ['as', 'des'],
  ['mono', 'di', 'tri', 'tetra', 'penta', 'hexa', 'hepta', 'octa', 'nona', 'deca'],
  ['', 'co', 'un', 'in', 'im', 'ir', 'dis', 'non', 'a', 'anti', 'sub', 'super', 'semi', 'bi', 're', 'per', 'hypo'],
]

/** Endings that make another word of a word, most of them chemistry's: nitrate, nitrite, nitride, nitric, nitrous. */
const ENDINGS: readonly (readonly string[])[] = [
  ['ate', 'ite', 'ide', 'ine', 'ic', 'ous'],
  ['ium', 'ia'],
  ['ane', 'ene', 'yne', 'anol'],
  ['ose', 'ase'],
]

/** Whole words that look alike and are different things. */
const LOOKALIKES: readonly (readonly string[])[] = [
  ['cation', 'anion'],
  ['proton', 'photon'],
  ['neutron', 'neuron'],
  ['mitosis', 'meiosis'],
  ['converse', 'inverse', 'reverse', 'obverse'],
  ['maximum', 'minimum'],
  ['maxima', 'minima'],
  ['major', 'minor'],
  ['median', 'mean', 'medial'],
  ['concave', 'convex'],
  ['hexagon', 'heptagon', 'pentagon', 'octagon', 'nonagon', 'decagon'],
  ['adsorption', 'absorption'],
  ['adhesion', 'cohesion'],
  ['reflection', 'refraction'],
  ['isotope', 'isotone', 'isomer'],
  ['magnesium', 'manganese'],
  ['silicon', 'silicone'],
  ['ionic', 'iconic'],
  ['meters', 'liters'],
  ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'],
]

/** Little words that carry nothing: a slip in one of these is a slip, in any other word of three letters it is not. */
const LITTLE = new Set(['the', 'all', 'and', 'for', 'are', 'its', 'that', 'with', 'from', 'than', 'only', 'them'])

function editDistance(a: string, b: string, limit: number): number {
  if (Math.abs(a.length - b.length) > limit) return limit + 1
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j)
  for (let i = 1; i <= a.length; i++) {
    const row = [i]
    for (let j = 1; j <= b.length; j++) {
      row[j] = Math.min(prev[j]! + 1, row[j - 1]! + 1, prev[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1))
    }
    prev = row
  }
  return prev[b.length]!
}

/** The words a word turns into when what tells it from its look-alikes is changed: at its end, or at its beginning. */
function lookalikes(word: string): { ends: string[]; begins: string[] } {
  const out = { ends: [] as string[], begins: [] as string[] }
  // "interiors" and "cations" are their singulars here.
  const ends = word.endsWith('s') && !word.endsWith('ss') ? ['', 's'] : ['']
  for (const end of ends) {
    const w = end ? word.slice(0, -1) : word
    const add = (list: string[]) => (other: string) => other !== w && other.length > 2 && list.push(other + end)
    for (const group of LOOKALIKES) if (group.includes(w)) group.forEach(add(out.ends))
    // "definate" and "infinate" are slips.
    for (const group of /(?:fin|pos)ite$/.test(w) ? [] : ENDINGS) {
      for (const from of group) if (w.endsWith(from) && w.length > from.length + 1) for (const to of group) add(out.ends)(w.slice(0, -from.length) + to)
    }
    for (const group of BEGINNINGS) {
      for (const from of group) if (w.startsWith(from) && w.length > from.length + 2) for (const to of group) add(out.begins)(to + w.slice(from.length))
    }
  }
  return out
}

/**
 * One word for another: a slip unless it is nearer to a look-alike. As near is too near for an ending ("nitrete" does not
 * say which), but not for a beginning ("nterior" is interior).
 */
function wordSlipped(mine: string, target: string): boolean {
  if (mine === target) return true
  if (target.length <= 3 && !LITTLE.has(target)) return false
  const far = editDistance(mine, target, 3)
  const like = lookalikes(target)
  return !like.ends.some((other) => editDistance(mine, other, 3) <= far) && !like.begins.some((other) => editDistance(mine, other, 3) < far)
}

/**
 * Both are plain words (key.ts wordKey). `rivals` are the other answers of the set: as near to one of them as to the
 * right one is not an answer to this card.
 */
export function isSpellingSlip(mine: string, target: string, rivals: readonly string[] = []): boolean {
  if (target.length < 6) return false
  const allowed = target.length >= 12 ? 2 : 1
  const far = editDistance(mine, target, allowed)
  if (far > allowed || rivals.some((r) => editDistance(mine, r, far) <= far)) return false
  const a = mine.split(' ')
  const b = target.split(' ')
  // A space too many or too few ("power house"): the letters have to be nearly the same.
  if (a.length !== b.length) return editDistance(mine.replace(/ /g, ''), target.replace(/ /g, ''), 1) <= 1
  return a.every((word, i) => wordSlipped(word, b[i]!))
}

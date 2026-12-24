/**
 * The sentences behind the Boundaries questions, for the SAT items and the class lesson (language.ts says how they work).
 *
 * Each frame gives the word before the border, the word after it, the mark that is right and the three that are wrong; the
 * program puts them together and explains each wrong mark. The same four marks stand in frames with different right
 * answers wherever the language allows it, so the choices alone do not settle a question. Never offered (sat-rw.md 3.1):
 * a period beside a semicolon when one of them is right, a colon beside either between two sentences, "so" without its
 * comma, a comma or a dash where a colon is right, a comma before a "because" that needs none.
 */
import { capital, type FrameMiss, type LanguageFrame } from './language'
import type { SatLevel, SatPool } from '../../types'

/** What stands between the two words. '' is no mark at all. */
type Mark =
  | '' | '.' | '?' | ';' | ':' | ',' | '—' | ')'
  | ' and' | ' but' | ', so' | ', but' | ', and' | ', therefore,'
  | '; however,' | ', however;' | ', however,' | ' however'
type Three = readonly [Mark, Mark, Mark]

function glue(a: string, mark: Mark, b: string): string {
  if (mark === '—') return `${a}—${b}`
  if (mark === '.' || mark === '?') return `${a}${mark} ${capital(b)}`
  return `${a}${mark} ${b}`
}

type Reason = { slip: string; why: string }

function marked(
  tag: { key: string; pool: SatPool; level: SatLevel; kind: string; v?: number },
  text: string,
  [a, b]: readonly [string, string],
  right: Mark,
  wrong: Three,
  reason: (mark: Mark) => Reason,
  solution: readonly string[],
): LanguageFrame {
  const miss = (mark: Mark): FrameMiss => ({ text: glue(a, mark, b), ...reason(mark) })
  return {
    key: tag.key,
    v: tag.v ?? 1,
    pool: tag.pool,
    kind: tag.kind,
    level: tag.level,
    text,
    right: glue(a, right, b),
    wrong: [miss(wrong[0]), miss(wrong[1]), miss(wrong[2])],
    solution,
    shape: { right: right || 'none', all: [right, ...wrong].map((m) => m || 'none') },
  }
}

const NAMES: Partial<Record<Mark, string>> = { '.': 'period', ';': 'semicolon', ':': 'colon', ',': 'comma', '—': 'dash', ')': 'closing parenthesis', '?': 'question mark' }
/** A frame whose visible words have changed since the version before it: the review has to be done again. */
const version = (v: number, f: LanguageFrame): LanguageFrame => ({ ...f, v })
const joiner = (mark: Mark) => capital(mark.replace(/^,/, '').replace(/,$/, '').trim())
const impossible = (kind: string, mark: Mark): never => {
  throw new Error(`${kind}: no reason is written for the mark "${mark}"`)
}

// ---------------------------------------------------------------------------------------------------------------
// Between two clauses
// ---------------------------------------------------------------------------------------------------------------

/** Two complete sentences. */
function join(key: string, pool: SatPool, level: SatLevel, text: string, words: readonly [string, string], right: '.' | ';' | ', so' | ', but' | ', and', wrong: Three): LanguageFrame {
  const [a, b] = words
  const how =
    right === '.' ? `A period after "${a}" and a capital letter keep them apart.`
    : right === ';' ? `A semicolon after "${a}" is strong enough to stand between them.`
    : `A comma with "${joiner(right).toLowerCase()}" after it joins them.`
  return marked({ key, pool, level, kind: 'join' }, text, words, right, wrong, (mark) => {
    if (mark === ',') return { slip: 'rw_comma_splice', why: `"${capital(b)}" begins a new complete sentence, and a comma alone cannot join it to the one that ends with "${a}".` }
    if (mark === '') return { slip: 'rw_run_on', why: `One complete sentence ends with "${a}" and another begins with "${b}", and nothing marks the border.` }
    if (mark === ' and' || mark === ' but') return { slip: 'rw_run_on', why: `"${joiner(mark)}" joins two complete sentences here, so it needs a comma in front of it.` }
    if (mark === ', therefore,') return { slip: 'rw_comma_splice', why: '"Therefore" cannot join sentences the way "and" or "so" can, so only a comma is left to hold these two together.' }
    return impossible(key, mark)
  }, [`Test each side of the border: the words up to "${a}" can stand alone, and so can the words from "${b}" on.`, how])
}

/** An opening part that cannot stand alone, then the main sentence. */
function opener(kind: 'join' | 'depend', key: string, pool: SatPool, level: SatLevel, first: string, text: string, words: readonly [string, string], wrong: Three): LanguageFrame {
  const [a, b] = words
  return marked({ key, pool, level, kind }, text, words, ',', wrong, (mark) => {
    if (mark === '.') return { slip: 'rw_fragment', why: `The part that opens with "${first}" and ends with "${a}" cannot stand alone as a sentence.` }
    if (mark === ';') return { slip: 'rw_fragment', why: `A semicolon needs a complete sentence on each side, and the part that opens with "${first}" is not one.` }
    if (mark === ':') return { slip: 'rw_extra_mark', why: `A colon needs a complete sentence before it, and the part that opens with "${first}" is not one.` }
    if (mark === '') return { slip: 'rw_missing_mark', why: `The opening part ends with "${a}", and without a comma it runs straight into the main sentence.` }
    if (mark === ' and' || mark === ' but' || mark === ', so' || mark === ', but') {
      return { slip: 'rw_fragment', why: `With "${first}" at the start and "${joiner(mark).toLowerCase()}" in the middle, no main sentence is left.` }
    }
    return impossible(key, mark)
  }, [`The part that opens with "${first}" cannot stand alone, so nothing as strong as a period can follow it.`, `The main sentence begins with "${b}", and a comma after "${a}" shows where.`])
}

/** The main sentence first, then its reason: no mark. A comma is not offered, because some editors allow one. */
function reasonAfter(key: string, pool: SatPool, level: SatLevel, text: string, words: readonly [string, string]): LanguageFrame {
  return marked({ key, pool, level, kind: 'depend' }, text, words, '', ['.', ';', ':'], (mark) => {
    if (mark === '.') return { slip: 'rw_fragment', why: 'A sentence that opened with "Because" here would give a reason and never say for what.' }
    if (mark === ';') return { slip: 'rw_fragment', why: 'A semicolon needs a complete sentence on each side, and the part that opens with "because" is not one.' }
    if (mark === ':') return { slip: 'rw_extra_mark', why: '"Because" already ties the reason to the sentence, so a colon only cuts the two apart.' }
    return impossible(key, mark)
  }, [`The words from "because" on cannot stand alone, so no strong mark can come before them.`, `The reason belongs to "${words[0]}" and what comes before it, and "because" is the only link it needs.`])
}

const JOIN: readonly LanguageFrame[] = [
  join('bnd-hall-echo', 'practice', 1,
    'Notes used to blur together in the town\'s old recital hall, where the walls were bare stone. Last spring volunteers hung heavy curtains along the back ______ echo that had bothered players for years was gone by the first concert. Now even the fastest runs come through clearly.',
    ['wall', 'the'], ', so', [',', '', ' and']),
  opener('join', 'bnd-telescope-mirror', 'test', 2, 'Because',
    'A telescope gives a sharp picture only when its mirror is about as cool as the air around it. Because the crew on the ridge had opened the dome early in the ______ mirror had lost the heat of the day by the time the first stars came out. The pictures were the sharpest of the year.',
    ['evening', 'the'], [', so', '', ' and']),
  join('bnd-sea-vents', 'practice', 2,
    'In 1977 scientists in a small submarine went looking for hot springs on the floor of the Pacific, near the Galápagos Islands. What they found around the springs changed their ______ clusters of clams and tube worms were living there in complete darkness.',
    ['view', 'large'], ';', [',', '', ' and']),
  opener('join', 'bnd-faded-ink', 'practice', 1, 'Although',
    'The harbor office once kept a list of every ship that came in, and damp has nearly ruined the oldest pages. Although the ink has faded to a pale ______ taken under special light bring back every line. Even the names of the smallest fishing boats can be read again.',
    ['brown', 'photographs'], ['.', '', ' and']),
  opener('join', 'bnd-library-walk', 'test', 1, 'After',
    'For years people had to squeeze past one another on the narrow path to the library. After the city had widened the walk on both sides of the ______ to the reading rooms rose by a fifth within a year. The librarians had to order forty more chairs before the end of the winter.',
    ['plaza', 'visits'], ['.', '', ' and']),
  join('bnd-jack-pine', 'practice', 2,
    'Jack pines keep many of their cones closed for years, sealed with a sticky resin. When fire swept the sandy hills that June, its heat melted the ______ fell by the thousand onto ground that the flames had cleared. By the next spring the hills were green with seedlings.',
    ['resin', 'seeds'], ';', [',', '', ', therefore,']),
  join('bnd-bronze-tin', 'test', 2,
    'Bronze is made by melting copper together with a much smaller amount of tin. The hills around the ancient harbor were rich in copper ______ tin had to come by sea from places hundreds of miles away. Whoever controlled the harbor therefore controlled the making of bronze.',
    ['ore', 'the'], ', but', [',', '', ' but']),
  opener('join', 'bnd-turning-stage', 'practice', 1, 'Because',
    'The play jumps back and forth between a harbor tavern and the deck of a ship. Because the whole stage now turns on a hidden ______ changes that once took three minutes take fifteen seconds. The audience hardly has time to whisper before the lights come up again.',
    ['wheel', 'scene'], [', so', '', ' and']),
  opener('join', 'bnd-winter-rye', 'test', 2, 'Because',
    'Heavy autumn rain can carry away the soil of a field left bare after the harvest. Because winter rye covers the ground with leaves and fills it with fine ______ water runs off the slope, and less soil goes with it. In spring the farmer cuts the rye and plants corn.',
    ['roots', 'less'], [', so', '', ' and']),
  join('bnd-painted-chest', 'test', 1,
    'To a visitor, the chest in the town museum looks like simple work from a country shop. Its lid is painted a plain dark ______ older picture of birds and flowers lies hidden under the top coat. The museum found it by accident, when an X-ray was made to look for loose nails.',
    ['green', 'an'], '.', [',', '', ' and']),
  join('bnd-tern-trackers', 'practice', 2,
    'To find out where Arctic terns spend the winter, scientists fitted some of the small birds with trackers that record only the light of each day. Each tracker weighed 1.4 ______ hours of light and dark were enough to map flights from Greenland to the seas around Antarctica.',
    ['grams', 'the'], ';', [',', '', ' and']),
  join('bnd-lakebed-clay', 'practice', 2,
    'Most clays slump when a kiln gets very hot, but the gray clay from this old lake bed holds its shape. It is full of fine grains of ______ grains begin to melt in the heat and bind the clay together. Potters have dug it from the same bank for three generations.',
    ['feldspar', 'the'], ', and', [',', '', ', therefore,']),
  opener('join', 'bnd-beaver-meadow', 'test', 1, 'Because',
    'A row of beaver dams slows the creek where it crosses the high meadow. Because the ponds behind them held melted snow well into ______ stream below never ran dry this year, even in the long drought. Farmers farther down the valley noticed the difference before any scientist did.',
    ['August', 'the'], [';', '', ' and']),
  version(2, join('bnd-italic-type', 'test', 2,
    'In 1501 the Venetian printer Aldus Manutius began to sell small books that a reader could carry anywhere. He printed the old poets without the long notes that other printers set around the ______ whole work could fit into a volume made for one hand. The small books soon became popular with scholars and other readers.',
    ['verses', 'a'], ', so', [',', '', ', therefore,'])),
  join('bnd-solar-film', 'practice', 1,
    'A sheet of glass throws back part of the sunlight that strikes it at a low angle. The crew covered the school\'s solar panels with a clear film that cuts the ______ from the roof rose most on winter mornings. That is the season when the sun stands lowest in the sky.',
    ['glare', 'power'], '.', [',', '', ' and']),
  opener('join', 'bnd-two-languages', 'test', 2, 'Although',
    'Visitors often take the languages of the two mountain villages for dialects of a single tongue. Although the neighbors share dozens of words for tools and ______ way each language builds a sentence is entirely different. A speaker of one cannot follow a story in the other.',
    ['crops', 'the'], [', but', '', ' but']),
  opener('join', 'bnd-orchard-clover', 'practice', 1, 'After',
    'Apple trees bloom for only about two weeks, which is a short season for a hungry hive. After the last blossoms in the orchard had ______ clover along the fence kept the bees fed until September. The beekeeper now leaves that strip of ground unmowed on purpose all summer long.',
    ['faded', 'wild'], ['.', '', ' and']),
  join('bnd-covered-bridge', 'practice', 2,
    'The covered bridge has carried carts, trucks, and school buses for a hundred and sixty years. Its roof has kept the rain off the great oak ______ inspector who came last spring found hardly any rot in them. Open bridges of the same age on this river were lost long ago.',
    ['timbers', 'the'], '.', [',', '', ' and']),
  join('bnd-leaf-edges', 'practice', 2,
    'In warm climates today, most trees have leaves with smooth edges, while many trees in cooler places have toothed ones. Nearly all the fossil leaves from the quarry have smooth ______ valley was probably warm when they fell. A few fossil palms point the same way.',
    ['edges', 'the'], ', so', [',', '', ' and']),
  join('bnd-streetcar-lines', 'test', 2,
    'Many people assume that the city\'s suburbs appeared only after the highways did. By 1912 streetcar lines already ran twelve miles from the ______ villages along them had grown into busy towns before most families owned a car. The old stops are still easy to find.',
    ['center', 'several'], ';', [',', '', ', therefore,']),
  join('bnd-glowing-protein', 'practice', 2,
    'A protein first found in a glowing jellyfish lets scientists follow the parts of a living cell. The natural form did not fold well in the warm cells of ______ changed it until it shone brightly at 37 degrees Celsius. It is now a common tool in biology.',
    ['mammals', 'researchers'], '.', [',', '', ' and']),
  opener('join', 'bnd-chapel-window', 'practice', 1, 'Once',
    'Smoke from coal fires had turned the chapel\'s round window a dull gray. Once the workers had wiped the last of the soot from the red ______ sunlight threw bright patches across the floor again. Older people in the town said that they had never seen those colors before.',
    ['glass', 'morning'], [';', '', ' and']),
  opener('join', 'bnd-volcano-cable', 'test', 1, 'Because',
    'The ground near a volcano often trembles before anything can be seen. Because an unused telephone cable already crossed the old ______ team turned it into a line of sensors instead of digging new holes. It now picks up tremors far too weak for anyone in the villages below to feel.',
    ['crater', 'the'], [', so', '', ' and']),
]

const DEPEND: readonly LanguageFrame[] = [
  opener('depend', 'bnd-choir-song', 'test', 1, 'Although',
    'The choir\'s spring concert ended with a long song in three parts. Although the singers had practiced it every day for a ______ lost their place twice on the night and had to listen for the piano. Few people in the audience noticed, and the applause went on for several minutes.',
    ['month', 'they'], [';', '', ':']),
  reasonAfter('bnd-married-name', 'test', 2,
    'For a long time, books about the poet said that none of her letters had survived. Historians overlooked them for ______ the archive had filed the whole box under her married name. A new clerk opened it last year while she was looking for something else entirely.',
    ['decades', 'because']),
  opener('depend', 'bnd-nushu', 'test', 3, 'Because',
    'In Jiangyong, a county in southern China, girls of earlier centuries were rarely taught the characters that their brothers studied. Because so few women there could read the official ______ letters and songs that they exchanged were written in a script of their own, now known as Nüshu.',
    ['writing', 'the'], [', so', '', ' and']),
  opener('depend', 'bnd-camel-hump', 'practice', 1, 'Because',
    'A camel\'s hump is a store of fat, not a tank of water. Because the animal can draw on that fat when there is nothing to ______ can cross dry country for days between one meal and the next. A camel that has gone hungry for a long time has a hump that leans to one side.',
    ['eat', 'it'], [';', '', ':']),
  reasonAfter('bnd-winter-ferry', 'practice', 2,
    'Most winters the ferry keeps running, and its crew breaks the thin ice by hand each morning. That year it stopped in ______ the river had frozen from one bank to the other. For five weeks people walked across with their groceries on sleds, and children skated to school.',
    ['January', 'because']),
  opener('depend', 'bnd-lake-pollen', 'practice', 3, 'If',
    'Mud settles on the floor of a lake year after year and keeps a record of the plants around it. If a layer that holds mostly tree pollen gives way to one full of pollen from grasses and field ______ may be looking at the years when farmers first cleared the land.',
    ['weeds', 'researchers'], [';', '', ':']),
]

// ---------------------------------------------------------------------------------------------------------------
// A main sentence and an -ing phrase
// ---------------------------------------------------------------------------------------------------------------

/** `ing` hangs on the sentence before it; `full` ("she measures") would start a new one. */
function tail(key: string, pool: SatPool, level: SatLevel, text: string, a: string, ing: string, full: string): LanguageFrame {
  return {
    key, v: 1, pool, kind: 'tail', level, text,
    right: `${a}, ${ing}`,
    wrong: [
      { text: `${a}. ${capital(ing)}`, slip: 'rw_fragment', why: `The words from "${capital(ing)}" on have no subject and no main verb, so they cannot stand as a sentence.` },
      { text: `${a}; ${ing}`, slip: 'rw_fragment', why: `A semicolon needs a complete sentence on each side, and the part that opens with "${ing}" is not one.` },
      { text: `${a}, ${full}`, slip: 'rw_comma_splice', why: `"${capital(full)}" starts a new complete sentence, and a comma alone cannot join it to the one before.` },
    ],
    solution: [`The words up to "${a}" are a complete sentence, and "${ing}" only adds to it.`, `An added -ing part cannot stand alone, so a comma ties it to the sentence.`],
    shape: { right: ', -ing', all: [', -ing', '. -ing', '; -ing', ', full'] },
  }
}

/** The same four choices, with an opening that still waits for its main sentence. */
function tailTurned(key: string, pool: SatPool, level: SatLevel, first: string, text: string, a: string, ing: string, full: string): LanguageFrame {
  return {
    key, v: 1, pool, kind: 'tail', level, text,
    right: `${a}, ${full}`,
    wrong: [
      { text: `${a}, ${ing}`, slip: 'rw_nonfinite', why: `The part that opens with "${first}" still waits for a main sentence, and "${ing}" cannot be its verb.` },
      { text: `${a}. ${capital(ing)}`, slip: 'rw_fragment', why: `The part that opens with "${first}" cannot stand alone, and neither can the part that opens with "${capital(ing)}".` },
      { text: `${a}; ${ing}`, slip: 'rw_fragment', why: `A semicolon needs a complete sentence on each side, and here neither side is one.` },
    ],
    solution: [`The part that opens with "${first}" cannot stand alone, so a main sentence has to follow it.`, `A main sentence needs a subject and a verb, and only "${full}" brings both.`],
    shape: { right: ', full', all: [', full', ', -ing', '. -ing', '; -ing'] },
  }
}

const TAIL: readonly LanguageFrame[] = [
  tail('bnd-corner-baker', 'test', 1,
    'The baker on the corner still makes every loaf the way her grandmother did. She shapes the dough by ______ each piece by eye and setting it on a floured board to rise. She owns an electric scale, but she keeps it on a shelf and uses it only for salt and yeast.',
    'hand', 'measuring', 'she measures'),
  tail('bnd-sahara-dust', 'test', 2,
    'Every year winds lift fine dust from the Sahara and carry it across the Atlantic. Some of it falls on the Amazon rain ______ phosphorus to the soil and making up for much of what the rain washes away. In this way a desert helps to feed a forest on the other side of an ocean.',
    'forest', 'adding', 'it adds'),
  tailTurned('bnd-al-idrisi', 'test', 3, 'Whenever',
    'The mapmaker al-Idrisi worked for some fifteen years at the court of King Roger II in Palermo, asking travelers about the lands they had seen. Whenever their accounts of a place did not ______ only the points on which they agreed, setting aside the rest.',
    'match', 'keeping', 'he kept'),
  tail('bnd-market-wind', 'practice', 1,
    'The storm arrived just as the stalls were opening for the day. It tore through the market ______ hats into the canal and sending the pigeons up in a cloud. Ten minutes later the sky was clear again, and the sellers were out with brooms, laughing about it and counting their oranges.',
    'square', 'blowing', 'it blew'),
  tail('bnd-green-belt', 'practice', 2,
    'In 1977 Wangari Maathai founded the Green Belt Movement. The group paid rural women in Kenya a small sum to plant tree ______ forests and slowing the loss of soil. Since then its members have planted tens of millions of trees and have trained thousands of women.',
    'seedlings', 'restoring', 'it restored'),
  tailTurned('bnd-octopus-arms', 'practice', 3, 'Because',
    'An octopus has more nerve cells in its arms than in its brain, and it tastes whatever its suckers touch. Because so much of the sensing and steering is done in the ______ each arm free to search a crack in the rock without step-by-step orders.',
    'limbs', 'leaving', 'the brain leaves'),
]

// ---------------------------------------------------------------------------------------------------------------
// Colon, and no mark at all
// ---------------------------------------------------------------------------------------------------------------

/** `what`: what comes after the colon, with its article. */
function colon(key: string, pool: SatPool, level: SatLevel, what: string, text: string, words: readonly [string, string]): LanguageFrame {
  const [a] = words
  return marked({ key, pool, level, kind: 'colon' }, text, words, ':', ['.', ';', ''], (mark) => {
    if (mark === '.') return { slip: 'rw_fragment', why: `What follows is ${what} without a main verb, so it cannot stand as a sentence of its own.` }
    if (mark === ';') return { slip: 'rw_fragment', why: `A semicolon needs a complete sentence on each side, and what follows this one is only ${what}.` }
    if (mark === '') return { slip: 'rw_missing_mark', why: `The sentence is complete at "${a}", so a mark has to show that ${what} comes next.` }
    return impossible(key, mark)
  }, [`The words up to "${a}" are a complete sentence, and they promise something.`, `What follows is ${what} that keeps the promise, and a colon announces it.`])
}

/** The words before the border are not complete, so the colon is wrong. `lead` quotes their end. */
function colonTurned(key: string, pool: SatPool, level: SatLevel, lead: string, text: string, words: readonly [string, string]): LanguageFrame {
  return marked({ key, pool, level, kind: 'colon' }, text, words, '', [':', '.', ';'], (mark) => {
    if (mark === ':') return { slip: 'rw_extra_mark', why: `A colon needs a complete sentence before it, and the words up to "${lead}" are still waiting for their end.` }
    if (mark === '.') return { slip: 'rw_fragment', why: `A period after "${lead}" leaves two pieces, and neither of them is a complete sentence.` }
    if (mark === ';') return { slip: 'rw_fragment', why: `A semicolon needs a complete sentence on each side, and the words up to "${lead}" are not one.` }
    return impossible(key, mark)
  }, [`Stop at "${lead}": the sentence is not finished there.`, 'A list can follow a verb directly, and then no mark comes between them.'])
}

/** `where`: "between the ... and the ...". `split`: what the comma does wrong. */
function none(key: string, pool: SatPool, level: SatLevel, slip: 'rw_subject_verb_comma' | 'rw_extra_mark', where: string, text: string, words: readonly [string, string]): LanguageFrame {
  return marked({ key, pool, level, kind: 'none' }, text, words, '', [',', ';', ':'], (mark) => {
    if (mark === ',') return { slip, why: `This comma stands ${where}, and those two belong together.` }
    if (mark === ';') return { slip: 'rw_extra_mark', why: `A semicolon needs a complete sentence on each side, and this one stands ${where}.` }
    if (mark === ':') return { slip: 'rw_extra_mark', why: `A colon needs a complete sentence before it, and this one stands ${where}.` }
    return impossible(key, mark)
  }, [`The border falls ${where}.`, 'Those two belong together however long the sentence is, so no mark comes between them.'])
}

const COLON: readonly LanguageFrame[] = [
  colon('bnd-star-path', 'test', 2, 'a list',
    'Sailors of the Caroline Islands crossed hundreds of miles of open ocean without instruments. They steered by three main ______ points where stars rise and set, the direction of the swells, and the habits of seabirds. A young navigator learned all of them by heart on land first.',
    ['guides', 'the']),
  colonTurned('bnd-mural-fire', 'test', 3, 'was',
    'The newspaper reported that the old mural had been lost in the fire. What the flames actually took from the wall ______ strip of sky, two faces, and part of a signature. The rest is dark with smoke but whole, and the painter\'s two daughters hope that it can be cleaned by next summer.',
    ['was', 'a']),
  colon('bnd-kaolin', 'test', 3, 'a description',
    'For centuries European potters admired the white porcelain of China and tried to copy it. They mixed ground glass with pale earths, and the results fell short largely for want of one ______ white clay, called kaolin, that can stand great heat without losing its shape.',
    ['ingredient', 'a']),
  colon('bnd-quilting-group', 'practice', 2, 'a list',
    'The quilting group meets in the library basement on the first Monday of the month. It needed only three things for its first ______ frame, a box of cotton scraps, and a table long enough for eight people. Since then two of the members have lent it their sewing machines.',
    ['meeting', 'a']),
  colonTurned('bnd-boat-kit', 'practice', 2, 'hold',
    'Every boat in the rental shed carries a small box of tools under the rear seat. By the owner\'s rule, the box must ______ hammer, a roll of waterproof tape, and a spare pin for the propeller. He checks each one himself before the boats go out on Saturday morning, the busiest day.',
    ['hold', 'a']),
  colonTurned('bnd-cherry-pit', 'practice', 3, 'was',
    'The team had dated the cellar by its walls, which looked like work of the 1700s. What changed their minds, late in the last week of the summer, ______ cherry pit no bigger than a fingernail and a coin of 1641, both of them lying under a floor that no one had lifted since it was laid.',
    ['was', 'a']),
]

const NONE: readonly LanguageFrame[] = [
  none('bnd-elephant-seeds', 'test', 2, 'rw_subject_verb_comma', 'between the long subject "the seeds that pass through an elephant\'s gut" and its verb "sprout"',
    'Some trees of the African rain forest depend on elephants to plant them. In one species, the seeds that pass through an elephant\'s ______ far more often than seeds that simply fall to the ground. Where elephants have disappeared, young trees of this kind are found only near their parents.',
    ['gut', 'sprout']),
  none('bnd-farm-words', 'test', 3, 'rw_subject_verb_comma', 'between the subject, which is everything from "That" to "tool", and its verb "came"',
    'The linguist had studied the valley for thirty years before she compared its farm words. That two villages only a mile apart had kept separate names for nearly every ______ as no surprise to her. In winter the path between them had often been closed for months by deep snow.',
    ['tool', 'came']),
  none('bnd-foundry-books', 'test', 3, 'rw_extra_mark', 'between the verb "find" and the thing that readers find, "a lively record"',
    'Readers who open the foundry\'s account books expect only dates and sums. They find between the orders for copper and the lists of ______ lively record of the owners\' quarrels. One brother complains for eleven years about the price of the other one\'s horse, and the last word on it is underlined twice.',
    ['wages', 'a']),
  none('bnd-city-owls', 'practice', 2, 'rw_subject_verb_comma', 'between the subject "what surprised the survey team most" and its verb "was"',
    'Volunteers spent a month of evenings counting the birds of the city\'s parks. What surprised the survey team ______ the number of owls nesting within sight of the busiest streets. The city now asks builders to leave old trees standing wherever they can, even beside a parking lot.',
    ['most', 'was']),
  none('bnd-beach-signs', 'practice', 2, 'rw_extra_mark', 'between the verb "leave" and the things to be left',
    'The bay\'s beaches draw thousands of visitors every summer, and many of them go home with a full pocket. New signs along the path ask people to ______ and stones where they find them. Empty shells are homes for small crabs, and the stones help to hold the sand in place.',
    ['leave', 'shells']),
  none('bnd-later-stories', 'practice', 3, 'rw_subject_verb_comma', 'between the subject "the stories" and its verb "turn"',
    'The writer\'s early books are crowded with kings and generals. The stories that she wrote after moving back to the village where she was ______ toward people whom no chronicle would name. A baker, a ferry pilot, and a girl who repairs clocks are the heroes of the best ones.',
    ['born', 'turn']),
]

// ---------------------------------------------------------------------------------------------------------------
// Closing an interruption, and "however"
// ---------------------------------------------------------------------------------------------------------------

/** `subject` and `verb` are what the description cuts apart; `open` is the word before the opening mark. */
function pair(key: string, pool: SatPool, level: SatLevel, right: '—' | ',' | ')', wrong: Three, subject: string, open: string, text: string, words: readonly [string, string], solution?: readonly string[]): LanguageFrame {
  const opening = right === ')' ? 'an opening parenthesis' : right === '—' ? 'a dash' : 'a comma'
  const closing = right === ')' ? 'a closing parenthesis' : opening
  return marked({ key, pool, level, kind: 'pair' }, text, words, right, wrong, (mark) => {
    if (mark === '') return { slip: 'rw_half_pair', why: `The description opens with ${opening} and never closes, so the subject "${subject}" is cut off from its verb.` }
    if (mark === ';') return { slip: 'rw_fragment', why: 'A semicolon needs a complete sentence on each side, and the words after this one have no subject.' }
    return { slip: 'rw_mixed_pair', why: `The description opens with ${opening}, so it has to close with ${closing} and not a ${NAMES[mark] ?? impossible(key, mark)}.` }
  }, solution ?? [
    `Take the description after "${open}" out. The sentence itself is left, and it opens with "${subject} ${words[1]}".`,
    `The description opens with ${opening}, and what opens a description also closes it, so ${closing} goes after "${words[0]}".`,
  ])
}

/** `right` says which sentence owns "however"; `agree`: why the wrong side cannot own it. */
function link(key: string, pool: SatPool, level: SatLevel, right: '; however,' | ', however;', agree: string, turn: string, text: string, words: readonly [string, string]): LanguageFrame {
  const other = right === '; however,' ? ', however;' : '; however,'
  return marked({ key, pool, level, kind: 'link' }, text, words, right, [other, ', however,', ' however'], (mark) => {
    if (mark === other) return { slip: 'rw_link_word_side', why: `This ties "however" to the wrong sentence: ${agree}.` }
    if (mark === ', however,') return { slip: 'rw_comma_splice', why: '"However" cannot join two complete sentences, and commas on both sides of it leave them spliced.' }
    return { slip: 'rw_run_on', why: `Two complete sentences meet at "however" with no mark at all between them.` }
  }, ['Two complete sentences meet here, so one side of "however" needs a semicolon.', `The turn is that ${turn}, so "however" belongs to that sentence and the semicolon goes on its other side.`])
}

const PAIR: readonly LanguageFrame[] = [
  pair('bnd-okapi', 'test', 2, '—', [')', ',', ''], 'The animal', 'animal',
    'The people of the Ituri forest in central Africa had long known the okapi. For the rest of the world, the animal—a shy relative of the giraffe with stripes on its ______ no scientific name until 1901. Scientists elsewhere had only heard stories of it, and some of them took it for a kind of zebra.',
    ['legs', 'had']),
  pair('bnd-cairn', 'test', 3, ',', [':', ';', ''], 'The pile of stones there', 'there',
    'Every old chart of the strait shows the same small mark on the northern shore. The pile of stones there, which sailors from three ports had added to for so long that nobody could say who laid the ______ as a landmark until the lighthouse was built.',
    ['first', 'served']),
  pair('bnd-tired-scribe', 'test', 3, ')', [',', '—', ''], 'The slips of a tired scribe', 'scribe',
    'No two handmade copies of a book are quite alike. The slips of a tired scribe (he skips a line here and repeats a phrase ______ tell historians which older copy he had on his desk. Two books that share the same skipped line were probably made from one and the same parent.',
    ['there', 'can']),
  // The sample item of sat-rw.md, section 8 (rw-bnd-0001).
  pair('bnd-kora', 'practice', 2, '—', [',', '', ';'], 'The kora', 'kora',
    'Musicians in several West African countries play the kora at weddings, naming ceremonies, and concerts. The kora—an instrument with twenty-one strings and a body made from half of a large ______ plucked with the thumbs and forefingers of both hands.',
    ['gourd', 'is'], [
      'Take the description out: "The kora is plucked with the thumbs and forefingers of both hands." That is the sentence itself.',
      'The description is extra, and it opens with a dash after "kora".',
      'Extra information in the middle of a sentence closes with the mark that opened it, so a dash goes after "gourd".',
    ]),
  pair('bnd-heddle', 'practice', 2, ',', [':', ';', ''], 'The heddle', 'heddle',
    'A weaver needs a way to lift some of the threads on a loom while the others stay down. The heddle, the part that holds each of the lifted ______ often made from a simple loop of string before wire took its place. String heddles are still in use on many tapestry looms today.',
    ['threads', 'was']),
  version(2, pair('bnd-planting-rule', 'practice', 3, ')', [',', '—', ''], 'Their oldest rule', 'rule',
    'Gardeners in the valley go by the trees and not by the calendar. Their oldest rule (set out tomatoes when the dogwood is in full bloom, and sow corn when the oak leaves are as big as a squirrel\'s ______ out to follow the warmth of the soil rather well. Few of them own a thermometer.',
    ['ear', 'turns'])),
]

const LINK: readonly LanguageFrame[] = [
  link('bnd-murano', 'test', 2, '; however,', 'being forbidden to leave does not turn against the guarding of secrets but is part of it', 'some of them left all the same',
    'The Republic of Venice guarded the secrets of its glassmakers on the island of Murano. They were forbidden to take their craft ______ slipped away and set up furnaces in other cities. The republic threatened them with fines and worse, but good offers from abroad were hard to resist.',
    ['abroad', 'some']),
  link('bnd-jar-letters', 'test', 3, ', however;', 'the sealed jar explains the fine condition and does not turn against it', 'these letters survived where paper rarely does',
    'Paper rarely lasts four centuries in a damp climate. The letters found under the chapel floor were in fine ______ had been sealed in a jar with a plug of wax. Even the red ribbon that held them together had kept its color. Nobody knows who hid them, or from whom.',
    ['condition', 'they']),
  link('bnd-word-order', 'test', 3, '; however,', 'being slow and tiring agrees with the fact that few readers finish it', 'the translation has something to offer after all',
    'Few readers finish the first translation of the epic, which keeps the word order of the original. It is slow and tiring to ______ shows how its author built a thought, one piece at a time. A second translation, made for the stage, reads far more easily.',
    ['read', 'it']),
  link('bnd-valley-maps', 'practice', 2, '; however,', '"badly wrong" agrees with "unreliable", so nothing turns there', 'people bought a map that was wrong',
    'Early maps of the valley were unreliable. The first printed one was badly ______ went on buying it because it was cheap and easy to fold. In places it puts a river on the wrong side of a mountain, and it leaves out the only bridge for thirty miles.',
    ['wrong', 'travelers']),
  link('bnd-quiet-play', 'practice', 2, ', however;', 'ten more performances follow from the love of the audiences and do not turn against it', 'audiences did not share the view of the newspapers',
    'The newspapers called the new play too long and too quiet. Audiences loved ______ theater added ten more performances before the end of the month. By the last night people were standing along the walls, and the writer had begun to work on another one.',
    ['it', 'the']),
  link('bnd-frost-crops', 'practice', 3, ', however;', 'parsnips are a case of a crop that gains, so nothing turns there', 'some crops gain where many are ruined',
    'A hard frost ruins many garden crops overnight. Others gain from ______ for one, turn sweeter after a freeze, because the cold makes them change some of their starch into sugar. Many gardeners leave them in the ground until the first hard frost has passed.',
    ['it', 'parsnips,']),
]

// ---------------------------------------------------------------------------------------------------------------
// End marks and lists
// ---------------------------------------------------------------------------------------------------------------

/** `told`: the verb that reports the question; null when it is asked directly. */
function end(key: string, pool: SatPool, level: SatLevel, told: string | null, text: string, words: readonly [string, string]): LanguageFrame {
  const [a, b] = words
  const [right, other]: [Mark, Mark] = told ? ['.', '?'] : ['?', '.']
  return marked({ key, pool, level, kind: 'end' }, text, words, right, [other, ',', ''], (mark) => {
    if (mark === other) {
      return { slip: 'rw_end_mark', why: told ? `The sentence tells us about a question ("${told}") and does not ask it, so a question mark is wrong.` : 'This sentence asks its question directly, so it cannot end with a period.' }
    }
    if (mark === ',') return { slip: 'rw_comma_splice', why: `"${capital(b)}" begins a new complete sentence, and a comma cannot join it to the one that ends with "${a}".` }
    return { slip: 'rw_run_on', why: `One sentence ends with "${a}" and another begins with "${b}", and nothing marks the border.` }
  }, [
    `A complete sentence ends with "${a}", so an end mark belongs there.`,
    told ? `The words "${told}" report a question, which makes the whole sentence a statement, and a statement ends with a period.` : 'The verb comes before its subject, as it does when a question is really asked, so the mark is a question mark.',
  ])
}

const END: readonly LanguageFrame[] = [
  version(2, end('bnd-new-trams', 'test', 2, 'asked whether',
    'The city engineer found a short letter from the mayor on her desk. It asked whether the old bridge could carry the new ______ answer went back the same afternoon, with four pages of sums. The trams have been running over it ever since, and nobody has had to repair it yet.',
    ['trams', 'her'])),
  end('bnd-guest-or-ghost', 'test', 3, null,
    'The poem opens with someone standing in the doorway of a house where a party is going on. Is this visitor a guest or a ______ poem never says, and its last line makes the question harder. Readers have argued about it for a century, and each side can point to a line or two.',
    ['ghost', 'the']),
  version(2, end('bnd-hidden-letter', 'practice', 2, 'wondered how long',
    'A letter turned up last week when a painted cabinet was taken apart for repair. The curator wondered how long it had been hidden behind the ______ ink had barely faded. The words on the first page looked as if they had been written that morning, although the paper was as thin as a leaf.',
    ['panel', 'its'])),
  end('bnd-full-wells', 'practice', 3, null,
    'The town clerk\'s notebook raises a puzzle on its first page. If the wells were full all summer, why did the town buy ______ rest of the notebook tries to find an answer. It is a story of a broken pump, a stubborn mayor, and a long summer in which nobody wanted to admit a mistake.',
    ['water', 'the']),
]

/** The gap ends one item and holds the whole of the next, `x`, `y`; the third item follows it. */
function list(key: string, pool: SatPool, level: SatLevel, text: string, a: string, x: string, y: string): LanguageFrame {
  return {
    key, v: 1, pool, kind: 'list', level, text,
    right: `${a}; ${x}, ${y};`,
    wrong: [
      { text: `${a}, ${x}, ${y},`, slip: 'rw_semicolon_list', why: 'With commas everywhere, a reader cannot tell where one item of the list ends and the next begins.' },
      { text: `${a}; ${x}, ${y},`, slip: 'rw_semicolon_list', why: `There is a semicolon after "${a}" but only a comma after "${y}", and the same mark has to stand between all the items.` },
      { text: `${a}, ${x}; ${y};`, slip: 'rw_semicolon_list', why: `This semicolon cuts "${x}" off from "${y}", which belongs to the same item.` },
    ],
    solution: ['The items of this list have commas inside them, so commas cannot also stand between the items.', `One semicolon goes after "${a}" and one after "${y}", where an item ends.`],
    shape: { right: ';,;', all: [';,;', ',,,', ';,,', ',;;'] },
  }
}

/** The same four choices, with items that hold no commas: here plain commas are right. */
function plainList(key: string, pool: SatPool, level: SatLevel, text: string, a: string, x: string, y: string): LanguageFrame {
  const extra = (text: string, why: string): FrameMiss => ({ text, slip: 'rw_extra_mark', why })
  return {
    key, v: 1, pool, kind: 'list', level, text,
    right: `${a}, ${x}, ${y},`,
    wrong: [
      extra(`${a}; ${x}, ${y};`, 'No item of this list has a comma inside it, so there is nothing for semicolons to keep apart.'),
      extra(`${a}; ${x}, ${y},`, `The semicolon after "${a}" breaks up a list whose other items stand between commas.`),
      extra(`${a}, ${x}; ${y};`, `The semicolon after "${x}" breaks up a list whose items hold no commas.`),
    ],
    solution: ['Look inside the items of the list: none of them has a comma of its own.', 'Semicolons are for lists whose items hold commas, and in a plain list a comma after each item is enough.'],
    shape: { right: ',,,', all: [',,,', ';,;', ';,,', ',;;'] },
  }
}

const LIST: readonly LanguageFrame[] = [
  plainList('bnd-career-day', 'test', 1,
    'The school invited four people from the neighborhood to talk about their work on career day. The speakers were a ______ and a welder, and each of them brought a favorite tool to pass around the room. The welder\'s mask was the favorite of the day.',
    'nurse', 'a pilot', 'a baker'),
  version(2, list('bnd-flood-plate', 'test', 2,
    'A brass plate beside the mill door honors three people who kept the town safe in the great flood. It names Ada Frost, the ______ and Owen Reed, a ferryman. A line cut into the wall above the plate shows how high the water came, and it is well over the head of a grown man.',
    'schoolteacher', 'Ruth Bell', 'the town doctor')),
  list('bnd-three-crops', 'test', 3,
    'The historian\'s new book follows three crops that crossed the oceans with travelers, traders, and settlers. It traces the potato, from the Andes to ______ and maize, from Mexico to the coasts of Africa. Each of them changed what people ate.',
    'Ireland', 'sugarcane', 'from New Guinea to Brazil'),
  list('bnd-map-club', 'practice', 1,
    'Each member of the map club had to draw the streets of one capital city from memory. The three drawings that came out best showed Lima, ______ and Rabat, Morocco. The winner had never been to the city that she drew, but she had studied its bus routes for a month.',
    'Peru', 'Hanoi', 'Vietnam'),
  plainList('bnd-canoe-trip', 'practice', 2,
    'The guide has led canoe trips on the river for twenty years, and she still packs from a written list. For three days in spring she takes a ______ and a dry change of clothes sealed in a bag that floats. Nothing else goes in the boat.',
    'tent', 'two spare paddles', 'a small stove'),
  list('bnd-dam-credits', 'practice', 3,
    'The report on the new dam names everyone who had a hand in the work. It thanks the engineer, who drew the ______ and the crew, whose names fill the last two pages. No earlier report from that office had named the workers at all.',
    'plans', 'the foreman', 'who kept a daily log'),
]

// ---------------------------------------------------------------------------------------------------------------
// Commas inside a sentence
// ---------------------------------------------------------------------------------------------------------------

/**
 * Two questions in one sentence: does the name need commas, and does the description close where it opened? The name needs
 * them only when the words before it already fit one person ("the first woman to ..."). The words after the gap can only
 * follow the main verb, so a missing comma is always wrong.
 */
function inside(key: string, pool: SatPool, level: SatLevel, only: boolean, text: string, w: { role: string; name: string; act: string; extra: string }): LanguageFrame {
  const bare = `${w.role} ${w.name} ${w.act}, ${w.extra},`
  const set = `${w.role}, ${w.name}, ${w.act}, ${w.extra},`
  const last = w.act.split(' ').slice(-1)[0]!.replace(/\*/g, '')
  const surname = w.name.split(' ').slice(-1)[0]!
  const verb = w.act.split(' ')[0]!
  return {
    key, v: 1, pool, kind: 'inside', level, text,
    right: only ? set : bare,
    wrong: [
      only
        ? { text: bare, slip: 'rw_half_pair', why: `The words before "${w.name}" already fit one person only, so the name is extra and needs a comma on each side.` }
        : { text: set, slip: 'rw_restrictive_commas', why: `Many people share the word "${w.role}", so the name says which one is meant and takes no commas.` },
      only
        ? { text: `${w.role} ${w.name}, ${w.act}, ${w.extra},`, slip: 'rw_half_pair', why: `The name closes with a comma after "${surname}" but never opens with one after "${w.role}".` }
        : { text: `${w.role} ${w.name}, ${w.act}, ${w.extra},`, slip: 'rw_subject_verb_comma', why: `The single comma after "${surname}" cuts the subject off from its verb "${verb}".` },
      { text: only ? `${w.role}, ${w.name}, ${w.act} ${w.extra},` : `${w.role} ${w.name} ${w.act} ${w.extra},`, slip: 'rw_half_pair', why: `The description "${w.extra}" closes with a comma but has none in front of it, after "${last}".` },
    ],
    solution: [
      `"${capital(w.extra)}" only describes what comes before it, so it needs a comma on each side.`,
      only
        ? `The words before "${w.name}" already fit one person only, so the name is extra as well and stands between commas.`
        : `"${capital(w.role)}" could be many people, so the name is needed to say which one, and no commas go around it.`,
    ],
    shape: { right: only ? 'set' : 'bare', all: ['set', 'bare', 'one comma', 'open'] },
  }
}

const INSIDE: readonly LanguageFrame[] = [
  // The words before the name fit one person only.
  inside('bnd-mitchell', 'test', 2, true,
    'On an October night in 1847, a small telescope stood on a rooftop in Nantucket, Massachusetts. The first woman to work as a professional astronomer in the United ______ and later won a gold medal for the discovery.',
    { role: 'States', name: 'Maria Mitchell', act: 'spotted a faint blur', extra: 'a comet that no one had reported' }),
  inside('bnd-bascom', 'practice', 2, true,
    'Rocks that were squeezed and heated deep in the earth are hard to read. The first woman to be hired by the United States Geological Survey as a ______ in the hills around Philadelphia and worked out how it had formed.',
    { role: 'geologist', name: 'Florence Bascom', act: 'studied the Wissahickon schist', extra: 'a belt of rock that glitters with mica' }),
  inside('bnd-morgan', 'test', 1, true,
    'The earthquake of 1906 brought down brick buildings all around San Francisco Bay, but a bell tower in Oakland still stood. A few years earlier, California\'s first licensed woman ______ for its walls.',
    { role: 'architect', name: 'Julia Morgan', act: 'had chosen reinforced concrete', extra: 'a material strengthened with steel bars' }),
  inside('bnd-lehmann', 'test', 2, true,
    'When a strong earthquake strikes, its waves travel through the whole planet and can be recorded on the far side. The first scientist to argue that Earth has an inner ______ and published her case in 1936.',
    { role: 'core', name: 'Inge Lehmann', act: 'found her evidence in seismograms', extra: 'records of the shaking ground' }),
  inside('bnd-curie', 'practice', 2, true,
    'Radium is present in its ore only in the tiniest traces, and nobody had ever seen any. The first person to win two Nobel ______ from tons of ore in a drafty shed in Paris.',
    { role: 'Prizes', name: 'Marie Curie', act: 'separated salts of radium', extra: 'an element far more radioactive than uranium' }),
  inside('bnd-roebling', 'test', 1, true,
    'The Brooklyn Bridge opened in 1883 after more than ten years of work. The first person to cross the finished bridge by ______ with her on the ride. She had helped to run the work for years while her husband was ill.',
    { role: 'carriage', name: 'Emily Warren Roebling', act: 'carried a live rooster', extra: 'a sign of victory' }),
  version(2, inside('bnd-mendel', 'practice', 1, true,
    'Nobody at the monastery in Brno could have guessed how often its garden would be mentioned in textbooks. The founder of modern ______ in the garden beds and counted the tall and the short ones in each generation.',
    { role: 'genetics', name: 'Gregor Mendel', act: 'raised thousands of pea plants', extra: 'a crop that can pollinate itself' })),
  inside('bnd-graham', 'practice', 2, true,
    'In 1937 a new kind of dance reached the White House. The first dancer ever to perform ______ rather than on the steps of ballet. She danced for the president and his guests.',
    { role: 'there', name: 'Martha Graham', act: 'had built her style on contraction and release', extra: 'a pair of movements drawn from breathing' }),
  inside('bnd-anning', 'test', 2, true,
    'Plesiosaurs were long-necked reptiles that swam in the ancient seas. The first person to uncover a nearly complete skeleton of ______ on the south coast of England in December 1823. News of the find spread quickly.',
    { role: 'one', name: 'Mary Anning', act: 'found it near Lyme Regis', extra: 'a small harbor town' }),
  // The word before the name fits many people.
  inside('bnd-mexia', 'practice', 1, false,
    'Some careers start late. After taking her first botany class past the age of fifty, the ______ on long journeys through the Americas. Many of the plants in her collection were new to science, and some were later named after her.',
    { role: 'collector', name: 'Ynes Mexia', act: 'gathered about 145,000 specimens', extra: 'pressed and labeled plants' }),
  version(2, inside('bnd-savage', 'practice', 2, false,
    'A small work can change a career. In 1929 the ______ which won her a fellowship to study in Paris. She later ran a school of her own in a Harlem basement, and many of its students paid nothing.',
    { role: 'sculptor', name: 'Augusta Savage', act: 'finished *Gamin*', extra: 'a portrait of a boy in a soft cap' })),
  inside('bnd-carson', 'practice', 1, false,
    'Tide pools are small worlds, and a patient visitor can watch one for hours. On the rocky shore of Maine, the ______ and described it in a book about the edge of the sea.',
    { role: 'biologist', name: 'Rachel Carson', act: 'watched the periwinkle', extra: 'a small snail with a coiled shell' }),
  inside('bnd-levi-montalcini', 'test', 2, false,
    'How does a nerve know where to grow? In St. Louis in the early 1950s, the ______ in experiments with chick embryos. Many years later the work brought her a Nobel Prize.',
    { role: 'scientist', name: 'Rita Levi-Montalcini', act: 'found the first signs of nerve growth factor', extra: 'a protein that helps nerve cells grow' }),
  inside('bnd-carver', 'practice', 1, false,
    'Cotton grown year after year had worn out many farm fields in the South. In bulletins written for small farmers, the ______ as a crop to plant in place of cotton for a season.',
    { role: 'scientist', name: 'George Washington Carver', act: 'recommended the cowpea', extra: 'a bean that returns nitrogen to the soil' }),
  inside('bnd-franklin', 'test', 2, false,
    'Fibers of DNA change their shape when the air around them is damp. At King\'s College London in 1952, the ______ with a narrow beam of X-rays. One of these pictures became famous.',
    { role: 'chemist', name: 'Rosalind Franklin', act: 'photographed the B form', extra: 'the shape that the fibers take in damp air' }),
  inside('bnd-leavitt', 'practice', 2, false,
    'Some stars are as regular as clocks. At the Harvard College Observatory, the ______ on glass photographs of the southern sky. She found that the brighter ones take longer to go through their changes.',
    { role: 'astronomer', name: 'Henrietta Swan Leavitt', act: 'studied the Cepheids', extra: 'stars that brighten and dim on a steady schedule' }),
  inside('bnd-gutenberg', 'test', 1, false,
    'Printing with movable type takes thousands of small letters that are all exactly alike. In Mainz in the 1450s, the ______ which filled the mold cleanly and set hard.',
    { role: 'printer', name: 'Johannes Gutenberg', act: 'cast his letters in type metal', extra: 'a mixture of lead and other metals' }),
  inside('bnd-newton', 'practice', 2, false,
    'White light looks simple, and for a long time many people believed that it was. In the 1660s the ______ to show that it is a mixture of colors. With a second prism he brought the colors together into white light again.',
    { role: 'scientist', name: 'Isaac Newton', act: 'sent sunlight through a prism', extra: 'a solid wedge of glass' }),
  inside('bnd-stevens', 'test', 1, false,
    'Why does one egg become a male beetle and another a female? In 1905 the ______ in the cells of male mealworms. The females had a large one in its place. She concluded that this difference decides which sex an insect will be.',
    { role: 'biologist', name: 'Nettie Stevens', act: 'noticed a very small chromosome', extra: 'the one now called the Y' }),
  inside('bnd-tharp', 'practice', 2, false,
    'In 1950 few people had any picture of the deep ocean floor. Working from thousands of depth readings taken by ships, the ______ with a valley running along its crest.',
    { role: 'mapmaker', name: 'Marie Tharp', act: 'drew the Mid-Atlantic Ridge', extra: 'a chain of mountains under the sea' }),
]

export const BOUNDARY_FRAMES: readonly LanguageFrame[] = [...JOIN, ...INSIDE, ...DEPEND, ...TAIL, ...COLON, ...PAIR, ...LIST, ...NONE, ...LINK, ...END]

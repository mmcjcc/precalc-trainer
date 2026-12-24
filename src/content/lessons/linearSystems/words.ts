/** sy.words: a story with two unknowns. Each of its two facts becomes an equation, and then the system is solved. */
import { makePart, planOf } from '@/content/parts/build'
import { fixed, thousands } from '@/content/parts/format'
import type { Part, PartBox, PartsDraft, PartsTemplate, PartTrap } from '@/content/parts/types'
import type { Rng } from '@/content/rng'
import type { CalcPanels } from '@/shared/types'
import { askedPart, type More } from './asked'
import { crossingCalc, matrixCalc } from './calc'
import { show, type Line } from './write'

const LETTERS = ['x', 'y'] as const
const HINT = 'Type a whole equation in x and y, with an equals sign.'

const money = (n: number): string => `\\$${thousands(n)}`

type Slip = PartTrap | false

interface EquationWords {
  label: string
  ask: string
  nudge: string
  reveal: string[]
  wrongNote: string
}

/**
 * One of the two equations. The letters are compared as far out as the story goes, twice the answer (`most`): near zero
 * alone, a total of 1850 would drown the difference between 12x + 7y and 9x + 7y.
 */
const equationPart = (id: 'a' | 'b', answer: string, most: readonly [number, number], ruleCard: string, words: EquationWords, slips: readonly Slip[] = [], notYet: More['notYet'] = []): Part =>
  askedPart({ id, kind: 'equation', answer, vars: [...LETTERS], sample: { x: [-2 * most[0], 2 * most[0]], y: [-2 * most[1], 2 * most[1]] }, hint: HINT, ruleCard, ...words }, slips, { bothLetters: true, notYet })

/** The last part: both numbers, each in a box that says what it is. */
function solutionPart(ask: string, answer: readonly [number, number], names: readonly [string, string], ruleCard: string, nudge: string, reveal: string[]): Part {
  const boxes: PartBox[] = LETTERS.map((letter, i) => ({ id: letter, label: `${letter} (${names[i]!})` }))
  return makePart(
    {
      id: 'c',
      label: 'Solution',
      ask,
      kind: 'boxes',
      layout: 'row',
      boxes,
      answer: answer.join('; '),
      hint: 'Fill in both boxes with whole numbers.',
      nudge,
      ruleCard,
      reveal,
      wrongNote: 'Put both numbers back into the story. Each of the two facts has to come out right.',
    },
    [{ id: 'sy_coordinates_swapped', answer: [...answer].reverse().join('; '), witness: 'You gave each letter the number that belongs to the other one. Look at what x and y stand for.' }],
  )
}

const NUDGE_SOLVE = 'You have two equations with the same two letters. Eliminate one of them, or solve one equation for a letter and substitute.'

// --- how many, and what they are worth ----------------------------------------------------------------------------

export interface Kind {
  /** "an adult ticket" */
  one: string
  /** "adult tickets" */
  many: string
}

export interface Sale {
  title: string
  /** The first sentence: how many things, and how much money. */
  opening: (n: string, total: string) => string
  /** "tickets" */
  things: string
  verb: 'costs' | 'sells for'
  kinds: readonly [Kind & { price: readonly [number, number] }, Kind & { price: readonly [number, number] }]
  count: readonly [number, number]
}

export const SALES: readonly Sale[] = [
  { title: 'Tickets for the play', things: 'tickets', verb: 'costs', opening: (n, t) => `A school play sells ${n} tickets and takes in ${t}.`, kinds: [{ one: 'An adult ticket', many: 'adult tickets', price: [9, 16] }, { one: 'A student ticket', many: 'student tickets', price: [4, 8] }], count: [80, 300] },
  { title: 'Shirts and caps', things: 'items', verb: 'sells for', opening: (n, t) => `The marching band raises money with shirts and caps. It sells ${n} items and takes in ${t}.`, kinds: [{ one: 'A shirt', many: 'shirts', price: [15, 24] }, { one: 'A cap', many: 'caps', price: [8, 14] }], count: [40, 150] },
  { title: 'The plant sale', things: 'plants', verb: 'sells for', opening: (n, t) => `A garden club sells ${n} plants on Saturday and takes in ${t}.`, kinds: [{ one: 'A rose bush', many: 'rose bushes', price: [12, 25] }, { one: 'A pot of herbs', many: 'pots of herbs', price: [3, 9] }], count: [30, 120] },
  { title: 'An evening of pizza', things: 'pizzas', verb: 'costs', opening: (n, t) => `A pizza shop sells ${n} pizzas in one evening and takes in ${t}.`, kinds: [{ one: 'A medium pizza', many: 'medium pizzas', price: [10, 14] }, { one: 'A large pizza', many: 'large pizzas', price: [15, 21] }], count: [30, 110] },
  { title: 'The car wash', things: 'vehicles', verb: 'costs', opening: (n, t) => `Your team washes ${n} vehicles and earns ${t}.`, kinds: [{ one: 'Washing a car', many: 'cars', price: [6, 11] }, { one: 'Washing a van', many: 'vans', price: [12, 18] }], count: [24, 90] },
  { title: 'A day at the museum', things: 'tickets', verb: 'costs', opening: (n, t) => `A science museum sells ${n} tickets in one morning and takes in ${t}.`, kinds: [{ one: 'A regular ticket', many: 'regular tickets', price: [14, 22] }, { one: 'A child’s ticket', many: 'children’s tickets', price: [6, 12] }], count: [60, 240] },
]

export interface Coin extends Kind {
  /** In dollars. */
  worth: number
}

export const COINS = {
  nickel: { one: 'a nickel', many: 'nickels', worth: 0.05 },
  dime: { one: 'a dime', many: 'dimes', worth: 0.1 },
  quarter: { one: 'a quarter', many: 'quarters', worth: 0.25 },
  five: { one: 'a \\$5 bill', many: '\\$5 bills', worth: 5 },
  ten: { one: 'a \\$10 bill', many: '\\$10 bills', worth: 10 },
  twenty: { one: 'a \\$20 bill', many: '\\$20 bills', worth: 20 },
} as const satisfies Record<string, Coin>

interface Worth {
  title: string
  prompt: string
  /** "tickets" */
  things: string
  names: readonly [string, string]
  /** The value of one, as a number and as it is written. */
  values: readonly [number, number]
  written: (v: number) => string
  count: number
  total: number
  /** What one of a thing has: "price" or "value". */
  what: 'price' | 'value'
  variant: string
  unitsNote: string
}

function worthDraft(s: Worth, answer: readonly [number, number]): PartsDraft {
  const [p, q] = s.values
  const text = (a: number, b: number): string => `${s.written(a)}x + ${s.written(b)}y = ${s.written(s.total)}`
  const cents = s.values.some((v) => v < 1) ? 100 : 1
  const e2: Line = [Math.round(p * cents), Math.round(q * cents), Math.round(s.total * cents)]
  return {
    title: s.title,
    prompt: s.prompt,
    parts: [
      equationPart('a', `x + y = ${s.count}`, [s.count, s.count], 'sy-words', {
        label: 'How many',
        ask: `Write an equation for the total number of ${s.things}.`,
        nudge: `What do x and y count? What do you get when you put the two together?`,
        reveal: [`The two numbers add up to all ${s.count} ${s.things}: $x + y = ${s.count}$.`],
        wrongNote: `This equation is only about how many ${s.things} there are. Their ${s.what}s come in the next part.`,
      }),
      equationPart(
        'b',
        text(p, q),
        [s.count, s.count],
        'sy-words',
        {
          label: 'How much money',
          ask: 'Write an equation for the total amount of money.',
          nudge: s.what === 'price' ? 'How much money do x of the first kind bring in? And y of the second kind?' : 'How much are x of the first kind worth? And y of the second kind?',
          reveal: [`The money from the ${s.names[0]} is $${s.written(p)}x$ dollars, and from the ${s.names[1]} it is $${s.written(q)}y$ dollars: ${show(text(p, q))}.`],
          wrongNote: `Multiply each number by the ${s.what} of one. ${s.unitsNote}`,
        },
        [{ id: 'sy_values_swapped', answer: text(q, p), witness: `You gave each kind the ${s.what} of the other one.` }],
      ),
      solutionPart(`How many of each are there?`, answer, s.names, 'sy-elimination', NUDGE_SOLVE, worthLines(s, e2, answer, cents)),
    ],
    calc: matrixCalc([[1, 1, s.count], [p, q, s.total]], `x = ${answer[0]}, y = ${answer[1]}`),
    params: { p, q, x: answer[0], y: answer[1], variant: s.variant },
  }
}

/** Substitution is shorter here than elimination: y = n − x. */
function worthLines(s: Worth, [p, q, total]: Line, [x, y]: readonly [number, number], cents: number): string[] {
  const d = p - q
  return [
    `From the first equation, $y = ${s.count} - x$.${cents === 1 ? '' : ' Work in cents.'} Then $${p === 1 ? '' : p}x + ${q}(${s.count} - x) = ${total}$, which is $${d === 1 ? '' : d === -1 ? '-' : d}x = ${total - q * s.count}$.`,
    `So $x = ${x}$ and $y = ${s.count} - ${x} = ${y}$.`,
  ]
}

export function saleDraft(sale: Sale, prices: readonly [number, number], answer: readonly [number, number], turned = false): PartsDraft {
  const [first, second] = turned ? [sale.kinds[1], sale.kinds[0]] : sale.kinds
  const [p, q] = prices
  const count = answer[0] + answer[1]
  const total = p * answer[0] + q * answer[1]
  const lower = second.one[0]!.toLowerCase() + second.one.slice(1)
  return worthDraft(
    {
      title: sale.title,
      prompt: `${sale.opening(String(count), money(total))} ${first.one} ${sale.verb} ${money(p)}, and ${lower} ${sale.verb} ${money(q)}. Let $x$ be the number of ${first.many} and $y$ the number of ${second.many}.`,
      things: sale.things,
      names: [first.many, second.many],
      values: prices,
      written: String,
      count,
      total,
      what: 'price',
      variant: 'tickets',
      unitsNote: 'Then the two amounts add up to all the money.',
    },
    answer,
  )
}

type CoinStory = (n: number, first: string, second: string, total: string) => string

export const COIN_STORIES: readonly { title: string; bills: boolean; text: CoinStory }[] = [
  { title: 'A jar of coins', bills: false, text: (n, a, b, t) => `A jar holds ${n} coins, all of them ${a} and ${b}. Together they are worth ${t}.` },
  { title: 'Coins from the parking meter', bills: false, text: (n, a, b, t) => `You empty a parking meter and count ${n} coins, only ${a} and ${b}. They are worth ${t} in all.` },
  { title: 'Coins under the couch', bills: false, text: (n, a, b, t) => `Under the couch cushions you find ${n} coins: some ${a} and some ${b}. That makes ${t}.` },
  { title: 'The cash box', bills: true, text: (n, a, b, t) => `A cash box holds ${n} bills, all of them ${a} and ${b}. Together they are worth ${t}.` },
  { title: 'The bake sale money', bills: true, text: (n, a, b, t) => `After the bake sale you count ${n} bills, only ${a} and ${b}. They add up to ${t}.` },
]

export function coinDraft(story: (typeof COIN_STORIES)[number], kinds: readonly [Coin, Coin], answer: readonly [number, number]): PartsDraft {
  const count = answer[0] + answer[1]
  const total = Math.round(100 * (kinds[0].worth * answer[0] + kinds[1].worth * answer[1])) / 100
  return worthDraft(
    {
      title: story.title,
      prompt: `${story.text(count, kinds[0].many, kinds[1].many, story.bills ? money(total) : `\\$${fixed(total, 2)}`)} Let $x$ be the number of ${kinds[0].many} and $y$ the number of ${kinds[1].many}.`,
      things: story.bills ? 'bills' : 'coins',
      names: [kinds[0].many, kinds[1].many],
      values: [kinds[0].worth, kinds[1].worth],
      written: (v) => (story.bills ? String(v) : fixed(v, 2)),
      count,
      total,
      what: 'value',
      variant: story.bills ? 'bills' : 'coins',
      unitsNote: story.bills ? 'Then the two amounts add up to all the money.' : 'Keep every amount in dollars, or every amount in cents.',
    },
    answer,
  )
}

// --- a mixture ------------------------------------------------------------------------------------------------------

export interface Mix {
  title: string
  /** "liters" */
  unit: string
  /** The pure part, as it is named in the second equation: "pure acid". */
  pure: string
  /** What is needed and what there is. */
  story: (total: number, target: number, p: number, q: number) => string
  /** "Pour the two together." */
  together: string
  /** "the 20% solution" */
  each: (percent: number) => string
  /** The possible totals: from, to, step. */
  totals: readonly [number, number, number]
}

export const MIXES: readonly Mix[] = [
  { title: 'Mixing an acid solution', unit: 'milliliters', pure: 'pure acid', together: 'Pour the two together.', totals: [40, 400, 20], each: (p) => `the ${p}% solution`, story: (T, r, p, q) => `A chemist needs ${T} milliliters of a solution that is ${r}% acid. She has one solution that is ${p}% acid and another that is ${q}% acid.` },
  { title: 'Fruit punch', unit: 'cups', pure: 'pure juice', together: 'Pour the two together.', totals: [20, 80, 5], each: (p) => `the ${p}% drink`, story: (T, r, p, q) => `You want ${T} cups of punch that is ${r}% juice. You have a drink that is ${p}% juice and another that is ${q}% juice.` },
  { title: 'Coolant for a truck', unit: 'quarts', pure: 'pure antifreeze', together: 'Pour the two together.', totals: [10, 40, 5], each: (p) => `the ${p}% coolant`, story: (T, r, p, q) => `A mechanic needs ${T} quarts of coolant that is ${r}% antifreeze. On the shelf are a coolant that is ${p}% antifreeze and one that is ${q}% antifreeze.` },
  { title: 'Melting silver', unit: 'grams', pure: 'pure silver', together: 'Melt the two together.', totals: [40, 300, 20], each: (p) => `the ${p}% metal`, story: (T, r, p, q) => `A jeweler needs ${T} grams of metal that is ${r}% silver. She melts together a metal that is ${p}% silver and one that is ${q}% silver.` },
  { title: 'Cleaner for the clinic', unit: 'liters', pure: 'pure alcohol', together: 'Pour the two together.', totals: [20, 120, 10], each: (p) => `the ${p}% cleaner`, story: (T, r, p, q) => `A clinic needs ${T} liters of a cleaner that is ${r}% alcohol. It has a cleaner that is ${p}% alcohol and another that is ${q}% alcohol.` },
]

export function mixtureDraft(mix: Mix, total: number, target: number, [p, q]: readonly [number, number]): PartsDraft {
  const x = (total * (q - target)) / (q - p)
  const answer = [x, total - x] as const
  const dissolved = Math.round(total * target) / 100
  const text = (a: number, b: number, right: number | string): string => `${fixed(a / 100, 2)}x + ${fixed(b / 100, 2)}y = ${right}`
  const wrongAmount = `Your right side is the strength you want. The left side adds up amounts of ${mix.pure}, in ${mix.unit}.`
  return {
    title: mix.title,
    prompt: `${mix.story(total, target, p, q)} Let $x$ be the ${mix.unit} of ${mix.each(p)} and $y$ the ${mix.unit} of ${mix.each(q)}.`,
    parts: [
      equationPart('a', `x + y = ${total}`, [total, total], 'sy-mixture', {
        label: 'Total amount',
        ask: `Write an equation for the total amount of the mixture, in ${mix.unit}.`,
        nudge: `${mix.together} How much is there in all?`,
        reveal: [`The two amounts add up to the whole mixture: $x + y = ${total}$.`],
        wrongNote: 'This equation is only about how much there is in all. The percents come in the next part.',
      }),
      equationPart(
        'b',
        text(p, q, dissolved),
        [total, total],
        'sy-mixture',
        {
          label: `Amount of ${mix.pure}`,
          ask: `Write an equation for the amount of ${mix.pure}, in ${mix.unit}.`,
          nudge: `How much ${mix.pure} is in x ${mix.unit} of the first one? And how much has to be in the whole mixture?`,
          reveal: [`The mixture has to contain $${fixed(target / 100, 2)} \\cdot ${total} = ${dissolved}$ ${mix.unit} of ${mix.pure}.`, `${show(text(p, q, dissolved))}`],
          wrongNote: `Strength times amount gives the ${mix.pure}. Do that for each of the two you mix. Then do it for the whole mixture, with the total from the story.`,
        },
        [
          { id: 'sy_values_swapped', answer: text(q, p, dissolved), witness: 'You gave each letter the percent of the other one.' },
          { id: 'sy_percent_not_amount', answer: text(p, q, fixed(target / 100, 2)), witness: wrongAmount },
          { id: 'sy_percent_not_amount', answer: text(p, q, target), witness: wrongAmount },
        ],
        [{ answer: text(p, q, `${fixed(target / 100, 2)}(x + y)`), note: 'That is true. Now use the total from the story for the whole mixture, so that one side of your equation is just a number.' }],
      ),
      solutionPart(`How many ${mix.unit} of each are needed?`, answer, [mix.each(p), mix.each(q)], 'sy-elimination', NUDGE_SOLVE, [
        `From the first equation, $y = ${total} - x$. Then $${fixed(p / 100, 2)}x + ${fixed(q / 100, 2)}(${total} - x) = ${dissolved}$, which is $${fixed((p - q) / 100, 2)}x = ${Math.round(100 * dissolved - q * total) / 100}$.`,
        `So $x = ${x}$ and $y = ${total} - ${x} = ${total - x}$.`,
      ]),
    ],
    calc: matrixCalc([[1, 1, total], [p / 100, q / 100, dissolved]], `x = ${x}, y = ${total - x}`),
    params: { total, target, p, q, variant: 'mixture' },
  }
}

// --- with and against a current -------------------------------------------------------------------------------------

export interface Trip {
  title: string
  wind: boolean
  /** "the boat" */
  mover: string
  unit: 'miles' | 'kilometers'
  story: (d: string, t1: number, t2: number) => string
}

export const TRIPS: readonly Trip[] = [
  { title: 'A boat on a river', wind: false, mover: 'the boat', unit: 'miles', story: (d, t1, t2) => `A motorboat goes ${d} miles down a river in ${t1} hours. The trip back up the river takes ${t2} hours.` },
  { title: 'The river ferry', wind: false, mover: 'the ferry', unit: 'kilometers', story: (d, t1, t2) => `A ferry travels between two river towns that are ${d} kilometers apart. Going with the current takes ${t1} hours, and coming back against it takes ${t2} hours.` },
  { title: 'A barge on the river', wind: false, mover: 'the barge', unit: 'miles', story: (d, t1, t2) => `A barge needs ${t1} hours for ${d} miles downstream. For the same ${d} miles upstream it needs ${t2} hours.` },
  { title: 'There and back by plane', wind: true, mover: 'the plane', unit: 'miles', story: (d, t1, t2) => `A plane flies ${d} miles with the wind behind it in ${t1} hours. The flight back, against the same wind, takes ${t2} hours.` },
  { title: 'A cargo flight', wind: true, mover: 'the plane', unit: 'kilometers', story: (d, t1, t2) => `A cargo plane carries mail to a city ${d} kilometers away. With the wind it takes ${t1} hours. The way back is against the wind and takes ${t2} hours.` },
]

export function tripDraft(trip: Trip, distance: number, t1: number, t2: number): PartsDraft {
  const [fast, slow] = [distance / t1, distance / t2]
  const answer = [(fast + slow) / 2, (fast - slow) / 2] as const
  const [x, y] = answer
  const [force, still] = trip.wind ? ['wind', 'still air'] : ['current', 'still water']
  const text = (t: number, sign: '+' | '-'): string => `${t}(x ${sign} y) = ${distance}`
  const readable = thousands(distance)
  // Both trips are equally long, so this holds too.
  const sameWay: More['notYet'] = [{ answer: `${t1}(x + y) = ${t2}(x - y)`, note: 'That is true, because both trips are the same distance. Now write an equation for this trip alone, with the distance from the story.' }]
  return {
    title: trip.title,
    prompt: `${trip.story(readable, t1, t2)} Let $x$ be the speed of ${trip.mover} in ${still} and $y$ the speed of the ${force}, both in ${trip.unit} per hour.`,
    parts: [
      equationPart('a', text(t1, '+'), [fast, fast], 'sy-current', {
        label: `With the ${force}`,
        ask: `Write an equation for the trip with the ${force}.`,
        nudge: `What does the ${force} do to the speed of ${trip.mover} on this trip? Then use speed times time.`,
        reveal: [`With the ${force} the speed is $x + y$, for $${t1}$ hours: ${show(text(t1, '+'))}.`],
        wrongNote: `Say how fast ${trip.mover} really goes on this trip, in x and y. Then multiply by the time of this trip.`,
      }, [], sameWay),
      equationPart(
        'b',
        text(t2, '-'),
        [fast, fast],
        'sy-current',
        {
          label: `Against the ${force}`,
          ask: `Write an equation for the trip against the ${force}.`,
          nudge: `What does the ${force} do to the speed of ${trip.mover} now?`,
          reveal: [`Against the ${force} the speed is $x - y$, for $${t2}$ hours: ${show(text(t2, '-'))}.`],
          wrongNote: `The distance is the same as before. Check the time of this trip, and what the ${force} does to the speed.`,
        },
        [{ id: 'sy_current_same_way', answer: text(t2, '+'), witness: `You added the speed of the ${force} on this trip too, as if it were still pushing from behind.` }],
        sameWay,
      ),
      solutionPart('Find the two speeds.', answer, [`speed of ${trip.mover}`, `speed of the ${force}`], 'sy-elimination', 'Divide each equation by its time first. What happens when you add the two equations that are left?', [
        `Divide by the times: $x + y = ${fast}$ and $x - y = ${slow}$.`,
        `Add them: $2x = ${fast + slow}$, so $x = ${x}$. Then $y = ${fast} - ${x} = ${y}$.`,
      ]),
    ],
    calc: matrixCalc([[t1, t1, distance], [t2, -t2, distance]], `x = ${x}, y = ${y}`),
    params: { distance, t1, t2, variant: force! },
  }
}

// --- breaking even --------------------------------------------------------------------------------------------------

export interface Business {
  title: string
  /** "candles" */
  items: string
  /** "a candle" */
  one: string
  /** What is paid once. */
  start: (fixedCost: string) => string
}

export const BUSINESSES: readonly Business[] = [
  { title: 'Making candles', items: 'candles', one: 'candle', start: (f) => `You start making candles. You pay ${f} once for the equipment.` },
  { title: 'Printing T-shirts', items: 'T-shirts', one: 'T-shirt', start: (f) => `Your class designs a T-shirt. Setting up the printer costs ${f}, paid only once.` },
  { title: 'Mugs for the fair', items: 'mugs', one: 'mug', start: (f) => `A potter sells mugs at a fair. The booth costs ${f} for the whole day.` },
  { title: 'A book of recipes', items: 'books', one: 'book', start: (f) => `A cooking club prints a book of recipes. It pays a designer ${f} once for the layout.` },
  { title: 'Phone stands', items: 'phone stands', one: 'phone stand', start: (f) => `A maker club builds phone stands. It pays ${f} once for the mold.` },
]

export function breakEvenDraft(shop: Business, F: number, c: number, p: number): PartsDraft {
  const x = F / (p - c)
  const y = p * x
  const cost = `y = ${F} + ${c}x`
  const revenue = `y = ${p}x`
  const calc: CalcPanels = crossingCalc({ y1: `${F}+${c}x`, y2: `${p}x`, window: { x: Math.ceil((1.5 * x) / 10) * 10, y: Math.ceil((1.5 * y) / 100) * 100 }, sees: `It shows X = ${x} and Y = ${y}.` })
  return {
    title: shop.title,
    prompt: `${shop.start(money(F))} Each ${shop.one} costs ${money(c)} to make and sells for ${money(p)}. Let $x$ be the number of ${shop.items} and $y$ an amount of money in dollars.`,
    parts: [
      equationPart(
        'a',
        cost,
        [x, y],
        'sy-break-even',
        {
          label: 'Total cost',
          ask: `Write an equation for the total cost $y$ of making $x$ ${shop.items}.`,
          nudge: 'Which cost is there even if nothing gets made? Which cost grows with every item?',
          reveal: [`The ${money(F)} is paid once, and each ${shop.one} adds ${money(c)}: ${show(cost)}.`],
          wrongNote: 'This equation is about what gets spent, not about what comes in. Two costs add up to it.',
        },
        [{ id: 'sy_fixed_cost_as_rate', answer: `y = ${F + c}x`, witness: 'You multiplied the one-time cost by the number of items too, as if it were paid again for each one.' }],
      ),
      equationPart('b', revenue, [x, y], 'sy-break-even', {
        label: 'Revenue',
        ask: `Write an equation for the revenue $y$, the money that comes in from selling $x$ ${shop.items}.`,
        nudge: `How much comes in for one ${shop.one}? And for x of them?`,
        reveal: [`Each ${shop.one} brings in ${money(p)}: ${show(revenue)}.`],
        wrongNote: 'Revenue is everything that comes in from the sales, before any cost is taken off.',
      }),
      solutionPart('At the break-even point the cost and the revenue are equal. Find it.', [x, y], [shop.items, 'dollars'], 'sy-break-even', 'Both of your equations say what y is. Set the two right sides equal.', [
        `$${F} + ${c}x = ${p}x$, so $${F} = ${p - c === 1 ? '' : p - c}x$ and $x = ${x}$.`,
        `Then $y = ${p} \\cdot ${x} = ${y}$.`,
      ]),
    ],
    calc,
    params: { F, c, p, variant: 'break-even' },
  }
}

// --- the draw ------------------------------------------------------------------------------------------------------

function drawSale(rng: Rng): PartsDraft | null {
  const sale = rng.pick(SALES)
  const turned = rng.chance(0.5)
  const [first, second] = turned ? [sale.kinds[1], sale.kinds[0]] : sale.kinds
  const count = rng.int(...sale.count)
  const x = rng.int(Math.ceil(count * 0.2), Math.floor(count * 0.8))
  return count === 2 * x ? null : saleDraft(sale, [rng.int(...first.price), rng.int(...second.price)], [x, count - x], turned)
}

function drawCoins(rng: Rng): PartsDraft | null {
  const story = rng.pick(COIN_STORIES)
  const pairs: readonly (readonly [Coin, Coin])[] = story.bills ? [[COINS.five, COINS.ten], [COINS.five, COINS.twenty], [COINS.ten, COINS.twenty]] : [[COINS.nickel, COINS.dime], [COINS.nickel, COINS.quarter], [COINS.dime, COINS.quarter]]
  const [a, b] = rng.pick(pairs)
  const count = rng.int(18, 70)
  const x = rng.int(5, count - 5)
  return count === 2 * x ? null : coinDraft(story, rng.chance(0.5) ? [a, b] : [b, a], [x, count - x])
}

function drawMixture(rng: Rng): PartsDraft | null {
  const mix = rng.pick(MIXES)
  const p = 5 * rng.int(1, 14)
  const q = 5 * rng.int(p / 5 + 3, 19)
  const target = 5 * rng.int(p / 5 + 1, q / 5 - 1)
  const [from, to, step] = mix.totals
  const total = from + step * rng.int(0, (to - from) / step)
  const x = (total * (q - target)) / (q - p)
  // Whole amounts, two different ones, and no more than one decimal in what is dissolved.
  if (!Number.isInteger(x) || 2 * x === total || (total * target) % 10 !== 0) return null
  return mixtureDraft(mix, total, target, rng.chance(0.5) ? [p, q] : [q, p])
}

/** Hours there and back, and with them how the current compares with the boat: (t2 − t1) : (t2 + t1). */
const TIMES: Record<'current' | 'wind', readonly (readonly [number, number])[]> = {
  current: [[2, 3], [3, 4], [2, 4], [3, 5], [4, 5], [3, 6], [4, 6], [5, 6], [5, 7], [6, 8]],
  wind: [[2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [6, 8], [4, 6]],
}

function drawTrip(rng: Rng, wind: boolean): PartsDraft | null {
  const trip = rng.pick(TRIPS.filter((t) => t.wind === wind))
  const [t1, t2] = rng.pick(wind ? TIMES.wind : TIMES.current)
  const unit = wind ? 10 : 1
  // The speeds with and against it are t2·k and t1·k, so that the distance is the same.
  const k = unit * rng.int(1, 14)
  const [x, y] = [(k * (t1 + t2)) / 2, (k * (t2 - t1)) / 2]
  if (![x, y].every((v) => Number.isInteger(v / unit))) return null
  const fits = wind ? x >= 120 && x <= 550 && y >= 10 && y <= 60 : x >= 5 && x <= 32 && y >= 1 && y <= 8
  return fits ? tripDraft(trip, t1 * t2 * k, t1, t2) : null
}

function drawBreakEven(rng: Rng): PartsDraft | null {
  const c = rng.int(2, 15)
  const gain = rng.int(2, 14)
  const x = 10 * rng.int(2, 30)
  const F = gain * x
  return F < 100 || F > 3000 || F % 50 !== 0 ? null : breakEvenDraft(rng.pick(BUSINESSES), F, c, c + gain)
}

function draw(rng: Rng, seed: number): PartsDraft | null {
  const plan = planOf(seed, { tickets: 16, coins: 14, mixture: 30, current: 13, wind: 12, breakEven: 15 })
  if (plan === 'tickets') return drawSale(rng)
  if (plan === 'coins') return drawCoins(rng)
  if (plan === 'mixture') return drawMixture(rng)
  return plan === 'breakEven' ? drawBreakEven(rng) : drawTrip(rng, plan === 'wind')
}

export const WORDS: PartsTemplate = {
  id: 'sy.words',
  title: 'Two unknowns in a story',
  description: 'Turn a story about tickets, coins, mixtures, currents or costs into two equations, and solve them.',
  draw,
}

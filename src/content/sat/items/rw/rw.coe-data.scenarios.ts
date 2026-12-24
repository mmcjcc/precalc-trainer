/**
 * Scenarios for the evidence questions about tables and graphs (sat-rw.md 3.4). The study, the conclusion and the wording
 * are authored; the numbers are drawn from the seed until the conclusion is true with a clear margin. All the studies are
 * invented and ordinary: no names, no real places, and no result that would surprise someone who knows the subject.
 *
 * Every choice lists the cells that it quotes. The generator checks them (rw.coe-data.items.ts): the right choice quotes
 * every cell that the conclusion needs; a `true` wrong choice is a correct reading that leaves one of them out; a `misread`
 * one quotes at least one cell wrongly. `close` marks a wrong choice that shows part of the conclusion: level 2 has at
 * least one, level 3 at least two.
 *
 * Two more items of this skill are plain rows in bank/rw.coe-data.1.json. Reviews: review/rw.coe-data.frames.json. When a
 * visible word or a range of numbers changes, raise `v`: the scenario then needs a new reading.
 */
import type { Rng } from '../../../rng'
import type { SatLevel, SatPool } from '../../types'

/** cells[row][column]: a row of the table, or a category of the graph; a column of the table, or a series of the graph. */
export type Cells = readonly (readonly number[])[]
export type Cell = readonly [row: number, column: number]

export interface Reading {
  text: string
  /** Every number that the choice quotes: its row, its column, and the number as the choice states it. */
  cites: readonly (readonly [row: number, column: number, stated: number])[]
  /** The part of the choice that is not a quoted number ("more than in any other hour") is true. */
  holds?: boolean
  /** Numbers in the text that are not cells: a sum, or "20 lines". */
  other?: readonly number[]
}

export interface WrongReading extends Reading {
  as: 'true' | 'misread'
  slip: 'rw_true_not_relevant' | 'rw_misread_data' | 'rw_weakens'
  why: string
  close?: true
}

export type Picture =
  | { kind: 'table'; title: string; corner: string; rows: string[]; columns: string[] }
  | { kind: 'bar' | 'line'; title: string; xLabel: string; yLabel: string; rows: string[]; columns: string[]; y: { min: number; max: number; step: number } }

export interface Scenario {
  id: string
  /** Also the item's family and its topicKey: no two questions of one test share it. */
  key: string
  v: number
  pool: SatPool
  level: SatLevel
  picture: Picture
  /** Ends with "For example, ______". */
  text: string
  draw: (rng: Rng) => Cells
  /** The conclusion is true of these numbers, with a clear margin. */
  claim: (c: Cells) => boolean
  /** The cells without which the conclusion is not shown. */
  needs: readonly Cell[]
  right: (c: Cells) => Reading
  wrong: (c: Cells) => [WrongReading, WrongReading, WrongReading]
  solution: (c: Cells) => string[]
  /** Numbers may repeat across the picture (a graph with many points). The needed cells still differ. */
  repeats?: true
}

/** A cell quoted correctly. */
const at = (c: Cells, row: number, column: number) => [row, column, c[row]![column]!] as const
const steps = (rng: Rng, lo: number, hi: number, step: number) => step * rng.int(lo / step, hi / step)

export const SCENARIOS: readonly Scenario[] = [
  // -------------------------------------------------------------------------------------------------------------
  // Practice
  // -------------------------------------------------------------------------------------------------------------
  {
    id: 'rw-coeq-0003',
    key: 'footbridge-count',
    v: 2,
    pool: 'practice',
    level: 1,
    picture: {
      kind: 'bar',
      title: 'People Who Crossed the Footbridge in One Hour',
      xLabel: 'Start of the hour',
      yLabel: 'Number of people',
      rows: ['8 a.m.', '11 a.m.', '2 p.m.', '5 p.m.', '8 p.m.'],
      columns: ['People'],
      y: { min: 0, max: 160, step: 20 },
    },
    text: 'On one school day, a student counted the people who crossed a footbridge near her home. She counted for one hour at a time, and she did so at five different times of the day. She concluded that the bridge was busiest late in the afternoon. For example, ______',
    draw: (rng) => [[steps(rng, 100, 120, 20)], [40], [steps(rng, 60, 80, 20)], [steps(rng, 140, 160, 20)], [20]],
    claim: (c) => c.every((r, i) => i === 3 || c[3]![0]! - r[0]! >= 20),
    needs: [[3, 0]],
    right: (c) => ({
      text: `in the hour that began at 5 p.m., ${c[3]![0]} people crossed, more than in any other hour on the graph.`,
      cites: [at(c, 3, 0)],
      holds: c.every((r, i) => i === 3 || r[0]! < c[3]![0]!),
    }),
    wrong: (c) => [
      {
        as: 'misread',
        slip: 'rw_misread_data',
        text: `in the hour that began at 8 a.m., ${c[3]![0]} people crossed, more than in any other hour on the graph.`,
        cites: [[0, 0, c[3]![0]!]],
        holds: false,
        why: `The bar for 8 a.m. stands at ${c[0]![0]}, and the bar for 5 p.m. is the one that reaches ${c[3]![0]}.`,
      },
      {
        as: 'true',
        slip: 'rw_true_not_relevant',
        text: `in the hour that began at 8 p.m., ${c[4]![0]} people crossed, fewer than in any other hour on the graph.`,
        cites: [at(c, 4, 0)],
        holds: c.every((r, i) => i === 4 || r[0]! > c[4]![0]!),
        why: 'This is true, but it tells when the bridge was least busy and not when it was busiest.',
      },
      {
        as: 'true',
        slip: 'rw_true_not_relevant',
        text: `in the hour that began at 2 p.m., ${c[2]![0]} people crossed, more than in the hour that began at 11 a.m.`,
        cites: [at(c, 2, 0)],
        holds: c[2]![0]! > c[1]![0]!,
        why: 'This is a correct comparison of two hours in the middle of the day, and it does not show which hour was the busiest of all.',
      },
    ],
    solution: (c) => [
      'The conclusion is about the busiest time, and it puts that time late in the afternoon.',
      'So the example has to give the number for the hour that began at 5 p.m. and show that no other hour had more.',
      `The bar for 5 p.m. reaches ${c[3]![0]}, and every other bar is lower.`,
    ],
  },
  {
    id: 'rw-coeq-0004',
    key: 'library-map-exhibit',
    v: 2,
    pool: 'practice',
    level: 1,
    picture: {
      kind: 'table',
      title: 'Visitors to Four Small Exhibits',
      corner: 'Exhibit',
      rows: ['Maps', 'Coins', 'Letters', 'Tools'],
      columns: ['Week 1', 'Week 2'],
    },
    text: 'A history club set up four small exhibits in its school library. Each one had its own table and a short label. For two weeks, club members counted the people who stopped to look. The club concluded that interest in the maps grew during that time. For example, ______',
    draw: (rng) => [
      [rng.int(31, 38), rng.int(58, 67)],
      [rng.int(51, 57), rng.int(40, 44)],
      [rng.int(24, 29), rng.int(19, 23)],
      [rng.int(45, 50), rng.int(39, 48)],
    ],
    claim: (c) => c[0]![1]! - c[0]![0]! >= 20,
    needs: [[0, 0], [0, 1]],
    right: (c) => ({ text: `the maps had ${c[0]![0]} visitors in week 1 and ${c[0]![1]} in week 2.`, cites: [at(c, 0, 0), at(c, 0, 1)] }),
    wrong: (c) => [
      {
        as: 'misread',
        slip: 'rw_misread_data',
        text: `the maps had ${c[0]![1]} visitors in week 1 and ${c[0]![0]} in week 2.`,
        cites: [[0, 0, c[0]![1]!], [0, 1, c[0]![0]!]],
        why: `The two weeks are swapped: ${c[0]![0]} is the number for week 1, and ${c[0]![1]} is the number for week 2.`,
      },
      {
        as: 'true',
        slip: 'rw_true_not_relevant',
        text: `the coins had ${c[1]![0]} visitors in week 1 and ${c[1]![1]} in week 2.`,
        cites: [at(c, 1, 0), at(c, 1, 1)],
        why: 'These numbers are right, but they belong to another exhibit, and they go down.',
      },
      {
        as: 'misread',
        slip: 'rw_misread_data',
        text: `the coins had ${c[1]![1]} visitors in week 1 and ${c[1]![0]} in week 2.`,
        cites: [[1, 0, c[1]![1]!], [1, 1, c[1]![0]!]],
        why: 'The two weeks are swapped here, and the conclusion is about the maps and not about the coins.',
      },
    ],
    solution: (c) => [
      'The conclusion is about the maps, and it says that something grew.',
      'To show growth, the example needs the number for week 1 and the number for week 2.',
      `In the row for the maps, the number goes from ${c[0]![0]} to ${c[0]![1]}.`,
    ],
  },
  {
    id: 'rw-coeq-0015',
    key: 'two-market-days',
    v: 2,
    pool: 'practice',
    level: 2,
    picture: {
      kind: 'line',
      title: 'Stalls at Two Weekly Markets',
      xLabel: 'Year',
      yLabel: 'Number of stalls',
      rows: ['1', '2', '3', '4', '5', '6'],
      columns: ['Wednesday market', 'Saturday market'],
      y: { min: 0, max: 50, step: 5 },
    },
    text: 'A town holds two outdoor markets each week, one on Wednesday and one on Saturday. A shopkeeper counted the stalls at both of them for six years. She concluded that the Saturday market, once the smaller of the two, had become the larger. For example, ______',
    draw: (rng) => [
      [steps(rng, 35, 40, 5), steps(rng, 10, 15, 5)],
      [35, 20],
      [30, 25],
      [steps(rng, 25, 30, 5), 35],
      [25, 40],
      [steps(rng, 15, 20, 5), steps(rng, 45, 50, 5)],
    ],
    claim: (c) => c[0]![0]! - c[0]![1]! >= 20 && c[5]![1]! - c[5]![0]! >= 25,
    needs: [[0, 0], [0, 1], [5, 0], [5, 1]],
    repeats: true,
    right: (c) => ({
      text: `in year 1, Wednesday had ${c[0]![0]} stalls and Saturday had ${c[0]![1]}, but in year 6, Wednesday had ${c[5]![0]} and Saturday had ${c[5]![1]}.`,
      cites: [at(c, 0, 0), at(c, 0, 1), at(c, 5, 0), at(c, 5, 1)],
    }),
    wrong: (c) => [
      {
        as: 'misread',
        slip: 'rw_misread_data',
        text: `in year 1, Wednesday had ${c[0]![1]} stalls and Saturday had ${c[0]![0]}, but in year 6, Wednesday had ${c[5]![1]} and Saturday had ${c[5]![0]}.`,
        cites: [[0, 0, c[0]![1]!], [0, 1, c[0]![0]!], [5, 0, c[5]![1]!], [5, 1, c[5]![0]!]],
        why: 'The two lines are swapped: the line that rises is the one for the Saturday market.',
      },
      {
        as: 'true',
        slip: 'rw_true_not_relevant',
        close: true,
        text: `in year 4, Wednesday had ${c[3]![0]} stalls and Saturday had ${c[3]![1]}, and in year 5, Wednesday had ${c[4]![0]} and Saturday had ${c[4]![1]}.`,
        cites: [at(c, 3, 0), at(c, 3, 1), at(c, 4, 0), at(c, 4, 1)],
        why: 'This is true, but Saturday is ahead in both of these years, so it does not show that this market was once the smaller one.',
      },
      {
        as: 'misread',
        slip: 'rw_misread_data',
        text: `in year 4, Wednesday had ${c[3]![1]} stalls and Saturday had ${c[3]![0]}, and in year 5, Wednesday had ${c[4]![1]} and Saturday had ${c[4]![0]}.`,
        cites: [[3, 0, c[3]![1]!], [3, 1, c[3]![0]!], [4, 0, c[4]![1]!], [4, 1, c[4]![0]!]],
        why: 'The two lines are swapped: in both of these years it was the Saturday market that had more stalls.',
      },
    ],
    solution: (c) => [
      'The conclusion has two halves: Saturday was the smaller market once, and it is the larger one now.',
      'So the example needs both markets in an early year and both markets in a late year.',
      `In year 1, Wednesday leads with ${c[0]![0]} to ${c[0]![1]}, and in year 6, Saturday leads with ${c[5]![1]} to ${c[5]![0]}.`,
    ],
  },
  {
    id: 'rw-coeq-0014',
    key: 'poem-from-memory',
    v: 3,
    pool: 'practice',
    level: 3,
    picture: {
      kind: 'table',
      title: 'Average Number of Lines Remembered (out of 20)',
      corner: 'Way of practicing',
      rows: ['Copied it by hand', 'Said it aloud'],
      columns: ['Same evening', 'One week later'],
    },
    text: 'Members of a poetry group learned a poem of twenty lines. Half of them then copied it out several times by hand; the others spent those minutes saying it aloud from the page. All were tested the same evening and again a week later. What saying the poem aloud gave them, the group concluded, was not a better start but a slower loss. For example, ______',
    draw: (rng) => {
      const start = rng.int(17, 19)
      return [
        [start, rng.int(8, 10)],
        [start - 1, rng.int(13, 15)],
      ]
    },
    claim: (c) => c[0]![0]! - c[0]![1]! >= 7 && c[1]![0]! - c[1]![1]! <= 4 && c[1]![0]! - c[1]![1]! >= 2,
    needs: [[0, 0], [0, 1], [1, 0], [1, 1]],
    right: (c) => ({
      text: `in a week, those who had copied the poem fell from ${c[0]![0]} lines to ${c[0]![1]}, while those who had said it aloud fell from ${c[1]![0]} to ${c[1]![1]}.`,
      cites: [at(c, 0, 0), at(c, 0, 1), at(c, 1, 0), at(c, 1, 1)],
    }),
    wrong: (c) => [
      {
        as: 'misread',
        slip: 'rw_misread_data',
        text: `in a week, those who had said the poem aloud fell from ${c[0]![0]} lines to ${c[0]![1]}, while those who had copied it fell from ${c[1]![0]} to ${c[1]![1]}.`,
        cites: [[1, 0, c[0]![0]!], [1, 1, c[0]![1]!], [0, 0, c[1]![0]!], [0, 1, c[1]![1]!]],
        why: `The rows are swapped: the fall from ${c[0]![0]} to ${c[0]![1]} belongs to the members who had copied the poem.`,
      },
      {
        as: 'true',
        slip: 'rw_true_not_relevant',
        close: true,
        text: `a week later, those who had said the poem aloud still knew ${c[1]![1]} of the 20 lines, while those who had copied it by hand knew only ${c[0]![1]}.`,
        cites: [at(c, 0, 1), at(c, 1, 1)],
        other: [20],
        why: 'This gives the end of the week only, so it cannot show how much either group had lost or how the two had started.',
      },
      {
        as: 'true',
        slip: 'rw_true_not_relevant',
        close: true,
        text: `on the same evening, those who had copied the poem by hand knew ${c[0]![0]} of the 20 lines, while those who had said it aloud knew ${c[1]![0]}.`,
        cites: [at(c, 0, 0), at(c, 1, 0)],
        other: [20],
        why: 'This shows that saying the poem aloud gave no better start, but it says nothing about how much was lost afterward.',
      },
    ],
    solution: (c) => [
      'The conclusion makes two points: no better start, and a slower loss.',
      'A start needs the first test, and a loss needs both tests, so all four numbers have to be there.',
      `Those who copied go from ${c[0]![0]} to ${c[0]![1]}, and those who said it aloud start no higher, at ${c[1]![0]}, but end at ${c[1]![1]}.`,
    ],
  },

  // -------------------------------------------------------------------------------------------------------------
  // Test, level 1
  // -------------------------------------------------------------------------------------------------------------
  {
    id: 'rw-coeq-0005',
    key: 'bird-feeder-seeds',
    v: 2,
    pool: 'test',
    level: 1,
    picture: {
      kind: 'bar',
      title: 'Visits to Four Bird Feeders in One Week',
      xLabel: 'Seed in the feeder',
      yLabel: 'Number of visits',
      rows: ['Sunflower', 'Millet', 'Thistle', 'Corn'],
      columns: ['Finches', 'Sparrows'],
      y: { min: 0, max: 90, step: 10 },
    },
    text: 'A science class hung four feeders outside its window, each with a different kind of seed. For a week, students counted the visits that finches and sparrows made to each feeder. The class concluded that the finches liked sunflower seed best. For example, ______',
    draw: (rng) => {
      const low = rng.shuffle([10, 20])
      return [
        [steps(rng, 70, 80, 10), 50],
        [30, steps(rng, 70, 90, 10)],
        [40, low[0]!],
        [low[1]!, 60],
      ]
    },
    claim: (c) => c.every((r, i) => i === 0 || c[0]![0]! - r[0]! >= 20),
    needs: [[0, 0]],
    right: (c) => ({
      text: `finches made ${c[0]![0]} visits to the sunflower feeder and no more than ${c[2]![0]} visits to any other feeder.`,
      cites: [at(c, 0, 0), at(c, 2, 0)],
      holds: Math.max(c[1]![0]!, c[2]![0]!, c[3]![0]!) === c[2]![0],
    }),
    wrong: (c) => [
      {
        as: 'misread',
        slip: 'rw_misread_data',
        text: `finches made ${c[1]![1]} visits to the millet feeder and no more than ${c[3]![1]} visits to any other feeder.`,
        cites: [[1, 0, c[1]![1]!], [3, 0, c[3]![1]!]],
        why: `These are the bars for sparrows, and finches made only ${c[1]![0]} visits to the millet feeder.`,
      },
      {
        as: 'true',
        slip: 'rw_true_not_relevant',
        text: `sparrows made ${c[1]![1]} visits to the millet feeder and no more than ${c[3]![1]} visits to any other feeder.`,
        cites: [at(c, 1, 1), at(c, 3, 1)],
        holds: Math.max(c[0]![1]!, c[2]![1]!, c[3]![1]!) === c[3]![1],
        why: 'This is true, but it tells which seed the sparrows liked best, and the conclusion is about finches.',
      },
      {
        as: 'misread',
        slip: 'rw_misread_data',
        text: `sparrows made ${c[0]![0]} visits to the sunflower feeder and no more than ${c[2]![0]} visits to any other feeder.`,
        cites: [[0, 1, c[0]![0]!], [2, 1, c[2]![0]!]],
        why: `These are the bars for finches, and sparrows made only ${c[0]![1]} visits to the sunflower feeder.`,
      },
    ],
    solution: (c) => [
      'The conclusion is about finches, and it says that one seed came first with them.',
      'So the example has to set their visits to the sunflower feeder against their visits to the others.',
      `For finches, the sunflower bar stands at ${c[0]![0]}, and their next highest bar stands at ${c[2]![0]}.`,
    ],
  },
  {
    id: 'rw-coeq-0006',
    key: 'library-audiobook-loans',
    v: 2,
    pool: 'test',
    level: 1,
    picture: {
      kind: 'table',
      title: 'Items Lent by a Town Library in March',
      corner: 'Item',
      rows: ['Audiobooks', 'Films on disc', 'Magazines'],
      columns: ['Year 1', 'Year 2', 'Year 3', 'Year 4'],
    },
    text: 'A town library looked back at four years of loans. It counted the audiobooks, the films on disc, and the magazines that it had lent in March of each year. The library concluded that the loans of audiobooks had more than doubled in that time. For example, ______',
    draw: (rng) => {
      const first = rng.int(112, 138)
      const films = rng.int(342, 388)
      const magazines = rng.int(291, 312)
      return [
        [first, first + rng.int(22, 34), first + rng.int(58, 72), 2 * first + rng.int(24, 45)],
        [films, films - rng.int(41, 58), films - rng.int(97, 118), films - rng.int(168, 189)],
        [magazines, magazines + rng.int(-9, 9), magazines + rng.int(-9, 9), magazines + rng.int(-9, 9)],
      ]
    },
    claim: (c) => c[0]![3]! > 2.15 * c[0]![0]! && c[0]![2]! < 1.8 * c[0]![0]!,
    needs: [[0, 0], [0, 3]],
    right: (c) => ({ text: `the library lent ${c[0]![0]} audiobooks in year 1 and ${c[0]![3]} in year 4.`, cites: [at(c, 0, 0), at(c, 0, 3)] }),
    wrong: (c) => [
      {
        as: 'misread',
        slip: 'rw_misread_data',
        text: `the library lent ${c[0]![0]} audiobooks in year 1 and ${c[0]![2]} in year 4.`,
        cites: [at(c, 0, 0), [0, 3, c[0]![2]!]],
        why: `The number ${c[0]![2]} stands in the column for year 3, and the column for year 4 has ${c[0]![3]}.`,
      },
      {
        as: 'true',
        slip: 'rw_true_not_relevant',
        text: `the library lent ${c[1]![0]} films on disc in year 1 and ${c[1]![3]} in year 4.`,
        cites: [at(c, 1, 0), at(c, 1, 3)],
        why: 'These numbers stand in the row for films, and they go down.',
      },
      {
        as: 'misread',
        slip: 'rw_misread_data',
        text: `the library lent ${c[1]![0]} films on disc in year 1 and ${c[1]![2]} in year 4.`,
        cites: [at(c, 1, 0), [1, 3, c[1]![2]!]],
        why: `The number ${c[1]![2]} stands in the column for year 3, and the conclusion is about audiobooks and not about films.`,
      },
    ],
    solution: (c) => [
      'The conclusion is about audiobooks, and "doubled in that time" compares the last year with the first.',
      'So the example needs the row for audiobooks, with the numbers for year 1 and for year 4.',
      `The row begins with ${c[0]![0]} and ends with ${c[0]![3]}, which is more than twice as many.`,
    ],
  },
  {
    id: 'rw-coeq-0007',
    key: 'reading-club-votes',
    v: 2,
    pool: 'test',
    level: 1,
    picture: {
      kind: 'bar',
      title: 'Votes for the Next Book in Two Reading Clubs',
      xLabel: 'Kind of book',
      yLabel: 'Number of votes',
      rows: ['Mystery', 'Biography', 'Poetry', 'Science fiction'],
      columns: ['Teenagers', 'Adults'],
      y: { min: 0, max: 45, step: 5 },
    },
    text: 'A library runs two reading clubs, one for teenagers and one for adults. It asked the members which kind of book they wanted to read next, and each member had one vote. The librarian concluded that the two clubs did not have the same favorite. For example, ______',
    draw: (rng) => {
      const middle = rng.shuffle([15, 20, 25])
      const top = rng.shuffle([35, 40, 45])
      return [
        [middle[0]!, top[0]!],
        [middle[1]!, 30],
        [5, 10],
        [top[1]!, middle[2]!],
      ]
    },
    claim: (c) => c.every((r, i) => (i === 3 || c[3]![0]! - r[0]! >= 10) && (i === 0 || c[0]![1]! - r[1]! >= 5)),
    needs: [[3, 0], [0, 1]],
    right: (c) => ({
      text: `teenagers gave the most votes, ${c[3]![0]}, to science fiction, but adults gave the most, ${c[0]![1]}, to mystery.`,
      cites: [at(c, 3, 0), at(c, 0, 1)],
      holds: c.every((r, i) => (i === 3 || r[0]! < c[3]![0]!) && (i === 0 || r[1]! < c[0]![1]!)),
    }),
    wrong: (c) => [
      {
        as: 'misread',
        slip: 'rw_misread_data',
        text: `teenagers gave the most votes, ${c[0]![1]}, to mystery, but adults gave the most, ${c[3]![0]}, to science fiction.`,
        cites: [[0, 0, c[0]![1]!], [3, 1, c[3]![0]!]],
        holds: false,
        why: 'The two clubs are swapped: science fiction came first with the teenagers, and mystery came first with the adults.',
      },
      {
        as: 'true',
        slip: 'rw_true_not_relevant',
        text: `teenagers gave ${c[1]![0]} votes to biography, while adults gave ${c[1]![1]}, and neither club gave the most votes to it.`,
        cites: [at(c, 1, 0), at(c, 1, 1)],
        holds: c[1]![0]! < c[3]![0]! && c[1]![1]! < c[0]![1]!,
        why: 'This is true, but it is about a kind of book that was not the favorite of either club.',
      },
      {
        as: 'misread',
        slip: 'rw_misread_data',
        text: `teenagers gave ${c[1]![1]} votes to biography, while adults gave ${c[1]![0]}, and neither club gave the most votes to it.`,
        cites: [[1, 0, c[1]![1]!], [1, 1, c[1]![0]!]],
        why: 'The two clubs are swapped here, and biography was not the favorite of either one.',
      },
    ],
    solution: (c) => [
      'Two different favorites means that the highest bar of one club stands over another kind of book than the highest bar of the other.',
      'So the example has to say which kind of book came first in each club.',
      `Teenagers gave ${c[3]![0]} votes to science fiction, and adults gave ${c[0]![1]} to mystery.`,
    ],
  },

  // -------------------------------------------------------------------------------------------------------------
  // Test, level 2
  // -------------------------------------------------------------------------------------------------------------
  {
    id: 'rw-coeq-0008',
    key: 'bus-timetable-districts',
    v: 1,
    pool: 'test',
    level: 2,
    picture: {
      kind: 'bar',
      title: 'Morning Bus Riders in Four Districts',
      xLabel: 'District',
      yLabel: 'Number of riders',
      rows: ['Hillcrest', 'Riverside', 'Old Town', 'Station Road'],
      columns: ['Before the change', 'After the change'],
      y: { min: 0, max: 200, step: 20 },
    },
    text: 'A town drew up a new bus timetable in the hope of filling its buses. Riders were counted on one weekday morning before the change and on another a month after it. More people rode in most districts, but a member of the town council concluded that the new timetable had not suited everyone. For example, ______',
    draw: (rng) => [
      [steps(rng, 40, 60, 20), 100],
      [rng.pick([170, 190]), rng.pick([90, 110])],
      [80, steps(rng, 140, 160, 20)],
      [120, steps(rng, 180, 200, 20)],
    ],
    claim: (c) => c[1]![0]! - c[1]![1]! >= 60 && [0, 2, 3].every((i) => c[i]![1]! - c[i]![0]! >= 40),
    needs: [[1, 0], [1, 1]],
    right: (c) => ({ text: `the number of riders in Riverside went from ${c[1]![0]} before the change to ${c[1]![1]} after it.`, cites: [at(c, 1, 0), at(c, 1, 1)] }),
    wrong: (c) => [
      {
        as: 'true',
        slip: 'rw_true_not_relevant',
        close: true,
        text: `after the change, Riverside had ${c[1]![1]} riders, which is fewer than the ${c[2]![1]} riders in Old Town.`,
        cites: [at(c, 1, 1), at(c, 2, 1)],
        holds: c[1]![1]! < c[2]![1]!,
        why: 'This is true, but without the number from before the change it cannot show that Riverside lost riders.',
      },
      {
        as: 'true',
        slip: 'rw_true_not_relevant',
        text: `the number of riders in Hillcrest went from ${c[0]![0]} before the change to ${c[0]![1]} after it.`,
        cites: [at(c, 0, 0), at(c, 0, 1)],
        why: 'This is true, but the riders in Hillcrest increased, so it does not show a district that the timetable failed to suit.',
      },
      {
        as: 'misread',
        slip: 'rw_misread_data',
        text: `the number of riders in Station Road went from ${c[3]![1]} before the change to ${c[3]![0]} after it.`,
        cites: [[3, 0, c[3]![1]!], [3, 1, c[3]![0]!]],
        why: `The two bars are swapped: Station Road had ${c[3]![0]} riders before the change and ${c[3]![1]} after it.`,
      },
    ],
    solution: (c) => [
      'The word "but" sets the conclusion against the districts that gained riders, so look for one that did not.',
      'A loss needs two numbers for the same district: one from before the change and one from after it.',
      `Riverside is the only district whose second bar is lower, and it goes from ${c[1]![0]} to ${c[1]![1]}.`,
    ],
  },
  {
    id: 'rw-coeq-0009',
    key: 'soaking-dried-beans',
    v: 2,
    pool: 'test',
    level: 2,
    picture: {
      kind: 'table',
      title: 'Minutes of Cooking Until Soft',
      corner: 'Food',
      rows: ['Chickpeas', 'Black beans', 'Lentils'],
      columns: ['Not soaked', 'Soaked overnight'],
    },
    text: 'A cooking club timed how long dried chickpeas, black beans, and lentils took to become soft, with and without a night in cold water first. Since soaking has to be planned a day ahead, the members wanted to know whether it was worth the trouble. The answer, they concluded, depended on what they were cooking. For example, ______',
    draw: (rng) => [
      [rng.int(110, 126), rng.int(66, 76)],
      [rng.int(86, 98), rng.int(52, 62)],
      [rng.int(24, 28), rng.int(19, 22)],
    ],
    claim: (c) => c[0]![0]! - c[0]![1]! >= 38 && c[1]![0]! - c[1]![1]! >= 28 && c[2]![0]! - c[2]![1]! <= 7,
    needs: [[0, 0], [0, 1], [2, 0], [2, 1]],
    right: (c) => ({
      text: `soaking cut the time for chickpeas from ${c[0]![0]} minutes to ${c[0]![1]} but the time for lentils only from ${c[2]![0]} to ${c[2]![1]}.`,
      cites: [at(c, 0, 0), at(c, 0, 1), at(c, 2, 0), at(c, 2, 1)],
    }),
    wrong: (c) => [
      {
        as: 'misread',
        slip: 'rw_misread_data',
        text: `soaking cut the time for chickpeas only from ${c[0]![0]} minutes to ${c[1]![0]} but the time for lentils from ${c[1]![1]} to ${c[2]![1]}.`,
        cites: [at(c, 0, 0), [0, 1, c[1]![0]!], [2, 0, c[1]![1]!], at(c, 2, 1)],
        why: `Two numbers come from the row for black beans: soaked chickpeas took ${c[0]![1]} minutes, and lentils that were not soaked took ${c[2]![0]}.`,
      },
      {
        as: 'true',
        slip: 'rw_true_not_relevant',
        close: true,
        text: `soaking shortened the cooking of every food in the table, and the time for black beans went down by ${c[1]![0]! - c[1]![1]!} minutes.`,
        cites: [],
        other: [c[1]![0]! - c[1]![1]!],
        holds: c.every((r) => r[1]! < r[0]!),
        why: 'This is true, but it says that soaking helped every time, so nothing here depends on what was cooked.',
      },
      {
        as: 'true',
        slip: 'rw_true_not_relevant',
        text: `the longest time in the table is ${c[0]![0]} minutes and the shortest is ${c[2]![1]}, so the foods took very different times to become soft.`,
        cites: [at(c, 0, 0), at(c, 2, 1)],
        holds: Math.max(...c.flat()) === c[0]![0] && Math.min(...c.flat()) === c[2]![1],
        why: 'This is true, but it sets one food against another and does not show how much time soaking saved for either.',
      },
    ],
    solution: (c) => [
      'If the answer depends on the food, soaking must save much time for one food and little for another.',
      'So the example needs both columns for two foods, and the two savings have to differ.',
      `Chickpeas go from ${c[0]![0]} to ${c[0]![1]} and lentils from ${c[2]![0]} to ${c[2]![1]}, which is a large saving beside a small one.`,
    ],
  },
  {
    id: 'rw-coeq-0010',
    key: 'river-town-directories',
    v: 4,
    pool: 'test',
    level: 2,
    picture: {
      kind: 'table',
      title: 'Workers Listed in the Town Directory',
      corner: 'Kind of worker',
      rows: ['Boatbuilders', 'Railroad workers', 'Shoemakers', 'Store clerks'],
      columns: ['1880', '1900', '1920'],
    },
    text: 'A river town was joined to a railroad line in the 1870s. To see how work in the town changed after that, a history class counted four kinds of workers in old directories. The class concluded that the railroad had made work of two kinds: for the people it hired and for those who sold the goods that it brought in. For example, ______',
    draw: (rng) => [
      [rng.int(78, 92), rng.int(51, 57), rng.int(17, 21)],
      [rng.int(9, 12), rng.int(44, 49), rng.int(94, 106)],
      [rng.int(66, 76), rng.int(40, 43), rng.int(23, 27)],
      [rng.int(13, 16), rng.int(33, 37), rng.int(59, 65)],
    ],
    claim: (c) => c[1]![2]! - c[1]![0]! >= 40 && c[3]![2]! - c[3]![0]! >= 40,
    needs: [[1, 0], [1, 2], [3, 0], [3, 2]],
    right: (c) => ({
      text: `from 1880 to 1920, the railroad workers went from ${c[1]![0]} to ${c[1]![2]}, and the store clerks went from ${c[3]![0]} to ${c[3]![2]}.`,
      cites: [at(c, 1, 0), at(c, 1, 2), at(c, 3, 0), at(c, 3, 2)],
    }),
    // Each kind of worker stands in two choices, so that no pair stands out: two gains, two losses, and two of one each.
    wrong: (c) => [
      {
        as: 'true',
        slip: 'rw_true_not_relevant',
        close: true,
        text: `from 1880 to 1920, the boatbuilders went from ${c[0]![0]} to ${c[0]![2]}, and the railroad workers went from ${c[1]![0]} to ${c[1]![2]}.`,
        cites: [at(c, 0, 0), at(c, 0, 2), at(c, 1, 0), at(c, 1, 2)],
        why: 'This shows the work for the people that the railroad hired, but its other half is about boats, so the people who sold goods are missing.',
      },
      {
        as: 'true',
        slip: 'rw_true_not_relevant',
        close: true,
        text: `from 1880 to 1920, the shoemakers went from ${c[2]![0]} to ${c[2]![2]}, and the store clerks went from ${c[3]![0]} to ${c[3]![2]}.`,
        cites: [at(c, 2, 0), at(c, 2, 2), at(c, 3, 0), at(c, 3, 2)],
        why: 'This shows the work for the people who sold goods, but its other half is about making shoes, so the people that the railroad hired are missing.',
      },
      {
        as: 'true',
        slip: 'rw_true_not_relevant',
        text: `from 1880 to 1920, the boatbuilders went from ${c[0]![0]} to ${c[0]![2]}, and the shoemakers went from ${c[2]![0]} to ${c[2]![2]}.`,
        cites: [at(c, 0, 0), at(c, 0, 2), at(c, 2, 0), at(c, 2, 2)],
        why: 'These are two kinds of work that the town was losing, and the conclusion is about work that the railroad had made.',
      },
    ],
    solution: (c) => [
      'The conclusion names two groups with new work: the people whom the railroad hired and the people who sold goods.',
      'In the table, these are the railroad workers and the store clerks, and the example has to show that both groups grew.',
      `From 1880 to 1920, railroad workers go from ${c[1]![0]} to ${c[1]![2]}, and store clerks go from ${c[3]![0]} to ${c[3]![2]}.`,
    ],
  },

  // -------------------------------------------------------------------------------------------------------------
  // Test, level 3
  // -------------------------------------------------------------------------------------------------------------
  {
    id: 'rw-coeq-0011',
    key: 'radio-talk-reading',
    v: 3,
    pool: 'test',
    level: 3,
    picture: {
      kind: 'table',
      title: 'Average Time to Read One Page (seconds)',
      corner: 'Kind of text',
      rows: ['Letter', 'News report'],
      columns: ['Quiet room', 'Radio talk playing'],
    },
    text: 'A class timed how long its members took to read one page, first in a quiet room and then, with another page of the same kind, while people talked on the radio. Some of the pages came from letters and others from news reports. The kind of page that needed more time in the quiet room, the class concluded, was not the kind that the talk slowed down. For example, ______',
    draw: (rng) => {
      const letter = rng.int(88, 93)
      const report = rng.int(68, 74)
      return [
        [letter, letter + rng.int(1, 2)],
        [report, report + rng.int(29, 34)],
      ]
    },
    claim: (c) => c[0]![0]! - c[1]![0]! >= 14 && c[0]![1]! - c[0]![0]! <= 2 && c[1]![1]! - c[1]![0]! >= 28 && c[1]![1]! - c[0]![1]! >= 3,
    needs: [[0, 0], [0, 1], [1, 0], [1, 1]],
    right: (c) => ({
      text: `with the radio on, the average time for a letter went from ${c[0]![0]} seconds to ${c[0]![1]}, while the time for a news report went from ${c[1]![0]} to ${c[1]![1]}.`,
      cites: [at(c, 0, 0), at(c, 0, 1), at(c, 1, 0), at(c, 1, 1)],
    }),
    wrong: (c) => [
      {
        as: 'misread',
        slip: 'rw_misread_data',
        text: `with the radio on, the average time for a news report went from ${c[0]![0]} seconds to ${c[0]![1]}, while the time for a letter went from ${c[1]![0]} to ${c[1]![1]}.`,
        cites: [[1, 0, c[0]![0]!], [1, 1, c[0]![1]!], [0, 0, c[1]![0]!], [0, 1, c[1]![1]!]],
        why: `The rows are swapped: the step from ${c[1]![0]} to ${c[1]![1]} belongs to the news reports, and the letters hardly changed.`,
      },
      {
        as: 'true',
        slip: 'rw_true_not_relevant',
        close: true,
        text: `in the quiet room, readers needed ${c[0]![0]} seconds on average for a page from a letter, which is ${c[0]![0]! - c[1]![0]!} seconds more than they needed for a news report.`,
        cites: [at(c, 0, 0)],
        other: [c[0]![0]! - c[1]![0]!],
        holds: c[0]![0]! > c[1]![0]!,
        why: 'This shows which kind of page needed more time in the quiet room, but nothing in it tells what the talk did to either kind.',
      },
      {
        as: 'true',
        slip: 'rw_true_not_relevant',
        close: true,
        text: `with the radio on, readers needed ${c[1]![1]} seconds on average for a page from a news report, which is ${c[1]![1]! - c[0]![1]!} seconds more than they needed for a letter.`,
        cites: [at(c, 1, 1)],
        other: [c[1]![1]! - c[0]![1]!],
        holds: c[1]![1]! > c[0]![1]!,
        why: 'Without the times from the quiet room, this cannot show that the talk was the reason, or that the letters had been the slower pages before.',
      },
    ],
    solution: (c) => [
      'The conclusion compares two things: which kind of page took longer in the quiet room, and which kind was slowed down by the talk.',
      'To be slowed down is to go from one time to a longer one, so both times are needed for both kinds of page.',
      `Letters took longer in the quiet room, ${c[0]![0]} seconds against ${c[1]![0]}, but only the news reports were slowed, from ${c[1]![0]} to ${c[1]![1]}.`,
    ],
  },
  {
    id: 'rw-coeq-0012',
    key: 'evening-craft-courses',
    v: 2,
    pool: 'test',
    level: 3,
    picture: {
      kind: 'bar',
      title: 'People in Three Evening Courses',
      xLabel: 'Course',
      yLabel: 'Number of people',
      rows: ['Pottery', 'Bookbinding', 'Weaving'],
      columns: ['Signed up', 'Finished'],
      y: { min: 0, max: 100, step: 10 },
    },
    text: 'At the end of the year, the director of an evening school praised the pottery course, which more people had finished than any other. A teacher who looked at the same graph was less impressed. The course that had the most people left at the end, she argued, was not the one that did best at keeping the people who joined it. For example, ______',
    draw: (rng) => {
      const weaving = steps(rng, 25, 30, 5)
      return [
        [steps(rng, 85, 95, 5), steps(rng, 50, 55, 5)],
        [steps(rng, 75, 80, 5), 35],
        [weaving, weaving - 5],
      ]
    },
    claim: (c) => {
      const kept = c.map((r) => r[1]! / r[0]!)
      return kept[2]! >= 0.8 && kept[0]! <= 0.65 && kept[0]! - kept[1]! >= 0.08 && c[0]![1]! - c[1]![1]! >= 15
    },
    needs: [[0, 0], [0, 1], [2, 0], [2, 1]],
    right: (c) => ({
      text: `${c[2]![1]} of the ${c[2]![0]} people who signed up for weaving finished it, but only ${c[0]![1]} of the ${c[0]![0]} who signed up for pottery did.`,
      cites: [at(c, 2, 1), at(c, 2, 0), at(c, 0, 1), at(c, 0, 0)],
    }),
    wrong: (c) => [
      {
        as: 'true',
        slip: 'rw_true_not_relevant',
        close: true,
        text: `${c[0]![1]} of the ${c[0]![0]} people who signed up for pottery finished it, but only ${c[1]![1]} of the ${c[1]![0]} who signed up for bookbinding did.`,
        cites: [at(c, 0, 1), at(c, 0, 0), at(c, 1, 1), at(c, 1, 0)],
        why: 'This is a fair comparison, but pottery kept a larger part of its people than bookbinding did, so it does not help the teacher.',
      },
      {
        as: 'true',
        slip: 'rw_true_not_relevant',
        close: true,
        text: `${c[0]![1]} people finished the pottery course, while ${c[1]![1]} people finished the bookbinding course and only ${c[2]![1]} finished weaving.`,
        cites: [at(c, 0, 1), at(c, 1, 1), at(c, 2, 1)],
        why: "This repeats the director's point, and without the numbers who signed up it cannot show how well a course kept its people.",
      },
      {
        as: 'misread',
        slip: 'rw_misread_data',
        text: `${c[0]![1]} of the ${c[1]![0]} people who signed up for bookbinding finished it, but only ${c[2]![1]} of the ${c[0]![0]} who signed up for pottery did.`,
        cites: [[1, 1, c[0]![1]!], at(c, 1, 0), [0, 1, c[2]![1]!], at(c, 0, 0)],
        why: `The numbers who finished are in the wrong places: ${c[0]![1]} belongs to pottery, and ${c[2]![1]} belongs to weaving.`,
      },
    ],
    solution: (c) => [
      'The course with the most people left is pottery, and the teacher says that another course kept its people better.',
      'Keeping people is a matter of how many of those who signed up also finished, so both bars are needed for each course.',
      `Weaving kept ${c[2]![1]} of ${c[2]![0]}, at least four out of every five, while pottery kept ${c[0]![1]} of ${c[0]![0]}, not even two out of three.`,
    ],
  },
  {
    id: 'rw-coeq-0013',
    key: 'swift-nest-boxes',
    v: 2,
    pool: 'test',
    level: 3,
    picture: {
      kind: 'line',
      title: 'Swift Nests Counted in One Town',
      xLabel: 'Year',
      yLabel: 'Number of nests',
      rows: ['1', '2', '3', '4', '5', '6', '7'],
      columns: ['Nests'],
      y: { min: 0, max: 50, step: 5 },
    },
    text: 'Each summer for seven years, a bird club counted the swift nests in its town. In the spring of year 5, members put nest boxes on several houses, and the count went on climbing. The club was careful all the same: the boxes, its report argued, did not deserve all the credit, since the recovery was under way before they went up. For example, ______',
    draw: (rng) => [[steps(rng, 5, 10, 5)], [15], [20], [steps(rng, 25, 30, 5)], [35], [40], [steps(rng, 45, 50, 5)]],
    claim: (c) => c[3]![0]! - c[0]![0]! >= 15,
    needs: [[0, 0], [3, 0]],
    right: (c) => ({ text: `the count rose from ${c[0]![0]} nests in year 1 to ${c[3]![0]} nests in year 4.`, cites: [at(c, 0, 0), at(c, 3, 0)] }),
    wrong: (c) => [
      {
        as: 'misread',
        slip: 'rw_misread_data',
        text: `the count rose from ${c[2]![0]} nests in year 1 to ${c[3]![0]} nests in year 4.`,
        cites: [[0, 0, c[2]![0]!], at(c, 3, 0)],
        why: `The line stands at ${c[2]![0]} in year 3, and in year 1 it stands at ${c[0]![0]}.`,
      },
      {
        as: 'true',
        slip: 'rw_weakens',
        close: true,
        text: `the count rose from ${c[4]![0]} nests in year 5 to ${c[6]![0]} nests in year 7.`,
        cites: [at(c, 4, 0), at(c, 6, 0)],
        why: 'This rise came after the boxes went up, so it speaks for the boxes and not for a recovery that was already under way.',
      },
      {
        as: 'true',
        slip: 'rw_true_not_relevant',
        close: true,
        text: `the count stood at ${c[3]![0]} nests in year 4, the last summer before the boxes.`,
        cites: [at(c, 3, 0)],
        why: 'This is the right moment, but a single count cannot show that the number of nests was rising.',
      },
    ],
    solution: (c) => [
      'The deciding words are "before they went up": the boxes came in the spring of year 5, so only years 1 to 4 count.',
      '"Under way" means that the number was already rising, so two of those years have to be compared.',
      `Between year 1 and year 4, the count goes from ${c[0]![0]} to ${c[3]![0]}.`,
    ],
  },
]

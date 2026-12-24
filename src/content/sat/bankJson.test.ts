import { describe, expect, it } from 'vitest'
import { bankItem } from './build'
import { bankText, readBank, type BankRow } from './bankJson'
import { satBankPlugin, shipBank } from './bankShip'
import { bankRowProblems } from './testkit'
import wic from './items/rw/bank/rw.wic.1.json'
import coe from './items/rw/bank/rw.coe-data.1.json'

const rows = (file: unknown) => structuredClone(file) as BankRow[]
/** Two made-up rows that nobody has reviewed: the rows of the bank have their reviews. */
const unread = (): [BankRow, BankRow] => {
  const row = (id: string, topicKey: string, word: string): BankRow => ({
    id, v: 1, section: 'rw', domain: 'craft', skill: 'rw.wic', difficulty: 2, format: 'mc', pool: 'practice',
    topic: 'science', topicKey, truth: 'fact',
    stimulus: { kind: 'text', text: `The ${word} on the shelf was ______: it had not moved in years.` },
    question: 'Which word or phrase fits the blank best, judging by the rest of the text?',
    choices: [
      { text: 'still', right: true },
      { text: 'loud', slip: 'rw_word_off_topic', why: 'The text says nothing about a sound.' },
      { text: 'restless', slip: 'rw_word_opposite', why: 'It had not moved in years.' },
      { text: 'heavy', slip: 'rw_word_off_topic', why: 'The text says nothing about its weight.' },
    ],
    solution: ['Look at what follows the colon.', 'What has not moved is still.'],
    facts: [{ claim: 'A made-up claim.', source: 'NIST', status: 'made up' }],
  })
  return [row('rw-wic-9001', 'made-up-clock', 'clock'), row('rw-wic-9002', 'made-up-globe', 'globe')]
}
const passed = (row: BankRow, v = row.v): BankRow => ({ ...row, review: { status: 'passed', v, blind: [{ reader: 'r1' }] } })

describe('readBank', () => {
  it('waits for the review, and for a new one when the row was edited after it', () => {
    const [a, b] = unread()
    expect(readBank([a, b])).toMatchObject({ skill: 'rw.wic', items: [], waiting: ['rw-wic-9001', 'rw-wic-9002'], problems: [] })
    expect(readBank([passed(a), passed({ ...b, v: 2 }, 1)]).items.map((i) => i.id)).toEqual(['rw-wic-9001'])
    expect(readBank([a, b], { drafts: true }).items).toHaveLength(2)
  })

  it('turns a row into an item: gap, underline, lead, family', () => {
    const [a, b] = readBank(wic, { drafts: true }).items
    expect(a).toMatchObject({ id: 'rw-wic-0001', version: 1, level: 2, pool: 'practice', family: 'inka-khipu', format: 'mc' })
    expect(a!.stimulus[0]).toMatchObject({ kind: 'text', text: expect.stringContaining('anything but {blank}:') })
    expect(b!.stimulus).toEqual([{ kind: 'text', lead: 'This is from a short story written for this app.', text: expect.stringMatching(/^Mr\. Adeyemi was \{u\}sparing\{\/u\} with praise/) }])
  })

  it('draws tables, line graphs and bar graphs, before the text about them', () => {
    const [table, line] = readBank(coe, { drafts: true }).items
    expect(table!.stimulus.map((s) => s.kind)).toEqual(['figure', 'text'])
    expect(table!.stimulus[0]).toMatchObject({ figure: { kind: 'table', spec: { rowHeads: true, rows: [['North garden', '28', '15'], ['South garden', '19', '17'], ['East garden', '31', '30']] } } })
    expect(line!.stimulus[0]).toMatchObject({
      figure: { kind: 'chart', spec: { kind: 'line', x: { min: 1, max: 5, step: 1 }, y: { min: 0, max: 50, step: 10 }, ariaLabel: expect.stringContaining('Radios: 1, 8; 2, 15') } },
    })
    // Named categories have no place on a line's axis.
    const named = rows(coe)[1]!
    if (named.stimulus.kind !== 'line') throw new Error('the second row is the line graph')
    named.stimulus.chart.categories = ['A', 'B', 'C', 'D', 'E']
    expect(readBank([named], { drafts: true }).items[0]!.stimulus[0]).toMatchObject({
      figure: { kind: 'chart', spec: { kind: 'bar', series: ['Bicycles', 'Radios'], bars: [{ label: 'A', values: [40, 8] }, {}, {}, {}, {}] } },
    })
  })

  it('reads the writer’s markup', () => {
    expect(bankText('*Mules and Men* cost $5 ______ now')).toBe('{i}Mules and Men{/i} cost {$}5 {blank} now')
  })

  it('names the row and the field that is wrong, and leaves the row out', () => {
    const said = (change: (r: BankRow) => void) => {
      const [row] = rows(wic)
      change(row!)
      const read = readBank([row], { drafts: true })
      expect(read.items).toEqual([])
      return read.problems.join('\n')
    }
    expect(said((r) => delete r.choices[1]!.slip)).toMatch(/rw-wic-0001: choice "meticulous": no slip/)
    expect(said((r) => (r.choices[1]!.right = true))).toMatch(/2 right and 2 wrong/)
    expect(said((r) => (r.stimulus = { kind: 'text', text: 'the cat and the dog', underline: 'the' }))).toMatch(/"the" is in the text 2 times/)
    expect(said((r) => Object.assign(r, { difficulty: 4 }))).toMatch(/difficulty: 1, 2 or 3/)
    expect(said((r) => Object.assign(r, { skill: 'rw.nope' }))).toMatch(/skill "rw.nope": use one of/)
    expect(said((r) => Object.assign(r, { stimulus: { kind: 'table', text: 'x' } }))).toMatch(/could not be read/)
    expect(readBank({}).problems[0]).toMatch(/a list of rows/)
  })
})

describe('bankRowProblems', () => {
  it('holds a row to the guide', () => {
    const said = (change: (r: BankRow) => void) => {
      const [row] = rows(wic)
      change(row!)
      return bankRowProblems(row!).join('\n')
    }
    expect(said(() => {})).toBe('')
    expect(said((r) => (r.question = 'Which choice completes the text?'))).toMatch(/not one of the standard questions/)
    expect(said((r) => (r.facts = []))).toMatch(/facts is empty/)
    expect(said((r) => (r.id = 'rw-cid-0001'))).toMatch(/id: rw-wic-/)
    expect(said((r) => (r.choices[1]!.why = 'It is not. The clue says so.'))).toMatch(/one sentence only/)
    expect(said((r) => (r.solution[0] = 'The gap is _____ here.'))).toMatch(/exactly six underscores/)
  })
})

describe('what the build ships', () => {
  it('is only the passed rows, without facts, review, truth and topic, and they give the same items', () => {
    const [a, b] = unread()
    const shipped = shipBank([passed(a), b])
    expect(shipped.map((r) => r.id)).toEqual(['rw-wic-9001'])
    expect(JSON.stringify(shipped)).not.toMatch(/facts|review|NIST|truth|"topic"/)
    expect(readBank(shipped).items).toEqual(readBank([passed(a)]).items)
    const built = JSON.stringify(readBank(shipped).items.map((i) => bankItem('rw.wic', i, 1)))
    expect(built).not.toMatch(/facts|review|NIST/)
  })

  it('goes through the build plugin, which touches the bank files only', () => {
    const plugin = satBankPlugin()
    const [a, b] = unread()
    const code = JSON.stringify([passed(a), b])
    // In development and in the tests the files stay whole; how many passed rows practice can draw is there either way.
    const bank = '/x/src/content/sat/items/rw/bank/rw.wic.1.json'
    plugin.configResolved({ command: 'serve' })
    expect(plugin.transform(code, bank)).toBeNull()
    expect(plugin.transform(code, `${bank}?passed`)!.code).toBe('1')
    plugin.configResolved({ command: 'build' })
    expect(plugin.transform(code, `${bank}?passed`)!.code).toBe('1')
    expect(JSON.parse(plugin.transform(code, 'C:\\x\\src\\content\\sat\\items\\rw\\bank\\rw.wic.1.json')!.code)).toHaveLength(1)
    expect(plugin.transform(code, '/x/src/other.json')).toBeNull()
  })
})

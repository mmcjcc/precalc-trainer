// @vitest-environment jsdom
// The ways a student types an answer in the chemistry lessons: right ones that must count, wrong ones that must not.
// The "finding" rows are typed on the real screen; the rest go to the checker each screen calls.
import { cleanup, fireEvent, render } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, describe, expect, it } from 'vitest'
import { generateProblem } from '@/content'
import { gradeCbStage } from '@/content/modules/covalentBonding'
import { gradeLightAnswer } from '@/content/modules/electrons/grade'
import { gradeIbStage } from '@/content/modules/ionicBonding'
import { gradeMoStage } from '@/content/modules/moles'
import { gradeNmStage } from '@/content/modules/nomenclature'
import { gradePtStage } from '@/content/modules/periodic'
import { gradeQnStage } from '@/content/modules/quantumNumbers'
import { gradeRxStage } from '@/content/modules/reactions'
import { gradeSigFigAnswer } from '@/engine'
import type { ModuleId } from '@/shared/types'
import { problemPath } from '@/problem/url'
import { resetStoreForTests, useStore } from '@/store'
import { ProblemPage } from '../Problem'

afterEach(cleanup)

interface Stage {
  id: string
  kind: string
  answerText: string
  choices?: { text: string }[]
}
type Judge = (answer: unknown, stage: string, text: string) => { verdict: string }
const JUDGES: Partial<Record<ModuleId, Judge>> = {
  quantumNumbers: gradeQnStage as unknown as Judge,
  periodic: gradePtStage as unknown as Judge,
  ionicNames: gradeNmStage as unknown as Judge,
  molecularAcids: gradeNmStage as unknown as Judge,
  ionicBonding: gradeIbStage as unknown as Judge,
  covalentBonding: gradeCbStage as unknown as Judge,
  moles: gradeMoStage as unknown as Judge,
  chemFormulas: gradeMoStage as unknown as Judge,
  sigFigs: (a, _part, text) => ({ verdict: gradeSigFigAnswer((a as { task: Parameters<typeof gradeSigFigAnswer>[0] }).task, text).status }),
  electrons: (a, _part, text) => ({ verdict: gradeLightAnswer((a as { question: Parameters<typeof gradeLightAnswer>[0] }).question, text).status }),
  reactions: gradeRxStage as unknown as Judge,
}
const stagesOf = (m: ModuleId, t: string, seed: number) => (generateProblem(m, t, seed).answer as unknown as { stages?: Stage[] }).stages ?? []

// ---- the real screen -------------------------------------------------------------------------------

function open(m: ModuleId, t: string, seed: number) {
  cleanup()
  resetStoreForTests()
  render(
    <MemoryRouter initialEntries={[problemPath(m, t, seed)]}>
      <Routes>
        <Route path="/p/:moduleId/:templateId/:seed" element={<ProblemPage />} />
      </Routes>
    </MemoryRouter>,
  )
}
/** The answer form: the last one with a Check button. */
const form = () =>
  [...document.querySelectorAll('form')].filter((f) => [...f.querySelectorAll('button[type=submit]')].some((b) => /^check/i.test((b.getAttribute('aria-label') ?? b.textContent ?? '').trim()))).at(-1)!
const finals = () => useStore.getState().events.flatMap((e) => (e.t === 'final_answer' ? [e.correct] : []))
/** How often the page says it (some words are in the question already). */
const times = (re: RegExp) => (document.body.textContent ?? '').split(re).length - 1

/** Fills the open boxes ('|' between boxes) or picks the choice, then presses Enter. */
function type(typed: string): 'right' | 'wrong' | 'sent back' {
  const before = finals().length
  const radio = [...form().querySelectorAll<HTMLInputElement>('input[type=radio]')].find((r) => r.closest('label')?.textContent?.trim() === typed)
  const boxes = [...form().querySelectorAll<HTMLInputElement>('input[type=text]')]
  if (radio) fireEvent.click(radio)
  else boxes.forEach((b, i) => fireEvent.change(b, { target: { value: typed.split('|')[i] ?? '' } }))
  fireEvent.submit(form())
  const after = finals()
  return after.length === before ? 'sent back' : after.at(-1) ? 'right' : 'wrong'
}
function openAt(m: ModuleId, t: string, seed: number, part?: string) {
  open(m, t, seed)
  for (const s of stagesOf(m, t, seed)) {
    if (part === undefined || s.id === part) return
    expect(type(s.kind === 'coefficients' ? s.answerText.replace(/ /g, '|') : s.answerText), `part ${s.id}`).toBe('right')
  }
}

// ---- what works today: parts judged one at a time --------------------------------------------------

type Row = [ModuleId, string, number, string, string[], string[]]
const ROWS: Row[] = [
  // module, type, seed, part, must be accepted, must not be
  ['sigFigs', 'sf.addsub', 1, '', ['24.0', ' 24.0 ', '2.40e1', '2.40 × 10¹'], ['24', '24.01', '-24.0']],
  ['sigFigs', 'sf.sci', 7, '', ['7.54 x 10^-2', '7.54e-2', '7.54 × 10⁻²', '7.54*10^-2'], ['0.0754', '75.4 x 10^-3', '7.54 x 10^2']],
  ['sigFigs', 'sf.round', 4, '', ['8.57 EE -2', '8.57EE-2', '8.57ee-2', '0.0857'], ['8.57 EE 2', '8.57 EE', '8.57 E E -2', 'EE -2', '0.086']],
  ['electrons', 'light.energy', 7, '', ['3.81 EE -19', '3.81EE-19', '3.81 EE −19'], ['3.81 EE 19', '3.81 EE -18', '38.1 EE -19']],
  ['electrons', 'light.wavelength', 1, '', ['522', '5.22 x 10^2'], ['5.22', '52.2', '520']],
  ['electrons', 'light.energy', 7, '', ['3.81E-19', '3.81 X 10^-19', '3.81·10⁻¹⁹'], ['3.81e19', '3.810e-19', '3.81']],
  ['quantumNumbers', 'qn.count', 1, 'a', ['-3, -2, -1, 0, 1, 2, 3', '−3 −2 −1 0 1 2 3', '3, 2, 1, 0, -1, -2, -3', '-3,-2,-1,0,+1,+2,+3'], ['0, 1, 2, 3', '-2, -1, 0, 1, 2', '7']],
  ['quantumNumbers', 'qn.count', 9, 'a', ['4s,4p,4d,4f', '4s 4p 4d 4f', '4S, 4P, 4D, 4F'], ['4s, 4p, 4d', '4s, 4p, 4d, 4f, 4g']],
  ['periodic', 'pt.locate', 48, 'b', ['14', ' 14 '], ['4', '3', '13', '-14']],
  ['periodic', 'pt.locate', 5, 'c', ['p', 'P', 'p-block', 'p block'], ['s', 'd', 'g']],
  ['periodic', 'pt.valence', 8, 'a', ['4', '4.', '4 electrons'], ['14', '5', '-4']],
  ['periodic', 'pt.trends', 1, 'a', ['Ba, Ca, Be', 'ba, ca, be', 'Ba Ca Be', 'Ba > Ca > Be'], ['Be, Ca, Ba', 'Ba, Be, Ca', 'Ba, Ca']],
  ['periodic', 'pt.ions', 1, 'a', ['F-, Na+, Mg2+', 'F⁻, Na⁺, Mg²⁺', 'F-, Na+, Mg^2+', 'F− > Na+ > Mg+2'], ['Mg2+, Na+, F-', 'Na+, F-, Mg2+']],
  ['periodic', 'pt.why', 2, 'a', ['There is another shell of electrons', 'Inner electrons shield the outer electrons'], ['More protons pull on the same shell']],
  ['ionicNames', 'nm.ion', 5, 'a', ['NO3-', 'NO3^-', 'NO₃⁻', 'NO3 1-', 'NO3-1', 'NO3−'], ['NO2-', 'NO3', 'NO3+', 'NO3 2-', 'no3-']],
  ['ionicNames', 'nm.ion', 38, 'a', ['SO4^2-', 'SO42-', 'SO₄²⁻', 'SO4-2', 'SO4 2-', 'SO4(2-)', 'SO4 (2-)', 'SO4^(2-)'], ['SO3(2-)', 'SO4(2+)', 'SO4(-)', 'SO4(3-)', 'SO4(2)-', 'SO3^2-', 'SO4^2+', 'SO4-', 'SO4']],
  ['ionicNames', 'nm.ion', 2, 'a', ['sulfate', 'Sulfate', 'sulphate', 'sulfate ion'], ['sulfite', 'sulfide', 'SO4']],
  ['ionicNames', 'nm.ionicFormula', 1, 'c', ['PbSO3', 'PbSO₃', ' PbSO3 '], ['Pb2(SO3)2', 'PbSO4', 'SO3Pb', 'pbso3']],
  ['ionicNames', 'nm.ionicName', 3, 'a', ['lithium nitrate', 'Lithium Nitrate', 'lithium  nitrate'], ['lithium nitrite', 'lithium(I) nitride', 'nitrate lithium', 'lithium']],
  ['ionicNames', 'nm.ionicName', 2, 'a', ['potassium hydrogen carbonate', 'potassium bicarbonate', 'Potassium Hydrogen Carbonate'], ['potassium carbonate']],
  ['molecularAcids', 'nm.molecular', 1, 'a', ['sulfur hexafluoride', 'Sulfur Hexafluoride', 'sulphur hexafluoride'], ['sulfur fluoride', 'monosulfur hexafluoride', 'sulfur hexafluorine', 'sulfur pentafluoride']],
  ['molecularAcids', 'nm.acid', 7, 'a', ['hydrofluoric acid', 'Hydrofluoric acid'], ['fluoric acid', 'hydrogen fluoride', 'hydrofluorous acid', 'hydrofluoric']],
  ['molecularAcids', 'nm.hydrate', 5, 'a', ['Ca(NO3)2·4H2O', 'Ca(NO3)2.4H2O', 'Ca(NO3)2*4H2O', 'Ca(NO₃)₂ • 4H₂O'], ['Ca(NO3)2', 'CaNO3·4H2O', 'Ca(NO3)2·3H2O', 'Ca(NO3)2·H2O4']],
  ['ionicBonding', 'ib.valence', 1, 'a', ['5', '5.', '5 electrons'], ['3', '15', '-5']],
  ['ionicBonding', 'ib.transfer', 1, 'a', ['Rb+', 'Rb^+', 'Rb⁺', 'Rb+1', 'Rb(1+)', 'Rb(+)'], ['Rb(1-)', 'Rb(2+)', 'Rb-', 'Rb2+', 'Rb']],
  ['ionicBonding', 'ib.transfer', 1, 'c', ['2:1', '2 : 1', '2 to 1'], ['1:2', '4:2', '2']],
  ['covalentBonding', 'cb.shape', 2, 'b', ['109.5', '109.5°', '109.5 degrees'], ['90', '120', '107', '1095']],
  ['covalentBonding', 'cb.polarity', 7, 'a', ['0.3', '.30', '0.30'], ['3', '0.4', '5.62']],
  ['moles', 'mo.particles', 1, 'c', ['0.1751', '.1751', '1.751e-1', '1.751 x 10^-1'], ['0.18', '1.751', '0.5253']],
  ['moles', 'mo.molarMass', 1, 'b', ['70.90', '70.900'], ['35.45', '71', '70.9 g', '7.09']],
  ['chemFormulas', 'cf.percent', 36, 'a', ['50.0', '5.00 x 10^1'], ['50', '0.500', '49.0']],
  ['chemFormulas', 'cf.molecular', 1, 'a', ['30.03'], ['30', '180.0', '29.03']],
  ['reactions', 'rx.count', 1, 'a', ['16', '16.'], ['8', '2', '48']],
  ['reactions', 'rx.balance', 1, 'a', ['2 3 1 6'], ['1 3 1 6', '4 6 2 12', '1 1 1 1']],
  ['reactions', 'rx.predict', 2, 'b', ['CO2', 'CO₂'], ['CO', 'O2C', 'H2O', 'co2']],
]
// Every other type: its own answers are taken, another choice and plain nonsense are not.
const TYPES: [ModuleId, string[]][] = [
  ['quantumNumbers', ['qn.meaning', 'qn.allowed', 'qn.name', 'qn.shapes', 'qn.pauli']],
  ['ionicNames', ['nm.ionicFromName']],
  ['molecularAcids', ['nm.classify']],
  ['ionicBonding', ['ib.dots', 'ib.props', 'mb.sea']],
  ['covalentBonding', ['cb.electrons', 'cb.dots', 'cb.forces']],
  ['moles', ['mo.mass', 'mo.gas']],
  ['chemFormulas', ['cf.empirical']],
  ['reactions', ['rx.types', 'rx.word']],
]

describe('typed forms, by the checkers', () => {
  it.each(ROWS)('%s %s seed %i part %s', (m, t, seed, part, good, bad) => {
    const answer = generateProblem(m, t, seed).answer
    const taken = (x: string) => JUDGES[m]!(answer, part, x).verdict === 'correct'
    expect(good.filter((x) => !taken(x)), 'right, but not taken').toEqual([])
    expect(['', '?', 'hello', '12345678901234567890', ...bad].filter(taken), 'wrong, but taken').toEqual([])
  })

  it.each(TYPES.flatMap(([m, ts]) => ts.map((t): [ModuleId, string] => [m, t])))('%s %s', (m, t) => {
    for (const seed of [2, 5]) {
      const answer = generateProblem(m, t, seed).answer
      for (const s of stagesOf(m, t, seed)) {
        const taken = (x: string) => JUDGES[m]!(answer, s.id, x).verdict === 'correct'
        const other = (s.choices ?? []).map((c) => c.text).filter((x) => x !== s.answerText)
        expect(taken(s.answerText), `${seed} ${s.id} ${s.answerText}`).toBe(true)
        expect(['', '?', 'hello', '12345678901234567890', ...other].filter(taken), `${seed} ${s.id}`).toEqual([])
      }
    }
  })
})

// ---- the forms taken since, each with the wrong answers that look like it ---------------------------

type Near = [ModuleId, string, number, string, string[], string[], string[]]
const NEAR: Near[] = [
  // module, type, seed, part, counts, sent back without a mark, a counted wrong answer
  ['periodic', 'pt.locate', 48, 'b', ['14.', '14 .'], ['14.0', '1.4', '14.5'], ['13.', '4.']],
  ['periodic', 'pt.valence', 8, 'a', ['4 valence electrons', '4 electrons.'], ['4.0', '0.4', '4,0'], ['14 valence electrons', '5 electrons.']],
  ['periodic', 'pt.trends', 1, 'a', ['Ba; Ca; Be', 'Ba, Ca, Be.', 'Ba, Ca and Be', 'Ba, Ca, and Be', 'Ba and Ca and Be', 'Ba >= Ca >= Be', 'Ba then Ca then Be'], ['Ba < Ca < Be', 'Be < Ca < Ba', 'Ba > Ca < Be', 'Ba; Ca', 'Ba, Ca, Be, Be', 'Ba, Ca and Mg'], ['Be; Ca; Ba', 'Be, Ca and Ba.', 'Be > Ca > Ba', 'Ba, Be and Ca']],
  ['periodic', 'pt.trends', 2, 'a', ['He > Ne > Ge > Cs', 'He; Ne; Ge; Cs.'], ['He < Ne < Ge < Cs', 'Cs < Ge < Ne < He'], ['Cs, Ge, Ne and He', 'Cs > Ge > Ne > He']],
  ['periodic', 'pt.trends', 9, 'a', ['Li > Be > C > N', 'Li; Be; C; N.'], ['Li < Be < C < N', 'N < C < Be < Li'], ['N, C, Be and Li', 'N > C > Be > Li']],
  ['periodic', 'pt.ions', 1, 'a', ['F-; Na+; Mg2+', 'F-, Na+ and Mg2+.'], ['F- < Na+ < Mg2+'], ['Mg2+; Na+; F-', 'Mg2+ > Na+ > F-']],
  ['quantumNumbers', 'qn.count', 1, 'a', ['0, +/-1, +-2, ± 3', '±0, ±1, ±2, ±3', '{-3, -2, -1, 0, 1, 2, 3}', '-3; -2; -1; 0; 1; 2; 3.'], ['-3 to 3', '±'], ['±1, ±2, ±3', '0, ±1, ±2', '0, ±1, ±2, ±3, ±4', '0, 1, 2 and 3.']],
  ['quantumNumbers', 'qn.count', 9, 'a', ['4s; 4p; 4d; 4f', '4s, 4p, 4d, 4f, 4f'], ['s, p, d, f', '4'], ['4s, 4p and 4d', '3s, 3p, 3d and 3f']],
  ['ionicNames', 'nm.ion', 5, 'a', ['NO3-.', 'NO3 1-'], ['(NO3)-', '(NO3)^-', '(NO3)2'], ['(NO2)-', '(NO3)+', '(NO3)2-']],
  ['ionicNames', 'nm.ion', 9, 'a', ['Ag1+', 'Ag^1+', 'Ag+.'], [], ['Ag1-', 'Ag2+', 'Ag-', 'Au1+']],
  ['ionicNames', 'nm.ion', 2, 'a', ['sulfate anion', 'the sulfate ion', 'sulfate.'], ['sulfate cation', 'sulfat', 'sullfate'], ['sulfite anion', 'the sulfide ion', 'sulfide', 'sulfite.', 'phosphate']],
  ['ionicNames', 'nm.ionicFormula', 1, 'c', ['PbSO3.', 'PbSO3 .'], ['pbso3'], ['PbSO4.', 'PbS.', 'Pb2SO3.']],
  ['ionicNames', 'nm.ionicName', 3, 'a', ['lithium nitrate.'], ['lithuim nitrate', 'lithiumnitrate', 'lithium-nitrate', 'lithium nitrat'], ['lithium nitrite', 'lithiumnitrite', 'lithium nitride', 'lithuim nitrite', 'sodium nitrate', 'lithium(II) nitrate']],
  ['molecularAcids', 'nm.molecular', 1, 'a', ['sulfur hexa fluoride', 'sulfur hexafluoride.'], ['sulfur hexafluride', 'sulfer hexaflouride', 'sulfurhexafluoride'], ['sulfur penta fluoride', 'sulfur hexachloride', 'sulfur heptafluoride', 'sulfur tetrafluride', 'selenium hexafluoride']],
  ['molecularAcids', 'nm.acid', 7, 'a', ['hydrofluoric acid.', 'hydro fluoric acid'], ['hydroflouric acid'], ['hydrochloric acid', 'hydrofluorous acid', 'fluoric acid']],
  ['molecularAcids', 'nm.hydrate', 5, 'a', ['Ca(NO3)2.4H2O.', 'Ca(NO3)2 · 4 H2O'], ['Ca(NO3)2 4H2O'], ['Ca(NO3)2.3H2O', 'Ca(NO2)2.4H2O']],
  ['ionicBonding', 'ib.valence', 1, 'a', ['5 valence electrons'], ['0.5', '5.0'], ['15 valence electrons', '3.']],
  ['ionicBonding', 'ib.dots', 8, 'a', ['8 dots', '8.'], ['0.8', '8.0'], ['0', '7 dots']],
  ['covalentBonding', 'cb.shape', 2, 'b', ['109.5 deg', '109.5º', '109.5°.', '109.50'], ['109', '110'], ['108', '111', '107', '109.4', '104.5']],
  ['covalentBonding', 'cb.shape', 3, 'b', ['104.5 deg.'], ['104', '105'], ['103', '106', '107', '109.5']],
  ['covalentBonding', 'cb.shape', 1, 'b', ['107 deg'], [], ['106', '108', '107.5', '109.5']],
  ['moles', 'mo.molarMass', 7, 'b', ['38.00', '3.800e1'], ['38', '38.0'], ['38.1', '37.9', '19', '19.00', '3.8']],
  ['moles', 'mo.molarMass', 21, 'b', ['18.02', '18.02.'], [], ['18', '18.0', '17.01', '1.802']],
  ['reactions', 'rx.predict', 2, 'b', ['CO2.'], ['Co2', 'co2'], ['CO', 'CO3', 'C2O', 'H2O']],
  ['reactions', 'rx.predict', 15, 'c', ['Cu', 'Cu.'], ['CU', 'cu'], ['Cu2', 'Co', 'C']],
  ['sigFigs', 'sf.addsub', 1, '', ['24.0.', '2.40 x 10^1.', '2.40 x 10^¹'], [], ['24.', '24.1.', '2.4 x 10^1.', '240.']],
  ['sigFigs', 'sf.sci', 7, '', ['7.54 x 10^-2.', '7.54e-2.'], [], ['7.54 x 10^-3.', '7.5 x 10^-2.', '7.54.']],
]
/** A name that is itself another substance or ion is never taken for a slip of the pen. */
const OTHER_NAMES: [ModuleId, string, number, string, string[]][] = [
  ['ionicNames', 'nm.ion', 2, 'a', ['sulfite', 'sulfide', 'thiosulfate', 'hydrogen sulfate', 'phosphate', 'nitrate', 'selenate', 'chlorate', 'chlorite', 'perchlorate', 'hypochlorite']],
  ['ionicNames', 'nm.ionicName', 3, 'a', ['lithium nitrite', 'lithium nitride', 'lithium chlorate', 'magnesium nitrate', 'manganese(II) nitrate']],
]

describe('new forms and their near misses', () => {
  it.each(NEAR)('%s %s seed %i part %s', (m, t, seed, part, good, back, bad) => {
    const answer = generateProblem(m, t, seed).answer
    const kind = (x: string) => {
      const { verdict } = JUDGES[m]!(answer, part, x)
      return verdict === 'correct' ? 'counts' : verdict === 'invalid' || verdict === 'parse_error' ? 'sent back' : 'wrong'
    }
    expect([good, back, bad].map((list) => list.map((x) => `${x}: ${kind(x)}`))).toEqual([good.map((x) => `${x}: counts`), back.map((x) => `${x}: sent back`), bad.map((x) => `${x}: wrong`)])
  })
  it.each(OTHER_NAMES)('%s %s seed %i part %s: another name is a wrong answer', (m, t, seed, part, names) => {
    const answer = generateProblem(m, t, seed).answer
    expect(names.filter((x) => ['correct', 'invalid'].includes(JUDGES[m]!(answer, part, x).verdict))).toEqual([])
  })
})

// ---- what works today: one-box and one-form screens ------------------------------------------------

const SCREENS: [ModuleId, string, number, string, string[]][] = [
  // module, type, seed, a right form, wrong ones ('|' goes to the next box; numbers have a power-of-ten box)
  ['sigFigs', 'sf.round', 4, '8.57 x 10^-2', ['', '0.086', '0.08574']],
  ['sigFigs', 'sf.muldiv', 2, '7.47|-2', ['?', '0.075', '0.07474', '7.47']],
  ['sigFigs', 'sf.mixed', 2, '1.463e2', ['146', '146.29', 'hello']],
  ['atoms', 'atom.avgmass', 1, '21.23', ['21.2', '21.230', '20.5']],
  ['atoms', 'atom.particles', 4, '16|16|18', ['16|32|18', '16|16|16', '16|16|']],
  ['atoms', 'atom.notation', 1, 'N|15|7|-3', ['N|7|15|3-', 'N|15|7|3+', 'N|15|7|', 'n|15|7|3-']],
  ['atoms', 'atom.notation', 1, 'N.|15.|7|³⁻', ['O.|15|7|3-', 'nitrogen|15|7|3-', 'oxygen|15|7|3-', 'N|1.5|7|3-', 'N|15|7|³⁺', 'N|15|7|²⁻']],
  ['atoms', 'atom.abundance', 1, '82.13%|17.87 %', ['17.87|82.13', '82.13|', '50|50']],
  ['electrons', 'light.freq', 3, '7.61*10^14', ['7.61', '7.61|-14', '7.6085e14']],
  ['electrons', 'ec.full', 7, '1s²2s²', ['1s2', '[He] 2s2', '1s2 2s2 2p6']],
  ['electrons', 'ec.full', 7, '1s2 2s2.', ['1s2.', '1s2 2s1.', '1s2. 2s2']],
  ['electrons', 'ec.shorthand', 1, '[ar]3d10 4s1', ['[Ar] 4s2 3d9', '[Kr] 4s1 3d10', '']],
  ['electrons', 'ec.ion', 1, '[Ar] 3d^7', ['[Ar] 4s2 3d5', '[Ar] 4s2 3d7']],
  ['electrons', 'ec.identify', 1, 'sulfur', ['Ar', 'P', 'Cl', '16']],
  ['electrons', 'ec.identify', 1, 'S.', ['P.', 'Se.', 'S2+']],
  ['electrons', 'ec.valence', 1, '3', ['1', '13', '31', '?']],
]

describe('typed forms, on the screen', () => {
  it.each(SCREENS)('%s %s seed %i takes %s', (m, t, seed, good, bad) => {
    open(m, t, seed)
    if (t === 'sf.mixed') expect(['', '4', '3'].map(type)).toEqual(['sent back', 'wrong', 'right']) // the figures it carries come first
    expect(bad.filter((x) => type(x) === 'right'), 'wrong, but taken').toEqual([])
    expect(type(good)).toBe('right')
  })

  const button = (name: RegExp) => [...document.querySelectorAll('button')].filter((b) => name.test((b.getAttribute('aria-label') ?? b.textContent ?? '').trim()))
  it('light.spectrum: the reversed order is wrong, the right one counts', () => {
    open('electrons', 'light.spectrum', 1)
    const names = ['red', 'yellow', 'green', 'blue', 'violet']
    const tap = (order: string[]) => order.forEach((n) => fireEvent.click(button(new RegExp(`^${n}$`))[0]!))
    tap([...names].reverse())
    fireEvent.click(button(/^Check order$/)[0]!)
    names.forEach(() => fireEvent.click(button(/^Undo$/)[0]!))
    tap(names)
    fireEvent.click(button(/^Check order$/)[0]!)
    expect(finals()).toEqual([false, true])
  })
  it('ec.diagram: the count with no arrows drawn is not taken, both together are', () => {
    open('electrons', 'ec.diagram', 1)
    expect(type('5')).not.toBe('right')
    for (let i = 0; i < 5; i++) {
      fireEvent.click(button(/^Box \d/)[i]!)
      fireEvent.click(button(/^Up arrow$/)[0]!)
    }
    expect(type('10')).toBe('wrong')
    expect(type('5')).toBe('right')
  })
  it('sf.count: all the digits of 500000 are wrong, the 5 alone is right', () => {
    open('sigFigs', 'sf.count', 1)
    const digits = [...document.querySelectorAll<HTMLElement>('main button[aria-pressed], section button[aria-pressed]')].filter((b) => /place|digit/i.test(b.getAttribute('aria-label') ?? ''))
    expect(digits).toHaveLength(6)
    digits.forEach((b) => fireEvent.click(b))
    fireEvent.click(button(/^Check/)[0]!)
    digits.slice(1).forEach((b) => fireEvent.click(b))
    fireEvent.click(button(/^Check/)[0]!)
    expect(finals()).toEqual([false, true])
  })
})

// ---- findings: each row is one fault, on the real screen -------------------------------------------

interface Finding {
  id: string
  at: [ModuleId, string, number, string?]
  typed: string[]
  /** 'not wrong' = counts or is sent back without a mark; 'not right' = must not be accepted. */
  want: 'not wrong' | 'not right'
  /** What the app must not say about it. */
  never?: RegExp
}
const FINDINGS: Finding[] = [
  { id: 'whole-number-point-dropped (right)', at: ['periodic', 'pt.valence', 8, 'a'], typed: ['4.0'], want: 'not wrong' },
  { id: 'whole-number-point-dropped (wrong)', at: ['periodic', 'pt.locate', 48, 'b'], typed: ['1.4'], want: 'not right' },
  { id: 'whole-number-point-dropped (wrong)', at: ['ionicBonding', 'ib.valence', 1, 'a'], typed: ['0.5'], want: 'not right' },
  { id: 'order-signs-ignored', at: ['periodic', 'pt.trends', 1, 'a'], typed: ['Ba < Ca < Be'], want: 'not right' },
  { id: 'molar-mass-zero', at: ['moles', 'mo.molarMass', 7, 'b'], typed: ['38', '38.0'], want: 'not wrong' },
  { id: 'ion-parentheses', at: ['ionicNames', 'nm.ion', 5, 'a'], typed: ['(NO3)-', '(NO3)^-'], want: 'not wrong' },
  { id: 'spelling-slip-as-chemistry', at: ['ionicNames', 'nm.ionicName', 3, 'a'], typed: ['lithuim nitrate'], want: 'not wrong', never: /cation is not the one/ },
  { id: 'spelling-slip-as-chemistry', at: ['molecularAcids', 'nm.molecular', 1, 'a'], typed: ['sulfur hexafluride', 'sulfer hexaflouride'], want: 'not wrong' },
  { id: 'split-or-joined-name', at: ['molecularAcids', 'nm.molecular', 1, 'a'], typed: ['sulfur hexa fluoride'], want: 'not wrong' },
  { id: 'split-or-joined-name', at: ['ionicNames', 'nm.ionicName', 3, 'a'], typed: ['lithiumnitrate', 'lithium-nitrate'], want: 'not wrong' },
  { id: 'ion-name-words', at: ['ionicNames', 'nm.ion', 2, 'a'], typed: ['sulfate anion', 'the sulfate ion'], want: 'not wrong' },
  { id: 'element-name-in-symbol-box', at: ['atoms', 'atom.notation', 1], typed: ['nitrogen|15|7|3-'], want: 'not wrong' },
  { id: 'element-name-in-symbol-box (another element)', at: ['atoms', 'atom.notation', 1], typed: ['oxygen|15|7|3-'], want: 'not right', never: /Right element/ },
  { id: 'case-other-reading', at: ['reactions', 'rx.predict', 2, 'b'], typed: ['Co2'], want: 'not wrong', never: /holds no carbon/ },
  { id: 'case-other-reading', at: ['reactions', 'rx.predict', 15, 'c'], typed: ['CU'], want: 'not wrong', never: /is a compound/ },
  { id: 'rounded-called-chopped', at: ['electrons', 'light.freq', 3], typed: ['7.6 x 10^14'], want: 'not right', never: /chopped off/ },
  { id: 'dropped-zero-called-wrong-rule', at: ['chemFormulas', 'cf.empirical', 4, 'a'], typed: ['3.57'], want: 'not right', never: /Lining up places is the rule/ },
  { id: 'charge-one-touching', at: ['ionicNames', 'nm.ion', 9, 'a'], typed: ['Ag1+'], want: 'not wrong', never: /subscript of 1/ },
  { id: 'full-stop-read-as-hydrate', at: ['ionicNames', 'nm.ionicFormula', 1, 'c'], typed: ['PbSO3.'], want: 'not wrong', never: /water molecules/ },
  { id: 'list-told-to-use-commas', at: ['periodic', 'pt.trends', 1, 'a'], typed: ['Ba, Ca, Be.', 'Ba; Ca; Be', 'Ba, Ca and Be'], want: 'not wrong', never: /separated by commas/ },
  { id: 'list-told-to-use-commas', at: ['quantumNumbers', 'qn.count', 9, 'a'], typed: ['4s, 4p, 4d, 4f.', '4s, 4p, 4d and 4f'], want: 'not wrong', never: /separated by commas/ },
  { id: 'list-told-to-use-commas', at: ['quantumNumbers', 'qn.count', 1, 'a'], typed: ['-3, -2, -1, 0, 1, 2, 3.', '0, ±1, ±2, ±3'], want: 'not wrong', never: /separated by commas/ },
]

describe('findings', () => {
  it.each(FINDINGS.map((f): [string, string, Finding] => [f.id, `${f.at[1]} ${f.typed.join('  ')}`, f]))('%s: %s', (_id, _what, f) => {
    let fresh = true
    let before = 0
    const faults: string[] = []
    for (const typed of f.typed) {
      if (fresh) {
        openAt(...f.at)
        before = f.never ? times(f.never) : 0
      }
      const got = type(typed)
      fresh = got === 'right'
      if (got === f.want.slice(4)) faults.push(`${typed}: ${got}`)
      if (f.never && times(f.never) > before) faults.push(`${typed}: the app says ${String(f.never)}`)
    }
    expect(faults).toEqual([])
  })
})

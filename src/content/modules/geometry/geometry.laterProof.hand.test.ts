/**
 * The seventeen later proofs, written out by hand in the spec's letters: every row's statement and reason, the row
 * that can ask for its statement, its four choices, and the slip each case promises. A seed's own letters are read off
 * its prompt and turned back into these, so nothing here comes from the generator's list.
 */
import { describe, expect, it } from 'vitest'
import { generateProblem } from '@/content'
import type { GeometryAnswer } from '@/content/types'
import type { ModuleId } from '@/shared/types'
import { gradeGeoStage } from './grade'
import { REASONS, reasonLabel } from './reasons'

const HEAVY = 120_000

type Template = 'gpf.triangles' | 'gpf.quads' | 'gpf.similar'
const MODULE: Record<Template, ModuleId> = {
  'gpf.triangles': 'geoQuadProofs',
  'gpf.quads': 'geoQuadProofs',
  'gpf.similar': 'geoSimilarProofs',
}

interface Hand {
  template: Template
  prompt: string
  /** "statement | reason", with "/ other reason" where two are accepted. */
  rows: string[]
  /** The row that may ask for its statement, and the three wrong choices; a named one ends in its mistake. */
  asks: [number, string, string, string]
  /** Reason picks that carry a name: "row: pick = mistake". */
  slips: string[]
}

const HAND: Record<string, Hand> = {
  'overlap-sas': {
    template: 'gpf.triangles',
    prompt: 'Given: AB ≅ AC, AD ≅ AE. In the figure, D is on AB and E is on AC. Prove: ∠ABE ≅ ∠ACD.',
    rows: ['AB ≅ AC | given', 'AD ≅ AE | given', '∠A ≅ ∠A | cong-refl', '△ABE ≅ △ACD | post-sas', '∠ABE ≅ ∠ACD | thm-cpctc'],
    asks: [4, '△ABE ≅ △ADC = geo_vertices_out_of_order', 'BE ≅ BC', '∠ABE ≅ ∠ACD'],
    slips: ['3: given = geo_shared_side_missed', '4: thm-hl = geo_hl_no_right', '4: thm-cpctc = geo_cpctc_too_soon'],
  },
  'shared-base': {
    template: 'gpf.triangles',
    prompt: 'Given: ∠ABC ≅ ∠DCB, AB ≅ DC. Prove: AC ≅ DB.',
    rows: ['∠ABC ≅ ∠DCB | given', 'AB ≅ DC | given', 'BC ≅ BC | cong-refl', '△ABC ≅ △DCB | post-sas', 'AC ≅ DB | thm-cpctc'],
    asks: [4, '△ABC ≅ △DBC = geo_vertices_out_of_order', 'AB ≅ AC', 'AC ≅ DB'],
    slips: ['3: given = geo_shared_side_missed'],
  },
  'two-pairs': {
    template: 'gpf.triangles',
    prompt: 'Given: AB ≅ AC, BD ≅ CD. In the figure, E is on AD. Prove: BE ≅ CE.',
    rows: [
      'AB ≅ AC | given',
      'BD ≅ CD | given',
      'AD ≅ AD | cong-refl',
      '△ABD ≅ △ACD | post-sss',
      '∠BAE ≅ ∠CAE | thm-cpctc',
      'AE ≅ AE | cong-refl',
      '△ABE ≅ △ACE | post-sas',
      'BE ≅ CE | thm-cpctc',
    ],
    asks: [5, '∠BAE ≅ ∠ACD = geo_vertices_out_of_order', 'AE ≅ ED', 'BE ≅ CE'],
    slips: ['3: given = geo_shared_side_missed', '6: given = geo_shared_side_missed', '7: thm-cpctc = geo_cpctc_too_soon'],
  },
  'perp-bisector': {
    template: 'gpf.triangles',
    prompt: 'Given: M is the midpoint of BC, AM ⊥ BC. Prove: AB ≅ AC.',
    rows: [
      'M is the midpoint of BC | given',
      'AM ⊥ BC | given',
      'BM ≅ CM | def-midpoint',
      '∠AMB ≅ ∠AMC | thm-perp-adj / thm-right-cong',
      'AM ≅ AM | cong-refl',
      '△AMB ≅ △AMC | post-sas',
      'AB ≅ AC | thm-cpctc',
    ],
    asks: [4, '∠ABM ≅ ∠AMC', 'AM ≅ BM', 'AB ≅ AC'],
    // These triangles do have a right angle, so HL is an ordinary wrong pick here.
    slips: ['5: given = geo_shared_side_missed', '6: thm-hl = none', '6: post-hl = none', '6: thm-cpctc = geo_cpctc_too_soon'],
  },
  'cong-to-parallel': {
    template: 'gpf.triangles',
    prompt: 'Given: AE ≅ CE, BE ≅ DE. In the figure, AC and BD meet at E. Prove: AB ∥ CD.',
    rows: [
      'AE ≅ CE | given',
      'BE ≅ DE | given',
      '∠AEB ≅ ∠CED | thm-vertical',
      '△AEB ≅ △CED | post-sas',
      '∠BAE ≅ ∠DCE | thm-cpctc',
      'AB ∥ CD | thm-alt-int-conv',
    ],
    asks: [5, '∠BAE ≅ ∠CDE = geo_vertices_out_of_order', 'AE ≅ BE', 'AB ∥ CD'],
    slips: ['3: post-linear-pair = geo_linear_for_vertical', '6: thm-alt-int = geo_pf_theorem_for_converse'],
  },
  'isosceles-asa': {
    template: 'gpf.triangles',
    prompt: 'Given: AB ≅ AC, ∠BAD ≅ ∠CAE. In the figure, B, D, E and C lie on a line in that order. Prove: AD ≅ AE.',
    rows: ['AB ≅ AC | given', '∠BAD ≅ ∠CAE | given', '∠B ≅ ∠C | thm-isos', '△ABD ≅ △ACE | post-asa', 'AD ≅ AE | thm-cpctc'],
    asks: [3, '∠B ≅ ∠BAC = geo_base_angles_wrong_vertex', 'BD ≅ DE', 'AD ≅ AE'],
    slips: ['3: thm-isos-conv = geo_pf_converse_for_theorem', '4: thm-aas = geo_asa_aas_swapped', '4: post-aas = geo_asa_aas_swapped'],
  },
  'pgram-corners': {
    template: 'gpf.quads',
    prompt: 'Given: ABCD is a parallelogram, AE ≅ CF. In the figure, E is on AB and F is on CD. Prove: DE ≅ BF.',
    rows: [
      'ABCD is a parallelogram | given',
      'AE ≅ CF | given',
      'AD ≅ CB | thm-pgm-sides',
      '∠A ≅ ∠C | thm-pgm-angles',
      '△ADE ≅ △CBF | post-sas',
      'DE ≅ BF | thm-cpctc',
    ],
    asks: [4, '∠A ≅ ∠ABC = geo_consecutive_angles_equal', 'AD ≅ AB', '△ADE ≅ △CBF'],
    slips: ['3: thm-test-sides = geo_pf_test_for_property', '4: def-pgm = none'],
  },
  'pgram-center': {
    template: 'gpf.quads',
    prompt: 'Given: ABCD is a parallelogram. In the figure, the diagonals meet at M, and a line through M meets AB at E and CD at F. Prove: ME ≅ MF.',
    rows: [
      'ABCD is a parallelogram | given',
      'AB ∥ CD | def-pgm',
      '∠EAM ≅ ∠FCM | thm-alt-int',
      'AM ≅ CM | thm-pgm-diag',
      '∠AME ≅ ∠CMF | thm-vertical',
      '△AME ≅ △CMF | post-asa',
      'ME ≅ MF | thm-cpctc',
    ],
    asks: [4, 'AM ≅ BM = geo_diagonals_assumed_congruent', 'AE ≅ BE', 'ME ≅ MF'],
    slips: ['3: thm-alt-int-conv = geo_pf_converse_for_theorem', '4: thm-test-diag = geo_pf_test_for_property', '6: thm-aas = geo_asa_aas_swapped'],
  },
  'test-one-pair': {
    template: 'gpf.quads',
    prompt: 'Given: ∠BAC ≅ ∠DCA, AB ≅ CD. Prove: ABCD is a parallelogram.',
    rows: ['∠BAC ≅ ∠DCA | given', 'AB ≅ CD | given', 'AB ∥ CD | thm-alt-int-conv', 'ABCD is a parallelogram | thm-test-pair'],
    asks: [3, 'AD ∥ BC', 'AD ≅ AC', 'ABCD is a parallelogram'],
    slips: ['3: thm-alt-int = geo_pf_theorem_for_converse', '4: thm-pgm-sides = geo_pf_property_for_test', '4: def-pgm = none'],
  },
  'test-diagonals': {
    template: 'gpf.quads',
    prompt: 'Given: △ABM ≅ △CDM. In the figure, AC and BD meet at M. Prove: ABCD is a parallelogram.',
    rows: ['△ABM ≅ △CDM | given', 'AM ≅ CM | thm-cpctc', 'BM ≅ DM | thm-cpctc', 'ABCD is a parallelogram | thm-test-diag'],
    asks: [3, 'BM ≅ CM = geo_vertices_out_of_order', 'AM ≅ BM', 'ABCD is a parallelogram'],
    slips: ['4: thm-pgm-diag = geo_pf_property_for_test'],
  },
  'rect-diagonals': {
    template: 'gpf.quads',
    prompt: 'Given: ABCD is a rectangle. Prove: AC ≅ DB.',
    rows: [
      'ABCD is a rectangle | given',
      'AB ≅ DC | thm-pgm-sides',
      '∠ABC is a right angle | def-rect',
      '∠DCB is a right angle | def-rect',
      '∠ABC ≅ ∠DCB | thm-right-cong',
      'BC ≅ BC | cong-refl',
      '△ABC ≅ △DCB | post-sas',
      'AC ≅ DB | thm-cpctc',
    ],
    asks: [7, '△ABC ≅ △DBC = geo_vertices_out_of_order', 'AB ≅ BC', 'AC ≅ DB'],
    slips: ['2: thm-test-sides = geo_pf_test_for_property', '6: given = geo_shared_side_missed', '7: thm-hl = none', '7: thm-cpctc = geo_cpctc_too_soon'],
  },
  'rhombus-diagonals': {
    template: 'gpf.quads',
    prompt: 'Given: ABCD is a rhombus. In the figure, the diagonals meet at M. Prove: AC ⊥ BD.',
    rows: [
      'ABCD is a rhombus | given',
      'AB ≅ AD | def-rhombus',
      'BM ≅ DM | thm-pgm-diag',
      'AM ≅ AM | cong-refl',
      '△ABM ≅ △ADM | post-sss',
      '∠AMB ≅ ∠AMD | thm-cpctc',
      'AC ⊥ BD | thm-adj-perp',
    ],
    asks: [3, 'AM ≅ BM = geo_diagonals_assumed_congruent', 'AC ≅ BD = geo_diagonals_assumed_congruent', '△ABM ≅ △ADM'],
    slips: ['3: thm-test-diag = geo_pf_test_for_property', '5: thm-hl = none', '5: post-hl = none', '5: thm-cpctc = geo_cpctc_too_soon'],
  },
  'sim-parallel': {
    template: 'gpf.similar',
    prompt: 'Given: DE ∥ BC. In the figure, D is on AB and E is on AC. Prove: AD/AB = AE/AC.',
    rows: ['DE ∥ BC | given', '∠ADE ≅ ∠ABC | post-corr', '∠A ≅ ∠A | cong-refl', '△ADE ~ △ABC | post-aa', 'AD/AB = AE/AC | sim-sides'],
    asks: [4, '△ADE ~ △ACB = geo_vertices_out_of_order', 'AD/DB = DE/BC = geo_part_over_whole', 'AD/AB = AE/AC'],
    slips: ['4: post-asa = geo_pf_congruent_for_similar', '4: sim-sides = geo_pf_similar_too_soon', '5: thm-cpctc = geo_pf_congruent_for_similar'],
  },
  'sim-bowtie': {
    template: 'gpf.similar',
    prompt: 'Given: AB ∥ CD. In the figure, AD and BC meet at E. Prove: AE · CE = BE · DE.',
    rows: [
      'AB ∥ CD | given',
      '∠BAE ≅ ∠CDE | thm-alt-int',
      '∠AEB ≅ ∠DEC | thm-vertical',
      '△AEB ~ △DEC | post-aa',
      'AE/DE = BE/CE | sim-sides',
      'AE · CE = BE · DE | prop-cross / eq-mul',
    ],
    asks: [5, 'AE/CE = BE/DE = geo_vertices_out_of_order', 'AE/DE = CE/BE = geo_one_ratio_inverted', 'AE · CE = BE · DE'],
    slips: ['2: thm-alt-int-conv = geo_pf_converse_for_theorem', '4: thm-cpctc = geo_pf_congruent_for_similar', '6: sim-sides = geo_pf_cross_skipped'],
  },
  'sim-altitude': {
    template: 'gpf.similar',
    prompt: 'Given: ∠ACB is a right angle, CD ⊥ AB. In the figure, D is on AB. Prove: AC · AC = AB · AD.',
    rows: [
      '∠ACB is a right angle | given',
      'CD ⊥ AB | given',
      '∠ADC is a right angle | def-perp',
      '∠ACB ≅ ∠ADC | thm-right-cong',
      '∠A ≅ ∠A | cong-refl',
      '△ACB ~ △ADC | post-aa',
      'AC/AD = AB/AC | sim-sides',
      'AC · AC = AB · AD | prop-cross / eq-mul',
    ],
    asks: [6, '△ACB ~ △ACD = geo_vertices_out_of_order', '△ACB ≅ △ADC = geo_pf_congruent_for_similar', 'AC/AD = AB/AC'],
    slips: ['6: thm-aas = geo_pf_congruent_for_similar', '8: sim-sides = geo_pf_cross_skipped'],
  },
  'sim-sas': {
    template: 'gpf.similar',
    prompt: 'Given: CA/CD = CB/CE. In the figure, AD and BE meet at C. Prove: AB ∥ DE.',
    rows: ['CA/CD = CB/CE | given', '∠ACB ≅ ∠DCE | thm-vertical', '△ACB ~ △DCE | thm-sas-sim', '∠A ≅ ∠D | sim-angles', 'AB ∥ DE | thm-alt-int-conv'],
    asks: [4, '∠A ≅ ∠E = geo_vertices_out_of_order', 'AB ≅ DE = geo_pf_congruent_for_similar', 'AB ∥ DE'],
    slips: ['3: post-sas = geo_pf_congruent_for_similar', '3: sim-sides = geo_pf_similar_too_soon', '4: thm-cpctc = geo_pf_congruent_for_similar', '5: thm-alt-int = geo_pf_theorem_for_converse'],
  },
  'sim-reverse': {
    template: 'gpf.similar',
    prompt: 'Given: ∠ADE ≅ ∠ACB. In the figure, D is on AB and E is on AC. Prove: AD · AB = AE · AC.',
    rows: ['∠ADE ≅ ∠ACB | given', '∠A ≅ ∠A | cong-refl', '△ADE ~ △ACB | post-aa', 'AD/AC = AE/AB | sim-sides', 'AD · AB = AE · AC | prop-cross / eq-mul'],
    asks: [3, '△ADE ~ △ABC = geo_vertices_out_of_order', 'DE ∥ BC', 'AD/AC = AE/AB'],
    slips: ['5: sim-sides = geo_pf_cross_skipped'],
  },
}

/** Capital letters that name points, and not the first letters of "Given", "In", "Prove" and "M is". */
const NAMES = /\b[A-Z]{1,4}\b/g

/** The seed's letters, read by laying its prompt over the hand prompt. Null when the wording differs at all. */
function lettersOf(prompt: string, hand: string): Map<string, string> | null {
  if (prompt.replace(NAMES, '#') !== hand.replace(NAMES, '#')) return null
  const map = new Map<string, string>()
  const mine = prompt.match(NAMES)!
  const theirs = hand.match(NAMES)!
  for (const [i, word] of mine.entries()) {
    if (word.length !== theirs[i]!.length) return null
    for (const [j, ch] of [...word].entries()) {
      const to = theirs[i]![j]!
      if (map.has(ch) && map.get(ch) !== to) return null
      map.set(ch, to)
    }
  }
  return new Set(map.values()).size === map.size ? map : null
}

function find(name: string, asks: 'statement' | 'reasons', nth = 0): { seed: number; answer: GeometryAnswer } {
  const { template } = HAND[name]!
  let left = nth
  for (let seed = 1; seed <= 600; seed++) {
    const p = generateProblem(MODULE[template], template, seed)
    if (p.params.skeleton !== name || p.params.asks !== asks || left-- > 0) continue
    if (p.answer.type !== 'geometry') throw new Error('not geometry')
    return { seed, answer: p.answer }
  }
  throw new Error(`${name} never asks for ${asks}`)
}

describe.each(Object.keys(HAND))('later proof, by hand: %s', (name) => {
  const hand = HAND[name]!
  it.each(['reasons', 'statement'] as const)(
    'every row, choice and named slip when it asks for %s',
    (asks) => {
      for (const nth of [0, 1, 2]) {
        const { seed, answer } = find(name, asks, nth)
        const where = `${name} seed ${seed}`
        const letters = lettersOf(answer.prompt, hand.prompt)
        expect(letters, `${where}: ${answer.prompt}`).not.toBeNull()
        const back = (text: string) => text.replace(NAMES, (word) => [...word].map((ch) => letters!.get(ch) ?? '?').join(''))
        expect(answer.stages, where).toHaveLength(hand.rows.length)
        hand.rows.forEach((row, i) => {
          const [say, whys] = row.split(' | ') as [string, string]
          const [why, ...also] = whys.split(' / ')
          const stage = answer.stages[i]!
          const line = `${where} row ${i + 1}`
          expect(back(answer.reveal[i]!), line).toContain(`${say}. Reason: `)
          expect(answer.reveal[i], line).toContain(`Reason: ${reasonLabel(why!)}.`)
          if (asks === 'statement' && i + 1 === hand.asks[0]) {
            expect(stage.kind, line).toBe('choice')
            const picks = stage.choices!.map((choice) => {
              const grade = gradeGeoStage(answer, stage.id, choice.id)
              return `${back(choice.text)}${grade.verdict === 'correct' ? ' = right' : grade.verdict === 'mistake' ? ` = ${grade.mistake}` : ''}`
            })
            expect(picks.sort(), line).toEqual([`${say} = right`, ...hand.asks.slice(1)].sort())
            return
          }
          expect(stage.kind, line).toBe('reason')
          expect(back(stage.note!), line).toBe(`Statement: ${say}`)
          const right = REASONS.filter((reason) => gradeGeoStage(answer, stage.id, reason.id).verdict === 'correct').map((reason) => reason.id)
          expect(right.sort(), line).toEqual([why, ...also].sort())
        })
        for (const slip of hand.slips) {
          const [, row, pick, mistake] = /^(\d): (\S+) = (\S+)$/.exec(slip)!
          const stage = answer.stages[Number(row) - 1]!
          if (stage.kind === 'choice') continue
          const grade = gradeGeoStage(answer, stage.id, pick!)
          expect(grade.verdict, `${where} ${slip}`).toBe(mistake === 'none' ? 'wrong' : 'mistake')
          if (grade.verdict === 'mistake') expect(grade.mistake, `${where} ${slip}`).toBe(mistake)
        }
      }
    },
    HEAVY,
  )
})

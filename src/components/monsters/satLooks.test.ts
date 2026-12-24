/**
 * The SAT mistakes as monsters: each has an existing species, and the ones already released keep their looks. A monster's
 * look depends on the ones listed before it in its species, so this fails when a new mistake, of an SAT item or of a class
 * lesson, would redraw one she may have caught. Then give the NEW mistake another id, or the next `wave`; never change a
 * line below.
 */
import { describe, expect, it } from 'vitest'
import { ERROR_PATTERNS } from '@/engine/matchers/catalog'
import { SAT_SLIP_CLASHES, SAT_SLIPS, satVariants } from '@/content/sat/slips'
import type { SatSpeciesId } from '@/content/sat/types'
import { variantTraits } from './art'
import { SPECIES, speciesById, speciesOf } from './species'

/** The last wave that is live. When a release goes out, raise it and add its monsters below (the test prints the lines). */
const RELEASED_WAVE = 0

/** pattern | accessory | eyes | hue | light | top | look | mouth */
const LOOKS: Record<string, string> = {
  rw_comma_splice: 'freckles|none|3|-12|5|1.15|-1|1.12',
  rw_run_on: 'none|sticker|2|-6|5|1.15|1|0.9',
  rw_half_pair: 'stripes|glasses|1|-6|5|1.15|0|0.9',
  rw_restrictive_commas: 'stripes|bandaid|2|0|5|1|1|1.12',
  rw_subject_verb_comma: 'spots|glasses|1|0|0|1.15|-1|1.12',
  rw_nearest_noun: 'spots|cap|3|0|-5|1|0|1',
  rw_pronoun_number: 'spots|earring|2|-12|-5|1.15|0|1.12',
  rw_pronoun_ambiguous: 'freckles|bandaid|3|0|-5|1|1|1',
  rw_transition_contrast: 'zigzag|bandaid|2|-6|0|0.85|1|0.9',
  rw_transition_cause: 'zigzag|none|2|12|-5|1|-1|0.9',
  rw_transition_example: 'stripes|sticker|3|6|-5|1.15|1|1',
  rw_transition_addition: 'freckles|headphones|2|-6|0|1.15|1|1.12',
  rw_transition_sequence: 'freckles|glasses|2|12|5|0.85|-1|1.12',
}

const look = (id: string) => {
  const t = variantTraits(id)
  return t ? [t.pattern, t.accessory, t.eyes, t.hueShift, t.lightShift, t.topScale, t.look, t.mouthScale].join('|') : 'no monster'
}

/** Every id of the SatSpeciesId list, checked by the compiler. */
const SPECIES_IDS: Record<SatSpeciesId, true> = {
  sign: true, bracket: true, shortcut: true, balance: true, radical: true, upside: true, power: true, log: true, base: true,
  interest: true, tangle: true, fence: true, squint: true, shifty: true, patch: true, slope: true, phantom: true, crunch: true,
  hole: true, imag: true, mismeasure: true, angle: true, ifthen: true, reason: true, quad: true, spin: true, clause: true,
}

describe('SAT mistakes as monsters', () => {
  it('have ids of their own', () => {
    expect(SAT_SLIP_CLASHES).toEqual([])
    const badly = SAT_SLIPS.filter((s) => !new RegExp(s.file.includes('/math/') ? '^st_[a-z0-9_]+$' : '^rw_[a-z0-9_]+$').test(s.id))
    expect(badly.map((s) => `${s.file}: ${s.id} (st_ in math, rw_ in reading)`)).toEqual([])
    for (const s of SAT_SLIPS) {
      expect(ERROR_PATTERNS, s.id).toHaveProperty(s.id)
      expect(s.title.length, `${s.id}: title`).toBeLessThanOrEqual(60)
      expect(s.lesson.length, `${s.id}: lesson`).toBeGreaterThan(20)
      expect(s.example, `${s.id}: example, wrong ✗ → right`).toMatch(/\S ✗ → \S/)
      expect(Number.isInteger(s.wave) && s.wave > 0, `${s.id}: wave`).toBe(true)
    }
  })

  it('belong to the species they name, after its own', () => {
    const lost = Object.keys(SPECIES_IDS).filter((id) => !speciesById(id))
    expect(lost, 'species in content/sat/types.ts that do not exist').toEqual([])
    // Every species that is not chemistry can take one.
    expect(SPECIES.filter((s) => s.subject !== 'chemistry').map((s) => s.id).sort()).toEqual(Object.keys(SPECIES_IDS).sort())
    for (const s of SAT_SLIPS) expect(speciesOf(s.id)?.id, s.id).toBe(s.species)
    for (const s of SPECIES) {
      const sat = satVariants(s.id)
      expect(s.variants.slice(s.variants.length - sat.length), s.id).toEqual(sat)
    }
  })

  it('that are out keep their looks', () => {
    const out = [...SPECIES.find((s) => s.id === 'clause')!.variants.filter((id) => !SAT_SLIPS.some((s) => s.id === id)), ...SAT_SLIPS.filter((s) => s.wave <= RELEASED_WAVE).map((s) => s.id)]
    expect(Object.fromEntries(out.map((id) => [id, look(id)]))).toEqual(LOOKS)
  })
})

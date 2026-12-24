import { describe, expect, it } from 'vitest'
import { getModule, getTemplate, hasModule } from '@/content'
import { COURSES } from '../courses'
import {
  domainTemplateIds,
  domainTypeRefs,
  getSatDomain,
  getSatSkill,
  SAT_DOMAINS,
  SAT_RW_DOMAINS,
  SAT_RW_SKILLS,
  SAT_SKILLS,
  satSkillIds,
  skillsInDomain,
} from './skills'

describe('SAT skill map', () => {
  it('defines the four College Board domains with their test shares', () => {
    expect(SAT_DOMAINS.map((d) => [d.title, d.share])).toEqual([
      ['Algebra', 0.35],
      ['Advanced Math', 0.35],
      ['Problem-Solving and Data Analysis', 0.15],
      ['Geometry and Trigonometry', 0.15],
    ])
    const sum = SAT_DOMAINS.reduce((acc, d) => acc + d.share, 0)
    expect(sum).toBeCloseTo(1, 5)
  })

  it('every skill has a valid domain and every listed module and template exists in the registry', () => {
    expect(SAT_SKILLS.length).toBe(19)
    const seenSkillIds = new Set<string>()
    for (const skill of SAT_SKILLS) {
      expect(seenSkillIds.has(skill.id)).toBe(false)
      seenSkillIds.add(skill.id)
      expect(getSatDomain(skill.domainId)).toBeDefined()
      for (const ref of skill.types) {
        expect(hasModule(ref.moduleId)).toBe(true)
        const mod = getModule(ref.moduleId)
        expect(mod.subject).not.toBe('Chemistry')
        expect(ref.templateIds.length).toBeGreaterThan(0)
        for (const templateId of ref.templateIds) {
          const tpl = getTemplate(ref.moduleId, templateId)
          expect(tpl.id).toBe(templateId)
        }
      }
    }
  })

  it('keeps skills and their mapped modules and templates in curriculum order', () => {
    // Skills are grouped by domain in SAT_DOMAINS order.
    const domainOrder = SAT_DOMAINS.map((d) => d.id)
    let lastDomainIndex = 0
    for (const skill of SAT_SKILLS) {
      const idx = domainOrder.indexOf(skill.domainId)
      expect(idx).toBeGreaterThanOrEqual(lastDomainIndex)
      lastDomainIndex = idx

      // Within each skill, modules are in ModuleDef.order ascending, with no duplicate module entries.
      const orders = skill.types.map((ref) => getModule(ref.moduleId).order)
      for (let i = 1; i < orders.length; i++) {
        expect(orders[i]!).toBeGreaterThan(orders[i - 1]!)
      }

      // Within each module entry, templateIds follow the module's own template order.
      for (const ref of skill.types) {
        const mod = getModule(ref.moduleId)
        const indices = ref.templateIds.map((id) => mod.templates.findIndex((t) => t.id === id))
        for (let i = 1; i < indices.length; i++) {
          expect(indices[i]!).toBeGreaterThan(indices[i - 1]!)
        }
      }
    }

    // Domain-level deduplicated type refs are also in ModuleDef.order ascending.
    for (const domain of SAT_DOMAINS) {
      const refs = domainTypeRefs(domain.id)
      expect(refs.length).toBeGreaterThan(0)
      const orders = refs.map((ref) => getModule(ref.moduleId).order)
      for (let i = 1; i < orders.length; i++) {
        expect(orders[i]!).toBeGreaterThan(orders[i - 1]!)
      }
    }
  })

  it('names the class lessons behind each skill', () => {
    const lessons = (id: string) => getSatSkill(id)!.types.map((t) => `${t.moduleId}: ${t.templateIds.join(' ')}`)
    expect(lessons('adv.equivalent-expressions')).toContain('factoring: fa.gcf fa.squares fa.cubes fa.trinomial fa.grouping fa.complete')
    expect(lessons('geo.area-volume')).toEqual(['geoPolygonArea: ar.basic', 'geoCircleArea: ca.circle', 'geoPrismsPyramids: sv.prism sv.pyramid'])
    expect(lessons('geo.circles')).toEqual([
      'angleMeasure: am.convert am.arc',
      'geoTangentChords: tc.arcs',
      'geoCircleAngles: ia.inscribed',
      'geoCircleMeasures: cm.equation',
      'geoCircleArea: ca.sector',
    ])
    expect(lessons('geo.right-triangles-trig')).toContain('geoTrigRatios: tr.ratio tr.side tr.angle')
    expect(lessons('alg.systems-linear')).toEqual(['linearSystems: sy.two sy.words'])
    expect(lessons('adv.nonlinear-equations')).toContain('linearSystems: sy.nonlinear')
    // No class teaches these; their practice is the SAT items alone.
    expect(SAT_SKILLS.filter((k) => k.types.length === 0).map((k) => k.id)).toEqual([
      'alg.linear-eq-1v',
      'psda.percentages',
      'psda.one-var-data',
      'psda.two-var-data',
      'psda.probability',
      'psda.inference',
      'psda.claims',
    ])
    for (const domain of SAT_DOMAINS) {
      expect(skillsInDomain(domain.id).length).toBeGreaterThan(0)
      expect(domainTemplateIds(domain.id).length).toBeGreaterThan(0)
    }
  })
})

describe('the reading and writing skills', () => {
  it('are 11, in the four domains, in test order, with real class lessons', () => {
    expect(SAT_RW_SKILLS.map((k) => k.id)).toEqual([
      'rw.wic', 'rw.tsp', 'rw.ctc', 'rw.cid', 'rw.coe-text', 'rw.coe-data', 'rw.inf', 'rw.boundaries', 'rw.form', 'rw.trans', 'rw.rs',
    ])
    expect(SAT_RW_DOMAINS.reduce((sum, d) => sum + d.share, 0)).toBeCloseTo(1, 5)
    const order = SAT_RW_DOMAINS.map((d) => d.id)
    const places = SAT_RW_SKILLS.map((k) => order.indexOf(k.domainId))
    expect(places).toEqual(places.slice().sort((a, b) => a - b))
    expect(places).not.toContain(-1)
    for (const skill of SAT_RW_SKILLS) {
      for (const ref of skill.types) for (const id of ref.templateIds) expect(getTemplate(ref.moduleId, id).id).toBe(id)
    }
    const units = COURSES.find((c) => c.id === 'satrw')!.units.map((u) => u.id)
    for (const d of SAT_RW_DOMAINS) expect(units).toContain(d.unitId)
  })

  it('stay out of the math lists, and any skill can be looked up', () => {
    expect(SAT_SKILLS.every((k) => k.section === 'math' && !k.id.startsWith('rw.'))).toBe(true)
    expect(getSatSkill('rw.wic')?.title).toBe('Words in context')
    expect(getSatSkill('psda.percentages')?.section).toBe('math')
    expect(getSatSkill('nope')).toBeUndefined()
    expect(satSkillIds()).toHaveLength(30)
  })
})

// @vitest-environment jsdom
/** What is fetched ahead, in which order, and from where. What the files hold is a stand-in here. */
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { partsOf } from '@/content/packs'
import { flowFilesOf } from '@/problem/flowFiles'
import { resetStoreForTests, useStore } from '@/store'
import { allowPrefetchForTests, modulesOfCourse, prefetchAround, prefetchClass } from './prefetch'

const fetched = vi.hoisted(() => [] as string[])
/** The problem screens asked for with the lessons. */
const screens = vi.hoisted(() => [] as string[])
const offline = vi.hoisted(() => ({ now: false }))
const gone = vi.hoisted(() => ({ file: null as string | null }))
const note = vi.hoisted(() => (what: string) => {
  if (offline.now || what === gone.file) return Promise.reject(new Error('offline'))
  fetched.push(what)
  return Promise.resolve()
})
vi.mock('@/session/loadContent', () => ({
  loadProblems: (ids: string[]) => {
    screens.push(...ids.flatMap(flowFilesOf))
    return note(ids.map((id) => partsOf(id).join(' ')).join())
  },
}))
vi.mock('@/components/WorkedExampleLater', () => ({ fetchWorkedExample: () => note('example') }))
vi.mock('@/tutor/contextLater', () => ({ loadTutorContext: () => note('tutor') }))
vi.mock('@/pages/lazyPages', () => ({ loadLazyPages: () => note('small pages') }))
vi.mock('./Problem', () => ({ default: () => null }))
vi.mock('./SetPage', () => ({ default: () => null }))
vi.mock('./Monsters', () => ({ default: () => null }))
vi.mock('@/content/mistakeTexts', () => ({ loadMistakeTexts: () => note('mistake texts') }))

beforeEach(() => {
  vi.useFakeTimers()
  localStorage.clear()
  resetStoreForTests()
  fetched.length = 0
  screens.length = 0
  offline.now = false
  gone.file = null
  allowPrefetchForTests(true)
})
afterEach(() => {
  allowPrefetchForTests(false)
  vi.useRealTimers()
  Reflect.deleteProperty(navigator, 'connection')
})

const quiet = () => vi.advanceTimersByTimeAsync(120_000)
const at = (what: string) => fetched.indexOf(what)
/** The files of a class: its pack, and its lessons one by one. */
const filesOf = (courseId: string) => [...new Set(modulesOfCourse(courseId).map((id) => partsOf(id).join(' ')))].filter(Boolean)
const missing = (courseId: string) => filesOf(courseId).filter((f) => at(f) < 0)
const worked = (moduleId: string, skill: string) => {
  const s = useStore.getState()
  s.startAttempt({ problemId: skill, moduleId, templateId: skill, skill, seed: '1', difficulty: '', genVersion: 1 })
  s.acceptStep({ text: 'a line' })
}

it('from a problem she opened by its link: its lesson, the small pages, then its class', async () => {
  prefetchAround('vectors')
  expect(fetched).toEqual([])
  await quiet()
  // What she may ask for in the middle of this problem comes right after it.
  expect(fetched.slice(0, 4)).toEqual(['lesson:vectors', 'example', 'tutor', 'small pages'])
  // A whole class, with each screen its problems are worked on.
  expect(modulesOfCourse('precalc').flatMap(flowFilesOf).filter((file) => !screens.includes(file))).toEqual([])
  expect(missing('precalc')).toEqual([])
  // Not a class she has never opened.
  expect(at('chemistry')).toBe(-1)
  expect(fetched.at(-1)).toBe('mistake texts')
  // Once: the next problem of this class asks for nothing.
  fetched.length = 0
  prefetchAround('inequalities')
  prefetchClass('precalc')
  await quiet()
  expect(fetched).toEqual([])
})

it('from Home: the small pages first, then the class on the screen, then the others she has worked in', async () => {
  worked('sigFigs', 'sf.count')
  useStore.getState().leaveAttempt()
  prefetchClass('precalc')
  await quiet()
  expect(at('small pages')).toBe(0)
  expect(missing('precalc')).toEqual([])
  expect(missing('chemistry')).toEqual([])
  expect(at('chemistry')).toBeGreaterThan(Math.max(...filesOf('precalc').map(at)))
  expect(at('geometry')).toBe(-1)
  expect(fetched.slice(-3)).toEqual(['example', 'tutor', 'mistake texts'])
})

it('the lesson of her open problem comes before the class, and holds nothing up when it is gone', async () => {
  worked('sigFigs', 'sf.count')
  gone.file = 'chemistry'
  prefetchClass('precalc')
  await quiet()
  expect(missing('precalc')).toEqual([])
  allowPrefetchForTests(true)
  fetched.length = 0
  gone.file = null
  prefetchClass('precalc')
  await quiet()
  expect(at('chemistry')).toBeLessThan(at('math'))
})

it('from a page without a problem: the small pages and the class she chose', async () => {
  useStore.getState().setSettings({ courseId: 'chemistry' })
  prefetchAround(undefined)
  await quiet()
  expect(at('small pages')).toBe(0)
  expect(missing('chemistry')).toEqual([])
})

it('nothing with "save data" on', async () => {
  Object.defineProperty(navigator, 'connection', { value: { saveData: true }, configurable: true })
  prefetchAround('inequalities')
  prefetchClass('precalc')
  await quiet()
  expect(fetched).toEqual([])
})

it('a connection that drops: the next page tries again', async () => {
  offline.now = true
  prefetchAround('inequalities')
  await quiet()
  expect(fetched).toEqual([])
  offline.now = false
  prefetchAround('inequalities')
  await quiet()
  expect(at('small pages')).toBeGreaterThan(-1)
})

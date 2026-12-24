import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { versionOf } from '@/appInfo'
import { forgetLastPage, lastPage, lastProblem, notePage } from './lastPage'

const root = process.cwd()
const read = (path: string) => readFileSync(join(root, path), 'utf8')

describe('the version', () => {
  it('is the start of the commit, or says it is a local build', () => {
    expect(versionOf('E4BBD49c0ffee1234567890abcdef1234567890a')).toBe('e4bbd49')
    for (const none of [undefined, '', '  ', 'main', 'abc']) expect(versionOf(none)).toBe('local build')
  })

  it('reaches the build: the workflow passes the commit and the Dockerfile takes it before Vite runs', () => {
    expect(read('.github/workflows/deploy.yml')).toMatch(/VITE_COMMIT=\$\{\{ github\.sha \}\}/)
    const docker = read('Dockerfile')
    expect(docker.indexOf('ARG VITE_COMMIT=')).toBeGreaterThan(0)
    expect(docker.indexOf('ARG VITE_COMMIT=')).toBeLessThan(docker.indexOf('vite.js build'))
  })
})

describe('the last page, for a report', () => {
  beforeEach(forgetLastPage)

  it('is the page before Home and Settings, which are only the way to About', () => {
    expect(lastPage()).toBe('/')
    notePage('/p/inequalities/ineq.linear/abc?d=f')
    notePage('/')
    notePage('/settings')
    notePage('/about')
    expect(lastPage()).toBe('/p/inequalities/ineq.linear/abc?d=f')
  })

  it('keeps the last problem past the module page a phone goes through', () => {
    expect(lastProblem()).toBeNull()
    for (const path of ['/p/inequalities/ineq.linear/abc?d=f', '/m/inequalities', '/', '/about']) notePage(path)
    expect(lastPage()).toBe('/m/inequalities')
    expect(lastProblem()).toBe('/p/inequalities/ineq.linear/abc?d=f')
    // The builder for her own problem is not a problem yet.
    notePage('/own/inequalities')
    expect(lastProblem()).toBe('/p/inequalities/ineq.linear/abc?d=f')
    notePage('/own/inequalities/ineq.linear/2x%20%3C%204')
    expect(lastProblem()).toBe('/own/inequalities/ineq.linear/2x%20%3C%204')
  })

  it('after a set or a review the last problem was one of theirs, not the one opened before', () => {
    for (const path of ['/set', '/review/unit1']) {
      notePage('/p/inequalities/ineq.linear/abc')
      notePage(path)
      notePage('/progress')
      expect(lastProblem()).toBe('attempt')
    }
  })
})

describe('the licence notices', () => {
  const notices = read('src/about/licences.txt')

  it('name every library the browser gets, and the fonts with their licence', () => {
    // Run `node scripts/licences.mjs` when this fails after a dependency was added.
    const server = new Set(['@anthropic-ai/sdk', '@google/genai'])
    const pkg = JSON.parse(read('package.json')) as { dependencies: Record<string, string> }
    for (const name of [...Object.keys(pkg.dependencies).filter((n) => !server.has(n)), 'tailwindcss']) {
      expect(notices, name).toContain(`\n${name} (`)
    }
    // Two that come in through others.
    expect(notices).toContain('\nd3-scale (ISC)')
    expect(notices).toContain('\ndecimal.js (MIT)')
    expect(notices).toContain('Apache License')
    expect(notices).toContain('SIL OPEN FONT LICENSE Version 1.1')
    expect(notices).toContain('Reserved Font Names beginning KaTeX_')
  })
})

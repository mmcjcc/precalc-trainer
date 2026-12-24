/**
 * Writes src/about/licences.txt: the licence of every library and font that ships in the browser bundle, for the About
 * page. Run it after adding, removing or replacing a browser dependency, then commit the result:
 *
 *   node scripts/licences.mjs
 *
 * It starts from the packages the app imports in the browser (ROOTS; the tutor server's own packages never reach the
 * browser) and follows their dependencies through node_modules. No versions are written, so an ordinary update does
 * not make the file stale. src/about/about.test.ts checks that the list is complete.
 */
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

/** Imported by src/ (Tailwind through its stylesheet). Keep in step with package.json. */
export const ROOTS = ['react', 'react-dom', 'react-router-dom', 'zustand', 'katex', 'mathjs', 'function-plot', 'tailwindcss']

const here = dirname(fileURLToPath(import.meta.url))
const root = resolve(here, '..')
const RULE = '='.repeat(78)

/** The folder Node would load `name` from, starting at the package in `from`. */
function find(name, from) {
  let dir = from
  for (;;) {
    const candidate = join(dir, 'node_modules', name)
    if (existsSync(join(candidate, 'package.json'))) return candidate
    if (dir === root) return null
    const up = dir.lastIndexOf(`${sep}node_modules${sep}`)
    dir = up < 0 ? root : dir.slice(0, up)
  }
}

export function browserPackages() {
  const found = new Map()
  const walk = (name, from) => {
    const dir = find(name, from)
    if (!dir) throw new Error(`${name} is not installed: run npm ci first`)
    if (found.has(dir)) return
    const pkg = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'))
    found.set(dir, pkg)
    for (const dep of Object.keys(pkg.dependencies ?? {})) walk(dep, dir)
  }
  for (const name of ROOTS) walk(name, root)
  return [...found].map(([dir, pkg]) => ({ dir, pkg })).sort((a, b) => (a.pkg.name < b.pkg.name ? -1 : 1))
}

function clean(text) {
  return text.replace(/\r\n?/g, '\n').replace(/[ \t]+$/gm, '').trim()
}

function authorOf(pkg) {
  const author = typeof pkg.author === 'string' ? pkg.author : pkg.author?.name
  return (author ?? '').replace(/\s*[<(].*$/, '').trim() || `the authors of ${pkg.name}`
}

const MIT = `Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.`

function licenceText({ dir, pkg }) {
  const files = readdirSync(dir).filter((f) => /^(licen[cs]e|copying|notice)/i.test(f)).sort()
  if (files.length > 0) return files.map((f) => clean(readFileSync(join(dir, f), 'utf8'))).join('\n\n')
  // A few small packages name their licence in package.json and ship no text.
  if (pkg.license === 'MIT') return `Copyright (c) ${authorOf(pkg)}\n\n${MIT}`
  throw new Error(`${pkg.name} has no licence text and is not MIT: add it by hand`)
}

function build() {
  const groups = new Map()
  for (const entry of browserPackages()) {
    const text = licenceText(entry)
    const names = groups.get(text) ?? []
    names.push(`${entry.pkg.name} (${entry.pkg.license})`)
    groups.set(text, names)
  }
  const ofl = clean(readFileSync(join(root, 'src/about/OFL-1.1.txt'), 'utf8'))
  const parts = [
    'This app is built with the work of other people. These are their notices.',
    [
      'Fonts',
      '',
      'KaTeX fonts, for the formulas',
      'Copyright (c) 2009-2010, Design Science, Inc. (<www.mathjax.org>)',
      'Copyright (c) 2014-2018 Khan Academy (<www.khanacademy.org>),',
      'with Reserved Font Names beginning KaTeX_.',
      '',
      'Inter, for the text',
      'Copyright 2020 The Inter Project Authors (https://github.com/rsms/inter)',
      '',
      'Both are licensed under the SIL Open Font License, Version 1.1:',
      '',
      ofl,
    ].join('\n'),
    ...[...groups].map(([text, names]) => `${names.join('\n')}\n\n${text}`),
  ]
  return `${parts.join(`\n\n${RULE}\n\n`)}\n`
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const out = join(root, 'src/about/licences.txt')
  const text = build()
  writeFileSync(out, text)
  console.log(`wrote ${out}: ${browserPackages().length} packages, ${text.length} characters`)
}

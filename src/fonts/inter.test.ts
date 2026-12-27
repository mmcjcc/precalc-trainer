/**
 * Inter comes either from Google (index.html, the CSP and the About page all say so) or from this folder (none of them
 * does). A half-made switch breaks the font silently or makes the About page untrue.
 */
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { FONT_FROM_GOOGLE } from '@/appInfo'
import { storePage } from './storePage'

const root = process.cwd()
const read = (path: string) => readFileSync(join(root, path), 'utf8')
const HOSTS = /fonts\.(googleapis|gstatic)\.com/
const bundled = existsSync(join(root, 'src/fonts/inter-latin-wght-normal.woff2'))

/** The CSP header itself, not the comments above it. */
function csp(): string {
  return read('nginx.conf')
    .split('\n')
    .filter((line) => /^\s*add_header Content-Security-Policy /.test(line))
    .join('\n')
}

describe('where Inter comes from', () => {
  it('the page, the CSP, the stylesheet and the About page agree with the file that is here', () => {
    expect(csp()).toContain("font-src 'self'")
    expect(FONT_FROM_GOOGLE).toBe(!bundled)
    expect(HOSTS.test(read('index.html'))).toBe(!bundled)
    expect(HOSTS.test(csp())).toBe(!bundled)
    expect(/@import\s+["']\.\/fonts\/inter\.css["']/.test(read('src/index.css'))).toBe(bundled)
    if (bundled) expect(read('index.html')).toMatch(/rel="preload"[^>]*inter-latin-wght-normal\.woff2/)
  })

  it('the typewriter font and the formula font go on to the text font: without it Android draws empty boxes for ⁻, ⁺ and ₁', () => {
    const css = read('src/index.css')
    expect(css).toMatch(/--font-mono:[^;]*monospace, system-ui, sans-serif;/)
    expect(css).toMatch(/span\.katex \{ font-family: KaTeX_Main,[^;]*system-ui, sans-serif; \}/)
  })

  it('the store app asks Google for nothing and has its own name, and its page keeps everything else', () => {
    const page = storePage(read('index.html'))
    expect(page).not.toMatch(HOSTS)
    expect(page).toContain('<title>High School Helper</title>')
    expect(page).not.toContain('Math & Science Trainer')
    expect(page).not.toContain('manifest')
    for (const kept of ['/favicon.svg', '/apple-touch-icon.png', '/start-check.js', '/config.js', '/src/main.tsx', '<title>']) expect(page).toContain(kept)
  })
})

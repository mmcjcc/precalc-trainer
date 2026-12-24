import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { ConfigError, describeConfig, loadConfig, parseUserList } from './config.ts'
import { DailyLimiter } from './limits.ts'
import { localDay, monthFile } from './log.ts'
import { redactPersonal } from './validate.ts'

describe('configuration', () => {
  it('has safe defaults: gemini, closed allowlist, memory log, 30 a day, loopback', () => {
    const c = loadConfig({})
    expect(c).toMatchObject({
      provider: 'gemini',
      geminiModel: 'gemini-3.8-flash',
      geminiThinking: 'low',
      anthropicModel: 'claude-opus-5',
      dailyLimit: 30,
      timeoutMs: 60_000,
      timeZone: 'America/New_York',
      logDir: null,
      host: '127.0.0.1',
      port: 3000,
    })
    expect(c.allowedUsers.size).toBe(0)
    expect(c.parentUsers.size).toBe(0)
  })

  it('reads the lists lower-cased and refuses unsafe entries', () => {
    expect([...parseUserList('X', ' Kid@Example.com, ,parent+p@example.org ')]).toEqual(['kid@example.com', 'parent+p@example.org'])
    expect(() => parseUserList('ALLOWED_USERS', 'kid@example.com;default 1')).toThrow(ConfigError)
    expect(() => parseUserList('PARENT_USERS', '*')).toThrow(/PARENT_USERS/)
  })

  it('refuses unknown providers and out-of-range numbers', () => {
    expect(() => loadConfig({ TUTOR_PROVIDER: 'openai' })).toThrow(/TUTOR_PROVIDER/)
    expect(() => loadConfig({ TUTOR_DAILY_LIMIT: '0' })).toThrow(/TUTOR_DAILY_LIMIT/)
    expect(() => loadConfig({ TUTOR_DAILY_LIMIT: 'lots' })).toThrow(ConfigError)
    expect(() => loadConfig({ GEMINI_THINKING: 'max' })).toThrow(/GEMINI_THINKING/)
    expect(() => loadConfig({ TUTOR_TIMEZONE: 'Mars/Olympus' })).toThrow(/TUTOR_TIMEZONE/)
    expect(loadConfig({ TUTOR_PROVIDER: ' Anthropic ' }).provider).toBe('anthropic')
  })

  it('the start-up line says whether a key is set, never the key', () => {
    const line = describeConfig(loadConfig({ GEMINI_API_KEY: 'AIza-very-secret', ALLOWED_USERS: 'a@b.co' }))
    expect(line).toContain('key=set')
    expect(line).not.toContain('AIza')
    expect(describeConfig(loadConfig({}))).toContain('key=MISSING')
  })

  it('reads a key from the file its _FILE variable names (a mounted secret)', () => {
    const dir = mkdtempSync(join(tmpdir(), 'tutor-config-'))
    try {
      const gemini = join(dir, 'GEMINI_API_KEY')
      const anthropic = join(dir, 'ANTHROPIC_API_KEY')
      writeFileSync(gemini, 'AIza-from-a-file\n')
      writeFileSync(anthropic, '  sk-ant-from-a-file\r\n')
      const c = loadConfig({ GEMINI_API_KEY_FILE: gemini, ANTHROPIC_API_KEY_FILE: anthropic })
      expect(c.geminiApiKey).toBe('AIza-from-a-file')
      expect(c.anthropicApiKey).toBe('sk-ant-from-a-file')
      const line = describeConfig(c)
      expect(line).toContain('key=set')
      expect(line).not.toContain('AIza')
      // The plain variable wins, and an empty one falls through to the file.
      expect(loadConfig({ GEMINI_API_KEY: 'AIza-direct', GEMINI_API_KEY_FILE: gemini }).geminiApiKey).toBe('AIza-direct')
      expect(loadConfig({ GEMINI_API_KEY: ' ', GEMINI_API_KEY_FILE: gemini }).geminiApiKey).toBe('AIza-from-a-file')
      // A named file that can't be read stops start-up, naming the variable only.
      const missing = join(dir, 'nope')
      expect(() => loadConfig({ GEMINI_API_KEY_FILE: missing })).toThrow(ConfigError)
      expect(() => loadConfig({ ANTHROPIC_API_KEY_FILE: missing })).toThrow(/^ANTHROPIC_API_KEY_FILE is set but that file cannot be read$/)
      expect(() => loadConfig({ GEMINI_API_KEY_FILE: dir })).toThrow(/GEMINI_API_KEY_FILE/)
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })

  it('reads the lists from the files their _FILE variables name', () => {
    const dir = mkdtempSync(join(tmpdir(), 'tutor-config-'))
    try {
      const allowed = join(dir, 'ALLOWED_USERS')
      const parents = join(dir, 'PARENT_USERS')
      // Line ends (LF and CRLF), commas and spaces all separate entries; a last line end is fine.
      writeFileSync(allowed, 'Kid@Example.com\r\nparent+p@example.org, third@example.net  fourth@example.net\n')
      writeFileSync(parents, 'Parent+P@example.org\n')
      const c = loadConfig({ ALLOWED_USERS_FILE: allowed, PARENT_USERS_FILE: parents })
      expect([...c.allowedUsers]).toEqual(['kid@example.com', 'parent+p@example.org', 'third@example.net', 'fourth@example.net'])
      expect([...c.parentUsers]).toEqual(['parent+p@example.org'])
      // The start-up line still has counts only.
      const line = describeConfig(c)
      expect(line).toContain('allowed=4')
      expect(line).toContain('parents=1')
      expect(line).not.toContain('@')
      // The plain variable wins, and an empty one falls through to the file.
      expect([...loadConfig({ ALLOWED_USERS: 'only@example.com', ALLOWED_USERS_FILE: allowed }).allowedUsers]).toEqual(['only@example.com'])
      expect(loadConfig({ ALLOWED_USERS: ' ', ALLOWED_USERS_FILE: allowed }).allowedUsers.size).toBe(4)
      expect(loadConfig({ PARENT_USERS: 'p@example.com', PARENT_USERS_FILE: join(dir, 'nope') }).parentUsers.has('p@example.com')).toBe(true)
      // An empty file is an empty list: nobody gets in (fail closed).
      const empty = join(dir, 'empty')
      writeFileSync(empty, '\r\n')
      expect(loadConfig({ ALLOWED_USERS_FILE: empty }).allowedUsers.size).toBe(0)
      // A named file that can't be read stops start-up, naming the variable only.
      const missing = join(dir, 'nope')
      expect(() => loadConfig({ ALLOWED_USERS_FILE: missing })).toThrow(/^ALLOWED_USERS_FILE is set but that file cannot be read$/)
      expect(() => loadConfig({ PARENT_USERS_FILE: missing })).toThrow(/^PARENT_USERS_FILE is set but that file cannot be read$/)
      expect(() => loadConfig({ ALLOWED_USERS_FILE: dir })).toThrow(ConfigError)
      // An unsafe entry in a file is refused without quoting it; one in the variable is quoted, as before.
      const unsafe = join(dir, 'unsafe')
      writeFileSync(unsafe, 'kid@example.com\nsecret-person@example.com;default\n')
      let message = ''
      try {
        loadConfig({ ALLOWED_USERS_FILE: unsafe })
      } catch (err) {
        expect(err).toBeInstanceOf(ConfigError)
        message = (err as Error).message
      }
      expect(message).toContain('ALLOWED_USERS_FILE')
      expect(message).not.toContain('secret-person')
      expect(() => loadConfig({ ALLOWED_USERS: 'bad;entry@example.com' })).toThrow(/ALLOWED_USERS entry "bad;entry@example.com"/)
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })
})

describe('daily limiter', () => {
  it('reserves, counts, releases and rolls over', () => {
    let day = '2026-09-21'
    const l = new DailyLimiter(2, () => day, new Map([['kid', 1]]))
    expect(l.remaining('kid')).toBe(1)
    expect(l.reserve('kid')).toBe('ok')
    expect(l.reserve('kid')).toBe('busy')
    expect(l.commit('kid', false)).toBe(1) // a failed answer gives the slot back
    expect(l.reserve('kid')).toBe('ok')
    expect(l.commit('kid', true)).toBe(0)
    expect(l.reserve('kid')).toBe('limit')
    expect(l.reserve('parent')).toBe('ok')
    day = '2026-09-22'
    expect(l.remaining('kid')).toBe(2)
  })
})

describe('log helpers', () => {
  it('days and month files follow the configured time zone', () => {
    const late = new Date('2026-10-01T02:00:00Z') // still Sept 30 in New York
    expect(localDay(late, 'America/New_York')).toBe('2026-09-30')
    expect(localDay(late, 'UTC')).toBe('2026-10-01')
    expect(monthFile('2026-09-30')).toBe('tutor-2026-09.jsonl')
  })
})

describe('personal details in her question', () => {
  it('removes email addresses and phone numbers, leaves math alone', () => {
    expect(redactPersonal('mail me at kid.two+x@gmail.com please')).toBe('mail me at [email removed] please')
    expect(redactPersonal('call 555-123-4567 or (555) 123 4567 or +1 555.123.4567')).toBe('call [phone removed] or [phone removed] or [phone removed]')
    // At the end of a sentence, or right after a few dots.
    expect(redactPersonal('My cell is (555) 123-4567. Why?')).toBe('My cell is [phone removed]. Why?')
    expect(redactPersonal('Ask Sam...555-123-4567.')).toBe('Ask Sam...[phone removed].')
    for (const math of ['x^2 - 5x + 6 <= 0', '6.022 x 10^23', '(-inf, 3] U (5, inf)', '12.50 / 4.1 = 3.0', '1234567890', '0.123 456 7890', '555 123 4567.25']) {
      expect(redactPersonal(math)).toBe(math)
    }
  })
})

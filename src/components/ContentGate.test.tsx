// @vitest-environment jsdom
/** The gate in front of a problem: "Loading…" until its files are here, and then the problem at once. The files are stand-ins. */
import { StrictMode, type ReactNode } from 'react'
import { act, cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { resetContentLoadsForTests } from '@/session/loadContent'
import { resetStoreForTests, useStore } from '@/store'
import { ContentGate, ProblemGate } from './ContentGate'

const here = vi.hoisted(() => new Set<string>())
const coming = vi.hoisted(() => new Map<string, () => void>())
const fetchFile = vi.hoisted(() => (part: string) => new Promise<void>((resolve) => coming.set(part, () => (here.add(part), resolve()))))
vi.mock('@/content/packs', () => ({ importPart: fetchFile, contentLoaded: (id: string) => here.has(id), partsOf: (id: string) => [id] }))
vi.mock('@/problem/flowFiles', () => ({ importFlowFile: fetchFile, flowFileHere: (f: string) => here.has(f), flowFilesOf: (id: string) => [`${id}Flow`] }))

const arrive = (...parts: string[]) => act(async () => parts.forEach((p) => coming.get(p)!()))
const wrapped = (gate: ReactNode) => <StrictMode>{gate}</StrictMode>
const show = (gate: ReactNode) => act(async () => void render(wrapped(gate)))

beforeEach(() => {
  here.clear()
  coming.clear()
  resetContentLoadsForTests()
  resetStoreForTests()
  vi.spyOn(console, 'error').mockImplementation(() => {})
})
afterEach(() => {
  cleanup()
  // React says here when a component that has waited goes on without asking for what it waited for.
  expect(vi.mocked(console.error).mock.calls).toEqual([])
  vi.restoreAllMocks()
})

it('waits for the lesson, then shows what it holds', async () => {
  await show(<ContentGate modules={['algebra', null]}>the rules</ContentGate>)
  expect(screen.getByRole('status').textContent).toBe('Loading…')
  await arrive('algebra')
  expect(screen.getByText('the rules')).toBeTruthy()
  expect(screen.queryByRole('status')).toBeNull()
})

it('waits for the lesson and for the screen its problems are worked on', async () => {
  await show(<ContentGate modules={['algebra']} problems>the problem</ContentGate>)
  await arrive('algebra')
  expect(screen.getByRole('status')).toBeTruthy()
  await arrive('algebraFlow')
  expect(screen.getByText('the problem')).toBeTruthy()
})

it('what is here already shows at once', () => {
  here.add('algebra').add('algebraFlow')
  render(wrapped(<ContentGate modules={['algebra']} problems>the problem</ContentGate>))
  expect(screen.getByText('the problem')).toBeTruthy()
  expect(coming.size).toBe(0)
})

it('what has loaded before shows at once, without another "Loading…"', async () => {
  await show(<ContentGate modules={['algebra']}>first</ContentGate>)
  await arrive('algebra')
  cleanup()
  render(wrapped(<ContentGate modules={['algebra']}>second</ContentGate>))
  expect(screen.getByText('second')).toBeTruthy()
})

it('waits for the lesson of the other problem she has open, too', async () => {
  useStore.setState({ attempt: { moduleId: 'geometry' } as never })
  await show(<ProblemGate modules={['algebra']}>the problem</ProblemGate>)
  await arrive('algebra', 'algebraFlow')
  expect(screen.getByRole('status')).toBeTruthy()
  await arrive('geometry')
  expect(screen.getByText('the problem')).toBeTruthy()
})

// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { expect, it } from 'vitest'
import { AppShell } from '@/App'

it('opens the figure gallery at /dev/figures in a development build', async () => {
  render(
    <MemoryRouter initialEntries={['/dev/figures']}>
      <AppShell />
    </MemoryRouter>,
  )
  expect(await screen.findByRole('heading', { level: 1, name: 'Figures' }, { timeout: 60000 })).toBeTruthy()
}, 90000)

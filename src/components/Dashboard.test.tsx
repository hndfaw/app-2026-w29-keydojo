import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { Pack } from '../core/pack'
import { createCard } from '../core/scheduler'
import { Dashboard } from './Dashboard'

const packs: Pack[] = [
  {
    id: 'demo',
    name: 'Demo',
    description: 'A test pack',
    shortcuts: [
      { id: 'one', action: 'One', chord: 'Mod+1' },
      { id: 'two', action: 'Two', chord: 'Mod+2' },
    ],
  },
  {
    id: 'other',
    name: 'Other',
    description: 'Another test pack',
    shortcuts: [{ id: 'one', action: 'One', chord: 'Mod+9' }],
  },
]

describe('Dashboard', () => {
  it('renders one row per pack', () => {
    render(<Dashboard packs={packs} cards={[]} stats={{}} now={0} />)
    expect(screen.getByRole('heading', { name: 'Progress' })).toBeInTheDocument()
    expect(screen.getByRole('row', { name: /Demo/ })).toBeInTheDocument()
    expect(screen.getByRole('row', { name: /Other/ })).toBeInTheDocument()
  })

  it('shows learned count, due today, and accuracy for a drilled pack', () => {
    const cards = [
      { ...createCard('demo:one', 0), repetitions: 3, due: 0 },
      { ...createCard('demo:two', 0), repetitions: 1, due: Number.MAX_SAFE_INTEGER },
    ]
    const stats = { 'demo:one': { hits: 3, total: 4 } }
    render(<Dashboard packs={packs} cards={cards} stats={stats} now={0} />)
    const row = screen.getByRole('row', { name: /Demo/ })
    expect(within(row).getByText('1 / 2')).toBeInTheDocument()
    expect(within(row).getByText('1')).toBeInTheDocument()
    expect(within(row).getByText('75%')).toBeInTheDocument()
  })

  it('shows an em dash for a pack with no graded drills yet', () => {
    render(<Dashboard packs={packs} cards={[]} stats={{}} now={0} />)
    const row = screen.getByRole('row', { name: /Other/ })
    expect(within(row).getByText('—')).toBeInTheDocument()
    expect(within(row).getByText('0 / 1')).toBeInTheDocument()
  })
})

import { describe, it, expect } from 'vitest'
import type { Pack } from './pack'
import {
  LEARNED_REPETITIONS,
  endOfDay,
  isLearned,
  packProgress,
  progressReport,
} from './progress'
import { createCard, type Card } from './scheduler'

const pack: Pack = {
  id: 'demo',
  name: 'Demo',
  description: 'A test pack',
  shortcuts: [
    { id: 'one', action: 'One', chord: 'Mod+1' },
    { id: 'two', action: 'Two', chord: 'Mod+2' },
    { id: 'three', action: 'Three', chord: 'Mod+3' },
  ],
}

const otherPack: Pack = {
  id: 'other',
  name: 'Other',
  description: 'Another test pack',
  shortcuts: [{ id: 'one', action: 'One', chord: 'Mod+9' }],
}

function card(id: string, overrides: Partial<Card> = {}): Card {
  return { ...createCard(id, 0), ...overrides }
}

describe('isLearned', () => {
  it('is false below the repetition threshold', () => {
    expect(isLearned(card('demo:one', { repetitions: LEARNED_REPETITIONS - 1 }))).toBe(false)
  })

  it('is true at and above the threshold', () => {
    expect(isLearned(card('demo:one', { repetitions: LEARNED_REPETITIONS }))).toBe(true)
    expect(isLearned(card('demo:one', { repetitions: LEARNED_REPETITIONS + 2 }))).toBe(true)
  })
})

describe('endOfDay', () => {
  it('returns the last millisecond of the local day containing now', () => {
    const noon = new Date(2026, 6, 24, 12, 0, 0).getTime()
    const end = endOfDay(noon)
    expect(new Date(end).getHours()).toBe(23)
    expect(new Date(end).getMinutes()).toBe(59)
    expect(new Date(end).getDate()).toBe(24)
    expect(end).toBeGreaterThan(noon)
  })
})

describe('packProgress', () => {
  const now = new Date(2026, 6, 24, 9, 0, 0).getTime()
  const DAY = 24 * 60 * 60 * 1000

  it('reports zeros and null accuracy for an undrilled pack', () => {
    expect(packProgress(pack, [], {}, now)).toEqual({
      packId: 'demo',
      name: 'Demo',
      total: 3,
      started: 0,
      learned: 0,
      dueToday: 0,
      attempts: 0,
      hits: 0,
      accuracy: null,
    })
  })

  it('counts started, learned, and due-today cards', () => {
    const cards = [
      // Learned and due later tonight: counts for learned AND dueToday.
      card('demo:one', { repetitions: 3, due: now + 8 * 60 * 60 * 1000 }),
      // Still learning, due tomorrow: started only.
      card('demo:two', { repetitions: 1, due: now + DAY }),
    ]
    const progress = packProgress(pack, cards, {}, now)
    expect(progress.started).toBe(2)
    expect(progress.learned).toBe(1)
    expect(progress.dueToday).toBe(1)
  })

  it('counts an overdue card as due today', () => {
    const cards = [card('demo:one', { due: now - 3 * DAY })]
    expect(packProgress(pack, cards, {}, now).dueToday).toBe(1)
  })

  it('aggregates accuracy from the pack stats', () => {
    const stats = {
      'demo:one': { hits: 3, total: 4 },
      'demo:two': { hits: 1, total: 4 },
    }
    const progress = packProgress(pack, [], stats, now)
    expect(progress.attempts).toBe(8)
    expect(progress.hits).toBe(4)
    expect(progress.accuracy).toBe(0.5)
  })

  it('ignores cards and stats that belong to other packs', () => {
    const cards = [card('other:one'), card('demo:gone')]
    const stats = { 'other:one': { hits: 5, total: 5 } }
    const progress = packProgress(pack, cards, stats, now)
    expect(progress.started).toBe(0)
    expect(progress.attempts).toBe(0)
    expect(progress.accuracy).toBeNull()
  })
})

describe('progressReport', () => {
  it('returns one row per pack in display order', () => {
    const rows = progressReport([pack, otherPack], [], {}, 0)
    expect(rows.map((row) => row.packId)).toEqual(['demo', 'other'])
  })
})

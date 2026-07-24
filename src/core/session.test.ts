import { describe, expect, it } from 'vitest'
import type { Card, Quality } from './scheduler'
import { INITIAL_EASE } from './scheduler'
import { buildSession, SESSION_LENGTH, summarize, type PackItem } from './session'

const NOW = 1_700_000_000_000
const DAY_MS = 24 * 60 * 60 * 1000

function item(id: string): PackItem {
  return { cardId: `pack:${id}`, shortcut: { id, action: `Do ${id}`, chord: 'Mod+K' } }
}

function card(id: string, due: number): Card {
  return { id: `pack:${id}`, ease: INITIAL_EASE, interval: 1, repetitions: 1, due }
}

describe('buildSession', () => {
  it('is all fresh cards, in pack order, for a first-time user', () => {
    const items = [item('a'), item('b'), item('c')]
    const session = buildSession(items, [], NOW)
    expect(session.map((s) => s.cardId)).toEqual(['pack:a', 'pack:b', 'pack:c'])
    // Fresh cards are due immediately so a lapse reschedules from now.
    expect(session[0].card).toMatchObject({ id: 'pack:a', repetitions: 0, due: NOW })
  })

  it('puts due cards first, most overdue first, then fresh ones', () => {
    const items = [item('a'), item('b'), item('c')]
    const cards = [card('a', NOW - DAY_MS), card('b', NOW - 3 * DAY_MS)]
    const session = buildSession(items, cards, NOW)
    expect(session.map((s) => s.cardId)).toEqual(['pack:b', 'pack:a', 'pack:c'])
  })

  it('excludes tracked cards that are not yet due', () => {
    const items = [item('a'), item('b')]
    const cards = [card('a', NOW + DAY_MS)]
    const session = buildSession(items, cards, NOW)
    expect(session.map((s) => s.cardId)).toEqual(['pack:b'])
  })

  it('skips cards whose shortcut no longer exists in the pack', () => {
    const session = buildSession([item('a')], [card('gone', NOW - DAY_MS)], NOW)
    expect(session.map((s) => s.cardId)).toEqual(['pack:a'])
  })

  it('caps the queue at the limit, keeping the due-first order', () => {
    const items = [item('a'), item('b'), item('c')]
    const cards = [card('a', NOW - DAY_MS)]
    const session = buildSession(items, cards, NOW, 2)
    expect(session.map((s) => s.cardId)).toEqual(['pack:a', 'pack:b'])
  })

  it('defaults the limit to SESSION_LENGTH', () => {
    const items = Array.from({ length: SESSION_LENGTH + 5 }, (_, i) => item(`s${i}`))
    expect(buildSession(items, [], NOW)).toHaveLength(SESSION_LENGTH)
  })

  it('is empty when everything is tracked and nothing is due', () => {
    const items = [item('a')]
    const cards = [card('a', NOW + DAY_MS)]
    expect(buildSession(items, cards, NOW)).toEqual([])
  })

  it('attaches the tracked card, not a fresh one, to a due item', () => {
    const tracked = card('a', NOW - DAY_MS)
    const session = buildSession([item('a')], [tracked], NOW)
    expect(session[0].card).toBe(tracked)
  })
})

describe('summarize', () => {
  it('counts qualities >= 3 as hits and the rest as lapses', () => {
    const summary = summarize([5, 4, 3, 2, 1] as Quality[])
    expect(summary).toEqual({ total: 5, hits: 3, lapses: 2, accuracy: 3 / 5 })
  })

  it('handles a perfect session', () => {
    expect(summarize([5, 5] as Quality[])).toEqual({
      total: 2,
      hits: 2,
      lapses: 0,
      accuracy: 1,
    })
  })

  it('reports zero accuracy for an empty session instead of NaN', () => {
    expect(summarize([])).toEqual({ total: 0, hits: 0, lapses: 0, accuracy: 0 })
  })
})

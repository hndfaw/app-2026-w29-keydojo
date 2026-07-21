import { describe, expect, it } from 'vitest'
import {
  INITIAL_EASE,
  MIN_EASE,
  createCard,
  isDue,
  review,
  selectDue,
  type Card,
  type Quality,
} from './scheduler'

const DAY_MS = 24 * 60 * 60 * 1000
const NOW = 1_800_000_000_000

describe('createCard', () => {
  it('starts at the SM-2 defaults and is due immediately', () => {
    const card = createCard('vscode:go-to-definition', NOW)
    expect(card).toEqual({
      id: 'vscode:go-to-definition',
      ease: INITIAL_EASE,
      interval: 0,
      repetitions: 0,
      due: NOW,
    })
    expect(isDue(card, NOW)).toBe(true)
  })
})

describe('review', () => {
  it('runs the 1, 6, interval x ease progression on successes', () => {
    let card = createCard('a', NOW)
    card = review(card, 4, NOW)
    expect(card.interval).toBe(1)
    expect(card.repetitions).toBe(1)

    card = review(card, 4, card.due)
    expect(card.interval).toBe(6)
    expect(card.repetitions).toBe(2)

    const easeBefore = card.ease
    card = review(card, 4, card.due)
    expect(card.interval).toBe(Math.round(6 * easeBefore))
    expect(card.repetitions).toBe(3)
  })

  it('sets due to now + interval days', () => {
    const card = review(createCard('a', NOW), 5, NOW)
    expect(card.due).toBe(NOW + DAY_MS)
  })

  it('adjusts ease by the SM-2 formula', () => {
    expect(review(createCard('a', NOW), 5, NOW).ease).toBeCloseTo(2.6)
    expect(review(createCard('a', NOW), 4, NOW).ease).toBeCloseTo(2.5)
    expect(review(createCard('a', NOW), 3, NOW).ease).toBeCloseTo(2.36)
  })

  it('never lets ease drop below the floor', () => {
    let card = createCard('a', NOW)
    for (let i = 0; i < 12; i++) card = review(card, 3, card.due)
    expect(card.ease).toBe(MIN_EASE)
  })

  it('resets repetitions and interval on failure without touching ease', () => {
    let card = createCard('a', NOW)
    card = review(card, 5, NOW)
    card = review(card, 5, card.due)
    const easeBefore = card.ease

    const failed = review(card, 1, card.due)
    expect(failed.repetitions).toBe(0)
    expect(failed.interval).toBe(1)
    expect(failed.ease).toBe(easeBefore)
    expect(failed.due).toBe(card.due + DAY_MS)
  })

  it('relearns from interval 1 after a lapse', () => {
    let card = createCard('a', NOW)
    card = review(card, 5, NOW)
    card = review(card, 5, card.due)
    card = review(card, 5, card.due)
    card = review(card, 0, card.due)

    card = review(card, 4, card.due)
    expect(card.interval).toBe(1)
    expect(card.repetitions).toBe(1)
  })

  it('does not mutate the input card', () => {
    const card = createCard('a', NOW)
    const frozen = { ...card }
    review(card, 5, NOW)
    review(card, 0, NOW)
    expect(card).toEqual(frozen)
  })

  it('rejects out-of-range quality', () => {
    const card = createCard('a', NOW)
    expect(() => review(card, -1 as Quality, NOW)).toThrow(RangeError)
    expect(() => review(card, 6 as Quality, NOW)).toThrow(RangeError)
    expect(() => review(card, 3.5 as Quality, NOW)).toThrow(RangeError)
  })
})

describe('isDue', () => {
  it('is true at or past the due time, false before it', () => {
    const card: Card = { ...createCard('a', NOW), due: NOW + DAY_MS }
    expect(isDue(card, NOW)).toBe(false)
    expect(isDue(card, NOW + DAY_MS)).toBe(true)
    expect(isDue(card, NOW + 2 * DAY_MS)).toBe(true)
  })
})

describe('selectDue', () => {
  it('returns only due cards, most overdue first', () => {
    const overdue: Card = { ...createCard('overdue', NOW), due: NOW - 3 * DAY_MS }
    const justDue: Card = { ...createCard('just-due', NOW), due: NOW }
    const future: Card = { ...createCard('future', NOW), due: NOW + DAY_MS }

    expect(selectDue([justDue, future, overdue], NOW).map((c) => c.id)).toEqual([
      'overdue',
      'just-due',
    ])
  })

  it('returns an empty list when nothing is due', () => {
    const future: Card = { ...createCard('future', NOW), due: NOW + DAY_MS }
    expect(selectDue([future], NOW)).toEqual([])
  })
})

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

  it('follows the exact SM-2 progression for a perfect-recall card', () => {
    // ease before each review:      2.5  2.6  2.7   2.8   2.9
    // interval = round(prev x ease):  1    6   16    45   131
    const expected = [
      { interval: 1, ease: 2.6 },
      { interval: 6, ease: 2.7 },
      { interval: 16, ease: 2.8 },
      { interval: 45, ease: 2.9 },
      { interval: 131, ease: 3.0 },
    ]
    let card = createCard('a', NOW)
    for (const step of expected) {
      const reviewedAt = card.due
      card = review(card, 5, reviewedAt)
      expect(card.interval).toBe(step.interval)
      expect(card.ease).toBeCloseTo(step.ease)
      expect(card.due).toBe(reviewedAt + step.interval * DAY_MS)
    }
    expect(card.repetitions).toBe(expected.length)
  })

  it('rounds interval x ease to whole days', () => {
    // Two q=3 reviews leave ease at 2.22; the third success schedules
    // round(6 x 2.22) = round(13.32) = 13 days, not a fractional interval.
    let card = createCard('a', NOW)
    card = review(card, 3, card.due) // interval 1, ease 2.36
    card = review(card, 3, card.due) // interval 6, ease 2.22
    card = review(card, 3, card.due)
    expect(card.interval).toBe(13)
    expect(Number.isInteger(card.interval)).toBe(true)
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

  it('decreases ease monotonically to the floor under repeated q=3', () => {
    // q=3 subtracts 0.14 per review: 2.5, 2.36, ..., 1.38, then clamps at 1.3
    // on the 9th review instead of continuing to 1.24.
    let card = createCard('a', NOW)
    let previous = card.ease
    for (let i = 0; i < 9; i++) {
      card = review(card, 3, card.due)
      expect(card.ease).toBeLessThanOrEqual(previous)
      expect(card.ease).toBeGreaterThanOrEqual(MIN_EASE)
      previous = card.ease
    }
    expect(card.ease).toBe(MIN_EASE)
  })

  it('keeps growing intervals once ease is pinned at the floor', () => {
    let card = createCard('a', NOW)
    for (let i = 0; i < 10; i++) card = review(card, 3, card.due)
    expect(card.ease).toBe(MIN_EASE)

    const before = card.interval
    card = review(card, 3, card.due)
    expect(card.interval).toBe(Math.round(before * MIN_EASE))
    expect(card.interval).toBeGreaterThan(before)
  })

  it('treats quality 3 as the success boundary and 2 as failure', () => {
    const card = createCard('a', NOW)
    const pass = review(card, 3, NOW)
    expect(pass.repetitions).toBe(1)

    const fail = review(pass, 2, pass.due)
    expect(fail.repetitions).toBe(0)
    expect(fail.interval).toBe(1)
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

  it('keeps input order for cards due at the same time', () => {
    const first: Card = { ...createCard('first', NOW), due: NOW - DAY_MS }
    const second: Card = { ...createCard('second', NOW), due: NOW - DAY_MS }
    const third: Card = { ...createCard('third', NOW), due: NOW - DAY_MS }

    expect(selectDue([first, second, third], NOW).map((c) => c.id)).toEqual([
      'first',
      'second',
      'third',
    ])
  })

  it('does not mutate the input array', () => {
    const overdue: Card = { ...createCard('overdue', NOW), due: NOW - DAY_MS }
    const future: Card = { ...createCard('future', NOW), due: NOW + DAY_MS }
    const cards = [future, overdue]

    selectDue(cards, NOW)
    expect(cards.map((c) => c.id)).toEqual(['future', 'overdue'])
  })

  it('handles an empty card list', () => {
    expect(selectDue([], NOW)).toEqual([])
  })
})

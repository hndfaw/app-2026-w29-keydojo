/**
 * SM-2 spaced-repetition scheduler.
 *
 * Each shortcut the user drills is tracked as a `Card`. After every drill the
 * caller grades recall as a `Quality` (0–5) and feeds it to `review`, which
 * returns the updated card with its next due date. `selectDue` picks what to
 * drill next.
 *
 * This is the classic SM-2 algorithm (SuperMemo 2):
 *   - quality >= 3 counts as a successful repetition: intervals run 1 day,
 *     6 days, then previous-interval x ease, and ease shifts by
 *     0.1 - (5-q) * (0.08 + (5-q) * 0.02)
 *   - quality < 3 resets repetitions (interval back to 1 day) without
 *     touching ease
 *   - ease never drops below 1.3
 *
 * Pure and framework-free — no DOM, no React, no clock access. Callers pass
 * `now` explicitly (epoch milliseconds), which keeps every function
 * deterministic and trivially testable.
 */

/** Recall quality, per SM-2: 0–2 are failures, 3–5 are increasingly easy successes. */
export type Quality = 0 | 1 | 2 | 3 | 4 | 5

/** Scheduling state for one shortcut. Identified by the chord's pack-level id. */
export interface Card {
  /** Stable id of the shortcut this card tracks, e.g. `"vscode:go-to-definition"`. */
  id: string
  /** Ease factor. Starts at 2.5, never below 1.3. */
  ease: number
  /** Current inter-repetition interval in days. 0 until the first review. */
  interval: number
  /** Consecutive successful repetitions. Resets on any quality < 3. */
  repetitions: number
  /** Epoch ms when the card is next due. A new card is due immediately. */
  due: number
}

export const INITIAL_EASE = 2.5
export const MIN_EASE = 1.3

const DAY_MS = 24 * 60 * 60 * 1000

/** A brand-new card, due immediately so it enters the drill queue right away. */
export function createCard(id: string, now: number): Card {
  return { id, ease: INITIAL_EASE, interval: 0, repetitions: 0, due: now }
}

/** True when the card should be drilled at time `now`. */
export function isDue(card: Card, now: number): boolean {
  return card.due <= now
}

/**
 * Apply one graded review to a card and return the updated card (the input is
 * not mutated). `now` is when the review happened; the next due date is
 * `now + interval`.
 */
export function review(card: Card, quality: Quality, now: number): Card {
  if (!Number.isInteger(quality) || quality < 0 || quality > 5) {
    throw new RangeError(`quality must be an integer 0-5, got ${quality}`)
  }

  if (quality < 3) {
    // Failed recall: relearn from the start. Ease is left alone (per SM-2),
    // so a lapse doesn't permanently punish an otherwise-easy card.
    return { ...card, repetitions: 0, interval: 1, due: now + DAY_MS }
  }

  const repetitions = card.repetitions + 1
  const interval =
    repetitions === 1 ? 1 : repetitions === 2 ? 6 : Math.round(card.interval * card.ease)
  const ease = Math.max(
    MIN_EASE,
    card.ease + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02)),
  )

  return { ...card, repetitions, interval, ease, due: now + interval * DAY_MS }
}

/**
 * Cards due at `now`, most overdue first so long-neglected shortcuts surface
 * before ones that just came due. Ties keep the input order (stable sort).
 */
export function selectDue(cards: readonly Card[], now: number): Card[] {
  return cards.filter((card) => isDue(card, now)).sort((a, b) => a.due - b.due)
}

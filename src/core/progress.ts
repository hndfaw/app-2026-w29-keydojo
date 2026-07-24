/**
 * Progress metrics for the dashboard: per pack, how far the user has gotten
 * (learned count), what's waiting (reviews due today), and how reliably they
 * recall (lifetime accuracy from the persisted `ReviewStats` tallies).
 *
 * Pure and framework-free, like the scheduler: callers pass `now` explicitly
 * (epoch milliseconds) and get back plain data. "Today" means the local
 * calendar day containing `now`, so a card due at 9 PM tonight counts as due
 * today even when the user checks in the morning.
 */

import { cardId, type Pack } from './pack'
import { isDue, type Card } from './scheduler'
import type { ReviewStats } from './storage'

/**
 * Consecutive successful repetitions before a shortcut counts as learned.
 * After three SM-2 successes the interval is past the 6-day mark, i.e. the
 * chord has survived roughly a week without the user relearning it.
 */
export const LEARNED_REPETITIONS = 3

/** Has this card been recalled enough times in a row to count as learned? */
export function isLearned(card: Card): boolean {
  return card.repetitions >= LEARNED_REPETITIONS
}

/** The last millisecond of the local calendar day containing `now`. */
export function endOfDay(now: number): number {
  const day = new Date(now)
  day.setHours(23, 59, 59, 999)
  return day.getTime()
}

/** Progress of one pack, aggregated from its tracked cards and tallies. */
export interface PackProgress {
  packId: string
  name: string
  /** Shortcuts the pack ships. */
  total: number
  /** Shortcuts the user has drilled at least once (a card exists). */
  started: number
  /** Tracked shortcuts that count as learned — see `isLearned`. */
  learned: number
  /** Tracked cards due by the end of today, local time. */
  dueToday: number
  /** Lifetime graded drills for this pack's shortcuts. */
  attempts: number
  /** Lifetime successful recalls (quality >= 3). */
  hits: number
  /** hits / attempts, or null before the pack's first graded drill. */
  accuracy: number | null
}

/**
 * Aggregate one pack's progress. Cards and stats belonging to other packs (or
 * to shortcuts the pack no longer ships) are ignored, so a renamed shortcut
 * never inflates its old pack's numbers.
 */
export function packProgress(
  pack: Pack,
  cards: readonly Card[],
  stats: Record<string, ReviewStats>,
  now: number,
): PackProgress {
  const ids = new Set(pack.shortcuts.map((shortcut) => cardId(pack, shortcut)))
  const tracked = cards.filter((card) => ids.has(card.id))
  const cutoff = endOfDay(now)

  let attempts = 0
  let hits = 0
  for (const [id, tally] of Object.entries(stats)) {
    if (!ids.has(id)) continue
    attempts += tally.total
    hits += tally.hits
  }

  return {
    packId: pack.id,
    name: pack.name,
    total: pack.shortcuts.length,
    started: tracked.length,
    learned: tracked.filter(isLearned).length,
    dueToday: tracked.filter((card) => isDue(card, cutoff)).length,
    attempts,
    hits,
    accuracy: attempts === 0 ? null : hits / attempts,
  }
}

/** `packProgress` for every pack, in the given (display) order. */
export function progressReport(
  packs: readonly Pack[],
  cards: readonly Card[],
  stats: Record<string, ReviewStats>,
  now: number,
): PackProgress[] {
  return packs.map((pack) => packProgress(pack, cards, stats, now))
}

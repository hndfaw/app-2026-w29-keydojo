/**
 * Drill-session flow: what to drill this sitting, and how the sitting went.
 *
 * A session is a fixed-length queue built once at start time: every tracked
 * card that is due (most overdue first, via `selectDue`), then shortcuts the
 * user has never drilled (in the pack's teaching order, as fresh cards), capped
 * at `SESSION_LENGTH`. The queue does not change mid-session — reviews only
 * reschedule cards for *later* sessions, so the drill never reshuffles under
 * the user's fingers.
 *
 * Pure and framework-free, like the scheduler it builds on: callers pass `now`
 * explicitly and get back plain data.
 */

import type { Shortcut } from './pack'
import { createCard, selectDue, type Card, type Quality } from './scheduler'

/** Cap on drills per session — enough to feel like practice, short enough to finish. */
export const SESSION_LENGTH = 10

/** A shortcut of the selected pack, tagged with its scheduler card id. */
export interface PackItem {
  cardId: string
  shortcut: Shortcut
}

/** One queue entry: the shortcut to drill and the card that schedules it. */
export interface SessionItem extends PackItem {
  card: Card
}

/**
 * Build a session queue from the pack's shortcuts and the persisted cards:
 * due cards first (most overdue first), then never-drilled shortcuts in pack
 * order, at most `limit` entries. Cards whose shortcut no longer exists in the
 * pack (renamed or removed by a pack update) are skipped, not drilled blind.
 */
export function buildSession(
  items: readonly PackItem[],
  cards: readonly Card[],
  now: number,
  limit: number = SESSION_LENGTH,
): SessionItem[] {
  const itemByCardId = new Map(items.map((item) => [item.cardId, item]))
  const tracked = new Set(cards.map((card) => card.id))

  const due = selectDue(cards, now)
    .filter((card) => itemByCardId.has(card.id))
    .map((card) => ({ ...itemByCardId.get(card.id)!, card }))

  const fresh = items
    .filter((item) => !tracked.has(item.cardId))
    .map((item) => ({ ...item, card: createCard(item.cardId, now) }))

  return [...due, ...fresh].slice(0, Math.max(0, limit))
}

/** How a finished session went. A hit is a successful recall (quality >= 3). */
export interface SessionSummary {
  total: number
  hits: number
  lapses: number
  /** hits / total, or 0 for an empty session. */
  accuracy: number
}

/** Summarize the graded qualities of one session, in drill order. */
export function summarize(qualities: readonly Quality[]): SessionSummary {
  const total = qualities.length
  const hits = qualities.filter((quality) => quality >= 3).length
  return { total, hits, lapses: total - hits, accuracy: total === 0 ? 0 : hits / total }
}

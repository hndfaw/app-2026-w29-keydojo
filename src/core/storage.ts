/**
 * Persistence layer for Keydojo drill progress.
 *
 * Everything the user accumulates — their scheduler cards and which pack they
 * last drilled — is serialized under a single versioned envelope in
 * `localStorage`. The envelope carries a `version` so that future shape changes
 * can migrate old saves forward instead of silently losing progress or, worse,
 * crashing on a stale payload.
 *
 * Design rules:
 *   - Every read is defensive. A missing key, malformed JSON, a wrong-typed
 *     field, or a version we don't recognize never throws to the caller — it
 *     falls back to a fresh default state. Losing progress is bad; a drill app
 *     that won't start because of one corrupt key is worse.
 *   - Migrations run oldest-to-newest via `migrate`. A save from a *newer*
 *     version than this build understands is treated as unreadable (we can't
 *     know its shape) and discarded to a default rather than guessed at.
 *   - The `Storage` dependency is injected, so the whole module is testable
 *     without a DOM. In the browser, callers pass `window.localStorage`.
 */

import type { Card } from './scheduler'

/** Bump this whenever the persisted shape changes, and add a `migrate` step. */
export const SCHEMA_VERSION = 2

/** The default localStorage key. Callers may override for tests or namespacing. */
export const STORAGE_KEY = 'keydojo:state'

/** Lifetime graded-drill tallies for one card. A hit is quality >= 3. */
export interface ReviewStats {
  hits: number
  total: number
}

/** The application state we persist between sessions. */
export interface PersistedState {
  /** Scheduler cards, one per shortcut the user has encountered. */
  cards: Card[]
  /** Id of the pack the user last selected, or null if none chosen yet. */
  selectedPack: string | null
  /** Review tallies per card id, feeding the progress dashboard. */
  stats: Record<string, ReviewStats>
}

/** The on-disk envelope: a schema version wrapping the payload. */
interface Envelope {
  version: number
  state: PersistedState
}

/** A pristine state for a first-time user or an unreadable save. */
export function defaultState(): PersistedState {
  return { cards: [], selectedPack: null, stats: {} }
}

/** Type guard: is this a plausible `Card`? Used to reject corrupt payloads. */
function isCard(value: unknown): value is Card {
  if (typeof value !== 'object' || value === null) return false
  const c = value as Record<string, unknown>
  return (
    typeof c.id === 'string' &&
    typeof c.ease === 'number' &&
    typeof c.interval === 'number' &&
    typeof c.repetitions === 'number' &&
    typeof c.due === 'number'
  )
}

/** Type guard: is this a plausible `ReviewStats`? */
function isReviewStats(value: unknown): value is ReviewStats {
  if (typeof value !== 'object' || value === null) return false
  const s = value as Record<string, unknown>
  return typeof s.hits === 'number' && typeof s.total === 'number'
}

/** Type guard for the `stats` map. */
function isStats(value: unknown): value is Record<string, ReviewStats> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false
  return Object.values(value).every(isReviewStats)
}

/** Type guard for a decoded `PersistedState`. */
function isPersistedState(value: unknown): value is PersistedState {
  if (typeof value !== 'object' || value === null) return false
  const s = value as Record<string, unknown>
  if (!Array.isArray(s.cards) || !s.cards.every(isCard)) return false
  if (!isStats(s.stats)) return false
  return s.selectedPack === null || typeof s.selectedPack === 'string'
}

/**
 * Upgrade a raw decoded envelope to the current schema, or return null if it
 * can't be understood. Add a `case` here for each old version as the shape
 * evolves; each case should fall through to the next so a v1 save walks all
 * the way up to the current version.
 */
function migrate(raw: unknown): PersistedState | null {
  if (typeof raw !== 'object' || raw === null) return null
  const env = raw as Record<string, unknown>
  const version = env.version

  if (typeof version !== 'number' || version < 1 || version > SCHEMA_VERSION) {
    // Unknown, pre-versioned, or from a newer build: we can't safely read it.
    return null
  }

  let state = env.state

  // v1 → v2: review tallies were added; an older save simply has none yet.
  if (version < 2 && typeof state === 'object' && state !== null) {
    state = { ...(state as Record<string, unknown>), stats: {} }
  }

  if (isPersistedState(state)) return state
  return null
}

/**
 * Load persisted state from `storage`. Returns `defaultState()` for any
 * missing, corrupt, or unrecognized payload — never throws.
 */
export function loadState(storage: Storage, key: string = STORAGE_KEY): PersistedState {
  let raw: string | null
  try {
    raw = storage.getItem(key)
  } catch {
    // Storage can throw (private mode, disabled, quota). Treat as empty.
    return defaultState()
  }
  if (raw === null) return defaultState()

  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return defaultState()
  }

  return migrate(parsed) ?? defaultState()
}

/**
 * Persist `state` to `storage` under the current schema version. Returns true
 * on success, false if the write failed (e.g. quota exceeded) — callers can
 * decide whether to surface that, but it never throws.
 */
export function saveState(
  storage: Storage,
  state: PersistedState,
  key: string = STORAGE_KEY,
): boolean {
  const envelope: Envelope = { version: SCHEMA_VERSION, state }
  try {
    storage.setItem(key, JSON.stringify(envelope))
    return true
  } catch {
    return false
  }
}

/** Remove any persisted state. Useful for a "reset progress" action. */
export function clearState(storage: Storage, key: string = STORAGE_KEY): void {
  try {
    storage.removeItem(key)
  } catch {
    // Nothing to do — a failed clear leaves the old state, which loadState
    // will still validate on next read.
  }
}

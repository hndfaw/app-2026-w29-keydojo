/**
 * Pack registry + selection logic.
 *
 * The app drills one pack at a time (the persisted `selectedPack` id). This
 * module is the single source of truth for which packs exist and resolves a
 * possibly-stale or missing selection to a concrete pack, so callers never have
 * to handle "the saved pack id no longer exists" themselves.
 */

import type { Pack, Shortcut } from '../core/pack'
import { cardId } from '../core/pack'
import { vscodePack } from './vscode'
import { vimPack } from './vim'

/** Every pack the app ships, in display order. */
export const ALL_PACKS: readonly Pack[] = [vscodePack, vimPack]

/** The pack selected for a first-time user. */
export const DEFAULT_PACK_ID = vscodePack.id

/** Look up a pack by id, or undefined if there's no such pack. */
export function getPack(id: string | null | undefined): Pack | undefined {
  return ALL_PACKS.find((p) => p.id === id)
}

/** Is `id` a currently-known pack? */
export function isKnownPack(id: string | null | undefined): boolean {
  return getPack(id) !== undefined
}

/**
 * Resolve a persisted `selectedPack` id to a concrete pack. A null, missing, or
 * no-longer-known id falls back to the default pack, so the drill always has
 * something to run.
 */
export function resolvePack(selected: string | null | undefined): Pack {
  return getPack(selected) ?? getPack(DEFAULT_PACK_ID)!
}

/** Resolve to a valid pack id (the counterpart of `resolvePack`). */
export function resolvePackId(selected: string | null | undefined): string {
  return resolvePack(selected).id
}

/** Lightweight rows for a pack picker: id, name, description, shortcut count. */
export function packSummaries(): { id: string; name: string; description: string; count: number }[] {
  return ALL_PACKS.map((p) => ({
    id: p.id,
    name: p.name,
    description: p.description,
    count: p.shortcuts.length,
  }))
}

/** The shortcuts of the resolved pack, each tagged with its scheduler card id. */
export function selectedShortcuts(
  selected: string | null | undefined,
): { cardId: string; shortcut: Shortcut }[] {
  const pack = resolvePack(selected)
  return pack.shortcuts.map((shortcut) => ({ cardId: cardId(pack, shortcut), shortcut }))
}

export { vscodePack, vimPack }

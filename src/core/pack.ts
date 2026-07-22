/**
 * Shortcut pack format.
 *
 * A pack is a named set of shortcuts to drill — an `action` prompt the user
 * reads ("Go to definition") paired with the `chord` they're meant to press.
 * Chords are written in the same mini-language `parseChord` accepts, so a pack
 * author can use `Mod` for the Cmd-on-mac / Ctrl-elsewhere key and let the
 * platform resolve it. When a shortcut genuinely differs between platforms
 * beyond that (not just Cmd vs Ctrl), the author supplies an explicit
 * `chordMac` / `chordOther` override.
 *
 * The scheduler tracks each shortcut by a globally-unique card id of the form
 * `"<packId>:<shortcutId>"` — see `cardId`. That namespacing keeps two packs
 * that both define, say, `save` from colliding in one card store.
 *
 * This module is pure data + validation; no React, no DOM. Packs themselves
 * live in `src/packs/`.
 */

import { normalizeChord, type Platform } from './chord'

/** One drillable shortcut within a pack. */
export interface Shortcut {
  /** Unique within its pack. Kebab-case, e.g. `"go-to-definition"`. */
  id: string
  /** The prompt shown during a drill, e.g. `"Go to definition"`. */
  action: string
  /**
   * The chord to press, in `parseChord` syntax. May use `Mod` for the
   * Cmd/Ctrl key. Used for any platform without a specific override below.
   */
  chord: string
  /** Optional macOS-specific chord, when the shortcut isn't just Cmd-for-Ctrl. */
  chordMac?: string
  /** Optional non-macOS chord, for the same reason. */
  chordOther?: string
  /** Optional one-line hint or context shown after grading. */
  note?: string
}

/** A named collection of shortcuts. */
export interface Pack {
  /** Unique pack id, kebab-case, e.g. `"vscode"`. */
  id: string
  /** Display name, e.g. `"VSCode"`. */
  name: string
  /** One-line description of what the pack covers. */
  description: string
  /** The shortcuts, in a sensible teaching order. */
  shortcuts: Shortcut[]
}

/** The scheduler card id for a shortcut: `"<packId>:<shortcutId>"`. */
export function cardId(pack: Pack, shortcut: Shortcut): string {
  return `${pack.id}:${shortcut.id}`
}

/** Split a card id back into its pack and shortcut parts (first colon wins). */
export function parseCardId(id: string): { packId: string; shortcutId: string } | null {
  const i = id.indexOf(':')
  if (i <= 0 || i === id.length - 1) return null
  return { packId: id.slice(0, i), shortcutId: id.slice(i + 1) }
}

/**
 * The raw (un-normalized) chord string for a shortcut on `platform`, honoring
 * any platform override.
 */
export function chordFor(shortcut: Shortcut, platform: Platform): string {
  if (platform === 'mac' && shortcut.chordMac) return shortcut.chordMac
  if (platform === 'other' && shortcut.chordOther) return shortcut.chordOther
  return shortcut.chord
}

/** The canonical chord string a user's keypress is graded against. */
export function expectedChord(shortcut: Shortcut, platform: Platform): string {
  return normalizeChord(chordFor(shortcut, platform), platform)
}

/**
 * Validate a pack's shape and every chord it declares. Returns a list of
 * human-readable problems; an empty list means the pack is well-formed. This
 * runs in tests (so a typo in pack data fails CI) rather than at runtime.
 */
export function validatePack(pack: Pack): string[] {
  const errors: string[] = []
  if (!pack.id.trim()) errors.push('pack id is empty')
  if (pack.id.includes(':')) errors.push(`pack id "${pack.id}" must not contain ':'`)
  if (!pack.name.trim()) errors.push(`pack "${pack.id}" has no name`)
  if (pack.shortcuts.length === 0) errors.push(`pack "${pack.id}" has no shortcuts`)

  const seen = new Set<string>()
  for (const s of pack.shortcuts) {
    const where = `${pack.id}:${s.id || '(no id)'}`
    if (!s.id.trim()) errors.push(`a shortcut in "${pack.id}" has no id`)
    if (s.id.includes(':')) errors.push(`shortcut id "${where}" must not contain ':'`)
    if (seen.has(s.id)) errors.push(`duplicate shortcut id "${where}"`)
    seen.add(s.id)
    if (!s.action.trim()) errors.push(`shortcut "${where}" has no action prompt`)

    // Every platform variant must parse, so grading never hits a bad chord.
    for (const platform of ['mac', 'other'] as const) {
      try {
        expectedChord(s, platform)
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err)
        errors.push(`shortcut "${where}" has an invalid ${platform} chord: ${msg}`)
      }
    }
  }
  return errors
}

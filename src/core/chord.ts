/**
 * Chord types and normalization.
 *
 * A "chord" is one keystroke: zero or more modifiers plus exactly one main key.
 * Everything downstream (drills, packs, grading) compares chords as canonical
 * strings, so this module is the single place that decides what canonical means:
 *
 *   - modifiers always appear in the order Ctrl, Alt, Shift, Meta
 *   - the main key is spelled with a canonical name (`Escape`, `ArrowUp`, `A`, `1`)
 *   - the pseudo-modifier `Mod` resolves per-OS: Meta on macOS, Ctrl elsewhere
 *
 * Pure and framework-free — no DOM, no React.
 */

export type Modifier = 'Ctrl' | 'Alt' | 'Shift' | 'Meta'

/** Platform the chord is being interpreted for. Drives `Mod` resolution. */
export type Platform = 'mac' | 'other'

export interface Chord {
  /** Canonical order, no duplicates. */
  modifiers: Modifier[]
  /** Canonical main key name, e.g. `A`, `1`, `Escape`, `ArrowLeft`. */
  key: string
}

/** Canonical modifier order. Chord strings always list modifiers this way. */
export const MODIFIER_ORDER: readonly Modifier[] = ['Ctrl', 'Alt', 'Shift', 'Meta']

/**
 * Modifier spellings accepted on input. Packs are hand-written, so we take the
 * common aliases (`cmd`, `option`, `super`, …) and normalize them here.
 * `mod` is deliberately absent — it is resolved separately, per-platform.
 */
const MODIFIER_ALIASES: Record<string, Modifier> = {
  ctrl: 'Ctrl',
  control: 'Ctrl',
  ctl: 'Ctrl',
  alt: 'Alt',
  option: 'Alt',
  opt: 'Alt',
  shift: 'Shift',
  meta: 'Meta',
  cmd: 'Meta',
  command: 'Meta',
  super: 'Meta',
  win: 'Meta',
}

/** Main-key spellings accepted on input, mapped to their canonical name. */
const KEY_ALIASES: Record<string, string> = {
  esc: 'Escape',
  escape: 'Escape',
  enter: 'Enter',
  return: 'Enter',
  cr: 'Enter',
  tab: 'Tab',
  space: 'Space',
  spacebar: 'Space',
  ' ': 'Space',
  backspace: 'Backspace',
  bs: 'Backspace',
  del: 'Delete',
  delete: 'Delete',
  ins: 'Insert',
  insert: 'Insert',
  home: 'Home',
  end: 'End',
  pageup: 'PageUp',
  pgup: 'PageUp',
  pagedown: 'PageDown',
  pgdn: 'PageDown',
  up: 'ArrowUp',
  arrowup: 'ArrowUp',
  down: 'ArrowDown',
  arrowdown: 'ArrowDown',
  left: 'ArrowLeft',
  arrowleft: 'ArrowLeft',
  right: 'ArrowRight',
  arrowright: 'ArrowRight',
}

/** Thrown when a chord string can't be understood. */
export class ChordParseError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'ChordParseError'
  }
}

/** True when `token` (any casing) names a modifier, including `Mod`. */
function readModifier(token: string, platform: Platform): Modifier | null {
  const lower = token.toLowerCase()
  if (lower === 'mod') return platform === 'mac' ? 'Meta' : 'Ctrl'
  return MODIFIER_ALIASES[lower] ?? null
}

/**
 * Canonicalize a main-key name. Single characters become uppercase (so `a` and
 * `A` are the same key — `Shift` carries the case distinction); named keys go
 * through the alias table; anything else keeps the caller's spelling with a
 * capitalized first letter, which matches DOM `KeyboardEvent.key` for the keys
 * we don't enumerate (`F5`, `Backquote`, …).
 */
export function normalizeKey(key: string): string {
  if (key === '') throw new ChordParseError('chord is missing a main key')
  const alias = KEY_ALIASES[key.toLowerCase()]
  if (alias) return alias
  if ([...key].length === 1) return key.toUpperCase()
  return key[0].toUpperCase() + key.slice(1)
}

/** Sort into canonical order and drop duplicates. */
function canonicalModifiers(modifiers: Iterable<Modifier>): Modifier[] {
  const present = new Set(modifiers)
  return MODIFIER_ORDER.filter((m) => present.has(m))
}

/**
 * Parse a chord string such as `"Mod+Shift+p"` into its parts.
 *
 * `+` separates tokens; a literal `+` as the main key is written as the last
 * token (`"Ctrl++"`), which falls out of splitting since we only treat the
 * final token as the key.
 */
export function parseChord(input: string, platform: Platform = 'other'): Chord {
  const trimmed = input.trim()
  if (trimmed === '') throw new ChordParseError('chord string is empty')

  const tokens = splitTokens(trimmed)
  const keyToken = tokens[tokens.length - 1]
  const modifierTokens = tokens.slice(0, -1)

  const modifiers: Modifier[] = []
  for (const token of modifierTokens) {
    const modifier = readModifier(token, platform)
    if (!modifier) {
      throw new ChordParseError(`"${token}" in "${input}" is not a modifier`)
    }
    modifiers.push(modifier)
  }

  // A trailing modifier name ("Ctrl+Shift") is a chord with no main key.
  if (readModifier(keyToken, platform)) {
    throw new ChordParseError(`"${input}" ends with a modifier, not a key`)
  }

  return { modifiers: canonicalModifiers(modifiers), key: normalizeKey(keyToken) }
}

/**
 * Split on `+` while letting the main key itself be `+`. Empty tokens are only
 * legal as the final one (`"Ctrl++"` → `['Ctrl', '+']`).
 */
function splitTokens(input: string): string[] {
  if (input === '+') return ['+']
  const raw = input.split('+')
  // "Ctrl++" splits to ['Ctrl', '', ''] — two trailing empties mean the main key
  // is a literal '+'. A single trailing empty ("Ctrl+") is just malformed.
  if (raw.length > 2 && raw[raw.length - 1] === '' && raw[raw.length - 2] === '') {
    return [...raw.slice(0, -2).map((t) => t.trim()), '+']
  }
  const tokens = raw.map((t) => t.trim())
  if (tokens.some((t) => t === '')) {
    throw new ChordParseError(`"${input}" has an empty token`)
  }
  return tokens
}

/** Render a chord as its canonical string. */
export function formatChord(chord: Chord): string {
  return [...canonicalModifiers(chord.modifiers), normalizeKey(chord.key)].join('+')
}

/**
 * Normalize a chord — given as a string or a `Chord` — to its canonical string.
 * This is what packs are compared against and what gets stored.
 */
export function normalizeChord(input: string | Chord, platform: Platform = 'other'): string {
  const chord = typeof input === 'string' ? parseChord(input, platform) : input
  return formatChord(chord)
}

/** True when two chords mean the same keystroke on `platform`. */
export function chordsEqual(
  a: string | Chord,
  b: string | Chord,
  platform: Platform = 'other',
): boolean {
  return normalizeChord(a, platform) === normalizeChord(b, platform)
}

/** Detect the platform from a user-agent-ish string. Defaults to `other`. */
export function detectPlatform(platformString = ''): Platform {
  return /mac|iphone|ipad|ipod/i.test(platformString) ? 'mac' : 'other'
}

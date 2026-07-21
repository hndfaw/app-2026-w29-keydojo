/**
 * Capture keystrokes as canonical chords.
 *
 * `chordFromEvent` does the pure event → `Chord` conversion; `useKeyCapture`
 * wires it to a `keydown` listener and hands each complete chord (modifiers +
 * a main key) to a callback as its canonical string. Modifier-only presses
 * (holding Shift on its own) are not chords and are ignored.
 */

import { useEffect, useRef } from 'react'
import { formatChord, normalizeKey, type Chord, type Modifier } from '../core/chord'

/** `KeyboardEvent.key` values that are modifiers, not main keys. */
const MODIFIER_KEYS = new Set(['Control', 'Alt', 'Shift', 'Meta', 'OS'])

/**
 * Convert a keydown event into a `Chord`, or `null` when the event is not a
 * complete chord (a bare modifier, or a dead key from a compose sequence).
 *
 * Modifiers come from the event's boolean flags, so no per-platform `Mod`
 * resolution is needed — the event already says which concrete keys were down.
 * The main key comes from `event.key`, except when Alt rewrites it (macOS types
 * `å` for Alt+A): if Alt is down and `event.code` names a plain letter or
 * digit, that physical key wins, so Alt chords match how packs spell them.
 */
export function chordFromEvent(event: KeyboardEvent): Chord | null {
  if (MODIFIER_KEYS.has(event.key) || event.key === 'Dead') return null

  const modifiers: Modifier[] = []
  if (event.ctrlKey) modifiers.push('Ctrl')
  if (event.altKey) modifiers.push('Alt')
  if (event.shiftKey) modifiers.push('Shift')
  if (event.metaKey) modifiers.push('Meta')

  let key = event.key
  if (event.altKey) {
    const physical = /^(?:Key([A-Z])|Digit([0-9]))$/.exec(event.code)
    if (physical) key = physical[1] ?? physical[2]
  }

  return { modifiers, key: normalizeKey(key) }
}

export interface KeyCaptureOptions {
  /** When false, the listener is not attached at all. Default true. */
  enabled?: boolean
  /**
   * Call `preventDefault()` on every captured chord, so drilling Ctrl+P
   * doesn't open the browser's print dialog. Default true.
   */
  preventDefault?: boolean
  /** Where to listen. Defaults to `window`. */
  target?: EventTarget
}

/**
 * Call `onChord` with the canonical chord string for every complete chord
 * typed while the hook is enabled. The raw event is passed alongside for
 * callers that need it. The callback may change between renders without
 * re-attaching the listener.
 */
export function useKeyCapture(
  onChord: (chord: string, event: KeyboardEvent) => void,
  options: KeyCaptureOptions = {},
): void {
  const { enabled = true, preventDefault = true, target } = options

  const onChordRef = useRef(onChord)
  onChordRef.current = onChord

  useEffect(() => {
    if (!enabled) return
    const listenTarget = target ?? window

    const handle = (event: Event) => {
      const chord = chordFromEvent(event as KeyboardEvent)
      if (!chord) return
      if (preventDefault) event.preventDefault()
      onChordRef.current(formatChord(chord), event as KeyboardEvent)
    }

    listenTarget.addEventListener('keydown', handle)
    return () => listenTarget.removeEventListener('keydown', handle)
  }, [enabled, preventDefault, target])
}

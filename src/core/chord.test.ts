import { describe, expect, it } from 'vitest'
import {
  ChordParseError,
  MODIFIER_ORDER,
  chordsEqual,
  detectPlatform,
  formatChord,
  normalizeChord,
  normalizeKey,
  parseChord,
  type Platform,
} from './chord'

describe('parseChord', () => {
  it('splits modifiers from the main key', () => {
    expect(parseChord('Ctrl+Shift+p')).toEqual({ modifiers: ['Ctrl', 'Shift'], key: 'P' })
  })

  it('accepts a bare key', () => {
    expect(parseChord('esc')).toEqual({ modifiers: [], key: 'Escape' })
  })

  it('reads a literal + as the main key', () => {
    expect(parseChord('Ctrl++')).toEqual({ modifiers: ['Ctrl'], key: '+' })
    expect(parseChord('+')).toEqual({ modifiers: [], key: '+' })
  })

  it('ignores surrounding and inter-token whitespace', () => {
    expect(parseChord('  Ctrl + Shift + p  ')).toEqual({
      modifiers: ['Ctrl', 'Shift'],
      key: 'P',
    })
  })

  it('rejects chords with no main key', () => {
    expect(() => parseChord('Ctrl+Shift')).toThrow(ChordParseError)
    expect(() => parseChord('')).toThrow(ChordParseError)
    expect(() => parseChord('   ')).toThrow(ChordParseError)
    expect(() => parseChord('Ctrl+')).toThrow(ChordParseError)
  })

  it('rejects a modifier in the key position even when aliased', () => {
    expect(() => parseChord('Ctrl+cmd')).toThrow(ChordParseError)
    expect(() => parseChord('Mod', 'mac')).toThrow(ChordParseError)
  })

  it('rejects unknown modifiers', () => {
    expect(() => parseChord('Hyper+p')).toThrow(ChordParseError)
    // A key alias is still not a modifier when it sits in a modifier slot.
    expect(() => parseChord('esc+p')).toThrow(ChordParseError)
  })

  it('reports which token it choked on', () => {
    expect(() => parseChord('Hyper+p')).toThrow(/"Hyper" in "Hyper\+p" is not a modifier/)
    expect(() => parseChord('Ctrl+Shift')).toThrow(/ends with a modifier/)
  })
})

describe('normalizeKey', () => {
  it('uppercases single characters so Shift carries the case distinction', () => {
    expect(normalizeKey('a')).toBe('A')
    expect(normalizeKey('A')).toBe('A')
    expect(normalizeKey('1')).toBe('1')
    expect(normalizeKey('/')).toBe('/')
  })

  it('treats a multi-byte character as one key', () => {
    expect(normalizeKey('é')).toBe('É')
  })

  it('maps named-key aliases case-insensitively', () => {
    const cases: [string, string][] = [
      ['esc', 'Escape'],
      ['ESCAPE', 'Escape'],
      ['return', 'Enter'],
      ['cr', 'Enter'],
      ['space', 'Space'],
      [' ', 'Space'],
      ['bs', 'Backspace'],
      ['del', 'Delete'],
      ['ins', 'Insert'],
      ['pgup', 'PageUp'],
      ['pgdn', 'PageDown'],
      ['up', 'ArrowUp'],
      ['arrowdown', 'ArrowDown'],
      ['left', 'ArrowLeft'],
      ['RIGHT', 'ArrowRight'],
    ]
    for (const [input, expected] of cases) {
      expect(normalizeKey(input)).toBe(expected)
    }
  })

  it('capitalizes unknown multi-character keys to match KeyboardEvent.key', () => {
    expect(normalizeKey('f5')).toBe('F5')
    expect(normalizeKey('F5')).toBe('F5')
    expect(normalizeKey('backquote')).toBe('Backquote')
  })

  it('rejects an empty key', () => {
    expect(() => normalizeKey('')).toThrow(ChordParseError)
  })
})

describe('normalizeChord', () => {
  it('puts modifiers in canonical order regardless of input order', () => {
    expect(normalizeChord('Shift+Alt+Ctrl+k')).toBe('Ctrl+Alt+Shift+K')
    expect(normalizeChord('Meta+Ctrl+k')).toBe('Ctrl+Meta+K')
    expect(normalizeChord('Meta+Shift+Alt+Ctrl+k')).toBe('Ctrl+Alt+Shift+Meta+K')
  })

  it('emits modifiers in exactly MODIFIER_ORDER', () => {
    const all = normalizeChord('Meta+Shift+Alt+Ctrl+k').split('+').slice(0, -1)
    expect(all).toEqual([...MODIFIER_ORDER])
  })

  it('drops duplicate modifiers however they were spelled', () => {
    expect(normalizeChord('Ctrl+ctrl+k')).toBe('Ctrl+K')
    expect(normalizeChord('cmd+command+super+k')).toBe('Meta+K')
    expect(normalizeChord('Mod+Ctrl+k', 'other')).toBe('Ctrl+K')
  })

  it('normalizes modifier and key aliases', () => {
    expect(normalizeChord('cmd+option+left', 'mac')).toBe('Alt+Meta+ArrowLeft')
    expect(normalizeChord('control+return')).toBe('Ctrl+Enter')
    expect(normalizeChord('ctl+opt+pgdn')).toBe('Ctrl+Alt+PageDown')
    expect(normalizeChord('win+e')).toBe('Meta+E')
  })

  it('accepts a Chord object as well as a string', () => {
    expect(normalizeChord({ modifiers: ['Shift', 'Ctrl'], key: 'a' })).toBe('Ctrl+Shift+A')
  })

  it('canonicalizes a Chord object built by hand', () => {
    // Objects skip parsing, so ordering and aliasing still have to be applied.
    expect(normalizeChord({ modifiers: ['Meta', 'Alt', 'Alt'], key: 'esc' })).toBe(
      'Alt+Meta+Escape',
    )
  })

  it('defaults to the non-mac platform', () => {
    expect(normalizeChord('Mod+p')).toBe(normalizeChord('Mod+p', 'other'))
  })

  it('is idempotent', () => {
    for (const input of ['Shift+Alt+Ctrl+k', 'cmd+option+left', 'esc', 'Ctrl++']) {
      const once = normalizeChord(input, 'mac')
      expect(normalizeChord(once, 'mac')).toBe(once)
    }
  })
})

describe('per-OS Cmd/Ctrl handling', () => {
  it('resolves Mod to Meta on mac and Ctrl elsewhere', () => {
    expect(normalizeChord('Mod+p', 'mac')).toBe('Meta+P')
    expect(normalizeChord('Mod+p', 'other')).toBe('Ctrl+P')
  })

  it('resolves Mod case-insensitively', () => {
    expect(normalizeChord('MOD+p', 'mac')).toBe('Meta+P')
    expect(normalizeChord('mod+p', 'other')).toBe('Ctrl+P')
  })

  it('leaves explicit Ctrl and Meta alone on both platforms', () => {
    for (const platform of ['mac', 'other'] as Platform[]) {
      expect(normalizeChord('Ctrl+p', platform)).toBe('Ctrl+P')
      expect(normalizeChord('cmd+p', platform)).toBe('Meta+P')
    }
  })

  it('keeps Mod distinct across platforms', () => {
    expect(normalizeChord('Mod+S', 'mac')).not.toBe(normalizeChord('Mod+S', 'other'))
  })

  it('combines Mod with other modifiers in canonical order', () => {
    expect(normalizeChord('Mod+Shift+p', 'mac')).toBe('Shift+Meta+P')
    expect(normalizeChord('Mod+Shift+p', 'other')).toBe('Ctrl+Shift+P')
  })

  it('collapses Mod+Meta on mac and Mod+Ctrl on other to a single modifier', () => {
    expect(normalizeChord('Mod+cmd+k', 'mac')).toBe('Meta+K')
    expect(normalizeChord('Mod+ctrl+k', 'other')).toBe('Ctrl+K')
  })

  it('keeps Mod+Ctrl as two modifiers on mac', () => {
    expect(normalizeChord('Mod+Ctrl+k', 'mac')).toBe('Ctrl+Meta+K')
  })
})

describe('formatChord', () => {
  it('round-trips through parseChord', () => {
    expect(formatChord(parseChord('alt+F5'))).toBe('Alt+F5')
  })

  it('round-trips every canonical form it produces', () => {
    for (const input of ['Ctrl+Alt+Shift+Meta+K', 'Escape', 'Ctrl++', 'Alt+ArrowUp']) {
      const canonical = normalizeChord(input)
      expect(formatChord(parseChord(canonical))).toBe(canonical)
    }
  })

  it('formats a bare key with no separator', () => {
    expect(formatChord({ modifiers: [], key: 'Escape' })).toBe('Escape')
  })
})

describe('chordsEqual', () => {
  it('compares canonically', () => {
    expect(chordsEqual('Shift+Ctrl+K', 'ctrl+shift+k')).toBe(true)
    expect(chordsEqual('Ctrl+K', 'Ctrl+J')).toBe(false)
  })

  it('distinguishes a missing modifier', () => {
    expect(chordsEqual('Ctrl+Shift+K', 'Ctrl+K')).toBe(false)
  })

  it('mixes strings and Chord objects', () => {
    expect(chordsEqual({ modifiers: ['Ctrl'], key: 'k' }, 'ctrl+K')).toBe(true)
  })

  it('treats Mod as Cmd only on mac', () => {
    expect(chordsEqual('Mod+S', 'Meta+S', 'mac')).toBe(true)
    expect(chordsEqual('Mod+S', 'Meta+S', 'other')).toBe(false)
    expect(chordsEqual('Mod+S', 'Ctrl+S', 'other')).toBe(true)
    expect(chordsEqual('Mod+S', 'Ctrl+S', 'mac')).toBe(false)
  })
})

describe('detectPlatform', () => {
  it('recognizes apple platforms', () => {
    expect(detectPlatform('MacIntel')).toBe('mac')
    expect(detectPlatform('iPhone')).toBe('mac')
    expect(detectPlatform('iPad')).toBe('mac')
    expect(detectPlatform('macintosh')).toBe('mac')
  })

  it('falls back to other', () => {
    expect(detectPlatform('Win32')).toBe('other')
    expect(detectPlatform('Linux x86_64')).toBe('other')
    expect(detectPlatform('')).toBe('other')
    expect(detectPlatform()).toBe('other')
  })
})

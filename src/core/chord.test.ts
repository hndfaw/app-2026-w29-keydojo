import { describe, expect, it } from 'vitest'
import {
  ChordParseError,
  chordsEqual,
  detectPlatform,
  formatChord,
  normalizeChord,
  parseChord,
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

  it('rejects chords with no main key', () => {
    expect(() => parseChord('Ctrl+Shift')).toThrow(ChordParseError)
    expect(() => parseChord('')).toThrow(ChordParseError)
    expect(() => parseChord('Ctrl+')).toThrow(ChordParseError)
  })

  it('rejects unknown modifiers', () => {
    expect(() => parseChord('Hyper+p')).toThrow(ChordParseError)
  })
})

describe('normalizeChord', () => {
  it('puts modifiers in canonical order regardless of input order', () => {
    expect(normalizeChord('Shift+Alt+Ctrl+k')).toBe('Ctrl+Alt+Shift+K')
    expect(normalizeChord('Meta+Ctrl+k')).toBe('Ctrl+Meta+K')
  })

  it('drops duplicate modifiers', () => {
    expect(normalizeChord('Ctrl+ctrl+k')).toBe('Ctrl+K')
  })

  it('normalizes modifier and key aliases', () => {
    expect(normalizeChord('cmd+option+left', 'mac')).toBe('Alt+Meta+ArrowLeft')
    expect(normalizeChord('control+return')).toBe('Ctrl+Enter')
  })

  it('resolves Mod per platform', () => {
    expect(normalizeChord('Mod+p', 'mac')).toBe('Meta+P')
    expect(normalizeChord('Mod+p', 'other')).toBe('Ctrl+P')
  })

  it('accepts a Chord object as well as a string', () => {
    expect(normalizeChord({ modifiers: ['Shift', 'Ctrl'], key: 'a' })).toBe('Ctrl+Shift+A')
  })
})

describe('formatChord', () => {
  it('round-trips through parseChord', () => {
    expect(formatChord(parseChord('alt+F5'))).toBe('Alt+F5')
  })
})

describe('chordsEqual', () => {
  it('compares canonically', () => {
    expect(chordsEqual('Shift+Ctrl+K', 'ctrl+shift+k')).toBe(true)
    expect(chordsEqual('Ctrl+K', 'Ctrl+J')).toBe(false)
  })

  it('treats Mod as Cmd only on mac', () => {
    expect(chordsEqual('Mod+S', 'Meta+S', 'mac')).toBe(true)
    expect(chordsEqual('Mod+S', 'Meta+S', 'other')).toBe(false)
  })
})

describe('detectPlatform', () => {
  it('recognizes apple platforms', () => {
    expect(detectPlatform('MacIntel')).toBe('mac')
    expect(detectPlatform('iPhone')).toBe('mac')
    expect(detectPlatform('Win32')).toBe('other')
    expect(detectPlatform()).toBe('other')
  })
})

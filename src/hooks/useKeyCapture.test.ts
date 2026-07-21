import { renderHook } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { chordFromEvent, useKeyCapture } from './useKeyCapture'

function keydown(init: KeyboardEventInit): KeyboardEvent {
  return new KeyboardEvent('keydown', { cancelable: true, ...init })
}

describe('chordFromEvent', () => {
  it('builds a chord from the event flags and key', () => {
    const chord = chordFromEvent(
      keydown({ key: 'P', code: 'KeyP', ctrlKey: true, shiftKey: true }),
    )
    expect(chord).toEqual({ modifiers: ['Ctrl', 'Shift'], key: 'P' })
  })

  it('captures a bare key with no modifiers', () => {
    expect(chordFromEvent(keydown({ key: 'Escape', code: 'Escape' }))).toEqual({
      modifiers: [],
      key: 'Escape',
    })
  })

  it('returns null for modifier-only presses', () => {
    expect(chordFromEvent(keydown({ key: 'Shift', code: 'ShiftLeft', shiftKey: true }))).toBeNull()
    expect(chordFromEvent(keydown({ key: 'Meta', code: 'MetaLeft', metaKey: true }))).toBeNull()
    expect(chordFromEvent(keydown({ key: 'Control', code: 'ControlLeft', ctrlKey: true }))).toBeNull()
  })

  it('returns null for dead keys', () => {
    expect(chordFromEvent(keydown({ key: 'Dead', code: 'KeyN', altKey: true }))).toBeNull()
  })

  it('normalizes the space key to its canonical name', () => {
    expect(chordFromEvent(keydown({ key: ' ', code: 'Space' }))).toEqual({
      modifiers: [],
      key: 'Space',
    })
  })

  it('uses the physical key when Alt rewrites event.key (macOS Alt+A types å)', () => {
    expect(chordFromEvent(keydown({ key: 'å', code: 'KeyA', altKey: true }))).toEqual({
      modifiers: ['Alt'],
      key: 'A',
    })
    expect(chordFromEvent(keydown({ key: '¡', code: 'Digit1', altKey: true }))).toEqual({
      modifiers: ['Alt'],
      key: '1',
    })
  })

  it('keeps event.key for non-letter physical keys under Alt', () => {
    expect(chordFromEvent(keydown({ key: 'ArrowUp', code: 'ArrowUp', altKey: true }))).toEqual({
      modifiers: ['Alt'],
      key: 'ArrowUp',
    })
  })
})

describe('useKeyCapture', () => {
  it('reports canonical chord strings for keydown events on window', () => {
    const onChord = vi.fn()
    renderHook(() => useKeyCapture(onChord))

    window.dispatchEvent(keydown({ key: 'p', code: 'KeyP', ctrlKey: true, shiftKey: true }))

    expect(onChord).toHaveBeenCalledTimes(1)
    expect(onChord).toHaveBeenCalledWith('Ctrl+Shift+P', expect.any(KeyboardEvent))
  })

  it('ignores modifier-only presses', () => {
    const onChord = vi.fn()
    renderHook(() => useKeyCapture(onChord))

    window.dispatchEvent(keydown({ key: 'Shift', code: 'ShiftLeft', shiftKey: true }))

    expect(onChord).not.toHaveBeenCalled()
  })

  it('prevents the default action by default, but not when opted out', () => {
    const { unmount } = renderHook(() => useKeyCapture(() => {}))
    const prevented = keydown({ key: 'p', code: 'KeyP', ctrlKey: true })
    window.dispatchEvent(prevented)
    expect(prevented.defaultPrevented).toBe(true)
    unmount()

    renderHook(() => useKeyCapture(() => {}, { preventDefault: false }))
    const untouched = keydown({ key: 'q', code: 'KeyQ', ctrlKey: true })
    window.dispatchEvent(untouched)
    expect(untouched.defaultPrevented).toBe(false)
  })

  it('does not listen when disabled', () => {
    const onChord = vi.fn()
    renderHook(() => useKeyCapture(onChord, { enabled: false }))

    window.dispatchEvent(keydown({ key: 'a', code: 'KeyA' }))

    expect(onChord).not.toHaveBeenCalled()
  })

  it('stops listening after unmount', () => {
    const onChord = vi.fn()
    const { unmount } = renderHook(() => useKeyCapture(onChord))
    unmount()

    window.dispatchEvent(keydown({ key: 'a', code: 'KeyA' }))

    expect(onChord).not.toHaveBeenCalled()
  })

  it('listens on a custom target instead of window', () => {
    const target = new EventTarget()
    const onChord = vi.fn()
    renderHook(() => useKeyCapture(onChord, { target }))

    window.dispatchEvent(keydown({ key: 'a', code: 'KeyA' }))
    expect(onChord).not.toHaveBeenCalled()

    target.dispatchEvent(keydown({ key: 'a', code: 'KeyA' }))
    expect(onChord).toHaveBeenCalledWith('A', expect.any(KeyboardEvent))
  })

  it('uses the latest callback without re-attaching the listener', () => {
    const first = vi.fn()
    const second = vi.fn()
    const { rerender } = renderHook(({ cb }) => useKeyCapture(cb), {
      initialProps: { cb: first },
    })

    rerender({ cb: second })
    window.dispatchEvent(keydown({ key: 'a', code: 'KeyA' }))

    expect(first).not.toHaveBeenCalled()
    expect(second).toHaveBeenCalledWith('A', expect.any(KeyboardEvent))
  })
})

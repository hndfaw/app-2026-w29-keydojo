import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import type { Shortcut } from '../core/pack'
import { Drill, drillQuality, MAX_ATTEMPTS } from './Drill'

const shortcut: Shortcut = {
  id: 'command-palette',
  action: 'Open the Command Palette',
  chord: 'Mod+Shift+P',
  note: 'Every command lives here.',
}

function renderDrill(onResult = vi.fn()) {
  render(<Drill shortcut={shortcut} platform="other" onResult={onResult} />)
  return onResult
}

function keydown(init: KeyboardEventInit): void {
  fireEvent.keyDown(window, init)
}

/** The expected chord for `shortcut` on platform "other": Ctrl+Shift+P. */
function pressCorrect(): void {
  keydown({ key: 'p', code: 'KeyP', ctrlKey: true, shiftKey: true })
}

function pressWrong(): void {
  keydown({ key: 'x', code: 'KeyX', ctrlKey: true })
}

describe('drillQuality', () => {
  it('grades 5/4/3 by wrong tries before the hit, 1 on failure', () => {
    expect(drillQuality(true, 0)).toBe(5)
    expect(drillQuality(true, 1)).toBe(4)
    expect(drillQuality(true, 2)).toBe(3)
    expect(drillQuality(false, MAX_ATTEMPTS)).toBe(1)
  })
})

describe('Drill', () => {
  it('shows the action prompt and asks for the shortcut', () => {
    renderDrill()
    expect(screen.getByText('Open the Command Palette')).toBeInTheDocument()
    expect(screen.getByText(/press the shortcut/i)).toBeInTheDocument()
  })

  it('marks a first-try hit correct and shows the chord', () => {
    renderDrill()
    pressCorrect()
    expect(screen.getByText(/correct/i)).toBeInTheDocument()
    expect(screen.getByText('Ctrl')).toBeInTheDocument()
    expect(screen.getByText('Shift')).toBeInTheDocument()
    expect(screen.getByText('P')).toBeInTheDocument()
  })

  it('shows the missed chord and remaining tries on a wrong press', () => {
    renderDrill()
    pressWrong()
    expect(screen.getByText(/you pressed/i)).toBeInTheDocument()
    expect(screen.getByText('X')).toBeInTheDocument()
    expect(screen.getByText(/2 tries left/i)).toBeInTheDocument()
  })

  it('reveals the answer after the tries run out', () => {
    renderDrill()
    for (let i = 0; i < MAX_ATTEMPTS; i++) pressWrong()
    expect(screen.getByText(/the answer was/i)).toBeInTheDocument()
    expect(screen.getByText('P')).toBeInTheDocument()
  })

  it('shows the note after grading', () => {
    renderDrill()
    pressCorrect()
    expect(screen.getByText('Every command lives here.')).toBeInTheDocument()
  })

  it('reports quality 5 via the Next button after a first-try hit', () => {
    const onResult = renderDrill()
    pressCorrect()
    fireEvent.click(screen.getByRole('button', { name: 'Next' }))
    expect(onResult).toHaveBeenCalledExactlyOnceWith(5)
  })

  it('reports one quality lower per wrong try before the hit', () => {
    const onResult = renderDrill()
    pressWrong()
    pressCorrect()
    fireEvent.click(screen.getByRole('button', { name: 'Next' }))
    expect(onResult).toHaveBeenCalledExactlyOnceWith(4)
  })

  it('reports quality 1 when the tries run out', () => {
    const onResult = renderDrill()
    for (let i = 0; i < MAX_ATTEMPTS; i++) pressWrong()
    fireEvent.click(screen.getByRole('button', { name: 'Next' }))
    expect(onResult).toHaveBeenCalledExactlyOnceWith(1)
  })

  it('advances with Enter after grading', () => {
    const onResult = renderDrill()
    pressCorrect()
    keydown({ key: 'Enter', code: 'Enter' })
    expect(onResult).toHaveBeenCalledExactlyOnceWith(5)
  })

  it('advances with Space after grading', () => {
    const onResult = renderDrill()
    pressCorrect()
    keydown({ key: ' ', code: 'Space' })
    expect(onResult).toHaveBeenCalledExactlyOnceWith(5)
  })

  it('reports only once even on a rapid double Enter', () => {
    const onResult = renderDrill()
    pressCorrect()
    keydown({ key: 'Enter', code: 'Enter' })
    keydown({ key: 'Enter', code: 'Enter' })
    expect(onResult).toHaveBeenCalledTimes(1)
  })

  it('ignores other keystrokes after grading instead of re-grading', () => {
    const onResult = renderDrill()
    pressCorrect()
    pressWrong()
    expect(screen.getByText(/correct/i)).toBeInTheDocument()
    expect(onResult).not.toHaveBeenCalled()
  })

  it('does not advance on Enter before the drill is graded', () => {
    const onResult = renderDrill()
    // Enter is a real (wrong) answer here, not an advance.
    keydown({ key: 'Enter', code: 'Enter' })
    expect(onResult).not.toHaveBeenCalled()
    expect(screen.getByText(/2 tries left/i)).toBeInTheDocument()
  })

  it('grades against the platform-resolved chord', () => {
    const onResult = vi.fn()
    render(<Drill shortcut={shortcut} platform="mac" onResult={onResult} />)
    // On mac, Mod resolves to Meta — Ctrl+Shift+P is now a miss…
    pressCorrect()
    expect(screen.getByText(/you pressed/i)).toBeInTheDocument()
    // …and Meta+Shift+P is the hit.
    keydown({ key: 'p', code: 'KeyP', metaKey: true, shiftKey: true })
    expect(screen.getByText(/correct/i)).toBeInTheDocument()
  })
})

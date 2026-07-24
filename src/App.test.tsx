import { fireEvent, render, screen, within } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import App from './App'
import { MAX_ATTEMPTS } from './components/Drill'
import { SESSION_LENGTH } from './core/session'
import { loadState } from './core/storage'

beforeEach(() => {
  window.localStorage.clear()
})

function keydown(init: KeyboardEventInit): void {
  fireEvent.keyDown(window, init)
}

/** Fail the current drill (wrong presses until reveal) and advance past it. */
function failDrill(): void {
  for (let i = 0; i < MAX_ATTEMPTS; i++) {
    keydown({ key: 'F9', code: 'F9' })
  }
  fireEvent.click(screen.getByRole('button', { name: 'Next' }))
}

describe('App', () => {
  it('renders the Keydojo heading', () => {
    render(<App />)
    expect(screen.getByRole('heading', { name: 'Keydojo' })).toBeInTheDocument()
  })

  it('renders the tagline', () => {
    render(<App />)
    expect(screen.getByText(/spaced-repetition trainer/i)).toBeInTheDocument()
  })

  it('renders a drill for the first shortcut of the default pack', () => {
    render(<App />)
    expect(screen.getByText('Open the Command Palette')).toBeInTheDocument()
    expect(screen.getByText(/press the shortcut/i)).toBeInTheDocument()
  })

  it('shows the session position out of the session length', () => {
    render(<App />)
    expect(screen.getByText(`1 / ${SESSION_LENGTH}`)).toBeInTheDocument()
  })

  it('advances to the next shortcut after a graded drill', () => {
    render(<App />)
    failDrill()
    expect(screen.getByText(`2 / ${SESSION_LENGTH}`)).toBeInTheDocument()
    // Second shortcut of the VSCode pack.
    expect(screen.getByText('Quick Open a file by name')).toBeInTheDocument()
  })

  it('shows a summary with hits and accuracy when the session ends', () => {
    render(<App />)
    // First drill is Open the Command Palette: Ctrl+Shift+P on non-mac.
    keydown({ key: 'p', code: 'KeyP', ctrlKey: true, shiftKey: true })
    fireEvent.click(screen.getByRole('button', { name: 'Next' }))
    for (let i = 1; i < SESSION_LENGTH; i++) failDrill()
    expect(screen.getByRole('heading', { name: 'Session complete' })).toBeInTheDocument()
    expect(
      screen.getByText(`You recalled 1 of ${SESSION_LENGTH} — 10% accuracy.`),
    ).toBeInTheDocument()
  })

  it('persists a card for every drilled shortcut', () => {
    render(<App />)
    failDrill()
    failDrill()
    const { cards } = loadState(window.localStorage)
    expect(cards.map((c) => c.id)).toEqual(['vscode:command-palette', 'vscode:quick-open'])
  })

  it('records a review tally for every graded drill', () => {
    render(<App />)
    // Hit the first drill (Ctrl+Shift+P on non-mac), fail the second.
    keydown({ key: 'p', code: 'KeyP', ctrlKey: true, shiftKey: true })
    fireEvent.click(screen.getByRole('button', { name: 'Next' }))
    failDrill()
    const { stats } = loadState(window.localStorage)
    expect(stats['vscode:command-palette']).toEqual({ hits: 1, total: 1 })
    expect(stats['vscode:quick-open']).toEqual({ hits: 0, total: 1 })
  })

  it('shows the progress dashboard when the session ends', () => {
    render(<App />)
    expect(screen.queryByRole('heading', { name: 'Progress' })).not.toBeInTheDocument()
    for (let i = 0; i < SESSION_LENGTH; i++) failDrill()
    expect(screen.getByRole('heading', { name: 'Progress' })).toBeInTheDocument()
    // Every drill failed, so the VSCode row shows 10 attempts at 0% accuracy.
    const row = screen.getByRole('row', { name: /VSCode/ })
    expect(within(row).getByText('0%')).toBeInTheDocument()
    expect(within(row).getByText(`0 / ${SESSION_LENGTH * 2}`)).toBeInTheDocument()
  })

  it('starts a fresh session from the summary screen', () => {
    render(<App />)
    for (let i = 0; i < SESSION_LENGTH; i++) failDrill()
    fireEvent.click(screen.getByRole('button', { name: 'Start next session' }))
    // The failed cards come due tomorrow, so the next session is the pack's
    // remaining never-drilled shortcuts.
    expect(screen.getByText(`1 / ${SESSION_LENGTH}`)).toBeInTheDocument()
    expect(screen.getByText('Toggle line comment')).toBeInTheDocument()
  })

  it('renders a pack picker defaulting to the VSCode pack', () => {
    render(<App />)
    expect(screen.getByRole('combobox', { name: 'Pack' })).toHaveValue('vscode')
  })

  it('switches packs, persists the choice, and starts a fresh session', () => {
    render(<App />)
    failDrill()
    fireEvent.change(screen.getByRole('combobox', { name: 'Pack' }), {
      target: { value: 'vim' },
    })
    // First shortcut of the Vim pack, back at position 1.
    expect(screen.getByText(`1 / ${SESSION_LENGTH}`)).toBeInTheDocument()
    expect(screen.getByText('Enter insert mode before the cursor')).toBeInTheDocument()
    expect(loadState(window.localStorage).selectedPack).toBe('vim')
  })

  it('keeps the selected pack across a fresh mount', () => {
    const first = render(<App />)
    fireEvent.change(screen.getByRole('combobox', { name: 'Pack' }), {
      target: { value: 'vim' },
    })
    first.unmount()
    render(<App />)
    expect(screen.getByRole('combobox', { name: 'Pack' })).toHaveValue('vim')
    expect(screen.getByText('Enter insert mode before the cursor')).toBeInTheDocument()
  })

  it('resumes with the persisted cards on a fresh mount', () => {
    const first = render(<App />)
    for (let i = 0; i < SESSION_LENGTH; i++) failDrill()
    first.unmount()
    render(<App />)
    // Same as above, but across a full unmount/remount (a page reload).
    expect(screen.getByText('Toggle line comment')).toBeInTheDocument()
  })

  it('says all caught up when nothing is due and nothing is new', () => {
    const first = render(<App />)
    // Drill the entire VSCode pack (20 shortcuts = 2 full sessions). Every
    // failed card comes due tomorrow, so a third session has nothing to drill.
    while (screen.queryByRole('button', { name: 'Start next session' }) === null) {
      failDrill()
    }
    fireEvent.click(screen.getByRole('button', { name: 'Start next session' }))
    while (screen.queryByRole('button', { name: 'Start next session' }) === null) {
      failDrill()
    }
    fireEvent.click(screen.getByRole('button', { name: 'Start next session' }))
    expect(screen.getByRole('heading', { name: 'All caught up' })).toBeInTheDocument()
    first.unmount()
    render(<App />)
    expect(screen.getByRole('heading', { name: 'All caught up' })).toBeInTheDocument()
    expect(screen.getByText(/nothing is due right now/i)).toBeInTheDocument()
  })
})

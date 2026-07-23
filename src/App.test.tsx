import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import App from './App'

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
})

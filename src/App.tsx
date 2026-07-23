import { useMemo, useState } from 'react'
import { Drill } from './components/Drill'
import { detectPlatform } from './core/chord'
import { selectedShortcuts } from './packs'

function App() {
  const platform = useMemo(() => detectPlatform(navigator.userAgent), [])
  const items = useMemo(() => selectedShortcuts(null), [])

  // Cycle the default pack in order for now; ticket 12 replaces this with the
  // scheduler's due queue and per-card grading.
  const [position, setPosition] = useState(0)
  const current = items[position % items.length]

  return (
    <main className="app">
      <h1>Keydojo</h1>
      <p>
        Learn keyboard shortcuts by muscle memory — a spaced-repetition trainer
        for the shortcuts you keep forgetting.
      </p>
      <Drill
        key={position}
        shortcut={current.shortcut}
        platform={platform}
        onResult={() => setPosition((p) => p + 1)}
      />
    </main>
  )
}

export default App

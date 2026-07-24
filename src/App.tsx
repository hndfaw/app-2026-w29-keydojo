import { useMemo, useState } from 'react'
import { Dashboard } from './components/Dashboard'
import { Drill } from './components/Drill'
import { detectPlatform } from './core/chord'
import { review, type Quality } from './core/scheduler'
import { buildSession, summarize, type SessionItem } from './core/session'
import { loadState, saveState, type PersistedState } from './core/storage'
import { ALL_PACKS, resolvePackId, selectedShortcuts } from './packs'

function App() {
  const platform = useMemo(() => detectPlatform(navigator.userAgent), [])

  const [state, setState] = useState<PersistedState>(() => loadState(window.localStorage))
  const items = useMemo(() => selectedShortcuts(state.selectedPack), [state.selectedPack])

  // The queue is fixed when the session starts; reviews only reschedule cards
  // for later sessions, so drills never reshuffle mid-session.
  const [queue, setQueue] = useState<SessionItem[]>(() =>
    buildSession(items, state.cards, Date.now()),
  )
  const [position, setPosition] = useState(0)
  const [qualities, setQualities] = useState<Quality[]>([])

  const current: SessionItem | undefined = queue[position]

  const handleResult = (quality: Quality) => {
    if (!current) return
    const reviewed = review(current.card, quality, Date.now())
    const tally = state.stats[reviewed.id] ?? { hits: 0, total: 0 }
    const next: PersistedState = {
      ...state,
      cards: [...state.cards.filter((card) => card.id !== reviewed.id), reviewed],
      stats: {
        ...state.stats,
        [reviewed.id]: {
          hits: tally.hits + (quality >= 3 ? 1 : 0),
          total: tally.total + 1,
        },
      },
    }
    setState(next)
    saveState(window.localStorage, next)
    setQualities((graded) => [...graded, quality])
    setPosition((p) => p + 1)
  }

  const startSession = () => {
    setQueue(buildSession(items, state.cards, Date.now()))
    setPosition(0)
    setQualities([])
  }

  // Switching packs persists the choice and starts a fresh session from the new
  // pack. Graded drills are already saved as they happen, so abandoning the
  // rest of the current queue loses nothing.
  const handlePackChange = (packId: string) => {
    const next: PersistedState = { ...state, selectedPack: packId }
    setState(next)
    saveState(window.localStorage, next)
    setQueue(buildSession(selectedShortcuts(packId), next.cards, Date.now()))
    setPosition(0)
    setQualities([])
  }

  const summary = summarize(qualities)

  return (
    <main className="app">
      <h1>Keydojo</h1>
      <p>
        Learn keyboard shortcuts by muscle memory — a spaced-repetition trainer
        for the shortcuts you keep forgetting.
      </p>
      <label className="pack-picker">
        Pack{' '}
        <select
          value={resolvePackId(state.selectedPack)}
          onChange={(event) => handlePackChange(event.target.value)}
        >
          {ALL_PACKS.map((pack) => (
            <option key={pack.id} value={pack.id}>
              {pack.name}
            </option>
          ))}
        </select>
      </label>
      {current ? (
        <>
          <p className="session-progress">
            {position + 1} / {queue.length}
          </p>
          <Drill
            key={position}
            shortcut={current.shortcut}
            platform={platform}
            onResult={handleResult}
          />
        </>
      ) : (
        <>
          {summary.total > 0 ? (
            <section className="session-end">
              <h2>Session complete</h2>
              <p role="status">
                You recalled {summary.hits} of {summary.total} —{' '}
                {Math.round(summary.accuracy * 100)}% accuracy.
              </p>
              <button type="button" onClick={startSession}>
                Start next session
              </button>
            </section>
          ) : (
            <section className="session-end">
              <h2>All caught up</h2>
              <p role="status">
                Nothing is due right now — come back later for your next review.
              </p>
            </section>
          )}
          <Dashboard packs={ALL_PACKS} cards={state.cards} stats={state.stats} now={Date.now()} />
        </>
      )}
    </main>
  )
}

export default App

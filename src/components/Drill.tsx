/**
 * Drill one shortcut: show its action prompt, capture the user's keystroke
 * live, and grade it against the expected chord.
 *
 * The drill gives up to `MAX_ATTEMPTS` tries. A hit ends the drill with a
 * quality that decays per wrong try (`drillQuality`); exhausting the tries
 * reveals the answer and grades as a failed recall. Either way the drill then
 * waits — feedback and the chord on screen — until the user advances with the
 * Next button, Enter, or Space, and only then reports the `Quality` upward.
 * Session flow (which shortcut comes next) is the caller's job.
 *
 * The component holds per-shortcut state, so callers move to a new shortcut by
 * remounting it with a fresh `key`.
 */

import { useRef, useState } from 'react'
import { parseChord, type Platform } from '../core/chord'
import { expectedChord, type Shortcut } from '../core/pack'
import type { Quality } from '../core/scheduler'
import { useKeyCapture } from '../hooks/useKeyCapture'

/** Wrong tries allowed before the drill reveals the answer and fails the card. */
export const MAX_ATTEMPTS = 3

/**
 * Map a drill outcome to an SM-2 quality: 5 for a first-try hit, one less per
 * wrong try before the hit, 1 (failed recall, relearn) when the tries ran out.
 */
export function drillQuality(correct: boolean, wrongAttempts: number): Quality {
  if (!correct) return 1
  return Math.max(3, 5 - wrongAttempts) as Quality
}

/** The keys of a canonical chord string, for rendering as separate keycaps. */
function chordKeys(chord: string): string[] {
  const { modifiers, key } = parseChord(chord)
  return [...modifiers, key]
}

/** A chord rendered as a row of keycaps. */
function ChordKeys({ chord }: { chord: string }) {
  return (
    <span className="drill-chord">
      {chordKeys(chord).map((key, i) => (
        <kbd key={i}>{key}</kbd>
      ))}
    </span>
  )
}

export interface DrillProps {
  shortcut: Shortcut
  platform: Platform
  /** Called once, when the user advances past the graded drill. */
  onResult: (quality: Quality) => void
}

type Phase = 'prompt' | 'correct' | 'failed'

export function Drill({ shortcut, platform, onResult }: DrillProps) {
  const [phase, setPhase] = useState<Phase>('prompt')
  /** Canonical chords of wrong tries so far, latest last. */
  const [misses, setMisses] = useState<string[]>([])

  const expected = expectedChord(shortcut, platform)

  // A quick double Enter must not report twice before the caller remounts us.
  const reported = useRef(false)
  const finish = () => {
    if (reported.current) return
    reported.current = true
    onResult(drillQuality(phase === 'correct', misses.length))
  }

  useKeyCapture((chord) => {
    if (phase !== 'prompt') {
      if (chord === 'Enter' || chord === 'Space') finish()
      return
    }
    if (chord === expected) {
      setPhase('correct')
    } else {
      const next = [...misses, chord]
      setMisses(next)
      if (next.length >= MAX_ATTEMPTS) setPhase('failed')
    }
  })

  const lastMiss = misses[misses.length - 1]
  const triesLeft = MAX_ATTEMPTS - misses.length

  return (
    <section className="drill">
      <p className="drill-action">{shortcut.action}</p>

      {phase === 'prompt' ? (
        <div className="drill-feedback" role="status">
          {lastMiss ? (
            <p className="drill-miss">
              ✗ You pressed <ChordKeys chord={lastMiss} /> — {triesLeft}{' '}
              {triesLeft === 1 ? 'try' : 'tries'} left
            </p>
          ) : (
            <p className="drill-hint">Press the shortcut…</p>
          )}
        </div>
      ) : (
        <div className="drill-feedback" role="status">
          {phase === 'correct' ? (
            <p className="drill-hit">
              ✓ Correct: <ChordKeys chord={expected} />
            </p>
          ) : (
            <p className="drill-miss">
              ✗ The answer was <ChordKeys chord={expected} />
            </p>
          )}
          {shortcut.note && <p className="drill-note">{shortcut.note}</p>}
          <button type="button" onClick={finish}>
            Next
          </button>
        </div>
      )}
    </section>
  )
}

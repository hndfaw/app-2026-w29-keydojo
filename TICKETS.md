# Tickets — Keydojo

- **Deadline:** 2026-07-24
- **Total:** 14
- **Cadence:** one PR per build firing, hourly 6–11 PM ET,
  quota = ceil((remaining + opened_today) / days_left) — start-of-day remaining, so the
  quota stays fixed across the day instead of shrinking as the day's own PRs land.

Ordered so the repo stays runnable throughout: scaffolding first, pure logic next,
UI on top, polish last.

| # | Ticket | Status | PR | Date |
|---|--------|--------|----|------|
| 1 | Scaffold Vite + React + TypeScript project with npm scripts | done | #1 | 2026-07-18 |
| 2 | Add Vitest setup, test script, and a smoke test | done | #2 | 2026-07-19 |
| 3 | Chord types + `normalizeChord` module (canonical modifier order) | done | #3 | 2026-07-19 |
| 4 | Unit tests for chord normalization incl. per-OS Cmd/Ctrl handling | done | #4 | 2026-07-19 |
| 5 | `useKeyCapture` hook turning keydown events into canonical chords | done | #5 | 2026-07-21 |
| 6 | SM-2 scheduler module: card model + `review(card, quality)` | done | #6 | 2026-07-21 |
| 7 | Unit tests for SM-2 intervals, ease clamping, and due selection | done | #7 | 2026-07-21 |
| 8 | localStorage persistence layer with schema version + migration guard | done | #8 | 2026-07-22 |
| 9 | Pack format + VSCode shortcut pack data | done | #9 | 2026-07-22 |
| 10 | Vim shortcut pack data + pack selection logic | done | #10 | 2026-07-22 |
| 11 | Drill UI: action prompt, live chord capture, grading feedback | todo | | |
| 12 | Drill session flow: due queue, session length, end-of-session summary | todo | | |
| 13 | Progress dashboard: due today, learned count, per-pack accuracy | todo | | |
| 14 | README (how to run, how to add a pack) + polish pass | todo | | |

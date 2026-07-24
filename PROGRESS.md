# Progress — Keydojo

**Status:** Done

## Roadmap (mirrors SPEC.md MVP)
- [x] Shortcut packs (VSCode + Vim), selectable
- [x] Drill mode: prompt → capture chord → grade
- [x] Chord capture & normalization module (pure, unit-tested)
- [x] SM-2 scheduler module (pure, unit-tested, localStorage-persisted)
- [x] Progress dashboard (due/learned/accuracy, survives reload)

## Session log
<!-- newest last: "- <date>: <what was done, what's next>" -->
- 2026-07-14: Repo seeded by Ideator (spec + roadmap). No code yet. Next: scaffold
  Vite + React + TS project and build the pure SM-2 scheduler module with tests.
- 2026-07-18: ticket #1 — Scaffold Vite + React + TypeScript project with npm scripts (PR #1)
- 2026-07-19: ticket #2 — Add Vitest setup, test script, and a smoke test (PR #2)
- 2026-07-19: ticket #3 — Chord types + `normalizeChord` module (canonical modifier order) (PR #3)
- 2026-07-19: ticket #4 — Unit tests for chord normalization incl. per-OS Cmd/Ctrl handling (PR #4)
- 2026-07-21: ticket #5 — `useKeyCapture` hook turning keydown events into canonical chords (PR #5)
- 2026-07-21: ticket #6 — SM-2 scheduler module: card model + `review(card, quality)` (PR #6)
- 2026-07-21: ticket #7 — Unit tests for SM-2 intervals, ease clamping, and due selection (PR #7)
- 2026-07-22: ticket #8 — localStorage persistence layer with schema version + migration guard (PR #8)
- 2026-07-22: ticket #9 — Pack format + VSCode shortcut pack data (PR #9)
- 2026-07-22: ticket #10 — Vim shortcut pack data + pack selection logic (PR #10)
- 2026-07-23: ticket #11 — Drill UI: action prompt, live chord capture, grading feedback (PR #11)
- 2026-07-24: ticket #12 — Drill session flow: due queue, session length, end-of-session summary (PR #12)
- 2026-07-24: ticket #13 — Progress dashboard: due today, learned count, per-pack accuracy (PR #13)
- 2026-07-24: ticket #14 — README (how to run, how to add a pack) + polish pass (PR #14)
- 2026-07-24: ticket #15 — GitHub Pages deploy + CI: vite base path, ci.yml, deploy.yml (PR #15)
- 2026-07-24: ticket #16 — Definition-of-done pass: LICENSE, live-URL check, machine cleanup, mark Done (PR #16)

# Keydojo

> Learn keyboard shortcuts by muscle memory — a spaced-repetition trainer for the shortcuts you keep forgetting.

- **Week:** 2026-W29   **Created:** 2026-07-14
- **Repo:** app-2026-w29-keydojo

## Problem
Everyone knows keyboard shortcuts save time, but most people only ever internalize a
handful. Cheat sheets don't build muscle memory — you look a shortcut up, use it once, and
forget it by tomorrow. Keydojo turns shortcut learning into a real practice loop: it drills
the shortcuts you're weakest on using spaced repetition and captures the *actual* keys you
press, so the knowledge moves into your fingers.

## Target user
Developers and power users who live in VSCode, Vim, the terminal, and the browser and want
to stop reaching for the mouse — people who'd happily spend 5 minutes a day drilling.

## MVP features (the week's roadmap)
- [ ] **Shortcut packs**: JSON-defined packs seeded with at least a VSCode pack and a Vim
      pack; user can select which pack(s) to drill.
- [ ] **Drill mode**: show the action prompt (e.g. "Go to definition"), capture the real key
      chord the user presses, and grade it against the expected chord.
- [ ] **Chord capture & normalization**: a pure module that turns a keydown event into a
      canonical chord string (modifier order fixed, Cmd/Ctrl handled per-OS) so comparison
      is reliable. Unit-tested.
- [ ] **SM-2 scheduler**: a pure spaced-repetition module that updates each shortcut's
      interval/ease from recall quality and picks what's due; persisted to localStorage.
      Unit-tested.
- [ ] **Progress dashboard**: due-today count, learned count, and per-pack accuracy;
      survives page reload.

## Stretch (only if time)
- Custom packs: paste your own action→chord JSON.
- Streaks / daily goal.
- Visual keyboard heatmap of practiced keys.
- Export/import progress as a JSON file.

## Tech stack
- **React + TypeScript + Vite** — fast dev loop; component UI for drill + dashboard.
- **Vitest** — unit tests for the SR scheduler and chord-normalization (the pure core).
- **localStorage** — persistence; no backend, no accounts, no secrets.
- Rationale: keep the interesting logic (scheduling, chord parsing) in pure, framework-free
  modules that are trivial to test; React is only the shell around them.

## Non-goals
- No accounts, cloud sync, or backend of any kind.
- No mobile-first / touch design (this is a physical-keyboard tool).
- Not teaching what the apps do — only drilling their shortcuts.
- No heavy gamification beyond a basic streak.

## Definition of done (for the week)
- Runs locally with `npm install && npm run dev`.
- VSCode + Vim packs drill end-to-end: prompt shown, real key chord captured and graded.
- SM-2 scheduling works and **persists across reloads**.
- `npm test` passes, covering the scheduler and chord-normalization modules.
- README explains how to run it and how to add a new pack.

# Tickets — Keydojo

- **Deadline:** 2026-07-24
- **Total:** 16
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
| 11 | Drill UI: action prompt, live chord capture, grading feedback | done | #11 | 2026-07-23 |
| 12 | Drill session flow: due queue, session length, end-of-session summary | done | #12 | 2026-07-24 |
| 13 | Progress dashboard: due today, learned count, per-pack accuracy | done | #13 | 2026-07-24 |
| 14 | README (how to run, how to add a pack) + polish pass | done | #14 | 2026-07-24 |
| 15 | GitHub Pages deploy + CI: vite base path, ci.yml (vitest+build on PR), deploy.yml | done | #15 | 2026-07-24 |
| 16 | Definition-of-done pass: LICENSE, live-URL check, machine cleanup, mark Done | done | #16 | 2026-07-24 |

## Specs for tickets 15–16 (so any Builder session implements exactly this)

**Ticket 15 — deploy + CI:**
- `vite.config.ts`: add `base: '/app-2026-w29-keydojo/'` (required for project Pages; dev
  then serves at `http://localhost:5173/app-2026-w29-keydojo/`).
- `.github/workflows/ci.yml`: `on: pull_request` → checkout@v4, setup-node@v4 (node 22,
  `cache: npm`), `npm ci`, `npm test`, `npm run build`.
- `.github/workflows/deploy.yml`: `on: push` to `main`; `permissions: contents: read,
  pages: write, id-token: write`; `concurrency: group: pages, cancel-in-progress: true`;
  build job (`npm ci && npm run build`, configure-pages@v5, upload-pages-artifact@v3 with
  `path: dist`) then deploy job (`environment: github-pages`, deploy-pages@v4).
- Enable Pages once: `gh api -X POST repos/hndfaw/app-2026-w29-keydojo/pages -f build_type=workflow`
  (if it already exists, use `-X PUT`). Live URL: `https://hndfaw.github.io/app-2026-w29-keydojo/`.

**Ticket 16 — definition-of-done pass (must be the last ticket):**
- README gains the live URL and a deploy section (complements ticket 14's README work).
- Add MIT `LICENSE` (copyright 2026 Hindreen Abdullah).
- Verify: `curl -sIL https://hndfaw.github.io/app-2026-w29-keydojo/ | head -1` → 200, and
  latest CI + deploy runs green (`gh run list --limit 3`).
- **Machine cleanup — non-negotiable before Done:** kill any vite dev/preview servers for
  this app (`lsof -ti :5173 -ti :4173 | xargs kill` if any; `pgrep -fl vite` must come back
  empty for this repo), uninstall anything installed only for testing, `git fetch --prune`,
  delete local merged `ticket/*` branches, and clean up the stale `ticket/1..10` branches on
  origin (`git push origin --delete ticket/...`).
- Only then set `PROGRESS.md` status to `Done` and flip `"status": "done"` in
  `~/code/weeklylab/state.json` (keep it valid JSON).

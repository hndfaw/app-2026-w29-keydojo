# Keydojo

> Learn keyboard shortcuts by muscle memory — a spaced-repetition trainer for the shortcuts you keep forgetting.

Keydojo shows you an action ("Go to definition"), you press the *actual* key chord, and it
grades you. Shortcuts you miss come back sooner; ones you nail come back later — spaced
repetition (SM-2) drives the whole thing into your fingers. Ships with VSCode and Vim packs.

Everything runs in the browser; progress lives in `localStorage`. No backend, no accounts.

**Try it live:** <https://hndfaw.github.io/app-2026-w29-keydojo/>

## Run it

```sh
npm install
npm run dev      # http://localhost:5173/app-2026-w29-keydojo/
```

Other scripts:

```sh
npm test         # run the Vitest suite once
npm run test:watch
npm run build    # type-check + production build into dist/
npm run preview  # serve the production build locally
```

## How a session works

- A session is up to 10 drills: cards that are **due** (most overdue first), then shortcuts
  you've **never drilled**, in the pack's teaching order.
- Each drill shows the action prompt and captures the real chord you press — up to 3 tries,
  then it reveals the answer and grades the card as a failed recall.
- Grades feed the SM-2 scheduler: first-try hits push the card days out, misses bring it
  back tomorrow. Cards and per-shortcut accuracy persist across reloads.
- Pick which pack to drill with the **Pack** selector; the choice is remembered.

## Add a pack

Packs are plain TypeScript data — no build step, no plugin API.

1. Create `src/packs/<your-pack>.ts` exporting a `Pack` (see `src/core/pack.ts` for the
   full format):

   ```ts
   import type { Pack } from '../core/pack'

   export const tmuxPack: Pack = {
     id: 'tmux',            // unique, kebab-case, no ':'
     name: 'tmux',
     description: 'Everyday tmux pane and window management.',
     shortcuts: [
       {
         id: 'split-vertical',            // unique within the pack
         action: 'Split the pane vertically',  // the drill prompt
         chord: 'Ctrl+B',                 // what to press, in parseChord syntax
         note: 'Then % — Keydojo drills the prefix chord.', // optional, shown after grading
       },
     ],
   }
   ```

2. Register it in `src/packs/index.ts` by adding it to `ALL_PACKS`.
3. Run `npm test`. Every registered pack is validated automatically
   (`src/packs/index.test.ts` runs `validatePack`), so a typo'd chord or duplicate id
   fails the suite with a pointed message.

Chord syntax notes:

- Write `Mod` for the primary command key — it resolves to **Cmd on macOS, Ctrl elsewhere**
  (`Mod+Shift+P`). If a shortcut differs between platforms beyond that, give explicit
  `chordMac` / `chordOther` overrides.
- Spell main keys the way `KeyboardEvent.key` reports them: `/`, `` ` ``, `F12`,
  `ArrowUp`, `Enter`.
- A capital letter is physically Shift plus the letter, so write it `Shift+A`.
- One chord per shortcut — multi-step sequences (VSCode's `Ctrl+K` prefixes, Vim's `dd`)
  aren't drillable.

## Project layout

```
src/core/      pure, framework-free logic — chord parsing/normalization, SM-2
               scheduler, session builder, pack format, localStorage layer
src/packs/     shortcut pack data + the pack registry
src/hooks/     useKeyCapture: keydown events → canonical chord strings
src/components/  Drill and Dashboard UI
src/App.tsx    the shell wiring it all together
```

The interesting logic is deliberately kept in `src/core/` with unit tests next to each
module; React is only the shell around it.

See [`SPEC.md`](./SPEC.md) for the full plan and [`PROGRESS.md`](./PROGRESS.md) for status.

## Deploy

The app deploys to GitHub Pages at
<https://hndfaw.github.io/app-2026-w29-keydojo/> — every push to `main` triggers
`.github/workflows/deploy.yml`, which builds and publishes `dist/`. Pull requests run
`.github/workflows/ci.yml` (tests + build). Nothing to do manually; merge to `main` and
the site updates in about a minute.

`vite.config.ts` sets `base: '/app-2026-w29-keydojo/'` so assets resolve under the
project-Pages subpath. If you fork this under a different repo name, change `base` to
match (or remove it for a custom domain).

## License

[MIT](./LICENSE)

---

*Built weekly as part of [weekly-lab](https://github.com/hndfaw?tab=repositories&q=weekly-lab) —
one app idea per week, invented and built by Claude Code sessions.*

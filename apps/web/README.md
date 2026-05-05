# apps/web

React 18 + TypeScript + Vite. UI library: **Material UI v6**. Routing: **TanStack Router** (code-based). Server state: **TanStack Query**. Theming: BNY palette + Avenir Next typography (see `src/theme/`).

Spec: §3 (Reference Architecture → UI tier), §4 (UI Specification — full).

## Run

```bash
npm install
npm run dev          # http://localhost:5173
npm run typecheck
npm run build
```

## Structure

```
src/
  main.tsx              entry point
  App.tsx               ThemeProvider + QueryClientProvider + RouterProvider
  router.tsx            TanStack Router definitions
  theme/
    palette.ts          BNY brand palette (sourced from bny.com — see file header)
    typography.ts       Avenir Next + JetBrains Mono fallback chain
    index.ts            createTheme — palette + typography + component overrides
  routes/
    __root.tsx          shared layout (AppBar + nav)
    index.tsx           home / overview
    nav-oversight.tsx   Surface 1 — exception queue + detail (spec §4)
    fv-workbench.tsx    Surface 2 — pricing tabs (spec §4)
    ddq-author.tsx      Surface 3 — split-pane drafting (spec §4)
    model-studio.tsx    Surface 4 — registry + runs (spec §4)
```

## Status

Skeleton. Each surface route is an empty stub referencing the spec section it implements. AG Grid and Plotly are listed in the spec stack but not yet installed — added when surface implementations begin.

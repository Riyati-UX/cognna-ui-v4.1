# Cognna UI v4.1

Frontend implementation of the Cognna platform screens from Figma, built on **Cognna DS v4** and running on **dummy data** (no backend yet).

- **Stack:** Vite · React 19 · TypeScript · Tailwind CSS v4 (wired to DS tokens only) · React Router · Hugeicons (outline icons, DS names)
- **Theme:** dark only (DS rule). Desktop only, designed at **1728 × 1117**.
- **Design source:** [Cognna DS - v4](https://www.figma.com/design/fMWYKKg4zLy0CFTKBR9Xeh/Cognna-DS---v4)

## Getting started

```bash
npm install
```

```bash
npm run dev
```

Open http://localhost:5173.

| Script | What it does |
| --- | --- |
| `npm run dev` | Dev server with hot reload |
| `npm run build` | Type-check and production build |
| `npm run lint` | oxlint |
| `npm run format` | Prettier on `src/` |

**Font:** Gotham Pro is licensed and not committed. Put the files in `public/fonts/` (see the README there); until then a system sans-serif is used.

## Reviewing states with dummy data

Every screen gets its data from `src/mocks/api.ts`. Add a query string to force a state:

| URL | Shows |
| --- | --- |
| `/settings/organizations` | Default (data) |
| `/settings/organizations?state=loading` | Loading skeletons (never resolves) |
| `/settings/organizations?state=empty` | Empty state |
| `/settings/organizations?state=error` | Error state with retry |
| `/settings/organizations?delay=2000` | Slow network (2 s) |
| `?role=super\|mssp\|client` | Switch the signed-in role (settings nav, profile) |
| `/patterns` | Product Patterns gallery: every implemented pattern and variant |

## Getting started flows (sign in, forgot password, activation)

Open `/getting-started` for a list of every screen and state with direct links.

| Account | Password | Result |
| --- | --- | --- |
| `ahmed.s@cognna.com` | `Cognna@2026` | Signs in → Home |
| `deactivated@cognna.com` | `Cognna@2026` | "Account deactivated" banner |
| `removed@cognna.com` or anything else | any | "Incorrect email or password" |
| `limit@cognna.com` (forgot password) | — | "Too many requests" |

Email links: `/reset-password?token=demo`, `/activate?token=demo&email=user@email.com`; use `token=expired` for "Link is inactive!".
`npm run build:preview` makes a hash-routed static build in `dist-preview/` (opens on `#/getting-started`) for hosting as a single preview link.

## Project structure

```
src/
  styles/tokens.css       DS v4 tokens as CSS variables (names = Figma variable names)
  index.css               Tailwind theme mapped to tokens (default palette removed)
  components/
    ui/                   Single DS components: Button, Badge, StatusBadge, SeverityBadge, Card
    layout/               Main Platform Layout, Main navigation, Page header, Inner navigation
    blocks/               DS blocks: TableBlock (+ states), KpiCard, TableEmptyState
  pages/                  One file per screen (Dashboard, Settings › Users / Organizations, /patterns gallery …)
  mocks/
    types.ts              Domain types (Alert, Case, User, Kpi …)
    data/                 Deterministic dummy data
    api.ts                Fake async API — the only thing to replace when the backend lands
  hooks/useMockQuery.ts   Loading / error / success wrapper
  router.tsx              Routes
docs/FIGMA_TO_CODE.md     How to implement a Figma frame in this repo
```

Implementing a new screen? Read [docs/FIGMA_TO_CODE.md](docs/FIGMA_TO_CODE.md).

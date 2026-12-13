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

## Dashboard, AI Custom Dashboards and Notifications

| URL | Shows |
| --- | --- |
| `/dashboard` | Home › Dashboard (your default custom dashboard, else the Cognna Default Dashboard) |
| `/dashboard/cognna` · `/dashboard/<id>` | Default Dashboard · a custom dashboard (`executive-summary` is shared read-only) |
| `/dashboards` | AI Custom Dashboards: your dashboards, shared with you, archived |
| `/dashboards/new` · `/dashboards/<id>/edit` | Builder (AI prompt, widget library, drag & drop canvas, settings panels) |
| `/dashboards/new?widget=<widgetId>` | Builder with one widget pre-added (from a card's "Add to a custom dashboard") |
| `/notifications` | Notifications page; the bell in the main navigation opens the dropdown |

Flags (combine with `?state=` and `?delay=`):

| Flag | Effect |
| --- | --- |
| `?fail=<widgetId>` | That widget card errors once (Retry recovers) |
| `?tenant=new` | New tenant: every widget empty + onboarding banner |
| `?dashboards=full` / `none` | 10 of 10 custom dashboards (limit) / none yet |
| `?save=error` | Every create / save / rename / duplicate / archive / delete fails |
| `?ai=error` | Cognna AI can't build a dashboard or change a widget |
| `?threats=error` / `empty` | Threats list side panel error / empty |
| `?notifications=loading\|empty\|error\|many` | Notification states |
| `?live=1` | A new critical alert arrives after 8 s (toast + bell) |
| `?action=error` | Approve / Decline / Ignore in a notification fails |

Custom dashboards are kept in sessionStorage per tab, so edits survive a reload.

## Settings and Marketplace

Every settings page accepts `?role=super|mssp|client`, `?state=loading|empty|error` and `?delay=ms`. Saves fail on demand with the flag shown (e.g. `?save=error`); each page lists its full set of flags in a comment at the top of its entry file.

| Area | URL | Useful flags |
| --- | --- | --- |
| Manage Organizations | `/settings/organizations`, `/new`, `/:id`, `/:id/edit` | `?tab=users\|escalation\|clients\|assets\|integrations\|consumption\|marketplace\|sla`, `?tabState=loading\|empty\|error`, `?status=…`, `?delete=error`, `?save=error`, `?offer=error`, `?sensor=error` |
| Manage Sensors | `/settings/sensors` | `?sensor=windows-endpoint\|kubernetes\|log-forwarder\|windows-server\|linux-server`, `?modal=add\|guide`, `?sensorSave=error`, `?sensorAction=error` |
| My Organization | `/settings/my-organization`, `/escalation`, `/sla`, `/edit` | `?sla=readonly\|edit\|no-access`, `?orgSave=error`, `?contactSave=error`, `?slaSave=error` |
| Manage Users | `/settings/users` | `?f_status=Active`, `?f_role=Responder`, `?limit=reached`, `?save=error` |
| Roles & Permissions | `/settings/roles`, `/new`, `/:id`, `/:id/edit` | `?f_type=Custom`, `?clone=client-admin` |
| Integrations | `/settings/integrations`, `/emails` | `?tab=catalog\|connected\|requested`, `?q=Sentinel`, `?connect=error`, `?revoke=error` |
| Vulnerability Management | `/settings/vulnerability-management/…` (`linked-assets`, `agent-groups`, `network-scanner`, `web-app-scanner`, `emails`) | `?os=windows\|rpm\|deb\|mac`, `?usage=75\|100`, `?cert=expiring\|expired\|none` |
| API | `/settings/api`, `/usage`, `/activity`, `/emails` | `?plan=starter\|business\|enterprise`, `?keys=over`, `?downgraded=1`, `?usage=unavailable`, `?access=denied`, `?modal=create\|rotate\|revoke…` |
| Plan and Billing | `/settings/billing`, `/add-ons`, `/info`, `/compare`, `/emails` | `?sub=trial\|cancelled\|expired`, `?pending=1`, `?viewonly=1`, `?addons=almost\|limit…`, `?modal=trial-expired\|user-limit` |
| Marketplace | `/marketplace` (header cart), `/settings/marketplace`, `/marketplace/offers/:id`, `/marketplace/offers/vulnerability-assessment/report`, `/marketplace/offers/gap-assessment/report`, `/marketplace/emails` | `?category=…`, `?q=SIEM`, `?request=error`, `?export=error` |

## Discover, Detect, Investigate and Respond

Start at `/` and use the main navigation: every module menu lists its pages, and records link to each other (threat → host asset → case → hunt). Each module's entry file starts with a comment listing every Figma frame, route and URL flag.

| Module | Pages | Entry files |
| --- | --- | --- |
| Discover | `/discover/assets` (`/:id`, `/insights`, `/coverage`), `/discover/attack-surface`, `/discover/data-stream`, `/discover/vulnerability-management/…` (vulnerabilities, software, agent / active / WAS scans, scan results, reports), `/discover/unmanaged-ips` | `src/pages/discover/*/routes.tsx` |
| Detect | `/detect` (overview), `/detect/threats` (`/:id`), `/detect/custom-detections`, `/detect/vulnerability-detections`, `/detect/threat-intelligence` (`/:technique`) | `src/pages/detect/*/routes.tsx` |
| Investigate | `/investigate/log-discovery`, `/investigate/hunting` (`/:id`, `/new`, `/new/start?hunt=`, `/new/review`, `/new/publish`), `/investigate/scheduled-hunts` (`?date=`), `/investigate/hunt-results` (`?hunt=`) | `src/pages/investigate/*/routes.tsx` |
| Respond | `/respond/cases` (`/new?threats=`, `/:id`) | `src/pages/respond/cases/routes.tsx` |

Common flags: `?state=loading|empty|error`, `?delay=ms`, `?role=client` (client sees only its own organization), plus write failures such as `?save=error` or `?export=error`.

Navigation keeps only the account-wide review flags (`role`, `delay`, `live`, `plan`, `ai`, `tenant` …) when you move to another page; page state such as filters, search and `?state=` stays on the page it was set on.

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

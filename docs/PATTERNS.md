# Product Patterns

Source: Figma **Dashboard UI v4** (`J8gvzZsFFuaZpV9HwAeO6V`), page **❖ Product Patterns** (41:2): 131 patterns, ~640 variants.
Patterns are built first as reusable components in `src/patterns/<area>/`; the final screens are then composed from them.

- Status lives in `src/pages/patterns/patternStatus.ts` (flip `todo` → `done` when a pattern ships).
- `/patterns` renders every finished pattern with all its variants, side by side, for review against Figma.
- Put `/** Figma: "Pattern / <Area> / <Name>" (<node id>) */` on top of each pattern component.

## Phase 1: shell and shared building blocks (done)

| Pattern | Code |
| --- | --- |
| Settings / Page (Super User, MSSP, Client) | `pages/settings/SettingsLayout.tsx`, `settingsNav.ts`, `components/layout/*` |
| Table / Header cell (None, Hover, Active + column filter) | `components/blocks/TableHeaderCell.tsx` |
| Organizations / Filter menu (Filter by, submenus, column filters, Create) | `patterns/organizations/OrganizationsFilterMenu.tsx`, `patterns/menus/MultiSelectMenu.tsx` |
| Menus / Row actions (13 variants) | `patterns/menus/RowActionsMenu.tsx`, `rowActions.ts` |
| Organizations / Card | `patterns/organizations/OrganizationCard.tsx` |
| Organizations / List (Default, Loading, Empty, Error, No results, Search, Filtered) | `patterns/organizations/OrganizationsList.tsx` |

Shared parts added on the way: `DropList` (Drop list / Panel + items), `Popover`, `Checkbox`, `Icon`, `Breadcrumb`, `ListToolbar`, `Pagination`, `StateMessage`, `PlatformBackground`.

## Next phases (proposed)

1. **Settings (rest):** Users (table, roles table, permissions matrix, forms), Organizations (form, view, my organization, SLA, escalation, contacts, sub-tables), Sensors, Billing, Integrations, API, VM settings, Marketplace, Upload.
2. **Home and Discover:** Home dashboard, overview, insight / KPI cards, Ask AI bar, notifications; Assets, Attack Surface, Data Stream, Custom dashboards.
3. **Detect and Threat Intel:** threats table / panel / page, intel feed, CVEs, rule requests, MITRE matrix.
4. **Investigate:** hunts (card, steps, configuration, results), rules, hosts, scheduled hunting.
5. **Respond and VM:** cases (table, drawer, overview, new case), reasoning trail, vulnerabilities and scans.

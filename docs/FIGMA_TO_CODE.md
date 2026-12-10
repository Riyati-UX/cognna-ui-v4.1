# Implementing a Figma frame

## 1. Before you start

- Get a **frame link** with `node-id` (right-click the frame → Copy link to selection).
- Check the frame is built from **Cognna DS v4** instances (not the retired v3 library).
- Note every state the design shows: default, loading, empty, no results, error, validation, submitting.

## 2. Map Figma → code

| Figma master | Code |
| --- | --- |
| Main Platform Layout (2994:12237) | `components/layout/MainPlatformLayout.tsx` (already wraps every route) |
| Main navigation (2898:1461) | `components/layout/MainNavigation.tsx` |
| Page header / Breadcrumb (2883:247) | `components/layout/PageHeader.tsx` |
| Inner Navigation (2894:1328) | `components/layout/InnerNavigation.tsx` |
| Default Buttons - Dark Mode (2531:8778) | `components/ui/Button.tsx` |
| Badge (2632:6291) — status = Outline + Dot | `Badge`, `StatusBadge` |
| Badge / Severity (4687:88687) | `SeverityBadge` |
| KPI Card / Summary (2986:140441) | `components/blocks/KpiCard.tsx` |
| Table Block (Tables page 5:102) | `components/blocks/TableBlock.tsx` |
| Table Empty State (2594:10092) | `components/blocks/TableEmptyState.tsx` |

Not built yet (build them when the first screen needs them, named after the master):
`Side panel`, `Modal`, `Toast`, `Notification / Banner`, `Tabs Block`, `Text Field` / `Select Field` / form controls, `Date Picker`, `Chart / *`, `Tooltip`, `Drop list`, `AI Chat`, `Pagination` (full), `Table Header Cell` column filter.

## 3. Rules (from the DS — non-negotiable)

1. **Dark only.** No light theme on platform screens.
2. **Blocks before components.** Reuse an existing block; never rebuild one.
3. **Tokens only.** Never write a hex value in a component. If a value is missing, add it to `src/styles/tokens.css` under its **Figma variable name**, then expose it in `src/index.css` `@theme` if you want a Tailwind class. Tailwind's default palette is disabled on purpose.
4. **Spacing / radius** come from the DS scale: spacing 4, 8, 10, 12, 16, 20, 24, 32, 40, 48, 64; radius 2, 4, 8, 12, 16, 20, 24, 28, full. Workspace padding / section gap = 30 px.
5. **Type:** Gotham Pro, sizes 10/12/14/16/18/20/24 (`text-2xs` … `text-2xl`), weights regular/medium/bold.
6. **Colour meaning:** green = success / Low severity · cyan = Beta + data series only · red = errors / critical / destructive · one primary button per area.
7. **Tables have no background:** `ui/alpha-50` fill, `table/border` 1 px, radius 20. Use `TableBlock`.
8. **Icons are outline** (Hugeicons via `<Icon>`, `currentColor`). Active inner-nav icon = `tone/yellow/solid`.
9. **Every screen ships its states.** Use `?state=loading|empty|error` to check them.
10. **Overlays** (modal / drawer) render over the full page with a `surface/scrim` backdrop.

## 4. Steps

1. Copy `src/pages/PlaceholderPage.tsx` to a new page, add the route in `src/router.tsx`.
2. Add any new dummy data to `src/mocks/data/` and its type to `src/mocks/types.ts`, then expose it through `src/mocks/api.ts`. Pages never import `mocks/data` directly.
3. Compose from layout → blocks → ui components.
4. Check at 1728 × 1117 against the Figma frame, and check each state with `?state=`.
5. `npm run lint && npm run build` before opening a PR.

## 5. With Claude Code

Give Claude the frame link and say "implement this frame". Claude will read the frame with the Figma MCP (`get_design_context`, `get_screenshot`), map it using the table above, and follow `CLAUDE.md`.

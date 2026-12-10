# Cognna UI v4.1 — notes for Claude

Frontend for Cognna platform screens, implemented from Figma on Cognna DS v4 with dummy data.

## Commands
- `npm run dev` · `npm run build` (tsc + vite) · `npm run lint` (oxlint) · `npm run format`

## Figma
- DS file: `fMWYKKg4zLy0CFTKBR9Xeh` (Cognna DS - v4). Never use the retired v3 library or anything named `Legacy`.
- To implement a frame: load the `figma-design-to-code` skill, `create_session`, then `get_design_context` + `get_screenshot` on the node. Treat the generated code as a reference; rebuild it with this repo's components and tokens.
- Follow `docs/FIGMA_TO_CODE.md` (mapping table + DS rules). Name new components after the Figma master (`SidePanel`, `Modal`, `ChartCard` …) and put a `/** Figma: "<master>" (<node id>) */` comment on top.

## Hard rules
- Dark only. Desktop only (design canvas 1728×1117).
- No raw hex / rgb in components. Colours come from `src/styles/tokens.css` (names = Figma variable names) via Tailwind classes in `src/index.css` `@theme` or `var(--token)`. When Figma shows a variable that's missing, add it to tokens.css with its real value from `get_variable_defs`.
- Values in tokens.css marked `TODO verify` were inferred; confirm against Figma when you touch them.
- Tables: use `TableBlock` (no card background, alpha-50 fill, radius 20).
- Pages get data only through `src/mocks/api.ts` + `useMockQuery`; every screen handles loading / empty / error.
- Status badge colours: Open/In progress = blue, Pending = yellow, On hold = orange, Completed/Active = green, Closed/Inactive = gray.
- Icons: lucide-react, outline, `strokeWidth={1.75}`.

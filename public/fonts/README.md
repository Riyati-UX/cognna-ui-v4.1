# Gotham Pro

Gotham Pro is a licensed font. **This repository is public, so never commit the font files**
(`*.woff*`, `*.ttf`, `*.otf` here are git-ignored).

Copy the three weights from Cognna's licensed Gotham Pro package into this folder
(names must match `src/styles/fonts.css`):

- GothamPro.woff2 (Regular, 400)
- GothamPro-Medium.woff2 (Medium, 500)
- GothamPro-Bold.woff2 (Bold, 700)

Both `npm run build` and `npm run build:preview` pick them up. Without them the app falls back to the system sans-serif stack.

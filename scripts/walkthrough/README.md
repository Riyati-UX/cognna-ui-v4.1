# Platform walkthrough video

Records `docs/previews/cognna-platform-walkthrough.mp4`: an intro, 9 chapters (Getting started, Home, Dashboards, Discover, Detect, Respond, Investigate, Settings & Marketplace, Every state) and an outro. Each chapter has an animated title card, a cursor with click ripples, captions, spotlights and a progress bar. The background music is synthesized by `music.py`, so it needs no samples or licences.

```bash
npm run build && npx vite preview --port 5200   # record against the production build
node scripts/walkthrough/rec.cjs                 # one clip per chapter in scripts/walkthrough/clips (or: rec.cjs detect respond)
python3 scripts/walkthrough/assemble.py docs/previews/cognna-platform-walkthrough.mp4
```

Needs Playwright (Chromium), ffmpeg, Python 3 with numpy and scipy. Captions and flows live in `rec.cjs` (one `chapter(...)` per section).

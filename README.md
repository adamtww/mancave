# The Cave

Floor and power planner for the man cave build. Live at https://mancave-9a9.pages.dev/ (test site: https://test.mancave-9a9.pages.dev/)

- `index.html` is the Space Planner (the site's main address; same file as `space-planner.html`, built by `planner/build.py`).
- `room-planner.html` is the original room planner (served at /room-planner, built by `src/build.py`).
- `src/` holds the source: `template.html` (layout, styles, app logic), `catalog.js` (equipment list with sizes, clearances and power), `icons.js` (top-down drawings).
- Rebuild after editing source: `python3 src/build.py`
- `tests/` has browser checks (Playwright) used during development.

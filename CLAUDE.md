# Notes for Claude

- Big features go on the `test` branch, which drives the test site, test backend and test database. Small tweaks may go to `main`.
- Before merging `test` → `main`, follow **RELEASING.md**:
  - merge code only, never layout saves or other data;
  - verify existing live layouts still work, and fix compatibility issues first;
  - only merge when Adam says "merge it".
- The site's main address (`index.html`) is the Space Planner, built with `space-planner.html` by `python3 planner/build.py`.
- The old room planner is `room-planner.html` (served at /room-planner). Its source is in `src/` (`template.html`, `catalog.js`, `icons.js`); run `python3 src/build.py` to regenerate it.
- Backend is in `worker/` (Cloudflare Worker + D1) and is deployed by `.github/workflows/deploy-worker.yml`.
- Working on `test`: push each change straight away (no need to wait for "push"), and don't send renders/screenshots unless Adam asks. When renders are asked for, use iPad mini (1133×744), 1180×820 and 1376×1032.
- Room Designer test copy: after pushing planner changes to `test`, also run `python3 planner/build_artifact.py` and republish everything in `/home/claude/proto/rd-test/` (index.html, vendor/, geo/) to artifact `43d165c2-3269-4c2a-b291-e73f9b721cf5` ("Room Designer test copy"), keeping its `sample` capability. It asks Claude on Adam's plan and never talks to any server.

# Claude Creates Floor Plan (shelved)

Shelved on 2026-12-05. Nothing here is wired into the Space Planner yet. `draft.html` is the full working prototype; it runs as a claude.ai artifact (draft: "Claude Creates Floor Plan — shelved draft") where it calls Claude through the artifact's `sample` capability. Opened anywhere else it falls back to a fixed example layout.

## What it does
Dad describes the building in his own words (plus size, ceiling height); Claude turns that into rooms and three starting layouts; he picks one, then refines it by dragging rooms or typing changes. "Build it" (step 4: furnishing the rooms in the real planner) was never built.

1. **Describe it**: total size (`10,000 sq ft` lets Claude pick the shape per option; `80 × 125` fixes it), ceiling height, free text. Building drawing upload is a placeholder.
2. **Room list + three ideas** (one Claude call, `briefPrompt`): rooms with area, kind (shop/fun/wet/work/priv), walls on/off, items with footprints, needs ("Water + drain", "Next to Leisure"…), a note on any guess, at most one question, and three concepts: "As described" + two of Claude's own bold ideas.
3. **Three layouts drawn in parallel** (`layoutPrompt1`, one call per concept). Cards appear at once and fill in as each layout arrives. Option 1 sticks to the brief; options 2–3 may open rooms up, resize, add a small extra room (marked "Claude's idea"), change the building shape, and list their changes. Answers are compact (`["id",x,y,w,d]` rows, `halls`, `newRooms`).
4. **Checks and clean-up in code** (no Claude, 1-ft grid): flood fill from the front door through open floor, hallways and no-wall areas.
   - Flags: overlaps, rooms that can't be reached, closed-in floor (red), gaps under 3 ft (orange), cramped passages under 5 ft (yellow), hallways under 4 ft or leading nowhere.
   - `tidy()`: stretches a room to close gaps under 5 ft (undone if it cuts anything off), `absorb()` gives closed-in rectangular pockets to the room(s) lining up with them, drops hallways no door uses.
   - Doors go on the longest reachable stretch of a room's edge (hallways preferred).
   - A layout still failing gets one repair call of its own (`repairPrompt1`); kept only if it's better.
5. **Check and change**: room list (± size, walls toggle, remove items), drag rooms, Undo, a change box (whole plan in, whole plan out, same good-layout rules), "Ask Claude to fix these".
6. **Nothing is thrown away**: every set of three is kept (newest first, "Earlier layouts", "From an earlier description"), edits to each layout are kept, all saved in the browser (`localStorage` key `cave-brief-v1`, last 15 sets). "Draw 3 new layouts" asks for fresh ideas avoiding every name already seen.

## Decisions made with Adam
- Claude decides what goes where; the app's code does exact geometry and checking.
- Always show "Here's what I understood" with a rough block plan before building.
- Three options: one faithful, two creative that never break requirements. All three made by Claude (not code shuffles).
- Total sq ft on each card.
- Keep every generated layout (paid API work shouldn't disappear).
- Rooms can be "no walls" (part of the open floor).

## Cost and speed (estimates, measure on the real backend)
- Live site would use the Worker's API key (GitHub Secrets) with a daily cap; the artifact uses the viewer's claude.ai plan.
- Roughly 20–40¢ per new plan (room list + three layouts + occasional repairs), 5–15¢ per change.
- One real run: room list 41 s, layouts 38 / 112 / 70 s in parallel, total 153 s. One slow layout holds everything up.

## Open items when we pick it back up
- Time limit + one retry for a layout that runs far longer than the others.
- Try a faster model for the room list only; keep the most capable one for layouts.
- Map item names to real catalog ids (`src/catalog.js`); use the Create-with-Claude object maker for anything missing (e.g. futon).
- Move the Claude calls to the Worker (`/api/...`, daily cap, spend tracking like the object maker).
- Step 4 "Build it": turn the picked layout into a real plan: rooms, doors, floors, light zones, safety items, then auto-arrange furniture inside each room (the parked "Arrange this room" idea in the project doc `ideas-auto-layout-and-ai.md`).
- Save generated sets with the plan on the backend so they follow the user across devices.
- Building orientation: wide buildings fit iPad screens better.
- Real building drawings as input (we already read floor-plan images elsewhere).

## Tests
`tests/flow_test.py` (whole flow with a stand-in Claude: room list, parallel layouts, repairs, new ideas, saved sets) and `tests/checks_test.py` (cramped passage / closed-in pocket detection and clean-up). Both use Playwright and serve this folder locally.

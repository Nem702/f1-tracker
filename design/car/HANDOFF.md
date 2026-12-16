# Car drawing: handoff

For the chat that finishes phase 4. The plan is `PLAN-car-page.md` in the repo root.

**State (2026-12-15):** fix steps 1 (precision), 2 (lighter car) and 3 (tyre marks) are done and approved by Nems.
Next is step 4, more detail.
Phase 4 as a whole is not approved yet.

## Fix these, in this order

### 1. Precision: done, approved 2026-12-15
See `approved-precision.png`. All ten faults in the old table are fixed, plus a few it didn't list. What's different now:
- **The car is level.** The tilt in `drawing.ts` is gone: front wheel centre 290, rear 285, road at `GROUND_Z` (-60). Both
  tyres keep their full size and are drawn flat where they touch the road (2 mm front, 8 mm rear, in `wheels.ts`).
- **`machined.ts`** draws engine parts, boxes and pipes with straight edges and true arcs: `plate`, `box`, `pipe`. Use it for
  everything new in the blueprint. `curve()` is only for bodywork. `upright` and `level` draw a line that always
  reaches both edges of a part.
- **`fit.ts`** checks whether parts fit: `touch`, `joins`, `clear`, `on`, `shown` (not cut off by its window), `straight` (no
  edge that is nearly level). Give every new part at least one of these. They catch 15 of 15 old faults tried on them.
- **`JOIN` in `powerUnit.ts`** holds the places where parts meet. Move a number there and both parts move.
- The engine window (now `WINDOW` in `windows.ts`) runs down to the bottom of the floor and goes around the diffuser. It is its own
  part, `engine-window`, drawn after the floor edge.
- The rear window now includes the pod, with the flap actuator inside. The pod sits 20 mm lower, the wing 7 mm lower.
- The turbo moved 30 mm back so the air duct has room to bend into the compressor's front face.
- Gears are drawn as bars, because from the side you see them edge on.

Left for step 4: the two rear suspension arms in the engine window still end at the bodywork, and the gearbox is nearly empty.

### 2. Lighter car: done, approved 2026-12-15
See `approved-lighter-car.png` (it also shows step 3). The background is unchanged.
- Contrast with the background (1 = identical, typical value for the body): top 2.4 to 5.6, middle 1.6 to 3.5, bottom 1.1 to 2.0.
- `LOW` in `drawing.ts` is the colour of the soft shade low on the body. It was near-black, which is what sank the car into the
  background. Don't go darker than that.
- The greys are in `defs` and `css` in `drawing.ts`: `gPanel` and `gPanelT` (body), `gCarbon`, `gCarbonT` (big flat parts from
  above, same light on both halves), `gPlate`, `gHalo`, `gFlap`, `gFlapF`, `gLip` (wheel ring), `.dark`.
- `.ln` is lighter now, or the panel lines disappear on the light body. Tyres and wheels keep the old line colour (`.whl`, `.tln`).
- The light colour showed a gap of 15 mm between chassis and floor edge. Closed in `shapes.ts`, with a new check in `checks.ts`.

### 3. Tyre sidewall shine: done, approved 2026-12-15
- He picked the thin grey marks over no marks at all: same pattern, half as wide, matte grey, about 93% less bright.
- The shape is `flash()` in `wheels.ts`, the colour `.fls` in `drawing.ts`.
- The light band on the tyres in the top view was never what he meant.

### 4. More detail (his points 1 and 5)
- **Blueprint:** gearbox almost empty, fuel tank and air duct only a few lines, wing windows mostly empty
  grid. Add real parts, each one connected to something: radiators and pipes, gearbox internals, clutch,
  driveshaft, inner mounts for the two rear suspension arms, suspension rocker, hydraulics, wing actuator, spars inside the wing.
- **Outside:** he asked for more detail on the whole car. Suggestions: carbon edges, duct lips, panel
  fasteners, floor edge, brake duct, rear winglet.
- Where the suspension arms meet the body there's a plain dark disc (`.boot`). It shows more on the light car: draw a real opening.
- Detail last: on misaligned parts it only makes the faults easier to see.

## Files
Code is in `frontend/src/car/`, TypeScript. The old `.mjs` files in this folder are gone.
- `ruleBoxes.ts`: FIA limits. `checks.ts`: every check in one list. `types.ts`: shared types.
- `shapes.ts`: main shapes, side (`S`) and top (`T`). `details.ts`: the layer of detail on top.
- `suspension.ts`: arms, front and rear, one list for both views.
- `rearCorner.ts`: diffuser, brake duct, floor slots.
- `frontWing.ts`, `rearWing.ts`, `wheels.ts`, `powerUnit.ts`.
- `machined.ts`: straight edges, true arcs, pipes. `fit.ts`: checks that parts meet.
- `windows.ts`: the three blueprint windows. `flapMotion.ts`: Corner / Straight mode.
- `drawing.ts`: puts it together: `svgSide`, `svgTop`, `defs`, `css`.

In `frontend/`:
- `node scripts/car-preview.ts page.html` makes one page with both views, close-ups and buttons.
- `node scripts/car-shots.mjs folder` makes pictures, including zooms on the blueprint parts. Look at the
  zooms every time: the faults above only show there.
- `npm test` runs the rulebook and fit checks (`scripts/carRules.test.ts`, 203 tests). Also run `npm run lint` and `npm run build`.

Pictures in this folder:
- `approved-*.png`: approved in phases 1 to 3. `approved-precision.png`: step 1 of the fix round.
  `approved-lighter-car.png`: steps 2 and 3, the newest look.
- `phase-4-first-try.png`: what he rejected. `phase-4-misaligned.png`: zooms of the faults.
  Delete both when phase 4 is approved.

## What phase 4 already changed, and he didn't object to
- Rear wheel matches the front: wide ring, slightly deeper centre.
- Suspension in both views, as flat blades up to 94 mm wide. From above the old ones were far too thin.
- Diffuser, rear brake duct, floor winglet, three curved slots ahead of the rear tyre, wider tail.
- Flaps move in the top view too, only about 20 mm because they mostly tilt. Yellow with See-through on.
  He hasn't said whether that much yellow is right: ask.
- "Rear, wheel taken off" close-up, for review only.
- Two old faults fixed: diffuser too high near X 2980, first floor slot outside its zone.

## Rules worth knowing (Issue 21, still the newest on 2026-12-15)
- Suspension covers: at most 100 mm wide and 3.5 times as wide as thick. Six per wheel. Driveshaft cover
  150 mm. At the rear they meet the wheel no lower than 40 mm under its centre (C3.17, C10.3).
- Exhaust: ends 390-400 mm behind the rear axle, inside 90-130 mm, on the centre line, at most 2.5
  degrees up, last 370 mm straight (C3.9).
- Floor corner slots: at most 3 sections across, 4 along (C3.5.10). Floor winglet turns around 295 mm
  behind the rear axle, 200 mm up (C3.5.8).
- Engine: cylinders 101 mm apart, crankshaft 90 mm up (C5.4). Turbo wheels within 175 mm (C5.3.5).
  Motor and battery stay in `ERS` in `powerUnit.ts` (C5.20.2).
- Engine to gearbox bolts sit 25 to 360 mm up (C5.4.17). The turbo shaft must be level (C5.3.3), and no rule was found that
  fixes how far back it sits. Read in Issue 17 (28 Apr 2026), because Issue 21 couldn't be opened that day.
- Only in FIA CAD files, so judged from photos: halo, brake drums and ducts, floor winglet.

## Where to look things up
- FIA rules, Issue 21: https://www.fia.com/system/files/documents/fia_2026_f1_regulations_-_section_c_technical_-_iss_21_-_2026-10-19.pdf
  Coordinates are in Appendix C2, after about character 480,000 of the text. C3 starts near the beginning, C10
  is after about 215,000. Look for a newer issue first: https://www.fia.com/regulation/category/110
- Photos of real cars (study only, never trace). `IMG` below is `https://d3cm515ijfiu6w.cloudfront.net/wp-content/uploads/2026`.
  - **Under the covers, best for the blueprint:**
    - Mercedes, bodywork off: `IMG/04/01083934/3E4B90T.jpg` and `IMG/04/01083913/3E4B8MR.jpg`
    - Mercedes exhaust: `IMG/04/01084011/3E4HB1R.jpg`
    - Red Bull engine and cooler: `IMG/02/15173743/Red-Bull-RB22-powerunit-install.jpg`
    - Red Bull battery: `IMG/04/01083832/3E4AXG9.jpg`
    - Inboard rear suspension, Mercedes and Audi: `IMG/04/01084024/3E4PTC3.jpg`, `IMG/04/01084031/3E4PTCW.jpg`
    - Rear wing actuator, Red Bull and Williams: `IMG/04/01083927/3E4B065.jpg`, `IMG/04/01084014/3E4HB15.jpg`
    - Front wing actuator, Audi: `IMG/04/01084112/3E45M6J.jpg`
  - Rear from above (Red Bull, Racing Bulls): `IMG/01/16112050/RB22-VCARB03-rear-from-above.jpg`
  - Rear corner: `IMG/02/15173752/Red-Bull-RB22-tyre-spat-region.jpg`, `IMG/04/01083855/3E4B4HC.jpg`,
    `IMG/03/11102209/Mercedes-W17-diffuser-corner-detail.jpg`
  - From behind: `IMG/02/15173656/Mercedes-W17-rear-end.jpg`
  - Rear brake duct, drum removed: `IMG/02/15173723/Racing-Bulls-VCARB03-rear-brake-duct.jpg`
  - Side, almost square on (Alpine): https://motorsportmagazine.b-cdn.net/wp-content/uploads/2026/01/alpine02.jpg.webp
  - More of both kinds: https://www.planetf1.com/features/japanese-gp-upgrades-ferrari-mercedes-red-bull-mclaren and
    https://www.planetf1.com/features/f1-2026-bahrain-testing-analysis-red-bull-ferrari-mercedes-technical
  - Sidepods, every team: https://www.planetf1.com/features/audi-f1-red-bull-rb22-f1-2026-sidepod-design
  - How the front flaps move: https://www.the-race.com/formula-1/outlier-active-aero-choices-are-an-early-f1-2026-design-curiosity/
  - Wheels compared: https://www.raceteq.com/articles/2026/03/f1-under-the-radar-changes-for-2026-explained

To save context: open image links directly and take a picture. Don't open whole news pages in a browser.

## Lessons so far
- Start from the FIA limits, then study photos for the curves. Run the checks every time.
- "All checks pass" says nothing about how it looks. Zoom in and look before showing it.
- Read every trim step of a volume, not only its first polygon. A missed one left the rear endplate 18 mm too low.
- Look at your own picture on desktop and at 375 px before showing it.
- Nems judges by eye against real cars. Show a picture early and ask one or two questions.
- Details he disliked: text on the tyres, flat wheels without real depth, shiny sidewall marks.
- Fasteners must stay faint: hidden on the whole car, small dark dots in close-ups.
- Draw nearest parts last: the tyre covers the endplate.
- Close-ups are copies made with `<use>`. A rule like `.see .x` doesn't reach inside them, so pass the state as a CSS
  variable (`--x`, `--wheel`).
- Limits are not only maximums. Some areas must be hidden by bodywork: `SIDE_MIN` in `ruleBoxes.ts`.
- A blurred, nearly flat line gets cut off by its filter. Give the filter a fixed area (`#bU` in `drawing.ts`).
- Asked to choose, he wants whatever is most realistic.
- A change of colour can show old faults: gaps that were dark on dark. Look at every close-up again after one.

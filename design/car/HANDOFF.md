# Car drawing: handoff

For whoever changes the drawing or the `/car` page. The plan is `PLAN-car-page.md` in the repo root.

**State (2026-12-16):** the drawing is finished. Nems approved the whole car, both views. Newest look: `approved-more-detail.png`.
Right after that the gearbox was redrawn to match the rulebook (see "Rules worth knowing"). The picture shows the new one.
Since phase 5 it is on the site at `/car` (locally `localhost:5173/car`).

## On the page
- `car.html` is its own entry (`vite.config.ts`), served at `/car` by a rewrite in `vercel.json`. The dev server does the same
  rewrite, so `/car` works locally too. The page is in `src/car/page/`: `CarPage.tsx` (shell, title, footer), `CarFigure.tsx`
  (the drawing and its switches), `car-page.css`.
- **The drawing is built at build time, never in the browser.** Building it takes about 1.5 s, nearly all in the flap gap solver
  in `rearWing.ts`. `scripts/car-build.ts` writes it as JSON; the `carDrawing` plugin in `vite.config.ts` runs that in a child Node
  process and serves it as `virtual:car-drawing` (types in `src/car/page/carDrawing.d.ts`). In `npm run dev` a change to any file
  in `src/car/` rebuilds it (a change to `scripts/car-build.ts` needs a restart). The page chunk is 308 KB, 83 KB gzipped, nearly
  all drawing.
- The page may import only `virtual:car-drawing` and `src/car/pose.ts` from the car code. `scripts/carPage.test.ts` checks it.
- **CSS is scoped:** `car-build.ts` puts every rule of `css` inside `:where(.car, #carSide, #carTop)`, because `.glass` is both a
  drawing class and the site's frosted surface. The ids are for `<use>` copies (close-ups): a copy has no `.car` above it, so a rule
  scoped to `.car` alone leaves it unstyled and black. `:where` adds no weight, so page rules like the reduced-motion one still win.
  `defs` sits outside the `.car` element (the drawing's `.car svg` rule would stretch it).
- **React:** the SVG text goes in with `dangerouslySetInnerHTML`, using objects made once at module level. React 19 compares that
  prop by object, so a new one each render re-parses the whole drawing and throws away the flaps' pose.
- `drawing.ts` gives four pieces of ready-made text: `svgSide`, `svgTop`, `defs` (colours, patterns, clip paths) and `css`.
  `defs` must be in the page once, before the drawings. Both drawings sit inside an element with class `car`.
- **Corner / Straight:** `poseFlaps(root, k, AXLES, SLIDES)` from `pose.ts`, k from 0 (corner) to 1 (straight), over `MOVE_MS`
  (0.4 s, the rules' limit). With reduced motion, jump to the end. `flapMotion.ts` works out `AXLES` and `SLIDES`; importing it
  runs the solver, so the page gets them from `virtual:car-drawing`.
- **See-through:** class `see` on the `car` element. Everything that fades uses the CSS variable `--x`.
- **CSS variables:** `--k` scales the line widths (0.8 for the whole car, 0.38 for the whole car on a phone, 0.75 for close-ups on a
  phone). `--bt` shows the small detail: fasteners, carbon weave, latches. 0 on the whole car, left out in close-ups.
- Every part has a `data-part` name. Parts inside the engine window also have `data-inside`: `tank`, `gearbox`, `air`, `engine`,
  `cooler`, `motor`, `battery`, `turbo`, `radiator`, `rear-mounts`.
- Close-ups are copies made with `<use>`. A rule like `.see .x` doesn't reach inside them, so pass the state as a CSS variable.
- **Labels (phase 6):** numbered dots on the car, and a numbered list under the card that says what changed. Every word and number
  is in `src/car/page/facts.ts` with its source; `scripts/carFacts.test.ts` checks that every number has one and that the dots stay
  inside the drawing without covering each other on a phone. A dot's place is a point in the drawing's millimetres (`side`, `top`),
  turned into percent of the view's box, so it stays on its part at any width.
- The dots follow the screen: outside parts, or with See-through from the side, the parts under the engine cover. On a phone
  those are too small, so an enlarged `<use>` copy of the engine window (`CLOSE_BOX`) shows under the car with their dots. Picking
  a part in the list lights its dot and turns the car so it shows.
- The names in the preview's engine close-up and "wheel taken off" picture are only for review.
- **Top speeds (phase 7):** `CarSpeeds.tsx`, one circuit at a time, each team's 2025 and 2026 as a ring and a dot on one scale.
  The figures are in `src/car/page/speedData.ts`, written once by `scripts/car-speeds.ts` from OpenF1's car data (not the three
  speed sensors in the lap data: they sit at fixed points and miss the top, by up to 36 km/h in 2026) and Jolpica's race results.
  `speeds.ts` holds the types, the typical team (the median) and the scale, 60 km/h wide at every circuit.
  `scripts/carSpeeds.test.ts` checks the data and pins five figures checked by hand against the raw data.

## Files
Code is in `frontend/src/car/`, TypeScript.
- `ruleBoxes.ts`: FIA limits. `checks.ts`: every check in one list. `types.ts`: shared types.
- `shapes.ts`: main shapes, side (`S`) and top (`T`). `details.ts`: the layer of detail on top.
- `suspension.ts`: arms, front and rear, one list for both views, and the openings they go into.
- `rearCorner.ts`: diffuser, brake duct, floor slots. `frontWing.ts`, `rearWing.ts`, `wheels.ts`.
- Under the engine cover: `powerUnit.ts` (battery, motor, engine, turbo, tank), `cooling.ts` (radiator, coolers, water pump, air
  and fuel lines), `gearbox.ts` (clutch, gears, hydraulics, mounts for the rear suspension).
- `machined.ts`: straight edges, true arcs, pipes, hollow wing sections. `fit.ts`: checks that parts meet.
- `windows.ts`: the three blueprint windows. `flapMotion.ts`: the numbers for Corner / Straight mode. `pose.ts`: moves the flaps.
- `drawing.ts`: puts it together. `page/`: the `/car` page.

In `frontend/`:
- `node scripts/car-preview.ts page.html` makes one page with both views, close-ups and buttons.
- `node scripts/car-shots.mjs folder` makes pictures, including zooms on the blueprint parts.
- `node scripts/car-build.ts` prints the finished drawing as JSON; the site's build runs it.
- `node scripts/car-speeds.ts` rewrites `src/car/page/speedData.ts` (about 4 minutes; downloads are kept in
  `node_modules/.cache/car-speeds`). The site's build doesn't run it: both seasons are finished.
- `npm test` runs the rulebook and fit checks (`scripts/carRules.test.ts`, 355 tests). Also run `npm run lint` and `npm run build`.

Pictures in this folder: `approved-look.png`, `-whole-car`, `-front-end` and `-middle` are phases 1 to 3, `-precision`, `-lighter-car` and
`-more-detail` are the fix round of phase 4. Only the last one shows the car as it is now.

## Changing the drawing
- **Engine parts, boxes and pipes:** `plate`, `box` and `pipe` in `machined.ts`. `curve()` is only for bodywork. `upright` and
  `level` draw a line that always reaches both edges of a part.
- **Give every new part a check from `fit.ts`:** `touch`, `joins`, `clear`, `on`, `enclosed` (inside its case), `tucked` (a pipe's end
  is hidden, nothing pokes out), `shown` (not cut off by its window), `straight` (no edge that is nearly level).
- **Where parts meet:** `JOIN` in `powerUnit.ts`. Move a number there and both parts move. Gears always mesh: their sizes
  come from the shaft positions.
- **Level:** front wheel centre 290, rear 285, road at `GROUND_Z` (-60).
- **Colours:** the greys are in `defs` and `css` in `drawing.ts`. `LOW` is the soft shade low on the body. Don't go darker, or the car
  sinks into the background again.
- The inner ends of the two front legs of the rear suspension are in `ARMS` in `suspension.ts`. The mounts in `gearbox.ts` follow them.
- The engine window's top edge is the sidepod's own line, so the two can't drift apart.

## What is real and what is simplified
- Inside the FIA limits, and checked: bodywork, wings, floor, wheels, suspension covers, exhaust.
- From the rules: cylinder spacing, crankshaft height, turbo position, gearbox layout, where motor and battery may sit.
- Simplified, from photos: everything else under the engine cover, the inside of the wings, the hydraulic lines.
- The tyre hides about half of the gears. The driveshaft only shows in the top view.
- Judged from photos, because the limits are only in FIA CAD files: halo, brake drums and ducts, floor winglet.
- Weakest parts: the halo's curve and the brake ducts.
- In step 4 the side view wasn't compared with a square-on photo of a real car.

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
- Gearbox (C9.5.1, C9.6, also Issue 17): lower shaft in line with the crankshaft, upper shaft 90 to 110 mm above it, gear-change
  barrel above both. Eight gear pairs, each at least 12 mm wide, at least 175 mm long together, starting 390 to 450 mm ahead of
  the final drive. The final drive isn't drawn: the rear wheel hides it.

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
- "All checks pass" says nothing about how it looks. Zoom in on every close-up before showing it: in step 4 that caught a pipe
  poking out of its tank while all checks passed.
- Look a rule up before writing a check for it. The first gearbox followed limits from memory and had the wrong layout.
- Read every trim step of a volume, not only its first polygon. A missed one left the rear endplate 18 mm too low.
- Look at your own picture on desktop and at 375 px before showing it.
- Nems judges by eye against real cars. Show a picture early and ask one or two questions. Asked to choose, he wants
  whatever is most realistic.
- Details he disliked: text on the tyres, flat wheels without real depth, shiny sidewall marks, lines that don't meet.
- Fasteners must stay faint: hidden on the whole car, small dark dots in close-ups.
- Draw nearest parts last: the tyre covers the endplate.
- Limits are not only maximums. Some areas must be hidden by bodywork: `SIDE_MIN` in `ruleBoxes.ts`.
- A blurred, nearly flat line gets cut off by its filter. Give the filter a fixed area (`#bU` in `drawing.ts`).
- A change of colour can show old faults: gaps that were dark on dark. Look at every close-up again after one.

# Car drawing: handoff

For whoever draws the next batch. The plan is `PLAN-car-page.md` in the repo root.

## Files
- `approved-whole-car.png`: the approved whole car, side and top (phase 1).
- `approved-look.png`: the approved style, See-through on (top) and off (bottom).
- `rule-boxes.mjs`: FIA limits for the whole car, Issue 20.
- `car-shapes.mjs`: main shapes, side (`S`) and top (`T`), plus the rulebook checks. `node car-shapes.mjs` runs them.
- `car-details.mjs`: panel gaps, cooling slots, suspension, wing elements, floor edges, fasteners.
- `whole-car.mjs`: draws everything into `whole-car.html`. Run `node whole-car.mjs`. It stops if a check fails.
- `rear-wing.mjs`: rear wing shapes, pivot and checks.
- `wheel.mjs`: the wheel. `wheel()` is the rear, `wheel({ R: 352, spokes: 14 })` the front.
- `rear-end.mjs`: the first rear-end drawing. Only still needed for its blueprint window and moving flaps. Its rear
  wheel sits 27 mm too high: use `whole-car.mjs` for positions.

No packages needed, only Node. The `.html` files are output: don't commit them.

## Where to look things up
- FIA rules, Issue 20: https://www.fia.com/system/files/documents/fia_2026_f1_regulations_-_section_c_technical_-_iss_20_-_2026-08-05.pdf
  Coordinates are in Appendix C2, after about character 480,000 of the text. Openings are in C3.16, wheels and
  suspension in C10, halo and cockpit in C12. Look for a newer issue first: https://www.fia.com/regulation/category/110
- Photos of real cars (study only, never trace):
  - Side, almost square on (Alpine A526): https://www.motorsportmagazine.com/articles/single-seaters/f1/f1-2026-car-launches-all-the-liveries-revealed/
  - Sidepods, every team: https://www.planetf1.com/features/audi-f1-red-bull-rb22-f1-2026-sidepod-design
  - Nose, front wing, floor boards: https://www.planetf1.com/features/f1-2026-uncovered-australian-grand-prix-revealed-key-design-innovations
  - Overhead (Red Bull show car, not the race car): https://www.the-race.com/formula-1/gary-anderson-what-red-bull-showcar-tells-us-about-f1-2026/
- Team by team, in words:
  - Floor boards: https://www.planetf1.com/features/f1-2026-deflector-array-ferrari-mercedes-red-bull-design-differences
  - Front wings: https://www.planetf1.com/f1-tech/different-front-wing-design-choices-f1-2026-mercedes-aston-martin

## Lessons so far
- Start from the FIA limits, then study photos for the curves. Run the checks every time.
- Read every trim step of a volume, not only its first polygon. A missed one left the rear endplate 18 mm too low.
- Look at your own picture on desktop and at 375 px before showing it. Check close-ups too: that's where sloppy curves show.
- Nems judges by eye against real cars. Show a picture early and ask one or two questions.
- Invented details he disliked: text on the tyres, and flat wheels without real depth.
- Fasteners must stay faint: hidden on the whole car, small dark dots in close-ups.
- Draw nearest parts last: the tyre covers the endplate.

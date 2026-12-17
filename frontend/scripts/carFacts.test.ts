/**
 * The /car page's words and numbers (src/car/page/facts.ts): every number has a source, every
 * source is used and numbered in the order the page first cites it, the power split adds up, and
 * the numbered dots sit inside the drawing without covering each other on a phone.
 *
 * Run: `npm test` (node --test --experimental-strip-types).
 */

import { test } from "node:test";
import assert from "node:assert/strict";

import { svgSide, svgTop } from "../src/car/drawing.ts";
import {
  CAPTION,
  CLOSE_BOX,
  DRAWING_NOTE,
  FACTS,
  INSIDE,
  INSIDE_NOTE,
  LEAD,
  OUTSIDE,
  OVERTAKE,
  PARTS,
  SOURCES,
  SPLITS,
  SPEED_LEAD,
  SPEED_NOTE,
  SPEED_TITLE,
  SPLIT_LEAD,
  SPLIT_NOTE,
  engineShare,
  type Point,
  type Rich,
  type SourceId,
} from "../src/car/page/facts.ts";

/** Every piece of text, in the order it appears on the page. */
const TEXTS: [string, Rich][] = [
  ["lead", LEAD],
  ["corner caption", CAPTION.corner],
  ["straight caption", CAPTION.straight],
  ...PARTS.map((p): [string, Rich] => [p.name, p.text]),
  ["split lead", SPLIT_LEAD],
  ["split note", SPLIT_NOTE],
  ...OVERTAKE.map((c): [string, Rich] => [c.title, c.text]),
  ["speed lead", SPEED_LEAD],
  ["speed note", SPEED_NOTE],
  ["drawing note", DRAWING_NOTE],
];

/** Sources in the order the page first cites them. */
const citedInOrder = () => {
  const order: SourceId[] = [];
  const add = (ids: SourceId[]) => ids.forEach((id) => order.includes(id) || order.push(id));
  const fromText = (text: Rich) => text.forEach((p) => typeof p !== "string" && add(p));
  [LEAD, CAPTION.corner, CAPTION.straight, ...PARTS.map((p) => p.text)].forEach(fromText);
  FACTS.forEach((f) => add(f.cite));
  fromText(SPLIT_LEAD);
  SPLITS.forEach((s) => add(s.cite));
  [SPLIT_NOTE, ...OVERTAKE.map((c) => c.text)].forEach(fromText);
  // The speed card (CarSpeeds.tsx): its lead, the typical team's figure (OpenF1), a team that
  // didn't start (Jolpica), then its note.
  fromText(SPEED_LEAD);
  add(["openf1", "jolpica"]);
  [SPEED_NOTE, DRAWING_NOTE].forEach(fromText);
  return order;
};

test("car facts: every number in the text is followed by its source", () => {
  for (const [name, text] of TEXTS) {
    text.forEach((piece, i) => {
      if (typeof piece === "string") {
        if (/\d/.test(piece)) assert.ok(Array.isArray(text[i + 1]), `${name}: "${piece}" has a number but no source after it`);
      } else {
        assert.ok(piece.length > 0, `${name}: an empty source list`);
        assert.equal(typeof text[i - 1], "string", `${name}: a source must follow text`);
        assert.match(text[i - 1] as string, /\S$/, `${name}: the text before a source ends in a space`);
      }
    });
  }
  for (const label of [...PARTS.map((p) => p.name), ...OVERTAKE.map((c) => c.title), INSIDE_NOTE, SPEED_TITLE]) {
    assert.doesNotMatch(label, /\d/, `"${label}" has a number and no place for a source`);
  }
});

test("car facts: every row of figures has a source", () => {
  for (const f of FACTS) assert.ok(f.cite.length > 0, f.name);
  for (const s of SPLITS) assert.ok(s.cite.length > 0, String(s.year));
});

test("car facts: every source is cited, and numbered in the order the page first cites it", () => {
  assert.deepEqual(citedInOrder(), SOURCES.map((s) => s.id));
  for (const s of SOURCES) assert.match(s.url, /^https:\/\//, s.id);
});

test("car facts: the power split matches each year's power", () => {
  assert.deepEqual(SPLITS.map((s) => s.year), [2025, 2026, 2027, 2028]);
  for (const s of SPLITS) {
    const share = s.stated ?? engineShare(s);
    assert.ok(share > 0 && share < 100, String(s.year));
    // Where the source states the split, it must agree with the power it gives.
    if (s.stated !== undefined) assert.equal(engineShare(s), s.stated, String(s.year));
  }
  // Both ends of 2025's range round to the same split, so "82%" doesn't hide a guess.
  const [lo, hi] = SPLITS[0].engine as [number, number];
  assert.equal(engineShare({ ...SPLITS[0], engine: lo }), engineShare({ ...SPLITS[0], engine: hi }));
});

// ---------- the dots ----------

const box = (svg: string) => {
  const [x, y, w, h] = /viewBox="([^"]+)"/.exec(svg)![1].split(/[\s,]+/).map(Number);
  return { x, y, w, h };
};
const inside = ([px, py]: Point, b: { x: number; y: number; w: number; h: number }) =>
  px > b.x && px < b.x + b.w && py > b.y && py < b.y + b.h;

/** On a 375 px phone the whole car is about 343 px wide; a dot with its ring is 20 px. */
const PHONE_CAR_PX = 343;
const DOT_PX = 20;

const apart = (points: [string, Point][], mmPerPx: number) => {
  for (const [i, [a, p]] of points.entries()) {
    for (const [b, q] of points.slice(i + 1)) {
      const px = Math.hypot(p[0] - q[0], p[1] - q[1]) / mmPerPx;
      assert.ok(px >= DOT_PX, `dots ${a} and ${b} are ${px.toFixed(1)} px apart on a phone`);
    }
  }
};

test("car dots: each sits inside its view, and the engine parts inside the close-up", () => {
  const views = { side: box(svgSide), top: box(svgTop) };
  for (const p of OUTSIDE) {
    assert.ok(p.side, `${p.name} has no dot from the side`);
    for (const v of ["side", "top"] as const) if (p[v]) assert.ok(inside(p[v], views[v]), `${p.name} (${v})`);
  }
  for (const p of INSIDE) {
    assert.ok(p.side && !p.top, `${p.name}: the engine window is only in the side view`);
    assert.ok(inside(p.side, CLOSE_BOX), `${p.name} is outside the close-up`);
  }
});

test("car dots: none cover each other on a phone", () => {
  const side = box(svgSide);
  const top = box(svgTop);
  apart(OUTSIDE.map((p) => [p.name, p.side!]), side.w / PHONE_CAR_PX);
  apart(OUTSIDE.filter((p) => p.top).map((p) => [p.name, p.top!]), top.w / PHONE_CAR_PX);
  apart(INSIDE.map((p) => [p.name, p.side!]), CLOSE_BOX.w / PHONE_CAR_PX);
});

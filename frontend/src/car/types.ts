/** A point in millimetres: [x, z] from the side, [x, y] from above. A third number is an
 *  extra for that point: 1 keeps a sharp corner, or a corner radius, or a half thickness. */
export type Pt = readonly number[];
/** An outline: `d` is the SVG path, `pts` the same line as points, for the checks.
 *  `edges` are its straight edges, so a check can tell whether they are level. */
export interface Shape { d: string; pts: Pt[]; edges: [Pt, Pt][] }
/** One check. `detail` says where it goes wrong. */
export interface Check { name: string; ok: boolean; detail: string }

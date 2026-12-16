/** Responsive breakpoints — mirrors the breakpoint comment block at the top
 *  of index.css's :root. Keep the two in sync: CSS media queries can't read
 *  custom properties, so the values are documented there and exported here
 *  for the TSX side (hooks/useMediaQuery.ts).
 *
 *  - phone  (640): phone tier — column drops, chart simplification, shorter hero stage
 *  - header (840): .view__header collapse
 *  - tablet (900): the long-standing main collapse tier (grids → 1 col)
 *  - nav   (1120): navbar drawer replaces the inline row. The row's seven
 *    links need about 1100px of viewport; any narrower and it would clip
 *    them, the active one included.
 */
export const BP = { phone: 640, header: 840, tablet: 900, nav: 1120 } as const;

export const PHONE_QUERY = `(max-width: ${BP.phone}px)`;
export const NAV_QUERY = `(max-width: ${BP.nav}px)`;

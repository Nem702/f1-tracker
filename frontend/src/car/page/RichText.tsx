import { Fragment, type ReactNode } from "react";
import { sourceNumber, type Rich, type SourceId } from "./facts";

/** Source numbers after a claim, as links to the list at the bottom of the page: [2, 3]. */
export function Cite({ ids }: { ids: SourceId[] }) {
  const numbers = ids.map(sourceNumber).sort((a, b) => a - b);
  return (
    <sup className="cite">
      [
      {numbers.map((n, i) => (
        <Fragment key={n}>
          {i > 0 && ", "}
          <a href={`#source-${n}`} aria-label={`Source ${n}`}>
            {n}
          </a>
        </Fragment>
      ))}
      ]
    </sup>
  );
}

/** Text with its sources in place. A source stays on the line of the word before it, so a
 *  wrap never leaves "[3]" alone at the start of a line. */
export function RichText({ text }: { text: Rich }) {
  const out: ReactNode[] = [];
  text.forEach((piece, i) => {
    if (typeof piece !== "string") return;
    const ids = text[i + 1];
    if (typeof ids === "string" || ids === undefined) {
      out.push(piece);
      return;
    }
    const cut = piece.search(/\S+$/);
    if (cut < 0) {
      out.push(piece, <Cite key={i} ids={ids} />);
      return;
    }
    out.push(
      piece.slice(0, cut),
      <span key={i} className="cite-hold">
        {piece.slice(cut)}
        <Cite ids={ids} />
      </span>,
    );
  });
  return out;
}

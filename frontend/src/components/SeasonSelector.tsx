import { GlassSelect } from "./GlassSelect";

interface Props {
  seasons: number[];
  value: number | null;
  onChange: (season: number) => void;
}

function TrophyIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M7.5 4.5h9v4.5a4.5 4.5 0 0 1-9 0V4.5zM7.5 6.5H4.5a3 3 0 0 0 3 3.5M16.5 6.5h3a3 3 0 0 1-3 3.5M12 13.5v3.5M8.5 20h7"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** The season picker, beside the race picker in #compare. It drives App's
 *  one `season`, which the race list, Last race and Standings all follow. */
export function SeasonSelector({ seasons, value, onChange }: Props) {
  return (
    <GlassSelect
      ariaLabel="Season"
      label={
        <>
          <TrophyIcon />
          Season
        </>
      }
      groups={[{ options: seasons.map((year) => ({ value: year, label: String(year) })) }]}
      value={value}
      placeholder="Loading…"
      disabled={seasons.length === 0}
      onChange={onChange}
    />
  );
}

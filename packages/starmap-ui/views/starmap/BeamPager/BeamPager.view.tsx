import { Beams, type MapBeam } from "../beams";
import { HudShape } from "../hud";
import { HudControls } from "../hud-controls";

/** Props of the arrows between beams. */
export type BeamPagerProps = Readonly<{
  /** The beams in list order. */
  beams: readonly MapBeam[];
  /** The beam the window shows, by key. */
  current: string;
  /** Called with the beam to show next. */
  onSelect(key: string): void;
}>;

const button = { ...HudControls.square, width: 30, height: 30 } as const;

/**
 * The previous and next arrows with "3 of 10" between them, against the
 * window's right edge. They follow the list order and stop at each end.
 */
export function BeamPager({ beams, current, onSelect }: BeamPagerProps) {
  const { at, of } = Beams.position(beams, current);
  const go = (by: number) => {
    const next = Beams.step(beams, current, by);
    if (next) onSelect(next);
  };
  return (
    <span
      style={{
        marginLeft: "auto",
        display: "flex",
        alignItems: "center",
        gap: 8,
      }}
    >
      <button
        type="button"
        aria-label="Previous beam"
        disabled={at <= 1}
        onClick={() => go(-1)}
        style={button}
      >
        {"<"}
      </button>
      <span
        style={{ whiteSpace: "nowrap", ...HudShape.figure, ...HudShape.quiet }}
      >
        {at} of {of}
      </span>
      <button
        type="button"
        aria-label="Next beam"
        disabled={at >= of}
        onClick={() => go(1)}
        style={button}
      >
        {">"}
      </button>
    </span>
  );
}

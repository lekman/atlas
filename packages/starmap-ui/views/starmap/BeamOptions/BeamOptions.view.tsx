import { BEAM_AGES, type BeamAge } from "@atlas/starmap";
import { type CSSProperties, useId } from "react";

import { BeamClearing } from "../beam-clearing";
import { useMenu } from "../useMenu";

/** Props of the Beams panel's options menu. */
export type BeamOptionsProps = Readonly<{
  /** How many hours a beam may wait before the panel leaves it out; null for never. */
  clearAfter: BeamAge;
  /** Called with the age limit the reader picked. */
  onClearAfter(hours: BeamAge): void;
}>;

const box: CSSProperties = {
  width: 24,
  height: 24,
  marginRight: 6,
  font: "inherit",
  color: "inherit",
  background: "none",
  border: "1px solid var(--line)",
  borderRadius: 4,
  cursor: "pointer",
};
const list: CSSProperties = {
  position: "fixed",
  zIndex: 2,
  minWidth: 180,
  padding: "4px 0",
  background: "var(--panel)",
  border: "1px solid var(--line)",
  borderRadius: 6,
  letterSpacing: "normal",
  textTransform: "none",
};
const heading: CSSProperties = {
  margin: 0,
  padding: "4px 10px",
  color: "var(--secondary)",
  fontSize: "0.85em",
};
const entry: CSSProperties = {
  display: "grid",
  gridTemplateColumns: "16px 1fr",
  alignItems: "center",
  width: "100%",
  minHeight: 32,
  padding: "4px 10px 4px 6px",
  font: "inherit",
  color: "inherit",
  textAlign: "left",
  background: "none",
  border: 0,
  cursor: "pointer",
};

/**
 * The Beams panel's options, beside Open comms: "…" opens a menu to pick
 * how old a beam may get before the panel leaves it out, 6 hours, 24
 * hours or Never. A beam left out is not answered; it stays open where it
 * was asked, and Beam still lists it. The button's name is the plain
 * "Beams options"; the "…" is only what it shows.
 */
export function BeamOptions({ clearAfter, onClearAfter }: BeamOptionsProps) {
  const menu = useMenu();
  const title = useId();
  return (
    <>
      <button
        ref={menu.button}
        type="button"
        aria-label="Beams options"
        aria-haspopup="menu"
        aria-expanded={menu.open}
        title="Beams options"
        onClick={menu.toggle}
        style={box}
      >
        …
      </button>
      {menu.open ? (
        <div
          ref={menu.menu}
          role="menu"
          aria-label="Beams options"
          onKeyDown={menu.onKey}
          style={{ ...list, ...menu.place }}
        >
          <div role="group" aria-labelledby={title}>
            <p id={title} style={heading}>
              Clear beams older than
            </p>
            {BEAM_AGES.map((hours) => (
              <button
                key={String(hours)}
                type="button"
                role="menuitemradio"
                aria-checked={hours === clearAfter}
                onClick={() => onClearAfter(hours)}
                style={entry}
              >
                <span aria-hidden="true">
                  {hours === clearAfter ? "✓" : ""}
                </span>
                {BeamClearing.ageWords(hours)}
              </button>
            ))}
          </div>
        </div>
      ) : null}
    </>
  );
}

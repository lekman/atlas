import type { StarMapSettings } from "@atlas/starmap";
import type { CSSProperties } from "react";

import { useMenu } from "../useMenu";

/** Props of the Fleet panel's options menu. */
export type FleetOptionsProps = Readonly<{
  /** The three choices as they stand: grouping by status, hiding idle ships, and the stats cards. */
  options: Pick<StarMapSettings, "groupByStatus" | "hideIdle" | "showStats">;
  /** The world's word for idle, as "docked", for the entry's words. */
  idleWord: string;
  /** Called with the one choice that changed, as `{ hideIdle: true }`. */
  onChange(change: Partial<FleetOptionsProps["options"]>): void;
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
 * The Fleet panel's options, beside its close button: "…" opens a menu of
 * three switches: group the ships by status, hide the docked ones, and
 * show the stats cards at the top of the map. The button's name is the
 * plain "Fleet options"; the "…" is only what it shows. The menu sits on
 * the page, so the panel's own scrolling never clips it, and a choice
 * keeps it open, so several can be set at once.
 */
export function FleetOptions(props: FleetOptionsProps) {
  const menu = useMenu();
  const { options, onChange } = props;
  const entries: ReadonlyArray<[string, keyof typeof options]> = [
    ["Group by status", "groupByStatus"],
    [`Hide ${props.idleWord} (idle) ships`, "hideIdle"],
    ["Show stats", "showStats"],
  ];
  const items = entries.map(([label, key]) => ({
    label,
    checked: options[key],
    pick: () => onChange({ [key]: !options[key] }),
  }));
  return (
    <>
      <button
        ref={menu.button}
        type="button"
        aria-label="Fleet options"
        aria-haspopup="menu"
        aria-expanded={menu.open}
        title="Fleet options"
        onClick={menu.toggle}
        style={box}
      >
        …
      </button>
      {menu.open ? (
        <div
          ref={menu.menu}
          role="menu"
          aria-label="Fleet options"
          onKeyDown={menu.onKey}
          style={{ ...list, ...menu.place }}
        >
          {items.map((item) => (
            <button
              key={item.label}
              type="button"
              role="menuitemcheckbox"
              aria-checked={item.checked}
              onClick={item.pick}
              style={entry}
            >
              <span aria-hidden="true">{item.checked ? "✓" : ""}</span>
              {item.label}
            </button>
          ))}
        </div>
      ) : null}
    </>
  );
}

import type { CSSProperties } from "react";

import { useMenu } from "../useMenu";

/** Props of the Fleet panel's options menu. */
export type FleetOptionsProps = Readonly<{
  /** Whether the roster shows its ships under status headings. */
  groupByStatus: boolean;
  /** Whether the roster leaves idle ships out. */
  hideIdle: boolean;
  /** The world's word for idle, as "docked", for the entry's words. */
  idleWord: string;
  /** Called with the new choice for grouping. */
  onGroupByStatus(on: boolean): void;
  /** Called with the new choice for idle ships. */
  onHideIdle(on: boolean): void;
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
 * two switches, to group the ships by status and to hide the docked ones.
 * The button's name is the plain "Fleet options"; the "…" is only what it
 * shows. The menu sits on the page, so the panel's own scrolling never
 * clips it, and a choice keeps it open, so both can be set at once.
 */
export function FleetOptions(props: FleetOptionsProps) {
  const menu = useMenu();
  const items = [
    {
      label: "Group by status",
      checked: props.groupByStatus,
      pick: () => props.onGroupByStatus(!props.groupByStatus),
    },
    {
      label: `Hide ${props.idleWord} (idle) ships`,
      checked: props.hideIdle,
      pick: () => props.onHideIdle(!props.hideIdle),
    },
  ];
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

import { MenuOrder } from "../MenuOrder";
import {
  focusRings,
  railSides,
  type FocusRing,
  type RailSide,
} from "../layout";
import type { Section } from "../sections";
import { SegmentedSwitch } from "../SegmentedSwitch";

/** What the menu settings show and report. */
export interface MenuSettingsProps {
  /** The menu's edge. */
  side: RailSide;
  /** Called with the edge the reader picks. */
  onSide(side: RailSide): void;
  /** When the focus outline shows. Leave out, with its callback, to show no choice. */
  focusRing?: FocusRing;
  /** Called with the focus outline the reader picks. */
  onFocusRing?(ring: FocusRing): void;
  /** The menu's sections in order. Leave out, with its callback, to show no order list. */
  order?: readonly Section[];
  /** Called with the new order. */
  onOrder?(order: Section[]): void;
}

const focusRingNames: Record<FocusRing, string> = {
  keyboard: "Keyboard only",
  off: "Off",
};

const railSideNames: Record<RailSide, string> = {
  left: "Left",
  right: "Right",
  bottom: "Bottom",
};

/**
 * The console's menu settings: the edge the menu sits on, when the focus
 * outline shows, and the order of the menu's sections.
 */
export function MenuSettings({
  side,
  onSide,
  focusRing,
  onFocusRing,
  order,
  onOrder,
}: MenuSettingsProps) {
  return (
    <div className="console-settings-group">
      <h2 className="console-label">Menu</h2>
      <div className="console-settings-row">
        <span>Menu position</span>
        <SegmentedSwitch
          label="Menu position"
          options={railSides.map((edge) => ({
            value: edge,
            name: railSideNames[edge],
          }))}
          value={side}
          onChange={onSide}
        />
      </div>
      {focusRing && onFocusRing ? (
        <div className="console-settings-row">
          <span title="The outline around the control that has keyboard focus. Off hides it while you move with Tab too.">
            Focus outline
          </span>
          <SegmentedSwitch
            label="Focus outline"
            options={focusRings.map((ring) => ({
              value: ring,
              name: focusRingNames[ring],
            }))}
            value={focusRing}
            onChange={onFocusRing}
          />
        </div>
      ) : null}
      {order && onOrder ? (
        <div className="console-settings-row console-settings-stack">
          <span>Menu order</span>
          <MenuOrder order={order} onChange={onOrder} />
        </div>
      ) : null}
    </div>
  );
}

import {
  rememberedFocusRing,
  rememberedRailSide,
  rememberFocusRing,
  rememberRailSide,
  type FocusRing,
  type RailSide,
  type Section,
} from "@atlas/ui/console";
import { RailHidden } from "@atlas/ui/console/rail-hidden";
import { RailOrder } from "@atlas/ui/console/rail-order";
import { useState } from "react";

/**
 * The console frame's own settings: which side the rail sits on, the
 * order of its sections and how focus shows, all kept on this device, and
 * whether the settings panel is open.
 */
export function useFrameSettings() {
  const [railSide, setRailSide] = useState(rememberedRailSide);
  const [railOrder, setRailOrder] = useState(() => RailOrder.remembered());
  const [railHidden, setRailHidden] = useState(() => RailHidden.remembered());
  const [focusRing, setFocusRing] = useState(rememberedFocusRing);
  const [settingsOpen, setSettingsOpen] = useState(false);
  return {
    railSide,
    /** Moves the rail and keeps the choice. */
    chooseRailSide: (side: RailSide) => {
      setRailSide(side);
      rememberRailSide(side);
    },
    railOrder,
    /** Reorders the rail's sections and keeps the order. */
    chooseRailOrder: (order: Section[]) => {
      setRailOrder(order);
      RailOrder.remember(order);
    },
    railHidden,
    /** The rail's sections in order, without the hidden ones. */
    railShown: RailHidden.visible(railOrder, railHidden),
    /** Hides or shows rail sections and keeps the choice. */
    chooseRailHidden: (hidden: Section[]) => {
      setRailHidden(hidden);
      RailHidden.remember(hidden);
    },
    focusRing,
    /** Changes how focus shows and keeps the choice. */
    chooseFocusRing: (ring: FocusRing) => {
      setFocusRing(ring);
      rememberFocusRing(ring);
    },
    settingsOpen,
    closeSettings: () => setSettingsOpen(false),
    toggleSettings: () => setSettingsOpen((open) => !open),
  };
}

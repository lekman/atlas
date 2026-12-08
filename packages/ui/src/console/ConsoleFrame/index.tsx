import { type ReactNode, useRef } from "react";

import { ConsolePanes } from "../ConsolePanes";
import { FrameWatch } from "../frame-watch";
import {
  layoutFor,
  rememberedFocusRing,
  rememberedRailSide,
  type ConsoleLayout,
  type FocusRing,
  type RailSide,
} from "../layout";
import { SectionRail } from "../SectionRail";
import type { Section } from "../sections";
import { TopBar, type TopBarProps } from "../TopBar";

import "../console.css";

/** What the ConsoleFrame component draws from, and what it reports. */
export interface ConsoleFrameProps extends Omit<TopBarProps, "compact"> {
  /** The section shown now. */
  section: Section;
  /** Counts beside sections in the rail, such as beams waiting. */
  counts?: Partial<Record<Section, number>>;
  /** Whether the settings screen fills the panes. */
  settingsOpen?: boolean;
  /** The menu's edge, as chosen in Settings; the remembered one, or the bottom, when left out. */
  railSide?: RailSide;
  /** The menu's sections in the reader's order. Leave out for the menu's own. */
  railOrder?: readonly Section[];
  /** When the focus outline shows, as chosen in Settings; the remembered choice when left out. */
  focusRing?: FocusRing;
  /** The section's list. */
  list: ReactNode;
  /** The list fills both panes and the detail is not shown, as the Map and Radar do; the pane takes the section's name. */
  wide?: boolean;
  /** The selected item, or null when nothing is selected. */
  detail: ReactNode | null;
  /** The settings screen, shown across both panes while it is open. */
  settings?: ReactNode;
  /** Shown in the item pane when nothing is selected, where there is a second pane. */
  emptyDetail?: ReactNode;
  /** A sheet or dialog shown over the panes, such as the move sheet. */
  overlay?: ReactNode;
  /** The width to lay out for before the frame has measured itself. */
  initialWidth?: number;
  /** Called with the section the reader picks. */
  onSelectSection(section: Section): void;
  /** Called when the reader leaves an item on a one-pane screen. */
  onBack(): void;
  /** Whether sound is on, for the rail's sound button. */
  soundOn?: boolean;
  /** Turns sound on or off from the rail. Leave out to show no sound button. */
  onSound?(): void;
  /** Called when the reader opens or closes settings. */
  onSettings(): void;
}

/**
 * The console: the top bar, the rail on one edge, and a list and detail.
 *
 * It measures its own width rather than the screen's, so it lays out the
 * same in the sidebar beside an artifact, on a folding phone open or closed,
 * and on a laptop (see `layout.ts`), and `ConsolePanes` lays out the list
 * and the detail for that width. The rail's side is the reader's, kept per
 * layout, since a thumb and two hands want different edges.
 */
export function ConsoleFrame({
  section,
  counts,
  settingsOpen = false,
  railSide,
  railOrder,
  focusRing,
  list,
  wide = false,
  detail,
  settings,
  emptyDetail,
  overlay,
  initialWidth = 420,
  onSelectSection,
  onBack,
  onSettings,
  soundOn = false,
  onSound,
  ...topBar
}: ConsoleFrameProps) {
  const frame = useRef<HTMLDivElement>(null);
  const width = FrameWatch.useWidth(frame, initialWidth);
  const layout: ConsoleLayout = layoutFor(width);
  const side = railSide ?? rememberedRailSide();
  const ring = focusRing ?? rememberedFocusRing();
  FrameWatch.useInputMode(frame);

  return (
    <div
      ref={frame}
      className="atlas-console"
      data-layout={layout}
      data-rail={side}
      data-focus-ring={ring}
    >
      <TopBar {...topBar} compact={width < 440} />
      <div className="console-body">
        <SectionRail
          current={section}
          side={side}
          order={railOrder}
          {...(counts ? { counts } : {})}
          settingsOpen={settingsOpen}
          onSelect={onSelectSection}
          onSettings={onSettings}
          soundOn={soundOn}
          {...(onSound ? { onSound } : {})}
        />
        <main className="console-panes">
          <ConsolePanes
            section={section}
            layout={layout}
            settings={settingsOpen && settings ? settings : null}
            wide={wide}
            list={list}
            detail={detail}
            emptyDetail={emptyDetail}
            onBack={onBack}
          />
        </main>
      </div>
      {overlay}
    </div>
  );
}

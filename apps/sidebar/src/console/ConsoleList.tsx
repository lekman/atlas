import {
  SectionHeading,
  sectionNames,
  sectionPurposes,
  ShieldsList,
} from "@atlas/ui/console";

import { AgentsSection } from "./AgentsSection";
import { BeamSection } from "./BeamSection";
import { LogSection } from "./LogSection";
import { MapSection } from "./MapSection";
import { MissionsSection } from "./MissionsSection";
import { RadarSection } from "./RadarSection";
import type { ConsoleState } from "./useConsole";

/** What the open section's list draws from. */
export interface ConsoleListProps {
  /** The console's state, from `useConsole`. */
  state: ConsoleState;
}

/**
 * The list of the section open in the rail. A section this page does not
 * build yet says what it will hold, and that the sidebar still has it.
 */
export function ConsoleList({ state }: ConsoleListProps) {
  switch (state.section) {
    case "shields":
      return (
        <ShieldsList
          {...state.shields.data}
          selectedId={state.shields.selected?.id ?? null}
          onSelect={state.shields.setSelected}
        />
      );
    case "missions":
      return <MissionsSection state={state} />;
    case "agents":
      return <AgentsSection state={state} />;
    case "beam":
      return <BeamSection state={state} />;
    case "log":
      return <LogSection state={state} />;
    case "radar":
      return <RadarSection state={state} />;
    case "map":
      return <MapSection state={state} />;
    default:
      return (
        <>
          <SectionHeading title={sectionNames[state.section]} />
          <p className="console-empty">
            {sectionPurposes[state.section]}. Not built yet in this page; the
            sidebar still has it.
          </p>
        </>
      );
  }
}

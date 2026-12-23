import type { ReactNode } from "react";

import { DayScopePanel } from "../DayScopePanel";
import type { DayScope } from "../missions";
import { SectionHeading } from "../SectionHeading";
import { MissionsToolbar, type MissionsToolbarProps } from "./MissionsToolbar";
import { TriageButton, type TriageButtonProps } from "./TriageButton";

/** The top of Missions: its heading with Triage, the switches and the day's scope. */
export interface MissionsHeadingProps
  extends MissionsToolbarProps,
    TriageButtonProps {
  /** The name of the system the list is narrowed to, or null for all. */
  scopeName: string | null;
  onScope(): void;
  /** What the range holds, or null where a scope says nothing, as for the asks. */
  dayScope: { scope: DayScope; title: string } | null;
  /** What sits between the heading and the switches, such as the day's strip. */
  children?: ReactNode;
}

/**
 * The Missions heading with the Triage button, then what the page puts
 * under it (the day's strip), then the saved filter,
 * range and view switches, then the day's scope when the saved filter has
 * one.
 */
export function MissionsHeading({
  scopeName,
  onScope,
  triage,
  ungraded,
  onTriage,
  onTriageCancel,
  dayScope,
  children,
  ...toolbar
}: MissionsHeadingProps) {
  return (
    <>
      <SectionHeading title="Missions" scope={scopeName} onScope={onScope}>
        <TriageButton
          triage={triage}
          ungraded={ungraded}
          onTriage={onTriage}
          {...(onTriageCancel ? { onTriageCancel } : {})}
        />
      </SectionHeading>
      {children}
      <MissionsToolbar {...toolbar} />
      {dayScope ? (
        <DayScopePanel scope={dayScope.scope} title={dayScope.title} />
      ) : null}
    </>
  );
}

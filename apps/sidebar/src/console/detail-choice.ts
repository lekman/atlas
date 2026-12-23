import type { Section } from "@atlas/ui/console";

/** What the detail pane shows: the triage pane, or the row open in a section. */
export type DetailKind = "triage" | "shield" | "agent" | "task";

/** What is open, as far as the choice needs. */
export interface DetailOpen {
  section: Section;
  /** The triage pane is open and has suggestions. */
  triage: boolean;
  shield: boolean;
  agent: boolean;
  task: boolean;
}

/**
 * Which detail the pane shows. The frame lays out a single pane by whether
 * there is a detail at all, so the choice is made before anything is drawn.
 */
export class DetailChoice {
  /** In Missions the triage pane before the task; in Shields and Agents the row open; else none. */
  static of(open: DetailOpen): DetailKind | null {
    const { section } = open;
    if (section === "missions" && open.triage) return "triage";
    if (section === "shields" && open.shield) return "shield";
    if (section === "agents" && open.agent) return "agent";
    if (section === "missions" && open.task) return "task";
    return null;
  }
}

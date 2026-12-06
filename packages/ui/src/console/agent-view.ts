/**
 * Whether the Agents page draws the Live activity radial (the stations
 * round the context ring, `LiveMap`). Off: the operator found it too slow
 * to follow the agent, so the metadata column shows the context as one
 * line instead. The task "Atlas Agents page: redesign the Live activity
 * radial and bring it back, or remove it" decides its future. Turning it
 * on needs no new read: it draws from the agent list the page already has.
 */
export const SHOW_LIVE_RADIAL = false;

/** The two views of an open agent: its live terminal, or its plan. */
export type AgentView = "terminal" | "plan";

/**
 * What the Terminal view draws: the Claude session as a chat, read from
 * its transcript, or the plain screen, for a terminal with no transcript
 * or when the reader asks for it.
 */
export type TerminalSource = "chat" | "screen";

/**
 * The views of an open agent and which one shows. Terminal, the live
 * terminal, is what an agent opens on, from the list, the Map or Beam;
 * Plan holds what it is doing, what it hands the reader, and its tasks.
 */
export class AgentViews {
  /** The switch's choices in order, with the word each is shown by. */
  static readonly options: ReadonlyArray<{ value: AgentView; name: string }> = [
    { value: "terminal", name: "Terminal" },
    { value: "plan", name: "Plan" },
  ];

  /** The view an agent opens on. */
  static opening(): AgentView {
    return "terminal";
  }

  /** Whether the agent's live terminal is on screen, so its screen is worth reading. */
  static showsTerminal(view: AgentView, hasTerminal: boolean): boolean {
    return view === "terminal" && hasTerminal;
  }
}

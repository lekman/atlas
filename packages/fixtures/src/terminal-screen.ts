/**
 * An invented terminal screen, as the dashboard host's `herdr_screen` tool
 * reads it through Herdr: plain text with the screen's own line breaks.
 * An agent of Kestrel Freight's moves the yard alerts to a new queue and
 * then waits at its prompt.
 *
 * Every folder, command, queue and figure here is made up. See
 * .claude/rules/client-content.md.
 */

/** The terminal the screen comes from, as Herdr names it. */
export const sampleTerminalAddress = "server/t8";

/** The screen's lines, top to bottom. */
const lines = [
  "╭────────────────────────────────────────────────╮",
  "│ ✻ Agent session                                │",
  "│   cwd: /work/depot                             │",
  "╰────────────────────────────────────────────────╯",
  "",
  "> Move the yard alerts to the new queue",
  "",
  "● I'll list the alert queues first.",
  "",
  "● Bash(alerts queues --list)",
  "  ⎿  depot-old    3 alerts",
  "     depot-new    0 alerts",
  "     yard-old     5 alerts",
  "     yard-new     0 alerts",
  "",
  "● Read(alerts/yard.toml)",
  "  ⎿  Read 42 lines",
  "",
  "● Update(alerts/yard.toml)",
  "  ⎿  Updated alerts/yard.toml with 5 additions and 5 removals",
  '      12 -queue = "yard-old"',
  '      12 +queue = "yard-new"',
  "",
  "● Bash(alerts check --queue yard-new)",
  "  ⎿  5 alerts routed, 0 errors",
  "",
  "● The five yard alerts now go to yard-new, and the check found no",
  "  errors. The depot alerts are still on depot-old.",
  "",
  "  Shall I move the depot alerts next?",
  "",
  "────────────────────────────────────────────────────",
  "> ",
  "────────────────────────────────────────────────────",
  "  ? for shortcuts                       Context 38% used",
];

/** The screen as `hc read --json` gives it in `text`. */
export const sampleTerminalScreen = lines.join("\n");

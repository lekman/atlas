// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
/**
 * Invented prompts a Claude Code terminal waits on, as the dashboard
 * host's `herdr_agents` reports them in a terminal's `blocked` detail: a
 * call of two questions still waiting, the second of which takes several
 * answers, and a permission prompt for a Bash command, its rows read from
 * the screen as Claude Code 2.1 draws them. The same Kestrel Freight
 * session as `sampleTranscript`; every word is made up. See
 * .claude/rules/client-content.md.
 */
import type { SampleTranscriptEntry } from "./terminal-transcript";

/** The two questions of the waiting call: one choice, and one that takes several. */
const yardQuestions = [
  {
    question: "Which yard opens first after the move?",
    header: "Yard",
    multiSelect: false,
    options: [
      {
        label: "North yard (Recommended)",
        description: "Its gates are on yard-new already.",
      },
      { label: "South yard", description: "Its crews start an hour earlier." },
    ],
  },
  {
    question: "Which gates need a check before it opens?",
    header: "Gates",
    multiSelect: true,
    options: [
      { label: "Gate 1", description: "The main lorry gate." },
      { label: "Gate 2", description: "The rail siding." },
      { label: "Gate 3", description: "The night gate." },
    ],
  },
];

/** The agent's message, and the call it waits on, with no answer yet. */
export const sampleWaitingCall: readonly SampleTranscriptEntry[] = [
  {
    id: "before-yard",
    role: "assistant",
    at: "2026-10-19T07:40:00.000Z",
    text: "The move is ready. Two things are yours before the yard opens.",
  },
  {
    id: "yard",
    role: "tool",
    at: "2026-10-19T07:40:00.000Z",
    tool: "AskUserQuestion",
    text: yardQuestions[0]!.question,
    toolUseId: "toolu_yard",
    input: JSON.stringify({ questions: yardQuestions }, null, 2),
  },
];

/** How Herdr reports the terminal while it waits on that call: the first question, and every question the host read. */
export const sampleWaitingCallDetail = {
  kind: "question",
  message: `answer: ${yardQuestions[0]!.question} (North yard (Recommended) · South yard)`,
  question: yardQuestions[0]!.question,
  options: ["North yard (Recommended)", "South yard"],
  questions: yardQuestions,
};

/** The Bash call that waits on the permission prompt, with no output yet. */
export const samplePermissionCall: readonly SampleTranscriptEntry[] = [
  {
    id: "before-mkdir",
    role: "assistant",
    at: "2026-10-19T07:42:00.000Z",
    text: "I'll make the folder for the yard routes.",
  },
  {
    id: "mkdir",
    role: "tool",
    at: "2026-10-19T07:42:00.000Z",
    tool: "Bash",
    text: "Make the yard routes folder",
    toolUseId: "toolu_mkdir",
    input: JSON.stringify(
      {
        command: "mkdir -p yard/routes",
        description: "Make the yard routes folder",
      },
      null,
      2,
    ),
  },
];

/** How the host reports the terminal on the permission prompt: Herdr's line, and the rows on its screen. */
export const samplePermissionPrompt = {
  kind: "permission",
  message: "approve Bash: mkdir -p yard/routes",
  options: [
    "Yes",
    "Yes, and don't ask again for mkdir -p yard commands in /work/kestrel",
    "Yes, and switch to auto mode · auto mode handles these prompts for you",
    "No",
  ],
  otherOption: "No, and tell Claude what to do differently",
};

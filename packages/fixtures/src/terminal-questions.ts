// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
/**
 * Invented AskUserQuestion calls, as the dashboard host's `herdr_thread`
 * tool reads them with `detail`, in the same Kestrel Freight session as
 * `sampleTranscript`: a question still waiting in the terminal, the same
 * question answered, and one call that asks two questions at once, the
 * second of which takes several answers.
 *
 * The result's words follow the shape Claude Code writes,
 * `"question"="answer"` pairs, and every question and answer is made up.
 * See .claude/rules/client-content.md.
 */
import type { SampleTranscriptEntry } from "./terminal-transcript";

/** The time of a step, minutes after the session started. */
const at = (minutes: number) =>
  new Date(Date.UTC(2026, 9, 19, 7, 30) + minutes * 60000).toISOString();

/** One question of a call, as Claude Code writes it in the call's input. */
interface Asked {
  question: string;
  header: string;
  multiSelect: boolean;
  options: Array<{ label: string; description: string }>;
}

/** An AskUserQuestion call, with its input as the host writes it: indented JSON. */
const ask = (
  id: string,
  minutes: number,
  questions: Asked[],
): SampleTranscriptEntry => ({
  id,
  role: "tool",
  at: at(minutes),
  tool: "AskUserQuestion",
  text: questions[0]?.question ?? "",
  toolUseId: `toolu_${id}`,
  input: JSON.stringify({ questions }, null, 2),
});

/** The question the agent waits on: where the depot alerts go. */
const depotQuestion: Asked = {
  question:
    "Which queue should the depot alerts move to? **depot-new** is empty today.",
  header: "Depot queue",
  multiSelect: false,
  options: [
    {
      label: "depot-new (Recommended)",
      description:
        "An empty queue on the same gates. One edit moves them, and one edit moves them back.",
    },
    {
      label: "yard-new",
      description:
        "Shares a queue with the yard alerts. Fewer queues, but a busy yard hides depot alerts.",
    },
    {
      label: "Leave them on depot-old",
      description: "Nothing moves. The old queue stays until the cut-over.",
    },
  ],
};

/** The agent's message before it asks, and the question it waits on, with no answer yet. */
export const samplePendingQuestion: readonly SampleTranscriptEntry[] = [
  {
    id: "before-ask",
    role: "assistant",
    at: at(0),
    text: "The yard alerts are on **yard-new**. Before the depot alerts move, one choice is yours.",
  },
  ask("depot", 0, [depotQuestion]),
];

/** How Herdr reports the terminal while it waits on that question, as the host's `blocked` detail. */
export const sampleWaitingQuestion = {
  kind: "question",
  message: `answer: ${depotQuestion.question} (depot-new (Recommended) · yard-new · Leave them on depot-old)`,
  question: `${depotQuestion.question} (depot-new (Recommended) · yard-new · Leave them on depot-old)`,
} as const;

/** The same question, answered with the recommended queue. */
export const sampleAnsweredQuestion: readonly SampleTranscriptEntry[] = [
  ask("depot", 0, [depotQuestion]),
  {
    id: "depot-answer",
    role: "result",
    at: at(1),
    toolUseId: "toolu_depot",
    text: `Your questions have been answered: "${depotQuestion.question}"="depot-new (Recommended)". You can now continue with these answers in mind.`,
  },
];

/** Two questions in one call: one choice, and one that takes several. */
const gateQuestions: Asked[] = [
  {
    question: "Gate 4 has no route on yard-new. Add one now?",
    header: "Gate 4",
    multiSelect: false,
    options: [
      {
        label: "Add the route (Recommended)",
        description: "Gate 4 alerts reach yard-new from the next shift on.",
      },
      {
        label: "Skip gate 4",
        description: "Gate 4 alerts stay on yard-old until someone adds it.",
      },
    ],
  },
  {
    question: "Who should hear about the move?",
    header: "Notify",
    multiSelect: true,
    options: [
      { label: "Yard crew", description: "The crews on the yard gates." },
      { label: "Depot crew", description: "The crews at the depot." },
      { label: "Night shift", description: "Everyone on the night rota." },
    ],
  },
];

/** A call that asks both questions, and its answers: one choice, and two of the three crews. */
export const sampleQuestionsCall: readonly SampleTranscriptEntry[] = [
  ask("gates", 2, gateQuestions),
  {
    id: "gates-answer",
    role: "result",
    at: at(3),
    toolUseId: "toolu_gates",
    text: `The user answered: "${gateQuestions[0]!.question}"="Add the route (Recommended)", "${gateQuestions[1]!.question}"="Yard crew, Night shift". Read the answers carefully before you go on.`,
  },
];

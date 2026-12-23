import type { AgentQuestion, AskedQuestion } from "./agent-questions";

/** Who asked, for which client and task, in one line. */
function origin(question: AgentQuestion): string {
  const task = question.taskId ? `, task ${question.taskId}` : "";
  return `from session ${question.session.address} (client ${question.clientId}${task})`;
}

/** One question with its options, numbered, as lines. */
function asked(part: AskedQuestion, index: number): string[] {
  const header = part.header ? `[${part.header}] ` : "";
  const lines = [`${index + 1}. ${header}${part.question}`];
  for (const option of part.options)
    lines.push(
      `   - ${option.label}${option.description ? `: ${option.description}` : ""}`,
    );
  if (part.multiSelect) lines.push("   (several may be chosen)");
  return lines;
}

/**
 * The message that tells Commander about a new agent question, with what
 * it needs to answer it through Atlas. A card-only question carries its
 * title, written for outside use, and never the question text, which stays
 * in the client's own tools.
 */
export class QuestionRelayText {
  /** The message for `question`. */
  static of(question: AgentQuestion): string {
    if (question.cardOnly)
      return [
        `Card-only question ${question.id} ${origin(question)}: ${question.title}.`,
        `Its text is in the client's own tools${question.link ? `: ${question.link}` : "."}`,
        `Once it is answered there, close it with Atlas's close_question tool: questionId "${question.id}", resolution "answered-elsewhere".`,
      ].join("\n");
    const how =
      question.questions.length === 1
        ? `\`answer\` set to the chosen label or your own words`
        : "`answers` keyed by each question's text";
    return [
      `Question ${question.id} ${origin(question)}:`,
      ...question.questions.flatMap(asked),
      `Answer with Atlas's answer_question tool: questionId "${question.id}", ${how}. The first answer wins, and it goes back to the asking session.`,
    ].join("\n");
  }
}

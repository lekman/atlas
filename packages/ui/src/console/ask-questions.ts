/** One choice of a question the agent asks. */
export interface AskedOption {
  /** The label as the agent wrote it, which is how the terminal lists it: "depot-new (Recommended)". */
  label: string;
  /** The label without its "(Recommended)" mark, as the card shows it. */
  title: string;
  /** What choosing it means, under the label. */
  description: string;
  /** Whether the agent recommends it, by "(Recommended)" at the end of its label. */
  recommended: boolean;
}

/** One question of an AskUserQuestion call. */
export interface AskedQuestion {
  /** The question, in Markdown. */
  question: string;
  /** The short chip above it, such as "Depot queue". */
  header: string;
  /** Whether it takes more than one answer. */
  multiSelect: boolean;
  options: AskedOption[];
}

/** The question a terminal waits on, as Herdr reports it. */
export interface WaitingQuestion {
  /** The question in Herdr's words, which an answer gives back so the host can check it still waits. */
  question: string;
  /** The choices Herdr read with it; often none. */
  options: readonly string[];
}

/** The mark that ends a recommended choice's label, compared without regard to case. */
const RECOMMENDED = "(recommended)";

/** Text read the same way on both sides: Markdown marks and runs of space gone, case ignored, no trailing ellipsis. */
const plain = (text: string) =>
  text
    .replace(/[*_`]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/…$/, "")
    .trim()
    .toLowerCase();

const text = (value: unknown) => (typeof value === "string" ? value : "");

/** A record's option, or null when it has no label. */
function option(value: unknown): AskedOption | null {
  if (typeof value !== "object" || value === null) return null;
  const o = value as Record<string, unknown>;
  const label = text(o.label).trim();
  if (!label) return null;
  // Compared as text, not by a regular expression, so a long run of spaces in a label costs no more than its length.
  const recommended = label.toLowerCase().endsWith(RECOMMENDED);
  return {
    label,
    title: recommended ? label.slice(0, -RECOMMENDED.length).trimEnd() : label,
    description: text(o.description).trim(),
    recommended,
  };
}

/** A record's question, or null when it asks nothing. */
function question(value: unknown): AskedQuestion | null {
  if (typeof value !== "object" || value === null) return null;
  const q = value as Record<string, unknown>;
  const asked = text(q.question).trim();
  if (!asked) return null;
  return {
    question: asked,
    header: text(q.header).trim(),
    multiSelect: q.multiSelect === true,
    options: (Array.isArray(q.options) ? q.options : [])
      .map(option)
      .filter((o): o is AskedOption => o !== null),
  };
}

/**
 * The questions of an AskUserQuestion call, read from the input the host
 * sent as JSON. An input the host cut short, or one in another shape,
 * reads as null, and the chat shows the call as any other tool call.
 */
export class AskQuestions {
  /** The call's questions, or null when the input does not read as any. */
  static read(input: string | null | undefined): AskedQuestion[] | null {
    if (!input) return null;
    let data: unknown;
    try {
      data = JSON.parse(input);
    } catch {
      return null;
    }
    const list = (data as { questions?: unknown } | null)?.questions;
    if (!Array.isArray(list)) return null;
    const questions = list
      .map(question)
      .filter((q): q is AskedQuestion => q !== null);
    return questions.length > 0 ? questions : null;
  }

  /**
   * Whether the terminal waits on this question. Herdr gives the question
   * in its own words: often the question with its choices after it in
   * brackets, sometimes cut short. So it matches when either starts with
   * the other, or when Herdr read the same choices.
   */
  static waitsOn(
    asked: AskedQuestion,
    waiting: WaitingQuestion | null,
  ): boolean {
    if (!waiting) return false;
    const mine = plain(asked.question);
    const theirs = plain(waiting.question);
    if (mine && theirs) {
      if (theirs.startsWith(mine)) return true;
      // A cut question must keep enough words to tell it from another.
      if (theirs.length >= 20 && mine.startsWith(theirs)) return true;
    }
    const labels = asked.options.map((o) => plain(o.label)).sort();
    const read = waiting.options.map(plain).sort();
    return read.length > 0 && read.join("\n") === labels.join("\n");
  }
}

import type { AskedOption, AskedQuestion } from "./ask-questions";

/** The closing quote and the first closing words Claude Code has written after the last answer. */
const TAILS = ['". You can now continue', '". Read the answers'];

/** Every `"question"="answer"` pair, for a result whose questions are not known. */
const PAIR = /"([^"]*)"="([^"]*)"/g;

/** Where each known question's answer starts in the result, or null for one it does not name. */
function marks(result: string, questions: readonly AskedQuestion[]) {
  return questions.map((q) => {
    const key = `"${q.question}"="`;
    const at = result.indexOf(key);
    return at < 0 ? null : { at, start: at + key.length };
  });
}

/**
 * The answers in an AskUserQuestion result. Claude Code writes them as
 * `"question"="answer"` pairs, after words that changed between versions
 * ("User has answered your questions:", "Your questions have been
 * answered:", "The user answered:") and before closing words that changed
 * too. A question or an answer may hold quotes of its own, so each answer
 * is read from its question's known words to where the next question
 * starts, and not by splitting on quotes.
 */
export class AskAnswers {
  /** Each question's answer, in the questions' order; null for one the result does not answer. */
  static read(
    result: string,
    questions: readonly AskedQuestion[],
  ): Array<string | null> {
    const found = marks(result, questions);
    if (found.every((m) => m === null))
      return AskAnswers.byOrder(result, questions);
    return found.map((m) => {
      if (!m) return null;
      const next = found
        .filter((n) => n !== null && n.at >= m.start)
        .reduce((end, n) => Math.min(end, n!.at), result.length);
      const rest = result.slice(m.start, next);
      if (next < result.length) return AskAnswers.unquote(rest, true);
      const end = AskAnswers.lastEnd(rest);
      return end >= 0 ? rest.slice(0, end) : rest.trimEnd();
    });
  }

  /**
   * Where the last answer ends: before Claude Code's known closing words;
   * at the closing quote when the result ends there; or else at the last
   * quote and full stop. Each looks from the end, so an answer that
   * quotes a sentence of its own keeps all of it. -1 when there is none.
   */
  static lastEnd(rest: string): number {
    for (const tail of TAILS) {
      const at = rest.lastIndexOf(tail);
      if (at >= 0) return at;
    }
    const text = rest.trimEnd();
    return text.endsWith('"') ? text.length - 1 : rest.lastIndexOf('".');
  }

  /**
   * An answer without the closing quote after it, and the comma before
   * the next pair when `comma`. Trimmed by hand, not by a regular
   * expression, so a long run of spaces costs no more than its length.
   */
  static unquote(rest: string, comma: boolean): string {
    let text = rest.trimEnd();
    if (comma && text.endsWith(",")) text = text.slice(0, -1).trimEnd();
    return text.endsWith('"') ? text.slice(0, -1) : text;
  }

  /** The answers by their order, for a result whose question words differ from the call's. */
  static byOrder(
    result: string,
    questions: readonly AskedQuestion[],
  ): Array<string | null> {
    const pairs = [...result.matchAll(PAIR)].map((m) => m[2] ?? "");
    return questions.map((_, i) => pairs[i] ?? null);
  }

  /**
   * The labels of the options an answer took. A question that takes
   * several answers gets them joined with ", ", and a label may hold ", "
   * itself, so the parts are read from the left, each time as the longest
   * run of parts that names a whole option.
   */
  static picks(question: AskedQuestion, answer: string | null): string[] {
    if (answer === null) return [];
    const named = (words: string) =>
      question.options.find((o) => o.label === words || o.title === words);
    const whole = named(answer.trim());
    if (whole || !question.multiSelect) return whole ? [whole.label] : [];
    const parts = answer.split(", ").map((p) => p.trim());
    const picked: string[] = [];
    for (let i = 0; i < parts.length;) {
      let j = parts.length;
      while (j > i && !named(parts.slice(i, j).join(", "))) j--;
      if (j === i) i++;
      else {
        picked.push(named(parts.slice(i, j).join(", "))!.label);
        i = j;
      }
    }
    return picked;
  }

  /** Whether an answer took this option of the question. */
  static chose(
    question: AskedQuestion,
    option: AskedOption,
    answer: string | null,
  ): boolean {
    return AskAnswers.picks(question, answer).includes(option.label);
  }

  /** Whether an answer is the person's own words, matching none of the options. */
  static ownWords(question: AskedQuestion, answer: string | null): boolean {
    return (
      answer !== null &&
      answer.trim() !== "" &&
      AskAnswers.picks(question, answer).length === 0
    );
  }
}

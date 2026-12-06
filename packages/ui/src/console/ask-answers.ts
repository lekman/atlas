import type { AskedOption, AskedQuestion } from "./ask-questions";

/** The end of the last answer: its closing quote, then the full stop before Claude Code's closing words. */
const LAST_END = /"\.(?:\s|$)/;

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
      const end = LAST_END.exec(rest);
      return end ? rest.slice(0, end.index) : AskAnswers.unquote(rest, false);
    });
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
   * Whether an answer chose this option. A question that takes several
   * answers gets them joined with ", ", so each part is matched too.
   */
  static chose(
    option: AskedOption,
    answer: string | null,
    multiSelect: boolean,
  ): boolean {
    if (answer === null) return false;
    const names = [option.label, option.title];
    if (names.includes(answer.trim())) return true;
    return (
      multiSelect &&
      answer.split(", ").some((part) => names.includes(part.trim()))
    );
  }

  /** Whether an answer is the person's own words, matching none of the options. */
  static ownWords(question: AskedQuestion, answer: string | null): boolean {
    return (
      answer !== null &&
      answer.trim() !== "" &&
      !question.options.some((o) =>
        AskAnswers.chose(o, answer, question.multiSelect),
      )
    );
  }
}

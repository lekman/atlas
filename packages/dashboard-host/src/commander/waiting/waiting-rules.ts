import { PythonText } from "../../core/python-text";

/** Python's word character, for its Unicode-aware `\b`. */
const WORD = "[\\p{L}\\p{N}_]";
const LONG_WORDS = /[A-Za-zÅÄÖåäö']{6,}/g;
/** The characters `str.strip(".,:;()'s")` takes off both ends. */
const STRIPPED = ".,:;()'s";

/**
 * Who an ask waits on. A blocked task waits on Tobias when its waitingFor
 * starts with his name ("Tobias: which support system ..."). A Commander
 * request waits on him when it is "asked", or "waiting" with a summary that
 * puts him next to act ("Blocked: Tobias to name ...").
 */
export class WaitingRules {
  /** `^\s*(tobias|you)\b`, case-insensitive: the person who must act comes first. */
  static readonly WAITS_ON_ME = new RegExp(
    `^\\s*(tobias|you)(?!${WORD})`,
    "iu",
  );
  /** `\btobias\s*(to\b|:)`, case-insensitive, anywhere. */
  static readonly ASKS_ME = new RegExp(
    `(?<!${WORD})tobias\\s*(to(?!${WORD})|:)`,
    "iu",
  );

  /** Whether a blocked task's waitingFor puts Tobias first. */
  static waitsOnMe(waitingFor: string): boolean {
    return WaitingRules.WAITS_ON_ME.test(waitingFor);
  }

  /**
   * Whether a blocked task waits on Tobias to do something, not to answer:
   * its waitingFor is his name alone ("Tobias"), or his name and "to"
   * ("Tobias to sign the contract").
   */
  static isAction(waitingFor: string): boolean {
    const rest = waitingFor
      .replace(WaitingRules.WAITS_ON_ME, "")
      .replace(/^[\s:,.;-]+/, "");
    return !rest || /^to(?![\p{L}\p{N}_])/iu.test(rest);
  }

  /** Whether a request's summary puts Tobias next to act. */
  static asksMe(summary: string): boolean {
    return WaitingRules.ASKS_ME.test(summary);
  }

  /**
   * The words of six letters or more, in lower case and without
   * ".,:;()'s" at either end, less "tobias". The letter s goes too, as
   * Python's strip takes it, so "Tobias" stays in as "tobia".
   */
  static words(text: string | null | undefined): Set<string> {
    const found = new Set<string>();
    for (const match of (text || "").matchAll(LONG_WORDS))
      found.add(PythonText.stripOf(match[0].toLowerCase(), STRIPPED));
    found.delete("tobias");
    return found;
  }

  /**
   * Whether a Commander request repeats a task's question: three or more
   * shared long words, such as "Halcyon's support system", make it the same
   * ask, so only the task is kept.
   */
  static repeats(summary: string, asked: readonly Set<string>[]): boolean {
    const words = WaitingRules.words(summary);
    return asked.some((task) => {
      let shared = 0;
      for (const word of words) if (task.has(word)) shared++;
      return shared >= 3;
    });
  }
}

/**
 * The shapes and patterns for answering a question dialog or a permission
 * prompt in a Herdr terminal, as Claude Code draws them (Python's
 * `herdr_ask`). Every pattern keeps Python's `\s` (the characters
 * `str.isspace()` names) and Python's Unicode `\d`.
 */

/** Python's `\s` for text: the characters `str.isspace()` calls whitespace. */
const SPACE =
  "\\t\\n\\v\\f\\r\\x1c-\\x1f \\x85\\xa0\\u1680\\u2000-\\u200a\\u2028\\u2029\\u202f\\u205f\\u3000";
const S = `[${SPACE}]`;
const NOT_S = `[^${SPACE}]`;

/** One numbered row of a question dialog, the Other row last. */
export interface DialogRow {
  index: number;
  label: string;
  checked: boolean;
  cursor: boolean;
  /** Whether the row has a [ ] box, which makes the question multi-select. */
  box: boolean;
  /** The option's description, from the lines under the row. */
  description: string;
}

/** The Next or Submit line under a multi-select question. */
export interface MoveOn {
  cursor: boolean;
  label: string;
}

/** What one reading of the screen found: a question, the review of the answers, or neither. */
export type DialogKind = "question" | "review" | "none";

/** One answer as the dialog driver takes it: {question, picks, other}, read loosely as Python's dict was. */
export type AnswerInput = Readonly<Record<string, unknown>>;

/** One answer as `herdr_answer` gives it to the driver, once its arguments are read. */
export type GivenAnswer = { question: string; picks: string[]; other: string };

/** Presses the keys that answer the question dialog in a terminal (Python's `herdr_ask.answer`). */
export interface DialogAnswerer {
  /** Answers the call; with `oneByOne`, one answer may go to one question of a call that asks several. */
  answer(
    address: string,
    answers: readonly AnswerInput[],
    oneByOne?: boolean,
  ): Promise<void>;
}

/** One row of a permission prompt. */
export interface PermissionRow {
  index: number;
  label: string;
  cursor: boolean;
}

/** The last permission prompt on a screen (Python's `read_permission`). */
export interface PermissionPrompt {
  /** The "Do you want ..." line. */
  ask: string;
  rows: PermissionRow[];
  /** The row that takes your own words, or -1. */
  other: number;
  /** Whether Tab gives a row your own words ("Tab to amend"). */
  amend: boolean;
}

/** Seconds for the terminal to draw what a key changed. */
export const PAUSE: number = 0.3;
/** Characters of your own words the Other row takes. */
export const TEXT_MAX: number = 2000;
/** Characters of each answer the review must show, spaces left out. */
export const REVIEW_PREFIX: number = 60;
/** The first line of the older review tab. */
export const REVIEW: string = "Review your answers";
/** What the newer review lists for a tab left out. */
export const UNANSWERED: string = "Not answered";
/** Characters one message holds: the box's 4,000 and the @path mentions of its files. */
export const SEND_MAX: number = 8000;
/** Characters an answer in your own words holds, as the Other row takes it. */
export const ANSWER_MAX: number = 2000;
/** The states `hc get` reports for an agent that takes a message. */
export const SEND_STATES: readonly string[] = ["idle", "working", "done"];

/** Python's `\s+`, every run. */
export const SPACES: RegExp = new RegExp(`${S}+`, "gu");
/** A rule of eight or more box lines (`^\s*─{8,}`). */
export const RULE: RegExp = new RegExp(`^${S}*─{8,}`, "u");
/** A numbered row; group 2 is the number, whose column tells a row from a numbered description. */
export const ROW: RegExp = new RegExp(
  `^${S}*(❯)?${S}*(\\p{Nd}+)\\.${S}+(.*?)${S}*$`,
  "du",
);
/** The Next or Submit line of a multi-select question. */
export const MOVE_ON: RegExp = new RegExp(
  `^${S}*(❯)?${S}*(Submit|Next)${S}*$`,
  "u",
);
/** A multi-select row's box and the label after it. */
export const BOX: RegExp = new RegExp(`^\\[(.)\\]${S}?(.*)$`, "u");
/** The older tab line or header line. */
export const HEADER: RegExp = new RegExp(`^${S}*(?:←${S}+)?[☐☒]`, "u");
/** The newer "Ask" line, under a rule. */
export const ASK: RegExp = new RegExp(
  `^${S}*Ask(?: · |${S}{2,})(${NOT_S}.*?)${S}*$`,
  "u",
);
/** The newer dialog's footer. */
export const ASK_FOOTER: RegExp = new RegExp(`·${S}+esc to cancel${S}*$`, "iu");
/** Two or more spaces, between the names on the newer tab line. */
export const NAME_GAP: RegExp = new RegExp(`${S}{2,}`, "u");
/** The tick after a newer tab's name. */
export const NAME_TICK: RegExp = new RegExp(`${S}*✔$`, "u");
/** The Other row's label while it holds no words. */
export const OTHER_EMPTY: RegExp = /^type something(?: else)?\.?$/iu;
/** The question line of a permission prompt. */
export const PERMISSION_ASK: RegExp = new RegExp(`^${S}*Do you want `, "iu");
/** The footer of a permission prompt. */
export const PERMISSION_FOOTER: RegExp = new RegExp(
  `^${S}*Esc to cancel`,
  "iu",
);
/** The footer's note that Tab gives a row your own words. */
export const AMEND: RegExp = /tab to amend/iu;
/** The row that takes your own words. */
export const TELL: RegExp = /^no, and tell claude/iu;

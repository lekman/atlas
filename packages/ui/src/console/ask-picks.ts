import type { AskedQuestion } from "./ask-questions";

/** The words that name each option, its label and its title, and how far a run of parts may reach to match one. */
interface Names {
  /** Each label or title, to the label of the first option it names. */
  label: Map<string, string>;
  /** The most ", " parts any label or title has. */
  parts: number;
  /** The length of the longest label or title. */
  length: number;
}

/** The options' names, the first option winning where two share one. */
function names(question: AskedQuestion): Names {
  const label = new Map<string, string>();
  for (const o of question.options)
    for (const words of [o.label, o.title])
      if (!label.has(words)) label.set(words, o.label);
  let parts = 1;
  let length = 0;
  for (const words of label.keys()) {
    parts = Math.max(parts, words.split(", ").length);
    length = Math.max(length, words.length);
  }
  return { label, parts, length };
}

/**
 * The lengths, in parts, of each run from `at` that names an option,
 * shortest first. The run grows one part at a time and stops at the most
 * parts or the most characters any name has, so an answer of many parts
 * that match nothing costs time in step with its length.
 */
function runs(parts: readonly string[], at: number, known: Names): number[] {
  const found: number[] = [];
  let words = "";
  for (let k = 1; k <= known.parts && at + k <= parts.length; k++) {
    words = k === 1 ? parts[at]! : `${words}, ${parts[at + k - 1]}`;
    if (words.length > known.length) break;
    if (known.label.has(words)) found.push(k);
  }
  return found;
}

/**
 * Which options a multi-select answer took. Claude Code joins the labels
 * with ", ", and a label may hold ", " itself, so the parts can split in
 * more than one way. The split that uses every part wins, taking the
 * longest name at each step when there are several. When no split uses
 * every part, the answer holds words of the person's own, and the parts
 * are read from the left, each time as the longest run that names an
 * option, skipping a part that starts none.
 */
export class AskPicks {
  /** The labels a multi-select answer took, in the answer's order. */
  static read(question: AskedQuestion, answer: string): string[] {
    const known = names(question);
    const parts = answer.split(", ").map((p) => p.trim());
    const found = parts.map((_, i) => runs(parts, i, known));
    const whole = AskPicks.whole(parts.length, found);
    const picked: string[] = [];
    for (let i = 0; i < parts.length;) {
      const k = whole[i] ?? found[i]!.at(-1) ?? 0;
      if (k === 0) i++;
      else {
        picked.push(known.label.get(parts.slice(i, i + k).join(", "))!);
        i += k;
      }
    }
    return picked;
  }

  /**
   * For each part from which the rest of the answer splits wholly into
   * names, the longest first run that keeps it whole; empty when part 0
   * has none, so the reading from the left takes over.
   */
  static whole(count: number, found: readonly number[][]): number[] {
    const step: number[] = new Array(count + 1).fill(0);
    const ends = new Array<boolean>(count + 1).fill(false);
    ends[count] = true;
    for (let i = count - 1; i >= 0; i--)
      for (const k of found[i]!)
        if (ends[i + k]) {
          ends[i] = true;
          step[i] = k;
        }
    return ends[0] ? step : [];
  }
}

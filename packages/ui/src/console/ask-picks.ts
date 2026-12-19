// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import type { AskedQuestion } from "./ask-questions";

/** The words that name each option, its label and its title, and how far a run of parts may reach to match one. */
interface Names {
  /** Each label or title, to the label of the first option it names. */
  label: Map<string, string>;
  /** The first one or more ", " parts of each label or title, joined again. */
  starts: Set<string>;
  /** The most ", " parts any label or title has. */
  parts: number;
  /** The length of the longest label or title. */
  length: number;
  /** Whether the budget left out a later start of some name, so that name is never matched whole. */
  cut: boolean;
}

/**
 * The options' names, the first option winning where two share one. The
 * starts of all names together hold at most COMPARE_BUDGET characters,
 * shortest names first, so a label of thousands of parts costs no more
 * than an answer may; a name whose later starts did not fit is never
 * matched, and `cut` says so.
 */
function names(question: AskedQuestion): Names {
  const label = new Map<string, string>();
  for (const o of question.options)
    for (const words of [o.label, o.title])
      if (!label.has(words)) label.set(words, o.label);
  const starts = new Set<string>();
  let parts = 1;
  let length = 0;
  let kept = 0;
  let cut = false;
  // Shortest first, so the budget a long label uses never keeps a short one from matching.
  for (const words of [...label.keys()].sort((a, b) => a.length - b.length)) {
    const split = words.split(", ");
    let start = "";
    for (let k = 0; k < split.length; k++) {
      start = k === 0 ? split[0]! : `${start}, ${split[k]}`;
      kept += start.length;
      if (kept > COMPARE_BUDGET) {
        cut = true;
        break;
      }
      starts.add(start);
    }
    parts = Math.max(parts, split.length);
    length = Math.max(length, words.length);
  }
  return { label, starts, parts, length, cut };
}

/**
 * The most characters one answer may compare against the names. Labels of
 * a few words use a small part of it even for an answer of 2,000
 * characters; only labels of hundreds of parts reach it.
 */
export const COMPARE_BUDGET = 200_000;

/** Characters compared so far for one answer. */
interface Spent {
  characters: number;
}

/**
 * The lengths, in parts, of each run from `at` that names an option,
 * shortest first, or null once the answer has used its budget. The run
 * grows one part at a time and stops as soon as no name starts with it,
 * or at the most parts or characters any name has, so an answer of many
 * parts that match nothing costs time in step with its length.
 */
function runs(
  parts: readonly string[],
  at: number,
  known: Names,
  spent: Spent,
): number[] | null {
  const found: number[] = [];
  let words = "";
  for (let k = 1; k <= known.parts && at + k <= parts.length; k++) {
    words = k === 1 ? parts[at]! : `${words}, ${parts[at + k - 1]}`;
    if (words.length > known.length) break;
    spent.characters += words.length;
    if (spent.characters > COMPARE_BUDGET) return null;
    if (!known.starts.has(words)) break;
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
 * option, skipping a part that starts none. An answer that would compare
 * more than COMPARE_BUDGET characters takes no option, so the card shows
 * it as written. So does an answer that does not split wholly into names
 * while the budget cut a name, since its parts may belong to that name.
 */
export class AskPicks {
  /** The labels a multi-select answer took, in the answer's order. */
  static read(question: AskedQuestion, answer: string): string[] {
    const known = names(question);
    const parts = answer.split(", ").map((p) => p.trim());
    const spent: Spent = { characters: 0 };
    const found: number[][] = [];
    for (let i = 0; i < parts.length; i++) {
      const run = runs(parts, i, known, spent);
      if (run === null) return [];
      found.push(run);
    }
    const whole = AskPicks.whole(parts.length, found);
    if (known.cut && !whole.length) return [];
    const picked: string[] = [];
    for (let i = 0; i < parts.length; ) {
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

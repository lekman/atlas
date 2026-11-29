/**
 * What a finished agent's last message asks of the reader. Herdr reports a
 * turn as done whether or not it ended on something for the reader to do;
 * the message itself says which. These are the shapes the house rules ask
 * agents to use: a To do list (or the older Do), a Decide table, a closing
 * question, or a sentence that names the reader's part. The closing
 * "Nothing for you." says it asks nothing. In a Herdr terminal the commander
 * plugin's Stop hook makes every turn end with one of the two.
 */
export interface HerdrAsks {
  kind: "do" | "decide" | "question" | "ask";
  /** The heading shown above the items: To do, Decide, Question, Needs you. */
  title: string;
  /** Each action, decision or question, as one line. */
  items: string[];
}

/** Markdown emphasis and heading marks, which change nothing about the words. */
const plain = (line: string) =>
  line
    .replace(/^\s*#{1,6}\s*/, "")
    .replace(/\*\*|__|`/g, "")
    .trim();

/** A list item's text, or null. The marker is matched on the trimmed line, so no pattern backtracks over spaces. */
function listItem(line: string): string | null {
  const found = /^(?:\d+[.)]|[-*•])\s/.exec(line.trimStart());
  return found ? line.trimStart().slice(found[0].length).trim() : null;
}

/** A table row's cells' text between its outer bars, or null. */
function tableRow(line: string): string | null {
  const text = line.trim();
  return text.length > 1 && text.startsWith("|") && text.endsWith("|")
    ? text.slice(1, -1)
    : null;
}

/** The line under a table's header: bars, dashes and colons only. */
const isRule = (line: string) =>
  /^[|:\- ]+$/.test(line.trim()) && line.includes("--");

/** A heading line for one section, and any words after its colon. */
function heading(line: string, words: RegExp): string | null {
  const text = plain(line);
  const match = new RegExp(`^(?:${words.source})(?=$|[\\s:])`, "i").exec(text);
  if (!match) return null;
  let rest = text.slice(match[0].length).trimStart();
  const colon = rest.startsWith(":");
  if (colon) rest = rest.slice(1).trim();
  // "Do this now" is a sentence, not a heading: a heading has a colon or stands alone.
  if (!colon && rest) return null;
  return rest;
}

/** The items under the last heading that matches, or null when there is none. */
function section(lines: readonly string[], words: RegExp): string[] | null {
  let at = -1;
  let inline = "";
  lines.forEach((line, i) => {
    const rest = heading(line, words);
    if (rest !== null) {
      at = i;
      inline = rest;
    }
  });
  if (at < 0) return null;
  const items: string[] = inline
    ? inline
        .split(/\s*(?:^|[,;]\s*)\d+[.)]\s+/)
        .map((s) => s.trim().replace(/[,;]$/, ""))
        .filter(Boolean)
    : [];
  const rows: string[][] = [];
  for (const line of lines.slice(at + 1)) {
    if (!line.trim()) {
      if (items.length || rows.length) break;
      continue;
    }
    const item = listItem(line);
    if (item !== null) {
      items.push(plain(item));
      continue;
    }
    const row = tableRow(line);
    if (row !== null) {
      if (!isRule(line)) rows.push(row.split("|").map((cell) => plain(cell)));
      continue;
    }
    // Any other line ends the section, even before an item: "None." or the
    // next heading means this one asks nothing more.
    break;
  }
  // A table's first row names its columns.
  for (const cells of rows.slice(1))
    items.push(
      cells.filter(Boolean).length > 1
        ? `${cells[0]}: ${cells.slice(1).filter(Boolean).join(" · ")}`
        : (cells[0] ?? ""),
    );
  return items.filter(Boolean);
}

/** A text's paragraphs: runs of lines between blank lines, trimmed. */
function paragraphsOf(text: string): string[] {
  const out: string[] = [];
  let current: string[] = [];
  for (const line of text.split("\n")) {
    if (line.trim()) current.push(line);
    else if (current.length) {
      out.push(current.join("\n").trim());
      current = [];
    }
  }
  if (current.length) out.push(current.join("\n").trim());
  return out;
}

/** Sentences that hand the next step to the reader. */
const NEEDS_YOU =
  /\b(you need to|you must|you'll need to|you will need to|needs? your (?:approval|go|review|decision|input|answer)|waiting (?:on|for) you|your (?:go|approval|decision|call|answer)\b)/i;

/** Words that turn a handover into its opposite: "no longer needs your approval". */
const NEGATION = /\b(?:no longer|not|never|no|without)\b|n't\b/i;

/** Whether a sentence hands the next step to the reader, and does not deny it. */
function handsOver(sentence: string): boolean {
  const found = NEEDS_YOU.exec(sentence);
  return (
    !!found && !NEGATION.test(sentence.slice(0, found.index + found[0].length))
  );
}

/** What a message asks of the reader, or null when it asks nothing. */
export function herdrAsks(text: string | null | undefined): HerdrAsks | null {
  if (!text?.trim()) return null;
  const lines = text.split("\n");
  // The closing the house rules ask for when nothing waits on the reader.
  const closing = [...lines].reverse().find((line) => line.trim()) ?? "";
  if (/^nothing for you\.?$/i.test(plain(closing))) return null;
  const doing = section(lines, /do|to do|your actions|actions for you/);
  const deciding = section(lines, /decide|decisions?/);
  if (doing?.length)
    return {
      kind: "do",
      title: deciding?.length ? "To do and decide" : "To do",
      items: [...doing, ...(deciding ?? [])],
    };
  if (deciding?.length)
    return { kind: "decide", title: "Decide", items: deciding };
  const paragraphs = paragraphsOf(text);
  const lastLines = (paragraphs.at(-1) ?? "").split("\n");
  const last = plain(lastLines.at(-1) ?? "");
  if (last.endsWith("?"))
    return { kind: "question", title: "Question", items: [last] };
  for (const paragraph of paragraphs.slice(-2).reverse()) {
    const sentence = paragraph
      .split(/(?<=[.!?])\s+/)
      .map(plain)
      .reverse()
      .find((s) => handsOver(s));
    if (sentence) return { kind: "ask", title: "Needs you", items: [sentence] };
  }
  return null;
}

/** The last paragraph of a message, in one line, for a row's note. */
export function lastParagraph(text: string | null | undefined): string {
  const paragraphs = paragraphsOf(text ?? "");
  return plain(
    (paragraphs.at(-1) ?? "")
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean)
      .join(" "),
  );
}

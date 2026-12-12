/**
 * What a finished agent's last message asks of the reader. Herdr reports a
 * turn as done whether or not it ended on something for the reader to do;
 * the message itself says which. Only the headings the house rules ask
 * agents to use count: a To do list (or the older Do) and a Decide table. A
 * message with neither asks nothing, so a question or a request left in the
 * prose is not read as an ask. In a Herdr terminal the commander plugin's
 * Stop hook sends such a turn back to put it under a To do heading. Older
 * sessions still close with "Nothing for you." when they ask nothing.
 */
export interface HerdrAsks {
  kind: "do" | "decide";
  /** The heading shown above the items: To do, or Decide. */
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
  const rest = lines.slice(at + 1);
  for (const [i, line] of rest.entries()) {
    if (!line.trim()) {
      // A blank line between two items keeps the list going; before prose it ends it.
      const next = rest.slice(i + 1).find((l) => l.trim()) ?? "";
      const goesOn = items.length
        ? listItem(next) !== null
        : rows.length && tableRow(next) !== null;
      if ((items.length || rows.length) && !goesOn) break;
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

/**
 * Reads what a finished agent's last message asks of the reader. The
 * console's Beam and the server's Herdr reader both use it, so the two
 * never disagree about whether a session waits on the reader.
 */
export class HerdrAskReader {
  /** What a message asks of the reader, or null when it asks nothing. */
  static read(text: string | null | undefined): HerdrAsks | null {
    if (!text?.trim()) return null;
    const lines = text.split("\n");
    // Older sessions close with this line when nothing waits on the reader.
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
    return null;
  }

  /** The last paragraph of a message, in one line, for a row's note. */
  static lastParagraph(text: string | null | undefined): string {
    // A blank line may hold spaces, and ends in CRLF in some transcripts.
    const paragraphs = (text ?? "").split(/\n\s*\n/).filter((p) => p.trim());
    return plain(
      (paragraphs.at(-1) ?? "")
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean)
        .join(" "),
    );
  }
}

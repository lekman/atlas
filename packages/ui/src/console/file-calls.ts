import { CodeHighlight } from "./code-highlight";
import { type DiffCounts, type DiffRow, LineDiff } from "./line-diff";

/** One change of an Edit or MultiEdit call: the text it replaces and its replacement, as diff rows. */
export interface FileEditChange {
  /** The diff's rows, with three unchanged lines around each change. */
  rows: DiffRow[];
  /** How many lines it adds and removes. */
  counts: DiffCounts;
  /** Whether the call replaces every match in the file, not only the first. */
  everyMatch: boolean;
}

/** What an Edit or MultiEdit call changes: which file, and each change as a diff. */
export interface FileEditInput {
  kind: "edit";
  /** The tool's name: Edit or MultiEdit. */
  name: string;
  /** The file's path as the call names it. */
  path: string;
  changes: FileEditChange[];
}

/** What a Write call writes: which file, its new content, and the language to colour it in. */
export interface FileWriteInput {
  kind: "write";
  /** The tool's name: Write. */
  name: string;
  /** The file's path as the call names it. */
  path: string;
  /** The whole new content of the file. */
  content: string;
  /** The language its extension names, when the chat colours it; otherwise null. */
  language: string | null;
}

/** The input as an object, or null when it is not JSON (the host cut a long input short). */
const parsed = (input: string | undefined): Record<string, unknown> | null => {
  try {
    const value: unknown = JSON.parse(input ?? "");
    return typeof value === "object" && value !== null && !Array.isArray(value)
      ? (value as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
};

/** One change from its old and new text, or null when either is missing. */
const change = (value: unknown): FileEditChange | null => {
  if (typeof value !== "object" || value === null) return null;
  const { old_string, new_string, replace_all } = value as Record<
    string,
    unknown
  >;
  if (typeof old_string !== "string" || typeof new_string !== "string")
    return null;
  const lines = LineDiff.lines(old_string, new_string);
  return {
    rows: LineDiff.rows(lines),
    counts: LineDiff.counts(lines),
    everyMatch: replace_all === true,
  };
};

/**
 * Edit, MultiEdit and Write calls read from their input, which the host
 * sends as indented JSON. An input the host cut short is no longer JSON,
 * and an input without a path or its texts is not one of these calls: both
 * read as null, and the chat shows the call as a plain tool line.
 */
export class FileCalls {
  /** How many lines of a diff or a written file show before Show all. */
  static readonly FOLD_LINES = 30;

  /** The call's input, or null when it is not an edit or a write the chat can draw. */
  static read(
    tool: string | undefined,
    input: string | undefined,
  ): FileEditInput | FileWriteInput | null {
    if (tool !== "Edit" && tool !== "MultiEdit" && tool !== "Write")
      return null;
    const data = parsed(input);
    const path = data?.file_path;
    if (typeof path !== "string" || !path) return null;
    if (tool === "Write")
      return typeof data?.content === "string"
        ? {
            kind: "write",
            name: tool,
            path,
            content: data.content,
            language: FileCalls.language(path),
          }
        : null;
    const raw = tool === "Edit" ? [data] : data?.edits;
    if (!Array.isArray(raw) || raw.length === 0) return null;
    const changes = raw.map(change);
    return changes.every((c) => c !== null)
      ? { kind: "edit", name: tool, path, changes }
      : null;
  }

  /** The language a file's extension names, when the chat colours it: "ts" for "queues.ts". */
  static language(path: string): string | null {
    const extension = /\.([A-Za-z0-9]+)$/.exec(path)?.[1]?.toLowerCase();
    return extension && CodeHighlight.knows(extension) ? extension : null;
  }

  /**
   * Each change's rows, up to `limit` rows in all, and how many rows were
   * left out: a long diff shows its start and a Show all button.
   */
  static fold(
    changes: readonly FileEditChange[],
    limit: number = FileCalls.FOLD_LINES,
  ): { rows: DiffRow[][]; hidden: number } {
    let left = limit;
    let hidden = 0;
    const rows = changes.map((c) => {
      const shown = c.rows.slice(0, Math.max(0, left));
      left -= shown.length;
      hidden += c.rows.length - shown.length;
      return shown;
    });
    return { rows, hidden };
  }

  /** How long a file is, in words: "1 line", "42 lines"; one newline at the end adds no line. */
  static size(content: string): string {
    const lines =
      content === "" ? 0 : content.replace(/\n$/, "").split("\n").length;
    return `${lines} ${lines === 1 ? "line" : "lines"}`;
  }

  /** How many lines all the changes add and remove together. */
  static counts(changes: readonly FileEditChange[]): DiffCounts {
    return changes.reduce(
      (sum, c) => ({
        added: sum.added + c.counts.added,
        removed: sum.removed + c.counts.removed,
      }),
      { added: 0, removed: 0 },
    );
  }
}

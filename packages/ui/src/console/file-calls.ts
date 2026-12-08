import { CodeHighlight } from "./code-highlight";
import { FileChange, type FileEditChange } from "./file-change";
import type { DiffCounts, DiffRow } from "./line-diff";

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
  /** The new content of the file: all of it, or its start when `cut`. */
  content: string;
  /** The language its extension names, when the chat colours it; otherwise null. */
  language: string | null;
  /** Whether the host sent only the start of the content. */
  cut: boolean;
}

/** The input as an object, or null when it is not JSON (the host cut a long input short). */
const parsed = (input: string | undefined): Record<string, unknown> | null => {
  try {
    const value: unknown = JSON.parse(input ?? "");
    return typeof value === "object" && value !== null && !Array.isArray(value)
      ? (value as Record<string, unknown>)
      : null;
    // biome-ignore lint/plugin/@lekman/biome-config/catch-returns-fallback: the host cuts a long input short, and the chat then shows it as any other tool call
  } catch {
    return null;
  }
};

/**
 * Edit, MultiEdit and Write calls read from their input, which the host
 * sends as indented JSON. A long input keeps the start of each long text,
 * and `cut` names those texts, so the chat draws the part it has. An
 * input that is no longer JSON (an older host cut it), or one without a
 * path or its texts, reads as null, and the chat shows a plain tool line.
 */
export class FileCalls {
  /** How many lines of a diff or a written file show before Show all. */
  static readonly FOLD_LINES = 30;

  /** The call's input, or null when it is not an edit or a write the chat can draw. `cut` is the step's `inputCut`. */
  static read(
    tool: string | undefined,
    input: string | undefined,
    cut: readonly string[] = [],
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
            cut: cut.includes("/content"),
          }
        : null;
    const raw = tool === "Edit" ? [data] : data?.edits;
    if (!Array.isArray(raw) || raw.length === 0) return null;
    const changes = raw.map((c: unknown, i) =>
      FileChange.read(c, tool === "Edit" ? "" : `/edits/${i}`, cut),
    );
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

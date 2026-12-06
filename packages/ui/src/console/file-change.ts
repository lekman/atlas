import { type DiffCounts, type DiffRow, LineDiff } from "./line-diff";

/** One change of an Edit or MultiEdit call: the text it replaces and its replacement, as diff rows. */
export interface FileEditChange {
  /** The diff's rows, with three unchanged lines around each change. */
  rows: DiffRow[];
  /** How many lines it adds and removes. */
  counts: DiffCounts;
  /** Whether the call replaces every match in the file, not only the first. */
  everyMatch: boolean;
  /** Whether the host sent only the start of its old or new text, so the diff ends early. */
  cut: boolean;
}

/**
 * One change of an Edit or MultiEdit call, read from its part of the
 * input. The host names each text it cut short by its JSON Pointer in the
 * step's `inputCut`, such as "/old_string" or "/edits/1/new_string".
 */
export class FileChange {
  /** The change at `at` ("" for an Edit, "/edits/1" for a MultiEdit's second), or null when a text is missing. */
  static read(
    value: unknown,
    at: string,
    cut: readonly string[] = [],
  ): FileEditChange | null {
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
      cut: cut.includes(`${at}/old_string`) || cut.includes(`${at}/new_string`),
    };
  }
}

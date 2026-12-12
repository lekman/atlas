import { PythonJson } from "../core/python-json";
import type { SyncPart } from "./sync-now";

/** The text each worklist tool answers with beside its result, as the Python host wrote it. */
export class TaskToolTexts {
  /** `{"ok": true}`, for a tool that changed one thing. */
  static ok(): string {
    return PythonJson.dumps({ ok: true });
  }

  /** How many a batch changed, and what it skipped. */
  static changed(result: Record<string, unknown>): string {
    const done = (result.moved ?? result.graded ?? []) as unknown[];
    return PythonJson.dumps({ changed: done.length, skipped: result.skipped });
  }

  /** How many items the worklist holds, and where they came from. */
  static worklist(result: { items: unknown[]; database: unknown }): string {
    return PythonJson.dumps({
      items: result.items.length,
      database: result.database,
    });
  }

  /** Each sync's outcome: true, or its error. */
  static sync(result: Record<string, SyncPart>): string {
    return PythonJson.dumps(
      Object.fromEntries(
        Object.entries(result).map(([key, part]) => [
          key,
          part.ok ? true : part.error,
        ]),
      ),
    );
  }
}

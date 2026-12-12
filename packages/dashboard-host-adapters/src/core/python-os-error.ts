/** Python's errno numbers and words for the failures a file read meets. */
const PYTHON_ERRORS: Record<string, [number, string]> = {
  ENOENT: [2, "No such file or directory"],
  EACCES: [13, "Permission denied"],
  EISDIR: [21, "Is a directory"],
  ENOTDIR: [20, "Not a directory"],
};

/**
 * A file error worded as Python's OSError worded it, such as
 * "[Errno 2] No such file or directory: '/Dashboard.md'". The console shows
 * the message, so a missing file reads the same from either host.
 */
export class PythonOsError {
  /** Python's repr of a path: single quotes, or double quotes when the path holds only single ones. */
  static quoted(path: string): string {
    if (path.includes("'") && !path.includes('"')) return `"${path}"`;
    return `'${path.replaceAll("\\", "\\\\").replaceAll("'", "\\'")}'`;
  }

  /** The error reworded when its code is one Python names; otherwise the error as it was. */
  static from(error: unknown, path: string): unknown {
    const code =
      error instanceof Error && "code" in error ? String(error.code) : "";
    const known = PYTHON_ERRORS[code];
    if (!known) return error;
    return new Error(
      `[Errno ${known[0]}] ${known[1]}: ${PythonOsError.quoted(path)}`,
      {
        cause: error,
      },
    );
  }

  /** Runs a file operation and rewords its error. */
  static async around<T>(path: string, work: () => Promise<T>): Promise<T> {
    try {
      return await work();
    } catch (error) {
      throw PythonOsError.from(error, path);
    }
  }
}

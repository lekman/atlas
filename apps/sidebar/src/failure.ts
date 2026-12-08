/** What a warning may say about a failure without repeating its text. */
export class Failure {
  /**
   * The error's code, such as `server_unavailable`, or its name. The message
   * is left out: it can carry a task's path or key into the console.
   */
  static code(error: unknown): string {
    const { code, name } = (error ?? {}) as { code?: unknown; name?: unknown };
    if (typeof code === "string" && code) return code;
    return typeof name === "string" && name ? name : "unknown";
  }
}

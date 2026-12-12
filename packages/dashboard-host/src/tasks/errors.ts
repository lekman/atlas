/** A task database failure the page can show as it is: it never quotes the request or the token. */
export class TasksError extends Error {
  /** The error's kind, for logs. */
  override readonly name: string = "TasksError";
}

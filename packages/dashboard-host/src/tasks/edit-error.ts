/** A Dashboard.md edit refused, in words for the page (dashboard_edit.py's EditError). */
export class EditError extends Error {
  /** The error's kind, for logs. */
  override readonly name: string = "EditError";
}

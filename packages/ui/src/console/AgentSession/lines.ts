/** What the line under a terminal sends. */
export class Lines {
  /** The text as one line: line breaks become spaces, and the ends are trimmed. */
  static one(text: string): string {
    return text.replace(/[\r\n]+/g, " ").trim();
  }
}

/** What the box under a terminal sends. */
export class Lines {
  /**
   * The text as one message: each line break kept as a plain new line,
   * and the ends trimmed. The host pastes it whole, so the lines arrive
   * together and Enter is pressed once.
   */
  static message(text: string): string {
    return text.replace(/\r\n?/g, "\n").trim();
  }

  /**
   * Whether a key press in the box sends: Enter does, Shift+Enter adds a
   * line, and nothing sends while an input method is still composing
   * (Safari reports that as key code 229).
   */
  static sendsOnEnter(key: {
    key: string;
    shiftKey: boolean;
    isComposing: boolean;
    keyCode: number;
  }): boolean {
    return (
      key.key === "Enter" &&
      !key.shiftKey &&
      !key.isComposing &&
      key.keyCode !== 229
    );
  }
}

/** A terminal's screen as the dashboard host's `herdr_screen` tool reads it. */
export interface HerdrScreenDoc {
  /** The terminal, such as "server/t8". */
  address: string;
  /** The screen as plain text, with its own line breaks, already cleaned. */
  text: string;
  /** Whether Herdr read the whole screen. */
  complete: boolean;
  /** When the host read it, ISO 8601. */
  fetchedAt?: string;
}

/**
 * Escape sequences a terminal may leave in its text: CSI (colour, cursor),
 * the string controls OSC, DCS, SOS, PM and APC with their payload (ended
 * by BEL or ST), and the two-byte ones.
 */
const ESCAPES =
  // biome-ignore lint/suspicious/noControlCharactersInRegex: escape sequences are what it removes.
  /\u001b\[[0-?]*[ -/]*[@-~]|\u001b[\]PX^_][^\u0007\u001b]*(?:\u0007|\u001b\\)?|\u001b[@-Z\\-_]/g;

/** Every control character but tab and line feed: C0, DEL and C1. */
// biome-ignore lint/suspicious/noControlCharactersInRegex: control characters are what it removes.
const CONTROLS = /[\u0000-\u0008\u000b-\u001f\u007f-\u009f]/g;

/**
 * A terminal's text made safe to show as text: escape sequences and
 * control characters other than newline and tab are removed, and carriage
 * returns become line breaks. Terminal text can hold anything, so the
 * console only ever renders the result as text, never as HTML.
 */
export class ScreenText {
  /** The text with escapes and control characters removed. */
  static clean(text: string): string {
    return text
      .replace(/\r\n?/g, "\n")
      .replace(ESCAPES, "")
      .replace(CONTROLS, "");
  }

  /** The host's answer with its text cleaned, or null when it isn't one. */
  static read(value: unknown): HerdrScreenDoc | null {
    if (typeof value !== "object" || value === null) return null;
    const doc = value as Partial<HerdrScreenDoc>;
    if (typeof doc.address !== "string" || typeof doc.text !== "string")
      return null;
    return {
      address: doc.address,
      text: ScreenText.clean(doc.text),
      complete: doc.complete !== false,
      ...(typeof doc.fetchedAt === "string"
        ? { fetchedAt: doc.fetchedAt }
        : {}),
    };
  }
}

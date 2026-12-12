/** Hex escapes in a row, as `%C3%A9`. */
const ESCAPES = /(?:%[0-9A-Fa-f]{2})+/g;

/** URL text as Python's urllib.parse writes and reads it. */
export class PythonUrl {
  /** `urllib.parse.unquote`: %XX runs decoded as UTF-8, bad bytes as U+FFFD, a lone % kept. */
  static unquote(text: string): string {
    if (!text.includes("%")) return text;
    const decoder = new TextDecoder("utf-8", { fatal: false, ignoreBOM: true });
    return text.replace(ESCAPES, (run) => {
      const bytes = new Uint8Array(run.length / 3);
      for (let at = 0; at < bytes.length; at++)
        bytes[at] = Number.parseInt(run.slice(at * 3 + 1, at * 3 + 3), 16);
      return decoder.decode(bytes);
    });
  }

  /** `urllib.parse.quote_plus(text, safe="")`: only letters, digits and `_.-~` stay, a space is "+". */
  static quotePlus(text: string): string {
    return encodeURIComponent(text)
      .replace(
        /[!'()*]/g,
        (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`,
      )
      .replace(/%20/g, "+");
  }

  /** `urllib.parse.urlencode(pairs)`, each value already as `str()` gives it. */
  static encode(pairs: Record<string, string>): string {
    return Object.entries(pairs)
      .map(
        ([key, value]) =>
          `${PythonUrl.quotePlus(key)}=${PythonUrl.quotePlus(value)}`,
      )
      .join("&");
  }
}

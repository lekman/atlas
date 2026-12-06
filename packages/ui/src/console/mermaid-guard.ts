/** A web address, or one that starts `//` and borrows the page's scheme. */
const WEB_ADDRESS = /https?:|\/\//i;

/**
 * Decides which Mermaid blocks the chat draws at all. Mermaid 12 lets a
 * flowchart node name an image (`A@{ img: "…" }`) and loads that image
 * while it lays the diagram out, in the page, before strict security or
 * the `<img>` data URL apply. A block from an agent could so make the
 * console send a request the moment a chat opens. A block that could name
 * an image, or holds `<img` or `url(`, or `href` with a web address,
 * stays text, and Mermaid never sees it.
 */
export class MermaidGuard {
  /** Whether drawing `code` could load something from outside the page. */
  static loadsOutside(code: string): boolean {
    if (/<img\b|url\s*\(/i.test(code)) return true;
    if (/\bhref\b/i.test(code) && WEB_ADDRESS.test(code)) return true;
    return MermaidGuard.namesImage(code);
  }

  /**
   * Whether shape settings (`@{ … }`, read by Mermaid as YAML) could name
   * an image. Everything from the first `@{` on is read, so a `}` inside
   * a quoted value cannot end the settings early. The settings could name
   * an image when `img` appears anywhere in them, quoted or not, or when
   * they hold a backslash, which could spell `img` as an escape.
   */
  static namesImage(code: string): boolean {
    const start = code.indexOf("@{");
    return start >= 0 && /img|\\/i.test(code.slice(start));
  }
}

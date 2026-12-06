/** A web address, or one that starts `//` and borrows the page's scheme. */
const WEB_ADDRESS = /https?:|\/\//i;

/**
 * Decides which Mermaid blocks the chat draws at all. Mermaid 12 lets a
 * flowchart node name an image (`A@{ img: "…" }`) and loads that image
 * while it lays the diagram out, in the page, before strict security or
 * the `<img>` data URL apply. A block from an agent could so make the
 * console send a request the moment a chat opens. A block that names an
 * image, or holds `<img`, or `url(` or `href` with a web address, stays
 * text, and Mermaid never sees it.
 */
export class MermaidGuard {
  /** Whether drawing `code` could load something from outside the page. */
  static loadsOutside(code: string): boolean {
    if (/<img\b/i.test(code)) return true;
    if (/url\s*\(|\bhref\b/i.test(code) && WEB_ADDRESS.test(code)) return true;
    return MermaidGuard.namesImage(code);
  }

  /**
   * Whether a shape's settings, a `@{ … }` block, name an image. One
   * forward pass: each block is read once, up to its `}` or the end, so a
   * long run of unclosed blocks costs no more than its length.
   */
  static namesImage(code: string): boolean {
    let from = code.indexOf("@{");
    while (from >= 0) {
      const end = code.indexOf("}", from);
      const settings = code.slice(from, end < 0 ? code.length : end);
      if (/\bimg\s*:/i.test(settings)) return true;
      if (end < 0) return false;
      from = code.indexOf("@{", end);
    }
    return false;
  }
}

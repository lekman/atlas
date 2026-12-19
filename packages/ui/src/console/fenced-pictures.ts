// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
/** What a fenced block in an agent's message draws as: a Mermaid diagram, an SVG image, or code. */
export type PictureKind = "mermaid" | "svg" | null;

/** How wide and tall an SVG says it is, from its viewBox or its width and height. */
export interface PictureSize {
  width: number;
  height: number;
}

/** One thing that may come before an SVG's opening tag: an XML declaration, a comment or a doctype. */
const PROLOG = /^(?:<\?[^>]*\?>|<!--[\s\S]*?-->|<!DOCTYPE[^>]*>)\s*/i;

/** Whether the first tag is `<svg`, after any declaration, comments and doctype, taken off one at a time. */
const startsWithSvg = (code: string) => {
  let rest = code.trimStart();
  for (let found = PROLOG.exec(rest); found; found = PROLOG.exec(rest))
    rest = rest.slice(found[0].length);
  return /^<svg[\s>]/i.test(rest);
};

/**
 * The first `<name …>` tag and where it ends, found in one forward pass:
 * null when there is none, or when it never closes, so a block of
 * unclosed tags costs no more than its length.
 */
const openingTag = (text: string, name: string) => {
  const start = new RegExp(`<${name}(?![\\w-])`, "i").exec(text);
  if (!start) return null;
  const end = text.indexOf(">", start.index);
  return end < 0
    ? null
    : { tag: text.slice(start.index, end + 1), end: end + 1 };
};

/** A numeric reference's character, or the reference as written when it names no character. */
const character = (written: string, code: number) =>
  code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : written;

/** The decoded text of an XML snippet: the five named entities and numeric references. */
const decoded = (text: string) =>
  text
    .replace(/&#(\d{1,7});/g, (all, n: string) => character(all, Number(n)))
    .replace(/&#x([0-9a-f]{1,6});/gi, (all, n: string) =>
      character(all, Number.parseInt(n, 16)),
    )
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, "&");

/**
 * Which fenced blocks the chat draws as pictures, and how. A `mermaid`
 * block is a diagram; an `svg` block, or an `xml` one whose first tag is
 * `<svg`, is an image. Both are drawn as an `<img>` from a data URL, so a
 * script inside never runs and nothing outside the page is loaded: an
 * image's SVG cannot run code or fetch. A block past the size caps, or an
 * SVG holding a lone surrogate, stays code.
 */
export class FencedPictures {
  /** The most characters of SVG the chat draws as an image; a bigger one stays code. */
  static readonly MAX_SVG_CHARS = 200_000;
  /** The most characters of Mermaid the chat draws as a diagram; Mermaid's own default limit is 50,000. */
  static readonly MAX_MERMAID_CHARS = 20_000;

  /** What a fenced block draws as, from its language and its code. */
  static kind(language: string | null, code: string): PictureKind {
    if (language === "mermaid")
      return code.trim() && code.length <= FencedPictures.MAX_MERMAID_CHARS
        ? "mermaid"
        : null;
    if (language !== "svg" && language !== "xml") return null;
    return code.length <= FencedPictures.MAX_SVG_CHARS &&
      code.isWellFormed() &&
      startsWithSvg(code)
      ? "svg"
      : null;
  }

  /**
   * The SVG as a data URL for an `<img>`, encoded so every character
   * survives. A lone surrogate, which `encodeURIComponent` refuses, becomes
   * U+FFFD, so this never throws.
   */
  static dataUrl(svg: string): string {
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg.toWellFormed())}`;
  }

  /** The SVG's own title, its first `<title>` element, for the image's text alternative; null without one. */
  static title(svg: string): string | null {
    const open = openingTag(svg, "title");
    if (!open) return null;
    const close = /<\/title\s*>/i.exec(svg.slice(open.end));
    if (!close) return null;
    const found = svg.slice(open.end, open.end + close.index);
    return decoded(found).replace(/\s+/g, " ").trim() || null;
  }

  /** How big the SVG says it is: its viewBox, else its width and height in plain numbers or px; null when it says neither. */
  static size(svg: string): PictureSize | null {
    const tag = openingTag(svg, "svg")?.tag ?? "";
    const attribute = (name: string) =>
      new RegExp(`\\s${name}\\s*=\\s*["']([^"']*)["']`, "i").exec(tag)?.[1];
    const box = attribute("viewBox")
      ?.trim()
      .split(/[\s,]+/)
      .map(Number);
    if (box?.length === 4 && box[2]! > 0 && box[3]! > 0)
      return { width: box[2]!, height: box[3]! };
    const length = (value: string | undefined) =>
      value && /^[\d.]+(?:px)?$/.test(value.trim())
        ? Number.parseFloat(value)
        : Number.NaN;
    const width = length(attribute("width"));
    const height = length(attribute("height"));
    return width > 0 && height > 0 ? { width, height } : null;
  }
}

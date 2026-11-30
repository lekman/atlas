/** A run of a question's text: plain words, or a web address that becomes a link. */
export type TextPart = Readonly<{ text: string; href: string | null }>;

const ADDRESS = /https?:\/\/[^\s<>"]+/g;

/**
 * An agent's question as plain text, with only http and https addresses
 * made into links, and the sentence around an address kept out of it.
 */
export class Links {
  /** The text cut into plain runs and links. Only `http` and `https` addresses become links. */
  static parts(text: string): TextPart[] {
    const parts: TextPart[] = [];
    let last = 0;
    for (const match of text.matchAll(ADDRESS)) {
      const at = match.index ?? 0;
      if (at > last) parts.push({ text: text.slice(last, at), href: null });
      const href = Links.target(match[0]);
      parts.push({ text: href, href });
      last = at + href.length;
    }
    if (last < text.length) parts.push({ text: text.slice(last), href: null });
    return parts;
  }

  /** An address without the sentence around it: no trailing punctuation, and no closing bracket it did not open. */
  static target(address: string): string {
    let href = address;
    for (;;) {
      const end = href.at(-1) ?? "";
      const opens = (c: string) => href.split(c).length - 1;
      if (/[.,;:!?'"]/.test(end)) href = href.slice(0, -1);
      else if (end === ")" && opens("(") < opens(")")) href = href.slice(0, -1);
      else if (end === "]" && opens("[") < opens("]")) href = href.slice(0, -1);
      else return href;
    }
  }
}

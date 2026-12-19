// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
/** A piece of tagged text: plain text, an opening tag or a closing tag. */
export type TagToken =
  | { kind: "text"; text: string }
  | { kind: "open" | "close"; name: string };

/** An element read from tagged text, with its text and the elements inside it. */
export interface TagNode {
  /** The tag's name, or null for the whole text. */
  tag: string | null;
  parts: Array<string | TagNode>;
  /** Whether its closing tag was found. */
  closed: boolean;
}

/** How deep elements nest before a further tag reads as text, so walking the tree never runs out of stack. */
const DEEPEST = 32;

/** A tag name, matched where it starts; sticky, so it never searches ahead. */
const NAME = /[a-z][\w-]*/y;

/**
 * Reads the tags Claude Code wraps around what it adds to a user's turn,
 * such as `<status>done</status>`. It walks the text once, never with a
 * regular expression that can backtrack, so a long run of `<` in a
 * transcript costs time in step with its length. It only reads: the
 * text it gives back is shown as text, never as HTML.
 */
export class TagText {
  /** The tag that starts at `at`, and where it ends, or null when `<` starts no tag there. */
  static tagAt(
    text: string,
    at: number,
  ): { token: TagToken; end: number } | null {
    let i = at + 1;
    const close = text[i] === "/";
    if (close) i++;
    NAME.lastIndex = i;
    const name = NAME.exec(text)?.[0];
    if (!name) return null;
    i += name.length;
    const kind = close ? "close" : "open";
    if (text[i] === ">") return { token: { kind, name }, end: i + 1 };
    if (close || !/\s/.test(text[i] ?? "")) return null;
    // Attributes run to the next ">", and hold no "<".
    for (let j = i; j < text.length && text[j] !== "<"; j++)
      if (text[j] === ">") return { token: { kind, name }, end: j + 1 };
    return null;
  }

  /** The text as tokens, in order. */
  static tokens(text: string): TagToken[] {
    const out: TagToken[] = [];
    let start = 0;
    let lt = text.indexOf("<");
    while (lt >= 0) {
      const tag = TagText.tagAt(text, lt);
      if (tag) {
        if (lt > start) out.push({ kind: "text", text: text.slice(start, lt) });
        out.push(tag.token);
        start = tag.end;
      }
      lt = text.indexOf("<", tag ? tag.end : lt + 1);
    }
    if (start < text.length)
      out.push({ kind: "text", text: text.slice(start) });
    return out;
  }

  /**
   * The elements, nested. A closing tag closes its nearest open element;
   * one that matches none is dropped. Past `DEEPEST` levels an opening tag
   * is kept as text.
   */
  static tree(tokens: readonly TagToken[]): TagNode {
    const root: TagNode = { tag: null, parts: [], closed: true };
    const open: TagNode[] = [root];
    for (const t of tokens) {
      const top = open[open.length - 1]!;
      if (t.kind === "text") top.parts.push(t.text);
      else if (t.kind === "open" && open.length > DEEPEST)
        top.parts.push(`<${t.name}>`);
      else if (t.kind === "open") {
        const node: TagNode = { tag: t.name, parts: [], closed: false };
        top.parts.push(node);
        open.push(node);
      } else {
        const at = open.findLastIndex((n) => n.tag === t.name);
        if (at > 0) {
          open[at]!.closed = true;
          open.length = at;
        }
      }
    }
    return root;
  }

  /** Whether the text is only closed elements, one after another, with nothing but space between them. */
  static onlyTags(root: TagNode): boolean {
    return root.parts.every((p) =>
      typeof p === "string" ? !p.trim() : p.closed,
    );
  }

  /** The first closed element with this tag, outermost first. */
  static find(node: TagNode, tag: string): TagNode | null {
    for (const p of node.parts) {
      if (typeof p === "string") continue;
      if (p.tag === tag && p.closed) return p;
      const inside = TagText.find(p, tag);
      if (inside) return inside;
    }
    return null;
  }

  /** An element's text, with every tag inside it left out. */
  static words(node: TagNode): string {
    return node.parts
      .map((p) => (typeof p === "string" ? p : TagText.words(p)))
      .join("");
  }

  /** What is inside an element as plain lines: a closed element of text alone reads "tag: text", and other tags go. */
  static plain(node: TagNode): string {
    return node.parts
      .map((p) => {
        if (typeof p === "string") return p;
        const leaf = p.closed && p.parts.every((q) => typeof q === "string");
        return leaf ? `${p.tag}: ${TagText.words(p).trim()}` : TagText.plain(p);
      })
      .join("");
  }
}

/** A node of a Markdown syntax tree (mdast), as much of it as the plugin reads. */
export interface MarkdownNode {
  type: string;
  value?: string;
  url?: string;
  identifier?: string;
  alt?: string | null;
  title?: string | null;
  children?: MarkdownNode[];
}

/**
 * What the chat does to an agent's Markdown before it is drawn. Raw HTML
 * in a transcript is shown as the text it is, never as markup, so
 * "Array<string>" keeps its angle brackets and a `<script>` is only words.
 * An image becomes a link to it, so a message never loads anything from
 * outside the page by itself. Links keep the Markdown renderer's own check,
 * which drops `javascript:` and other unsafe addresses.
 */
export class MarkdownSafety {
  /** The remark plugin: pass it in `remarkPlugins`. */
  static plugin(): (tree: MarkdownNode) => void {
    return (tree) => MarkdownSafety.clean(tree);
  }

  /** Changes the tree in place: HTML to text, and images, written inline or by reference, to links. */
  static clean(node: MarkdownNode): void {
    for (const child of node.children ?? []) {
      if (child.type === "html") child.type = "text";
      else if (child.type === "image") {
        const words = child.alt || child.url || "image";
        child.type = "link";
        child.children = [{ type: "text", value: words }];
        delete child.alt;
      } else if (child.type === "imageReference") {
        const words = child.alt || child.identifier || "image";
        child.type = "linkReference";
        child.children = [{ type: "text", value: words }];
        delete child.alt;
      } else MarkdownSafety.clean(child);
    }
  }
}

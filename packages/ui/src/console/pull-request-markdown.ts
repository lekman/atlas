/**
 * Marks the pull request references in an agent's Markdown, so the chat
 * draws each one as `PullRequestReference`. A reference in plain text, or
 * an inline code span that holds nothing else, is marked; one inside a
 * link, a code block or a longer code span is left alone, since those are
 * already links or are code.
 */
import { PullRequestMentions } from "@atlas/core";

import type { MarkdownNode } from "./markdown-safety";

/** The attribute the marked span carries: the reference as written. */
export const PULL_REQUEST_ATTRIBUTE = "data-pull-request";

/** A node that draws as `<span data-pull-request="…">` with the reference as its text. */
interface MarkedNode extends MarkdownNode {
  data: { hName: string; hProperties: Record<string, string> };
}

const skipped = new Set(["link", "linkReference", "code", "definition"]);

/** The remark plugin and its walk. */
export class PullRequestMarkdown {
  /** The remark plugin: pass it in `remarkPlugins`. */
  static plugin(): (tree: MarkdownNode) => void {
    return (tree) => PullRequestMarkdown.mark(tree);
  }

  /** Changes the tree in place, splitting text around each reference. */
  static mark(node: MarkdownNode): void {
    const children = node.children;
    if (!children || skipped.has(node.type)) return;
    node.children = children.flatMap((child) => {
      if (child.type === "text" && child.value)
        return PullRequestMarkdown.split(child.value);
      if (child.type === "inlineCode" && child.value) {
        const only = PullRequestMentions.only(child.value);
        return only ? [PullRequestMarkdown.marked(only.text)] : [child];
      }
      PullRequestMarkdown.mark(child);
      return [child];
    });
  }

  /** A text node's value as text and marked references. */
  private static split(value: string): MarkdownNode[] {
    return PullRequestMentions.split(value).map((part) =>
      typeof part === "string"
        ? { type: "text", value: part }
        : PullRequestMarkdown.marked(part.text),
    );
  }

  /** One marked reference. */
  private static marked(text: string): MarkedNode {
    return {
      type: "pullRequestReference",
      children: [{ type: "text", value: text }],
      data: { hName: "span", hProperties: { [PULL_REQUEST_ATTRIBUTE]: text } },
    };
  }
}

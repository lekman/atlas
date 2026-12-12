import { describe, expect, it } from "bun:test";

import type { MarkdownNode } from "./markdown-safety";
import { PullRequestMarkdown } from "./pull-request-markdown";

const paragraph = (...children: MarkdownNode[]): MarkdownNode => ({
  type: "root",
  children: [{ type: "paragraph", children }],
});

const types = (tree: MarkdownNode) =>
  tree.children?.[0]?.children?.map((c) => c.type);

describe("PullRequestMarkdown", () => {
  it("splits text around each reference", () => {
    const tree = paragraph({ type: "text", value: "Merge yard#4 then go" });
    PullRequestMarkdown.mark(tree);
    expect(types(tree)).toEqual(["text", "pullRequestReference", "text"]);
    const marked = tree.children?.[0]?.children?.[1] as MarkdownNode & {
      data: unknown;
    };
    expect(marked.data).toEqual({
      hName: "span",
      hProperties: { "data-pull-request": "yard#4" },
    });
  });

  it("marks a code span that is only a reference, and leaves the rest", () => {
    const tree = paragraph(
      { type: "inlineCode", value: "halcyon-labs/yard#4" },
      { type: "inlineCode", value: "git log yard#4" },
      {
        type: "link",
        url: "https://example.com",
        children: [{ type: "text", value: "yard#4" }],
      },
    );
    PullRequestMarkdown.mark(tree);
    expect(types(tree)).toEqual(["pullRequestReference", "inlineCode", "link"]);
    expect(tree.children?.[0]?.children?.[2]?.children?.[0]?.type).toBe("text");
  });
});

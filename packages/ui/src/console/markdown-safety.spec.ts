import { describe, expect, it } from "bun:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";

import { MarkdownSafety, type MarkdownNode } from "./markdown-safety";

/** The Markdown as the chat draws it, as HTML. */
const draw = (text: string) =>
  renderToStaticMarkup(
    createElement(
      Markdown,
      { remarkPlugins: [remarkGfm, MarkdownSafety.plugin] },
      text,
    ),
  );

describe("MarkdownSafety.clean", () => {
  it("turns HTML into text and images into links, at any depth", () => {
    const tree: MarkdownNode = {
      type: "root",
      children: [
        {
          type: "paragraph",
          children: [
            { type: "html", value: "<b>" },
            { type: "image", url: "https://example.com/a.png", alt: "Chart" },
          ],
        },
      ],
    };
    MarkdownSafety.clean(tree);
    expect(tree.children?.[0]?.children).toEqual([
      { type: "text", value: "<b>" },
      {
        type: "link",
        url: "https://example.com/a.png",
        children: [{ type: "text", value: "Chart" }],
      },
    ]);
  });
});

describe("Markdown drawn with the plugin", () => {
  it("shows raw HTML as text and never as markup", () => {
    const html = draw('Hi <script>alert(1)</script> <img src=x onerror="y">');
    expect(html).not.toContain("<script");
    expect(html).not.toContain("<img");
    expect(html).toContain("&lt;script&gt;");
  });

  it("keeps angle brackets in prose", () => {
    expect(draw("Returns Array<string> now")).toContain("Array&lt;string&gt;");
  });

  it("links an image instead of loading it", () => {
    const html = draw("![Queue chart](https://example.com/chart.png)");
    expect(html).not.toContain("<img");
    expect(html).toContain('<a href="https://example.com/chart.png">');
  });

  it("links an image written by reference instead of loading it", () => {
    const html = draw(
      "![Queue chart][chart]\n\n[chart]: https://example.com/chart.png",
    );
    expect(html).not.toContain("<img");
    expect(html).toContain('<a href="https://example.com/chart.png">');
  });

  it("drops a javascript: link's address", () => {
    expect(draw("[run](javascript:alert(1))")).not.toContain("javascript:");
  });

  it("draws GitHub tables", () => {
    expect(draw("| A | B |\n| --- | --- |\n| 1 | 2 |")).toContain("<table>");
  });
});

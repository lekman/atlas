import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";

import { CodeHighlight, type CodeNode } from "../code-highlight";
import { MarkdownSafety } from "../markdown-safety";
import { CodeBlock } from "./CodeBlock";

/** What a message's Markdown holds. */
export interface MarkdownProps {
  /** The message's text, in Markdown as the agent wrote it. */
  text: string;
}

/** The text of a node and everything under it. */
const textOf = (node: CodeNode | undefined): string =>
  node
    ? (node.value ?? (node.children ?? []).map((c) => textOf(c)).join(""))
    : "";

/** How the chat draws the parts of Markdown that need more than the default. */
const components: Components = {
  // A fenced block: the <code> inside it names the language.
  pre: ({ node }) => {
    const code = (node as CodeNode | undefined)?.children?.find(
      (c) => c.type === "element",
    );
    return (
      <CodeBlock
        code={textOf(code).replace(/\n$/, "")}
        language={CodeHighlight.language(code?.properties?.className)}
      />
    );
  },
  // A wide table scrolls sideways in its own box, which keyboard can reach.
  table: ({ node: _node, ...props }) => (
    // biome-ignore lint/a11y/noNoninteractiveTabindex: a wide table must be reachable by keyboard to scroll it.
    <div className="console-chat-table" tabIndex={0}>
      <table {...props} />
    </div>
  ),
  // Links open outside the console and tell the page nothing of where they came from.
  a: ({ node: _node, ...props }) => (
    <a {...props} target="_blank" rel="noreferrer noopener" />
  ),
};

/**
 * An agent's message drawn from its Markdown, with GitHub's tables, task
 * lists and strike-through: headings, lists, tables, links, inline code
 * and code blocks with syntax colours. Raw HTML in a transcript shows as
 * text and an image as a link to it (`MarkdownSafety`), and the renderer
 * builds React elements, so nothing a transcript holds can run in the page.
 */
export function Markdown({ text }: MarkdownProps) {
  return (
    <div className="console-chat-markdown">
      <ReactMarkdown
        remarkPlugins={[remarkGfm, MarkdownSafety.plugin]}
        components={components}
      >
        {text}
      </ReactMarkdown>
    </div>
  );
}

import type { ReactNode } from "react";

import { CodeHighlight, type CodeNode } from "../code-highlight";

/** What a code block in the chat shows. */
export interface CodeBlockProps {
  /** The code, as it was written. */
  code: string;
  /** The language the block names, such as "ts", or null. */
  language: string | null;
}

/** A highlighted tree drawn as spans; text stays text. */
const draw = (nodes: readonly CodeNode[], path = ""): ReactNode[] =>
  nodes.map((node, i) =>
    node.type === "text" ? (
      node.value
    ) : (
      <span key={`${path}${i}`} className={CodeHighlight.classes(node)}>
        {draw(node.children ?? [], `${path}${i}.`)}
      </span>
    ),
  );

/**
 * A fenced code block from an agent's message, in the monospace face on
 * the map's ground, with syntax colours for the languages
 * `CodeHighlight` knows and plain text for the rest. Highlighting gives
 * a tree of spans, drawn here as elements, so nothing in the code is ever
 * set as markup. A wide block scrolls sideways, and can be reached by
 * keyboard to scroll it.
 */
export function CodeBlock({ code, language }: CodeBlockProps) {
  const tree = CodeHighlight.tree(code, language);
  return (
    <pre
      className="console-chat-code"
      data-language={language ?? undefined}
      // biome-ignore lint/a11y/noNoninteractiveTabindex: a wide block must be reachable by keyboard to scroll it.
      tabIndex={0}
    >
      <code>{tree ? draw(tree) : code}</code>
    </pre>
  );
}

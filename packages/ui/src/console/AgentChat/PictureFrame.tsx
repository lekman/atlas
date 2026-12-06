import { type ReactNode, useState } from "react";

import { CodeBlock } from "./CodeBlock";

/** What a picture drawn from a fenced block shows. */
export interface PictureFrameProps {
  /** What the picture is, above it, such as "Mermaid diagram". */
  kind: string;
  /** The block's text, shown in place of the picture on Show source. */
  code: string;
  /** The language the source is coloured in, such as "xml", or null for plain text. */
  language: string | null;
  /** The picture. */
  children: ReactNode;
}

/**
 * A picture the chat drew from a fenced block in an agent's message, a
 * Mermaid diagram or an SVG image, with what it is above it and a Show
 * source button that swaps the picture for the text it was drawn from,
 * and Show picture to swap back. The source is a code block, so it can be
 * read and copied as the agent wrote it.
 */
export function PictureFrame({
  kind,
  code,
  language,
  children,
}: PictureFrameProps) {
  const [source, setSource] = useState(false);
  return (
    <figure className="console-chat-picture">
      <figcaption className="console-chat-picture-bar">
        <span className="console-chat-tool-label">{kind}</span>
        <button
          type="button"
          className="console-secondary console-chat-picture-toggle"
          onClick={() => setSource(!source)}
        >
          {source ? "Show picture" : "Show source"}
        </button>
      </figcaption>
      {source ? <CodeBlock code={code} language={language} /> : children}
    </figure>
  );
}

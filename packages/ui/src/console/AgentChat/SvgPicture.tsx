import { useState } from "react";

import { FencedPictures } from "../fenced-pictures";
import { CodeBlock } from "./CodeBlock";
import { PictureFrame } from "./PictureFrame";

/** What an SVG block in an agent's message shows. */
export interface SvgPictureProps {
  /** The SVG, as the agent wrote it. */
  code: string;
}

/**
 * An SVG from a fenced `svg` block, or an `xml` block that starts with
 * `<svg`, drawn as an image. It loads through `<img>` from a data URL and
 * is never put into the page: an image's SVG runs no script and loads
 * nothing from outside, whatever it holds. It is no wider than the chat
 * and no taller than 480 pixels. Its text alternative is the SVG's own
 * `<title>` when it has one. An SVG the browser cannot draw shows as its
 * source, with a note that says so.
 */
export function SvgPicture({ code }: SvgPictureProps) {
  // The code that failed to draw, so a changed block gets a fresh try.
  const [broken, setBroken] = useState<string | null>(null);
  if (broken === code)
    return (
      <div className="console-chat-picture">
        <p className="console-note">
          This SVG did not draw as an image, so it shows as its source.
        </p>
        <CodeBlock code={code} language="xml" />
      </div>
    );
  const size = FencedPictures.size(code);
  return (
    <PictureFrame kind="SVG image" code={code} language="xml">
      <img
        className="console-chat-picture-image"
        src={FencedPictures.dataUrl(code)}
        alt={FencedPictures.title(code) ?? "An SVG image with no title"}
        width={size?.width}
        height={size?.height}
        onError={() => setBroken(code)}
      />
    </PictureFrame>
  );
}

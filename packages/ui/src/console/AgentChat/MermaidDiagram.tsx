// biome-ignore-all lint/nursery/noFloatingPromises: baseline in architecture.json
// biome-ignore-all lint/plugin/@lekman/biome-config/function-length-warning: baseline in architecture.json
import { useEffect, useId, useRef, useState } from "react";

import { FencedPictures } from "../fenced-pictures";
import { MermaidGuard } from "../mermaid-guard";
import {
  type DrawnDiagram,
  type MermaidLibrary,
  MermaidRenderer,
} from "../mermaid-renderer";
import { MermaidTheme } from "../mermaid-theme";
import { CodeBlock } from "./CodeBlock";
import { PictureFrame } from "./PictureFrame";

/** What a Mermaid block in an agent's message shows. */
export interface MermaidDiagramProps {
  /** The diagram's text, as the agent wrote it. */
  code: string;
}

/** Mermaid, imported only when the first diagram is drawn. */
const load = async (): Promise<MermaidLibrary> =>
  (await import("mermaid")).default as unknown as MermaidLibrary;

/** The diagram drawn for `code`: undefined while it is drawn, null when Mermaid cannot read it. */
interface Drawing {
  code: string;
  diagram: DrawnDiagram | null | undefined;
}

/**
 * A fenced `mermaid` block drawn as a diagram. Mermaid is loaded with a
 * dynamic import the first time a diagram appears. It runs with strict
 * security and the console's own colours (`MermaidTheme`), and its SVG is
 * shown through `<img>` from a data URL, the same way as an SVG block, so
 * nothing it draws is put into the page or can run. Show source swaps the
 * diagram for its text. Text Mermaid cannot read shows as a code block,
 * with a note that says so. So does a diagram that could load something
 * from outside the page (`MermaidGuard`), and Mermaid never sees it.
 */
export function MermaidDiagram({ code }: MermaidDiagramProps) {
  const id = useId();
  const box = useRef<HTMLDivElement>(null);
  const [drawing, setDrawing] = useState<Drawing>({
    code,
    diagram: undefined,
  });
  const held = MermaidGuard.loadsOutside(code);
  useEffect(() => {
    if (held) return;
    let live = true;
    const style = box.current ? getComputedStyle(box.current) : null;
    const settings = MermaidTheme.settings(
      (name) => style?.getPropertyValue(name) ?? "",
    );
    MermaidRenderer.draw(
      code,
      id,
      settings,
      load,
      box.current ?? undefined,
      () => live,
    )
      .catch((error: unknown) => {
        console.warn("The diagram did not draw, so it shows as text", error);
        return null;
      })
      .then((diagram) => {
        // Mermaid leaves what it measured with in the box when a draw fails.
        box.current?.replaceChildren();
        if (live) setDrawing({ code, diagram });
      });
    return () => {
      live = false;
    };
  }, [code, id, held]);
  if (held)
    return (
      <AsText
        note="This diagram points outside the page, so it shows as text."
        code={code}
      />
    );
  const diagram = drawing.code === code ? drawing.diagram : undefined;
  const size = diagram ? FencedPictures.size(diagram.svg) : null;
  return (
    <>
      <div className="console-chat-picture-measure" ref={box} aria-hidden />
      {diagram === null ? (
        <AsText
          note="Mermaid could not read this diagram, so it shows as text."
          code={code}
        />
      ) : (
        <PictureFrame kind="Mermaid diagram" code={code} language="mermaid">
          {diagram ? (
            <img
              className="console-chat-picture-image"
              src={FencedPictures.dataUrl(diagram.svg)}
              alt={
                FencedPictures.title(diagram.svg) ??
                `A Mermaid ${diagram.type.replace(/-v\d+$/, "")} diagram`
              }
              width={size?.width}
              height={size?.height}
            />
          ) : (
            <p className="console-note">Drawing the diagram…</p>
          )}
        </PictureFrame>
      )}
    </>
  );
}

/** A diagram shown as its text, under a note that says why. */
function AsText({ note, code }: { note: string; code: string }) {
  return (
    <div className="console-chat-picture">
      <p className="console-note">{note}</p>
      <CodeBlock code={code} language="mermaid" />
    </div>
  );
}

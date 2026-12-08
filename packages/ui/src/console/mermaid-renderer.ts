import type { MermaidSettings } from "./mermaid-theme";

/** As much of the Mermaid library as the chat calls. */
export interface MermaidLibrary {
  initialize(settings: MermaidSettings): void;
  parse(
    text: string,
    options: { suppressErrors: true },
  ): Promise<false | object>;
  render(
    id: string,
    text: string,
    container?: Element,
  ): Promise<{ svg: string; diagramType?: string }>;
}

/** A diagram Mermaid drew: its SVG and what kind of diagram it is, such as "flowchart-v2". */
export interface DrawnDiagram {
  svg: string;
  type: string;
}

/** Loads the library: a dynamic import, so the console pays for Mermaid only once a diagram appears. */
export type MermaidLoad = () => Promise<MermaidLibrary>;

/**
 * Draws Mermaid diagrams for the chat. The library is loaded the first
 * time a diagram is drawn, and one diagram is drawn at a time, because
 * Mermaid's settings are global. A diagram Mermaid cannot read is null,
 * so the chat shows its text instead.
 */
export class MermaidRenderer {
  /** Each draw in turn, so one diagram's settings never change under another's. */
  private static queue: Promise<unknown> = Promise.resolve();

  /**
   * The diagram as SVG, or null when Mermaid cannot read it. `id` names
   * the drawing, and `container` is where Mermaid measures its text.
   * `wanted` is asked when the draw's turn comes; a draw no view wants
   * any more is skipped as null, so it never holds up the ones after it.
   */
  static draw(
    text: string,
    id: string,
    settings: MermaidSettings,
    load: MermaidLoad,
    container?: Element,
    wanted: () => boolean = () => true,
  ): Promise<DrawnDiagram | null> {
    const drawn = MermaidRenderer.queue.then(() =>
      wanted()
        ? MermaidRenderer.drawNow(text, id, settings, load, container)
        : null,
    );
    // biome-ignore lint/plugin/@lekman/biome-config/promise-catch-fallback: the queue only waits for the draw to settle; the caller gets the rejection from the draw itself
    MermaidRenderer.queue = drawn.catch(() => undefined);
    return drawn;
  }

  /** One draw, once the one before it is done. */
  static async drawNow(
    text: string,
    id: string,
    settings: MermaidSettings,
    load: MermaidLoad,
    container?: Element,
  ): Promise<DrawnDiagram | null> {
    const mermaid = await load();
    mermaid.initialize(settings);
    if (!(await mermaid.parse(text, { suppressErrors: true }))) return null;
    try {
      const { svg, diagramType } = await mermaid.render(
        MermaidRenderer.safeId(id),
        text,
        container,
      );
      return { svg, type: diagramType ?? "diagram" };
    } catch (error) {
      console.warn("Mermaid could not draw a diagram it parsed", error);
      return null;
    }
  }

  /** An id Mermaid can use as an element id: letters, digits and hyphens, starting with a letter. */
  static safeId(id: string): string {
    return `mermaid-${id.replace(/[^A-Za-z0-9-]/g, "")}`;
  }
}

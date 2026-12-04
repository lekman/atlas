import type { LabelDraw, Vector } from "@atlas/starmap";

/** A label where it shows on the canvas. */
export interface PlacedLabel {
  id: string;
  kind: LabelDraw["kind"];
  text: string;
  detail: string;
  x: number;
  y: number;
  opacity: number;
}

/** Places a frame's labels on the canvas, beside and above the body they name. */
export class LabelPlaces {
  /** The labels that show, with their screen places; `project` gives null for a point off screen. */
  static place(
    labels: readonly LabelDraw[],
    project: (position: Vector) => { x: number; y: number } | null,
  ): PlacedLabel[] {
    return labels.flatMap((label) => {
      const at = project(label.position);
      return at
        ? [
            {
              id: label.id,
              kind: label.kind,
              text: label.text,
              detail: label.detail,
              x: at.x,
              y: at.y,
              opacity: label.opacity,
            },
          ]
        : [];
    });
  }

  /**
   * A label's key among the frame's labels: its kind and its id. Ids are
   * unique only within a kind; an agent may share its id with a client, and
   * two labels with one key would leave one behind on the screen.
   */
  static key(label: Pick<PlacedLabel, "kind" | "id">): string {
    return `${label.kind}:${label.id}`;
  }

  /** The CSS transform that puts a label's corner beside its point. */
  static transform(label: PlacedLabel): string {
    return `translate(${label.x.toFixed(1)}px, ${label.y.toFixed(1)}px) translate(14px, -130%)`;
  }
}

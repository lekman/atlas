import type { Ref } from "react";

/** Props of the Star Map's drawing surface. */
export type StarMapCanvasProps = Readonly<{
  /** Where the view keeps the canvas, to hand it to the renderer. */
  canvasRef: Ref<HTMLCanvasElement>;
  /** The accessible name of the picture. */
  label: string;
}>;

/**
 * The canvas the renderer draws the Star Map on: a named picture for
 * screen readers that fills its box. A click on it does nothing; the
 * reader grabs it to move the view, so the cursor is a hand. The page
 * never scrolls or zooms under a finger on it, and a drag selects no text.
 */
export function StarMapCanvas({ canvasRef, label }: StarMapCanvasProps) {
  return (
    <canvas
      ref={canvasRef}
      className="starmap-canvas"
      role="img"
      aria-label={label}
      style={{
        display: "block",
        width: "100%",
        height: "100%",
        touchAction: "none",
        userSelect: "none",
        cursor: "grab",
      }}
    />
  );
}

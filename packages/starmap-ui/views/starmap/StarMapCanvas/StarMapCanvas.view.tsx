import type { Ref } from "react";

/** Props of the Star Map's drawing surface. */
export type StarMapCanvasProps = Readonly<{
  /** Where the view keeps the canvas, to hand it to the renderer. */
  canvasRef: Ref<HTMLCanvasElement>;
  /** The accessible name of the picture. */
  label: string;
  /** Called with the point clicked, in pixels from the canvas's top left. */
  onPoint(x: number, y: number): void;
}>;

/**
 * The canvas the renderer draws the Star Map on: a named picture for
 * screen readers that fills its box, and reports where it was clicked.
 * The page never scrolls or zooms under a finger on it, so two fingers
 * can move the view.
 */
export function StarMapCanvas({
  canvasRef,
  label,
  onPoint,
}: StarMapCanvasProps) {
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
      }}
      onClick={(event) => {
        const box = event.currentTarget.getBoundingClientRect();
        onPoint(event.clientX - box.left, event.clientY - box.top);
      }}
    />
  );
}

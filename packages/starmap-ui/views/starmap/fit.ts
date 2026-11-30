/** Keeps a renderer sized to its canvas. */
export class CanvasFit {
  /**
   * Calls `onSize` with the canvas's size in CSS pixels and the device's
   * pixel ratio whenever the canvas changes size; returns the way to stop.
   */
  static observe(
    canvas: Element,
    onSize: (width: number, height: number, ratio: number) => void,
  ): () => void {
    const fit = new ResizeObserver(([entry]) => {
      if (entry)
        onSize(
          entry.contentRect.width,
          entry.contentRect.height,
          globalThis.devicePixelRatio ?? 1,
        );
    });
    fit.observe(canvas);
    return () => fit.disconnect();
  }
}

/** One second of drawing, as the reader's device managed it. */
export interface FrameReading {
  /** Frames drawn per second. */
  fps: number;
  /** The slowest frame in that second, in milliseconds. */
  slowest: number;
  /** The canvas in device pixels, and the pixel ratio it draws at. */
  width: number;
  height: number;
  ratio: number;
}

/**
 * Counts the frames the Star Map draws and, once a second, says how fast
 * and how evenly it drew, so a reader can measure their own device.
 */
export class FrameMeter {
  private start: number | null = null;
  private last: number | null = null;
  private frames = 0;
  private slowest = 0;

  /** Records a frame drawn at `at` milliseconds; returns a reading once a second has passed. */
  tick(
    at: number,
    size: { width: number; height: number; ratio: number },
  ): FrameReading | null {
    if (this.last !== null)
      this.slowest = Math.max(this.slowest, at - this.last);
    this.last = at;
    this.start ??= at;
    this.frames++;
    const elapsed = at - this.start;
    if (elapsed < 1000) return null;
    const reading = {
      fps: Math.round(((this.frames - 1) * 1000) / elapsed),
      slowest: Math.round(this.slowest),
      width: Math.round(size.width * size.ratio),
      height: Math.round(size.height * size.ratio),
      ratio: size.ratio,
    };
    this.start = at;
    this.frames = 1;
    this.slowest = 0;
    return reading;
  }

  /** A reading in words, as "60 fps, slowest 17 ms, 2560 × 1440 at 2×". */
  static words(reading: FrameReading): string {
    return `${reading.fps} fps, slowest ${reading.slowest} ms, ${reading.width} × ${reading.height} at ${reading.ratio}×`;
  }
}

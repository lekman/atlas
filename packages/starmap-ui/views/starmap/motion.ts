/** Whether the reader asked for less motion, from the browser's setting. */
export class Motion {
  /** True when `prefers-reduced-motion` is set; false where there is no browser to ask. */
  static reduced(
    media: Pick<typeof globalThis, "matchMedia"> | undefined = globalThis,
  ): boolean {
    return (
      media?.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false
    );
  }
}

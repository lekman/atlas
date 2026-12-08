import { type RefObject, useEffect, useLayoutEffect, useState } from "react";

/** How the console frame watches itself: its width, and how the reader last moved. */
export class FrameWatch {
  /**
   * Marks how the reader last moved: a click or tap, or the keyboard. Menus
   * move focus in code when they open and close, and the browser then draws
   * the outline even after a click; the outline is for keyboard readers, so
   * it shows only while they use the keyboard (see console.css).
   */
  static useInputMode(frame: RefObject<HTMLDivElement | null>) {
    useEffect(() => {
      const root = frame.current;
      if (!root) return;
      const pointer = () => root.setAttribute("data-input", "pointer");
      const keys = (event: KeyboardEvent) => {
        if (!event.metaKey && !event.ctrlKey && !event.altKey)
          root.setAttribute("data-input", "keyboard");
      };
      document.addEventListener("pointerdown", pointer, true);
      document.addEventListener("keydown", keys, true);
      return () => {
        document.removeEventListener("pointerdown", pointer, true);
        document.removeEventListener("keydown", keys, true);
      };
    }, [frame]);
  }

  /** The frame's own width, measured as it changes. */
  static useWidth(
    frame: RefObject<HTMLDivElement | null>,
    initial: number,
  ): number {
    const [width, setWidth] = useState(initial);
    useLayoutEffect(() => {
      const element = frame.current;
      if (!element) return;
      setWidth(element.getBoundingClientRect().width);
      if (typeof ResizeObserver === "undefined") return;
      const observer = new ResizeObserver(([entry]) => {
        if (entry) setWidth(entry.contentRect.width);
      });
      observer.observe(element);
      return () => observer.disconnect();
    }, [frame]);
    return width;
  }
}

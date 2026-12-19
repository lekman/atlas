// biome-ignore-all lint/plugin/@lekman/biome-config/logic-static-classes: baseline in architecture.json
import { type RefObject, useEffect, useLayoutEffect, useState } from "react";

import { ScreenFollow, type ScrollPlace } from "./screen-follow";

/** A box that scrolls: where it stands, and a scroll position that can be set. */
export type ScrollBox = ScrollPlace;

/**
 * Keeps a scrolled box at its newest content: the terminal screen, or the
 * chat. It follows while the reader is at the end, and waits once they
 * scroll up to read, so new content never pulls the text from under them.
 * Scrolled back to the end, it follows again; shown again after a look at
 * another view, it goes back to the end and follows, even after the reader
 * scrolled up.
 */
export class EndFollower {
  /** Whether the box keeps to its end. */
  following = true;
  /** Where this follower last scrolled the box to, so its own scroll is not read as the reader's. */
  #ownTop: number | null = null;
  #wasShown: boolean;

  /** `shown` is whether the box is on screen at the start. */
  constructor(shown: boolean) {
    this.#wasShown = shown;
  }

  /** After the content changed or the box was shown or hidden: back to the end when it should be. */
  update(box: ScrollBox, shown: boolean): void {
    if (shown && !this.#wasShown) this.following = true;
    this.#wasShown = shown;
    if (shown && this.following) this.toEnd(box);
  }

  /** After the box or its content changed size, as when the input under it grows or a tool call opens: a box that follows keeps its end in view. */
  resized(box: ScrollBox): void {
    if (this.following && box.clientHeight > 0) this.toEnd(box);
  }

  /** After a scroll: the reader's own scroll decides whether the box follows. */
  scrolled(box: ScrollBox, shown: boolean): void {
    // Its own scroll can arrive after the box grew, when it no longer looks like the end.
    if (!shown || box.scrollTop === this.#ownTop) return;
    this.#ownTop = null;
    this.following = ScreenFollow.atEnd(box);
  }

  /** Scrolls the box to its end. */
  toEnd(box: ScrollBox): void {
    box.scrollTop = ScreenFollow.end(box);
    this.#ownTop = box.scrollTop;
  }
}

/**
 * Follows the end of the box in `ref` as `content` changes, by
 * `EndFollower`'s rules. Returns the scroll handler to put on the box.
 */
export function useEndFollow(
  ref: RefObject<HTMLElement | null>,
  shown: boolean,
  content: unknown,
): () => void {
  const [follower] = useState(() => new EndFollower(shown));
  useLayoutEffect(() => {
    if (ref.current) follower.update(ref.current, shown);
  }, [content, shown, follower, ref]);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => follower.resized(el));
    observer.observe(el);
    // Content that grows inside the box, as a tool call opening, changes no size of the box itself.
    for (const child of Array.from(el.children)) observer.observe(child);
    return () => observer.disconnect();
  }, [follower, ref]);
  return () => {
    if (ref.current) follower.scrolled(ref.current, shown);
  };
}

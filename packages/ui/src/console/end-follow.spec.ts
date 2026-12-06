import { describe, expect, it } from "bun:test";

import { EndFollower, type ScrollBox } from "./end-follow";

const box = (scrollTop: number, scrollHeight = 1000): ScrollBox => ({
  scrollTop,
  clientHeight: 400,
  scrollHeight,
});

describe("EndFollower", () => {
  it("keeps to the end as content arrives", () => {
    const follower = new EndFollower(true);
    const b = box(0);
    follower.update(b, true);
    expect(b.scrollTop).toBe(600);
    b.scrollHeight = 1300;
    follower.update(b, true);
    expect(b.scrollTop).toBe(900);
  });

  it("waits once the reader scrolls up, and follows again at the end", () => {
    const follower = new EndFollower(true);
    const b = box(600);
    follower.toEnd(b);
    b.scrollTop = 200;
    follower.scrolled(b, true);
    expect(follower.following).toBe(false);
    b.scrollHeight = 1300;
    follower.update(b, true);
    expect(b.scrollTop).toBe(200);
    b.scrollTop = 900;
    follower.scrolled(b, true);
    expect(follower.following).toBe(true);
  });

  it("does not read its own scroll as the reader's, even after the box grew", () => {
    const follower = new EndFollower(true);
    const b = box(0);
    follower.toEnd(b);
    b.scrollHeight = 2000;
    follower.scrolled(b, true);
    expect(follower.following).toBe(true);
  });

  it("goes back to the end when shown again, after the reader scrolled up", () => {
    const follower = new EndFollower(true);
    const b = box(100);
    follower.scrolled(b, true);
    expect(follower.following).toBe(false);
    follower.update(b, false);
    follower.update(b, true);
    expect(follower.following).toBe(true);
    expect(b.scrollTop).toBe(600);
  });

  it("keeps a following box at its end when it is resized, and ignores a hidden one", () => {
    const follower = new EndFollower(true);
    const b = box(0);
    follower.resized(b);
    expect(b.scrollTop).toBe(600);
    const hidden = { scrollTop: 0, clientHeight: 0, scrollHeight: 1000 };
    follower.resized(hidden);
    expect(hidden.scrollTop).toBe(0);
  });
});

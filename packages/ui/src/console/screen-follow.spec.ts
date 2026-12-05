import { describe, expect, it } from "bun:test";

import { ScreenFollow } from "./screen-follow";

describe("ScreenFollow", () => {
  it("follows at the end, and a few pixels short of it", () => {
    expect(
      ScreenFollow.atEnd({
        scrollTop: 600,
        clientHeight: 400,
        scrollHeight: 1000,
      }),
    ).toBe(true);
    expect(
      ScreenFollow.atEnd({
        scrollTop: 580,
        clientHeight: 400,
        scrollHeight: 1000,
      }),
    ).toBe(true);
  });

  it("stops following once the reader scrolls up", () => {
    expect(
      ScreenFollow.atEnd({
        scrollTop: 300,
        clientHeight: 400,
        scrollHeight: 1000,
      }),
    ).toBe(false);
  });

  it("follows a screen shorter than its box", () => {
    expect(
      ScreenFollow.atEnd({
        scrollTop: 0,
        clientHeight: 400,
        scrollHeight: 200,
      }),
    ).toBe(true);
  });

  it("scrolls to the end of the content, never above the top", () => {
    expect(
      ScreenFollow.end({ scrollTop: 0, clientHeight: 400, scrollHeight: 1000 }),
    ).toBe(600);
    expect(
      ScreenFollow.end({ scrollTop: 0, clientHeight: 400, scrollHeight: 200 }),
    ).toBe(0);
  });
});

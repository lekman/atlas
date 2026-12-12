import { describe, expect, it } from "bun:test";

import { PullRequestMentions } from "./mentions";

const texts = (text: string) =>
  PullRequestMentions.find(text).map((m) => m.text);

describe("PullRequestMentions", () => {
  it("finds a reference with its owner and one without", () => {
    const [full, bare] = PullRequestMentions.find(
      "Merge halcyon-labs/yard-api#12, then yard.web#7.",
    );
    expect(full).toMatchObject({
      owner: "halcyon-labs",
      name: "yard-api",
      number: 12,
      text: "halcyon-labs/yard-api#12",
    });
    expect(bare).toMatchObject({ owner: null, name: "yard.web", number: 7 });
  });

  it("leaves out what is not a reference", () => {
    expect(texts("Item #12 and 2026#3")).toEqual([]);
    expect(texts("see https://github.com/a/b#12 and a@b/c#4")).toEqual([]);
    expect(
      texts("https://example.com/?ref=yard#12 then yard#13, ssh://h/x=a/b#2"),
    ).toEqual(["yard#13"]);
    expect(texts("yard#0 yard#12x yard#12#3 name.#4")).toEqual([]);
    expect(texts("(yard-api#12) and `yard#9`")).toEqual([
      "yard-api#12",
      "yard#9",
    ]);
  });

  it("splits text into words and references", () => {
    const parts = PullRequestMentions.split("Review yard#4 now");
    expect(parts[0]).toBe("Review ");
    expect(parts[1]).toMatchObject({ name: "yard", number: 4 });
    expect(parts[2]).toBe(" now");
    expect(PullRequestMentions.split("nothing here")).toEqual(["nothing here"]);
  });

  it("reads a whole reference, and keys it in lower case", () => {
    const only = PullRequestMentions.only(" Halcyon-Labs/Yard#3 ");
    expect(only && PullRequestMentions.key(only)).toBe("halcyon-labs/yard#3");
    expect(PullRequestMentions.only("yard#3 and yard#4")).toBeNull();
    expect(PullRequestMentions.only("see yard#3")).toBeNull();
  });

  it("stays fast on a long run of name characters", () => {
    const started = performance.now();
    PullRequestMentions.find(`${"a/".repeat(25_000)}${"b".repeat(50_000)}`);
    expect(performance.now() - started).toBeLessThan(200);
  });
});

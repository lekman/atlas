import { describe, expect, it } from "bun:test";

import { Links } from "./links";

describe("Links", () => {
  it("makes only http and https addresses into links", () => {
    expect(
      Links.parts(
        "See https://example.com/a and javascript:alert(1) or ftp://x",
      ),
    ).toEqual([
      { text: "See ", href: null },
      { text: "https://example.com/a", href: "https://example.com/a" },
      { text: " and javascript:alert(1) or ftp://x", href: null },
    ]);
    expect(Links.parts("http://a.test")).toEqual([
      { text: "http://a.test", href: "http://a.test" },
    ]);
  });

  it("keeps the sentence around an address out of the link, and brackets the address opened", () => {
    expect(Links.parts("See (https://example.com/runbook).")).toEqual([
      { text: "See (", href: null },
      {
        text: "https://example.com/runbook",
        href: "https://example.com/runbook",
      },
      { text: ").", href: null },
    ]);
    expect(
      Links.target("https://en.wikipedia.org/wiki/Atlas_(mythology),"),
    ).toBe("https://en.wikipedia.org/wiki/Atlas_(mythology)");
  });
});

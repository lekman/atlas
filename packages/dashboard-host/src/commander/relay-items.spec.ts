import { describe, expect, test } from "bun:test";
import { RelayItems } from "./relay-items";
import { CLIENTS } from "./tests/commander-fakes";

describe("RelayItems", () => {
  test("sends the queued item as the page queued it, cleaned", () => {
    expect(
      RelayItems.of(
        {
          customer: "kestrel",
          title: "  Plan the   depot move ",
          key: "KF-12",
          link: "https://tracker.example.test/KF-12",
          band: "today",
          day: "2026-12-11",
          done: true,
        },
        CLIENTS.names,
      ),
    ).toEqual({
      customer: "kestrel",
      title: "Plan the depot move",
      key: "KF-12",
      link: "https://tracker.example.test/KF-12",
      band: "today",
      day: "2026-12-11",
      done: false,
    });
  });

  test("leaves out a band it does not know and empty fields", () => {
    expect(
      RelayItems.of(
        { customer: "halcyon", title: "Review", band: "someday" },
        CLIENTS.names,
      ),
    ).toEqual({
      customer: "halcyon",
      title: "Review",
      key: null,
      link: null,
      band: null,
      day: null,
      done: false,
    });
  });

  test("refuses no item, an unknown client, no title and a link that is not https", () => {
    expect(() => RelayItems.of(null, CLIENTS.names)).toThrow(
      "the queued request has no item",
    );
    expect(() =>
      RelayItems.of({ customer: "acme", title: "x" }, CLIENTS.names),
    ).toThrow("unknown client");
    const words = "the queued item needs a title, and its link must be https";
    expect(() =>
      RelayItems.of({ customer: "other", title: " " }, CLIENTS.names),
    ).toThrow(words);
    expect(() =>
      RelayItems.of(
        { customer: "other", title: "x", link: "http://a" },
        CLIENTS.names,
      ),
    ).toThrow(words);
  });
});

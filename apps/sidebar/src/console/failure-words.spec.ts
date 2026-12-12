import { describe, expect, it } from "bun:test";

import { FailureWords } from "./failure-words";

const feed = (more: Partial<Parameters<typeof FailureWords.feed>[0]> = {}) => ({
  data: null,
  error: null,
  failure: null,
  ...more,
});

describe("FailureWords", () => {
  it("gives the host's own error first, and nothing once there is data", () => {
    expect(
      FailureWords.feed(
        feed({ error: { text: "The host is busy" } }),
        false,
        "the log",
      ),
    ).toBe("The host is busy");
    expect(
      FailureWords.feed(feed({ data: { items: [] } }), true, "the log"),
    ).toBeNull();
  });

  it("says a device that cannot reach the Mac needs the console opened there once", () => {
    const note = FailureWords.feed(
      feed({ failure: { code: "server_not_connected" } }),
      false,
      "the agent list",
    );
    expect(note).toStartWith(
      "The agent list comes from the dashboard server on your Mac.",
    );
  });

  it("describes any other failure, and says so when the read is late", () => {
    expect(
      FailureWords.feed(
        feed({ failure: { code: "upstream_error" } }),
        false,
        "the log",
      ),
    ).toContain("The dashboard server");
    expect(FailureWords.feed(feed(), true, "the log")).toBe(
      "The dashboard server hasn't answered yet. If this stays, its copy on this device may need updating to read the log.",
    );
    expect(FailureWords.feed(feed(), false, "the log")).toBeNull();
  });

  it("says a read is out of reach only when it failed and shows nothing", () => {
    const words = "The map comes from the Mac.";
    expect(
      FailureWords.orUnreachable(
        feed({ failure: { code: "not_granted" } }),
        words,
      ),
    ).toBe(words);
    expect(
      FailureWords.orUnreachable(
        feed({ failure: { code: "x" }, data: {} }),
        words,
      ),
    ).toBeNull();
    expect(
      FailureWords.orUnreachable(feed({ error: { text: "Busy" } }), words),
    ).toBe("Busy");
    expect(FailureWords.orUnreachable(feed(), words)).toBeNull();
  });

  it("gives a refusal's reason without its closing full stop", () => {
    expect(FailureWords.refused({ message: "The task is locked. " })).toBe(
      "The task is locked",
    );
    expect(FailureWords.refused(undefined)).toBe(
      "the dashboard host refused it",
    );
    expect(FailureWords.refused({ message: "" })).toBe(
      "the dashboard host refused it",
    );
  });

  it("says a refused line was not sent, and a lost answer may have been", () => {
    expect(
      FailureWords.notSent({ code: "tool_error", message: "The turn is on." }),
    ).toBe("Not sent: The turn is on.");
    expect(FailureWords.notSent({ code: "server_unavailable" })).toMatch(
      /^It may have been sent.*Check the screen/,
    );
    expect(FailureWords.notSent({ code: "timeout" })).toMatch(
      /^No answer came back in time.*Check the screen/,
    );
  });
  it("says a held message waits on someone typing and that nothing went", () => {
    expect(
      FailureWords.held("someone is typing in that terminal.", "press Retry"),
    ).toBe(
      "Waiting: someone is typing in that terminal. Nothing was sent; press Retry when they stop.",
    );
  });
});

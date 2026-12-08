import { describe, expect, it } from "bun:test";

import { CommanderFailures } from "./commander-failures";

describe("CommanderFailures.queued", () => {
  it("asks to allow the connector when it is not allowed", () => {
    for (const code of [
      "server_not_connected",
      "not_granted",
      "not_in_manifest",
    ])
      expect(CommanderFailures.queued({ code })).toContain(
        "allow the Cloudflare connector",
      );
  });

  it("names any other code", () => {
    expect(CommanderFailures.queued({ code: "timeout" })).toBe(
      "Not sent (timeout). Try again.",
    );
    expect(CommanderFailures.queued({})).toBe(
      "Not sent (unknown error). Try again.",
    );
  });
});

describe("CommanderFailures.refused", () => {
  it("goes to the inbox when the local server is not connected", () => {
    expect(
      CommanderFailures.refused({ code: "server_not_connected" }, "plan"),
    ).toEqual({ kind: "inbox" });
  });

  it("keeps an answer's record, failed, when the page may not answer", () => {
    const refusal = CommanderFailures.refused(
      { code: "not_in_manifest" },
      "answer",
    );
    expect(refusal.kind).toBe("failed");
  });

  it("drops any other request and shows an error when the page may not send", () => {
    const refusal = CommanderFailures.refused({ code: "not_granted" }, "plan");
    expect(refusal).toEqual({
      kind: "error",
      message:
        'Commander requests work in the Claude desktop app on your Mac, with the local "dashboard" server running.',
    });
  });

  it("quotes a tool error, and says when the server is older than the page", () => {
    expect(
      CommanderFailures.refused(
        { code: "tool_error", message: "no such task" },
        "plan",
      ),
    ).toEqual({ kind: "failed", summary: "Not sent: no such task" });
    expect(
      CommanderFailures.refused(
        { code: "tool_error", message: "unknown tool" },
        "answer",
      ),
    ).toEqual({
      kind: "failed",
      summary:
        "Not sent: unknown tool. The local server is older than this page: quit Claude (Cmd+Q) and reopen it.",
    });
  });

  it("cannot confirm a request that failed in any other way", () => {
    expect(CommanderFailures.refused({ code: "timeout" }, "status")).toEqual({
      kind: "failed",
      summary:
        "Couldn't confirm it was sent (timeout). Check Commander before sending again.",
    });
  });
});

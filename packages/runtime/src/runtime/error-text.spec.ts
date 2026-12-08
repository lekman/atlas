import { describe, expect, it } from "bun:test";

import { ErrorText } from "./error-text";

describe("ErrorText.unauthorised", () => {
  it("holds the codes that mean the connector is unusable here", () => {
    expect(ErrorText.unauthorised.has("not_granted")).toBe(true);
    expect(ErrorText.unauthorised.has("needs_reauth")).toBe(true);
    expect(ErrorText.unauthorised.has("server_unavailable")).toBe(false);
    expect(ErrorText.unauthorised.has("tool_error")).toBe(false);
  });
});

describe("ErrorText.describe", () => {
  it("names the server and what to do", () => {
    expect(ErrorText.describe({ code: "needs_reauth" }, "Tracker")).toBe(
      "Tracker needs reconnecting. Reconnect it in claude.ai Settings → Connectors.",
    );
  });

  it("says no details for a tool error without a message", () => {
    expect(ErrorText.describe({ code: "tool_error" }, "Tracker")).toBe(
      "Tracker reported an error: no details.",
    );
  });

  it("adds the message to an unexpected error when there is one", () => {
    expect(ErrorText.describe({ code: "upstream_error" }, "Tracker")).toBe(
      "Tracker returned an unexpected error.",
    );
    expect(
      ErrorText.describe(
        { code: "upstream_error", message: "boom" },
        "Tracker",
      ),
    ).toBe("Tracker returned an unexpected error: boom.");
  });
});

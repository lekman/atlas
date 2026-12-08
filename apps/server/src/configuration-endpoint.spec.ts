import { describe, expect, test } from "bun:test";

import { readEndpoint } from "./configuration-endpoint";

const read = (environment: Record<string, string | undefined>) =>
  readEndpoint(environment, "EXAMPLE_URL", "EXAMPLE_TOKEN_COMMAND");

describe("readEndpoint", () => {
  test("is undefined when neither variable is set", () => {
    expect(read({})).toBeUndefined();
  });

  test("reads the trimmed address and token command", () => {
    expect(
      read({
        EXAMPLE_URL: " https://tasks.test/mcp ",
        EXAMPLE_TOKEN_COMMAND: " printf token ",
      }),
    ).toEqual({ url: "https://tasks.test/mcp", tokenCommand: "printf token" });
  });

  test("refuses one without the other", () => {
    expect(() => read({ EXAMPLE_URL: "http://tasks.test" })).toThrow(
      "EXAMPLE_URL and EXAMPLE_TOKEN_COMMAND are set together",
    );
    expect(() => read({ EXAMPLE_TOKEN_COMMAND: "printf token" })).toThrow(
      "set together",
    );
  });

  test("refuses an address that is not http or https", () => {
    expect(() =>
      read({ EXAMPLE_URL: "ftp://tasks.test", EXAMPLE_TOKEN_COMMAND: "x" }),
    ).toThrow("EXAMPLE_URL must be an http or https address");
  });

  test("reads an upper-case scheme, and refuses an address with no host", () => {
    expect(
      read({
        EXAMPLE_URL: "HTTPS://tasks.test/mcp",
        EXAMPLE_TOKEN_COMMAND: "printf token",
      })?.url,
    ).toBe("HTTPS://tasks.test/mcp");
    expect(() =>
      read({ EXAMPLE_URL: "https://", EXAMPLE_TOKEN_COMMAND: "printf token" }),
    ).toThrow("must be an http or https address");
  });
});

import type { AgentQuestion } from "@atlas/core";
import { describe, expect, test } from "bun:test";

import { attempt, changed, refuse, reply } from "./mcp-reply";
import { EventRejected } from "./store";

const question = { id: "q-1", state: "open" } as AgentQuestion;

describe("reply and refuse", () => {
  test("reply writes the value as indented JSON", () => {
    expect(reply({ recorded: 3 })).toEqual({
      content: [{ type: "text", text: '{\n  "recorded": 3\n}' }],
    });
  });

  test("refuse is a tool error with the message as its text", () => {
    expect(refuse("no agent nobody")).toEqual({
      content: [{ type: "text", text: "no agent nobody" }],
      isError: true,
    });
  });
});

describe("changed", () => {
  test("replies with the question's id and state", () => {
    expect(changed({ question })).toEqual(
      reply({ questionId: "q-1", state: "open" }),
    );
  });

  test("uses the shape it is given", () => {
    expect(changed({ question }, ({ id }) => ({ id }))).toEqual(
      reply({ id: "q-1" }),
    );
  });

  test("refuses with the refusal's message", () => {
    expect(
      changed({ refusal: { reason: "invalid", message: "not open" } }),
    ).toEqual(refuse("not open"));
  });
});

describe("attempt", () => {
  test("returns what the write returns", () => {
    expect(attempt(() => reply(1))).toEqual(reply(1));
  });

  test("turns a refused event into a tool error", () => {
    expect(
      attempt(() => {
        throw new EventRejected("portal already exists", "conflict");
      }),
    ).toEqual(refuse("portal already exists"));
  });

  test("throws any other error on", () => {
    expect(() =>
      attempt(() => {
        throw new Error("disk full");
      }),
    ).toThrow("disk full");
  });
});

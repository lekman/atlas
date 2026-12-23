import { expect, test } from "bun:test";

import { MessageStartup } from "./messages";

test("answers go through the tasks server only when it is set", () => {
  expect(MessageStartup.options({})).toEqual({});
  const messages = { url: "http://127.0.0.1:1", tokenCommand: "echo x" };
  expect(MessageStartup.options({ messages }).messages).toBeDefined();
});

test("new questions go to Commander unless another session or off is set", () => {
  expect(MessageStartup.relayTo({})).toBe("commander");
  expect(MessageStartup.relayTo({ ATLAS_QUESTIONS_TO: "reviewer" })).toBe(
    "reviewer",
  );
  expect(MessageStartup.relayTo({ ATLAS_QUESTIONS_TO: "off" })).toBeUndefined();
});

test("the messages carry the session told about new questions", () => {
  const messages = { url: "http://127.0.0.1:1", tokenCommand: "echo x" };
  const relayOf = (environment: Record<string, string | undefined>) =>
    (
      MessageStartup.options({ messages }, environment).messages as
        | { relayTo?: string }
        | undefined
    )?.relayTo;
  expect(relayOf({})).toBe("commander");
  expect(relayOf({ ATLAS_QUESTIONS_TO: "reviewer" })).toBe("reviewer");
  expect(relayOf({ ATLAS_QUESTIONS_TO: "off" })).toBeUndefined();
  expect(
    MessageStartup.options({}, { ATLAS_QUESTIONS_TO: "reviewer" }),
  ).toEqual({});
});

import { expect, test } from "bun:test";

import { MessageStartup } from "./messages";

test("answers go through the tasks server only when it is set", () => {
  expect(MessageStartup.options({})).toEqual({});
  const messages = { url: "http://127.0.0.1:1", tokenCommand: "echo x" };
  expect(MessageStartup.options({ messages }).messages).toBeDefined();
});

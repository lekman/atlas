import { expect, spyOn, test } from "bun:test";

import { log } from "./log";

test("log writes the time first, then the words", () => {
  const spy = spyOn(console, "log").mockImplementation(() => undefined);
  log("reported", "agent-1");
  const [at, ...rest] = spy.mock.calls[0] as unknown[];
  spy.mockRestore();
  expect(Number.isNaN(Date.parse(String(at)))).toBe(false);
  expect(rest).toEqual(["reported", "agent-1"]);
});

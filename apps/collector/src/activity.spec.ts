import { expect, spyOn, test } from "bun:test";
import type { SessionReport } from "@atlas/collector";

import { sendActivity } from "./activity";

test("a dry run logs the reading and calls nothing", async () => {
  const spy = spyOn(console, "log").mockImplementation(() => undefined);
  const fetchSpy = spyOn(globalThis, "fetch");
  const report = {
    status: "running",
    activity: "editing",
    contextTokens: 1200,
  } as unknown as SessionReport;
  await sendActivity("agent-1", report, new Date(), false);
  const words = spy.mock.calls[0]?.slice(1);
  spy.mockRestore();
  expect(fetchSpy).not.toHaveBeenCalled();
  fetchSpy.mockRestore();
  expect(words).toEqual(["would report activity", "agent-1", "editing", 1200]);
});

import { expect, test } from "bun:test";

import { ConnectorStartup } from "./connectors";

test("connectors are off unless they are switched on", () => {
  expect(ConnectorStartup.create({ connectors: false })).toBeUndefined();
  // Jira has no tools of its own, so the pages are not told of it.
  expect(ConnectorStartup.create({ connectors: true })?.names).toEqual([
    "GitHub",
    "Microsoft 365",
    "monday.com",
  ]);
});

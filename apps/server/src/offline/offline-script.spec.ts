import { expect, test } from "bun:test";

import { OfflineScript } from "./offline-script";

test("serves one plain script that a browser can run as a worker", async () => {
  const response = await OfflineScript.serve();
  expect(response.headers.get("content-type")).toContain("text/javascript");
  const script = await response.text();
  expect(script).toContain("atlas-offline");
  expect(script).not.toMatch(/^\s*(import|export)\b/m);
  expect(() => new Function(script)).not.toThrow();
});

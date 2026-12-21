import { expect, test } from "bun:test";
import { homedir } from "node:os";
import { join } from "node:path";

import { projectDir } from "./sessions";

test("projectDir names the folder the way Claude Code does", () => {
  expect(projectDir("/Users/a/Repo/x.y")).toBe(
    join(homedir(), ".claude", "projects", "-Users-a-Repo-x-y"),
  );
});

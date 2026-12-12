import { describe, expect, test } from "bun:test";
import { ToolList } from "./tool-list";

describe("ToolList", () => {
  test("lists the Python host's 35 tools, each with a closed input schema", () => {
    const tools = ToolList.all();
    expect(tools).toHaveLength(35);
    expect(new Set(tools.map((t) => t.name)).size).toBe(35);
    for (const tool of tools) {
      expect(tool.inputSchema.type).toBe("object");
      expect(tool.inputSchema.additionalProperties).toBe(false);
      expect(tool.title.length).toBeGreaterThan(0);
    }
    expect(tools[0]?.name).toBe("herdr_agents");
    expect(tools.at(-1)?.name).toBe("sync_now");
  });

  test("a relay lists Commander's four tools only", () => {
    expect(ToolList.offered(true).map((t) => t.name)).toEqual([
      "commander_send",
      "commander_plan",
      "commander_requests",
      "commander_answer",
    ]);
    expect(ToolList.offered(false)).toHaveLength(35);
    expect(ToolList.relays("worklist")).toBe(false);
  });
});

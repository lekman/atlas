// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import { describe, expect, test } from "bun:test";

import { sidebarTools } from "./harness-tools-sidebar";

type Tool = (args?: Record<string, unknown>) => Record<string, unknown>;
const stand = (window: Record<string, unknown>) =>
  new Function("window", `const tools = {${sidebarTools}\n};\nreturn tools;`)(
    window,
  ) as Record<string, Tool>;

describe("the sidebar's stand-in tools", () => {
  test("answer the worklist, and mark the first task done", () => {
    const tools = stand({});
    const list = tools["host:dashboard/worklist"]!().structuredContent as {
      items: Array<{ ref?: string; done?: boolean }>;
    };
    expect(list.items.map((t) => t.ref)).toEqual([
      "db:1",
      "db:2",
      "db:3",
      undefined,
    ]);
    const done = tools["host:dashboard/task_done"]!().structuredContent as {
      tasks: typeof list;
    };
    expect(done.tasks.items.find((t) => t.ref === "db:1")?.done).toBe(true);
  });

  test("follow the page's switches", () => {
    const claimed = stand({ __claimed: true })["host:dashboard/worklist"]!()
      .structuredContent as { items: Array<{ claimedBy?: string }> };
    expect(claimed.items[1]?.claimedBy).toBe("ops desk");
    const slow = stand({ __slowPrs: true })["host:dashboard/task_prs"]!();
    expect(slow).toBeInstanceOf(Promise);
  });

  test("answer the connectors with invented data", () => {
    const tools = stand({});
    expect(tools["GitHub/get_me"]!()).toEqual({
      payload: { login: "harness" },
    });
    expect(
      Object.keys(tools).some((name) => name.startsWith("monday.com/")),
    ).toBe(true);
  });
});

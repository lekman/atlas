import { describe, expect, it } from "bun:test";
import type { WorkItem } from "@atlas/ui/sidebar";

import { probe, settle } from "./tests/probe";
import { stubActions, stubCommander } from "./tests/stubs";
import { useTaskMenu } from "./useTaskMenu";

const task: WorkItem = {
  ref: "db:1",
  title: "Move the depot alerts",
  customer: "kestrel",
};

describe("useTaskMenu", () => {
  it("wires each item to the task actions and Commander", async () => {
    const actions = stubActions();
    const commander = stubCommander();
    const menu = probe(() =>
      useTaskMenu(commander, actions, { kind: "live" }, "today"),
    );
    for (const item of menu.actionsFor(task))
      if (item.label !== "Copy reference") item.onSelect?.();
    await settle();
    expect(actions.did).toEqual([
      "task_done db:1",
      "task_move db:1 tomorrow",
      "task_move db:1 backlog",
    ]);
    expect(commander.sent).toEqual(["status db:1", "execute db:1"]);
    expect(menu.note).toBeNull();
  });

  it("notes a relay that is not live under the menu", () => {
    const menu = probe(() =>
      useTaskMenu(stubCommander(), stubActions(), { kind: "stored" }, "today"),
    );
    expect(menu.footerFor(task)).toBe(
      "The relay is not live, so changes wait for the Mac mini.",
    );
  });
});

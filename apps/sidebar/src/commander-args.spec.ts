import { describe, expect, it } from "bun:test";
import type { WaitingItem, WorkItem } from "@atlas/ui/sidebar";

import { CommanderArgs } from "./commander-args";

const task: WorkItem = {
  ref: "tasks/42",
  title: "Depot alerts",
  customer: "halcyon",
  key: "HAL-7",
};

describe("CommanderArgs", () => {
  it("makes ids that start with dash- and differ", () => {
    const a = CommanderArgs.id();
    expect(a).toStartWith("dash-");
    expect(CommanderArgs.id()).not.toBe(a);
  });

  it("carries a task with null for what it lacks", () => {
    expect(CommanderArgs.item(task)).toEqual({
      customer: "halcyon",
      title: "Depot alerts",
      key: "HAL-7",
      link: null,
      band: null,
      day: null,
    });
  });

  it("builds send and plan arguments for a task", () => {
    expect(CommanderArgs.send(task, "execute", "dash-1")).toEqual({
      ref: "tasks/42",
      action: "execute",
      id: "dash-1",
      item: CommanderArgs.item(task),
    });
    expect(CommanderArgs.plan(task, "dash-1")).toEqual({
      id: "dash-1",
      ref: "tasks/42",
      item: CommanderArgs.item(task),
    });
  });

  it("builds plan arguments for a tracker item, with empty strings for what it lacks", () => {
    expect(
      CommanderArgs.tracker(
        {
          system: "github",
          key: "42",
          title: "Depot alerts",
          customer: "halcyon",
        },
        "dash-1",
      ),
    ).toEqual({
      id: "dash-1",
      system: "github",
      key: "42",
      customer: "halcyon",
      title: "Depot alerts",
      url: "",
      status: "",
      priority: "",
    });
  });

  it("cuts an answer to size and leaves out empty parts", () => {
    const ask = {
      kind: "task",
      ref: "tasks/42",
      ask: "x".repeat(400),
    } satisfies WaitingItem;
    const args = CommanderArgs.answer(
      ask,
      "tasks/42",
      { choice: "y".repeat(300), text: "Go ahead" },
      "dash-1",
    );
    expect(args).toEqual({
      id: "dash-1",
      ref: "tasks/42",
      ask: { kind: "task", ref: "tasks/42", ask: "x".repeat(300) },
      answer: { choice: "y".repeat(200), text: "Go ahead" },
    });
  });

  it("cuts the ask by code points, as the host does, so an emoji is not split", () => {
    const ask = {
      kind: "task",
      ref: "tasks/42",
      ask: `🚚${"x".repeat(299)}`,
    } satisfies WaitingItem;
    const args = CommanderArgs.answer(
      ask,
      "tasks/42",
      { text: "Go" },
      "dash-2",
    );
    expect((args.ask as { ask: string }).ask).toBe(ask.ask);
  });
});

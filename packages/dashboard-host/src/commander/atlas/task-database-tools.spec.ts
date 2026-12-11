import { describe, expect, test } from "bun:test";
import { FakeTasks } from "../tests/commander-fakes";
import { TaskDatabaseTools } from "./task-database-tools";

describe("TaskDatabaseTools.hostStats", () => {
  test("asks host_stat_list and names each host's client by the page's key", async () => {
    const tasks = new FakeTasks(undefined, () => ({
      hosts: [
        { host: "mini", clientId: "halcyon-labs" },
        { host: "spare", clientId: "gone" },
      ],
    }));
    const got = await new TaskDatabaseTools(tasks).hostStats({
      host: "mini",
      from: "2026-12-10T00:00:00Z",
      to: "",
    });
    expect(tasks.calls).toEqual([
      {
        tool: "host_stat_list",
        args: { host: "mini", from: "2026-12-10T00:00:00Z" },
      },
    ]);
    expect(got).toEqual({
      hosts: [
        { host: "mini", clientId: "halcyon-labs", customer: "halcyon" },
        { host: "spare", clientId: "gone", customer: "other" },
      ],
    });
  });

  test("refuses a time that is not ISO, and works only with tasks.json", async () => {
    const tools = new TaskDatabaseTools(new FakeTasks());
    await expect(tools.hostStats({ to: "today" })).rejects.toThrow(
      "to must be an ISO time",
    );
    await expect(
      new TaskDatabaseTools(new FakeTasks(null)).hostStats({}),
    ).rejects.toThrow("tasks.json isn't in _Dashboard Sync");
  });
});

describe("TaskDatabaseTools.agentMessage", () => {
  test("sends the message through the relay", async () => {
    const tasks = new FakeTasks(undefined, () => ({ id: "m-1" }));
    const got = await new TaskDatabaseTools(tasks).agentMessage({
      to: " scout ",
      clientId: "halcyon-labs",
      text: " Ship it ",
    });
    expect(tasks.calls).toEqual([
      {
        tool: "message_send",
        args: {
          by: "Dashboard",
          to: "scout",
          clientId: "halcyon-labs",
          text: "Ship it",
        },
      },
    ]);
    expect(got).toEqual({ sent: true, to: "scout", nudge: false, id: "m-1" });
  });

  test("sends the standard nudge when asked with no text", async () => {
    const tasks = new FakeTasks(undefined, () => "sent");
    const got = await new TaskDatabaseTools(tasks).agentMessage({
      to: "scout",
      clientId: "c",
      nudge: true,
    });
    expect(tasks.calls[0]?.args.text).toBe(TaskDatabaseTools.NUDGE);
    expect(TaskDatabaseTools.NUDGE).toStartWith(
      "Nudge from Tobias, sent from Atlas: what's your status?",
    );
    expect(got).toEqual({ sent: true, to: "scout", nudge: true, id: null });
  });

  test("refuses a message without a name, a client or words", async () => {
    const tools = new TaskDatabaseTools(new FakeTasks());
    await expect(
      tools.agentMessage({ to: "scout", clientId: "c" }),
    ).rejects.toThrow("a message needs to, clientId and text (or nudge)");
    await expect(
      new TaskDatabaseTools(new FakeTasks(null)).agentMessage({}),
    ).rejects.toThrow("tasks.json isn't set up");
  });
});

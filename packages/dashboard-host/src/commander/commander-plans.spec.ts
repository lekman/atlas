import { describe, expect, test } from "bun:test";
import { CommanderPlans } from "./commander-plans";
import { CommanderRequests } from "./commander-requests";
import { FakePorts } from "./tests/commander-fakes";

const plans = (fakes: FakePorts) => {
  const ports = fakes.ports();
  return new CommanderPlans(ports, new CommanderRequests(ports));
};

describe("CommanderPlans.plan", () => {
  test("asks Commander to route a tracker item, with its source", async () => {
    const fakes = new FakePorts();
    const got = await plans(fakes).plan({
      system: "jira",
      key: "HL-42",
      customer: "halcyon",
      title: " Audit   the logs ",
      url: "https://tracker.example.test/HL-42",
      status: "To Do",
      priority: "High",
    });
    expect(fakes.commander.sent[0]?.body).toEqual({
      id: "dash-0f0e0d0c-0b0a-4908-8706-050403020100",
      action: "plan",
      client: "Halcyon Labs",
      title: "Audit the logs",
      key: "HL-42",
      link: "https://tracker.example.test/HL-42",
      ref: "jira:HL-42",
      requestedAt: "2026-12-11T09:30:00Z",
      source: {
        system: "jira",
        key: "HL-42",
        url: "https://tracker.example.test/HL-42",
        status: "To Do",
        priority: "High",
      },
    });
    expect(got.request).toMatchObject({
      action: "plan",
      ref: "jira:HL-42",
      title: "Audit the logs",
    });
  });

  test("checks each tracker's key form", async () => {
    const fakes = new FakePorts();
    const words =
      "system must be monday, jira or github, with a key in that tracker's form";
    for (const [system, key] of [
      ["monday", "ADX-12"],
      ["jira", "hl-1"],
      ["github", "kestrel/depot"],
      ["trello", "x"],
    ])
      await expect(
        plans(fakes).plan({ system, key, customer: "other" }),
      ).rejects.toThrow(words);
    for (const [system, key] of [
      ["monday", "ADX-123"],
      ["github", "kestrel/depot#4"],
      ["github", "#4"],
    ])
      await plans(fakes).plan({ system, key, customer: "other" });
    expect(fakes.commander.sent).toHaveLength(3);
  });

  test("refuses an unknown client and a link that is not https", async () => {
    const fakes = new FakePorts();
    await expect(
      plans(fakes).plan({ system: "jira", key: "HL-1", customer: "acme" }),
    ).rejects.toThrow("unknown client");
    await expect(
      plans(fakes).plan({
        system: "jira",
        key: "HL-1",
        customer: "halcyon",
        url: "http://x",
      }),
    ).rejects.toThrow("url must be https");
  });

  test("plans a worklist item instead when given a ref", async () => {
    const fakes = new FakePorts();
    fakes.items = [
      { ref: "db:t-1", customer: "kestrel", title: "Count pallets" },
    ];
    await plans(fakes).plan({ ref: "db:t-1" });
    expect(fakes.commander.sent[0]?.body).toMatchObject({
      client: "Kestrel Freight",
      source: null,
    });
  });
});

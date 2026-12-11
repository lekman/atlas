import { describe, expect, test } from "bun:test";
import { CommanderTriage } from "./commander-triage";
import { CLIENTS, FakePorts } from "./tests/commander-fakes";

const triage = (fakes: FakePorts) => new CommanderTriage(fakes.ports());

describe("CommanderTriage.request", () => {
  test("sends every open, ungraded task database item, and counts them", async () => {
    const fakes = new FakePorts();
    fakes.items = [
      {
        ref: "db:t-1",
        customer: "halcyon",
        title: "One",
        key: "HL-1",
        details: null,
      },
      { ref: "db:t-2", customer: "acme", title: "Two" },
      { ref: "db:t-3", done: true },
      { ref: "db:t-4", quadrant: "Q1" },
      { ref: "vault:t-5" },
    ];
    fakes.commander.answer = () => ({
      id: "dash-0f0e0d0c-0b0a-4908-8706-050403020100",
      action: "triage",
      state: "done",
    });
    const got = await triage(fakes).request({});
    expect(fakes.commander.sent[0]?.body).toMatchObject({
      action: "triage",
      client: "All systems",
      title: "Triage 2 ungraded tasks",
      ref: "triage",
      items: [
        {
          ref: "db:t-1",
          title: "One",
          customer: "Halcyon Labs",
          key: "HL-1",
          details: null,
        },
        {
          ref: "db:t-2",
          title: "Two",
          customer: "acme",
          key: null,
          details: null,
        },
      ],
    });
    expect(got.request).toMatchObject({
      state: "done",
      ref: "triage",
      count: 2,
    });
    expect(got.request).not.toHaveProperty("suggestions");
    expect(Object.keys(got.request as object).slice(-4)).toEqual([
      "ref",
      "title",
      "requestedAt",
      "count",
    ]);
  });

  test("refuses when nothing is left to grade, and on a relay", async () => {
    await expect(triage(new FakePorts()).request({})).rejects.toThrow(
      "nothing to triage: every open task has a value and an effort",
    );
    const relay = new FakePorts();
    relay.relayOnly = true;
    await expect(triage(relay).request({})).rejects.toThrow(
      "triage needs the dashboard host on a Mac, with the task database",
    );
  });

  test("names one task in the singular", async () => {
    const fakes = new FakePorts();
    fakes.items = [{ ref: "db:t-1" }];
    expect((await triage(fakes).request({})).request).toMatchObject({
      title: "Triage 1 ungraded task",
    });
  });

  test("names a task's client as Commander shows it", () => {
    expect(
      CommanderTriage.item({ ref: "db:x", customer: "kestrel" }, CLIENTS.names),
    ).toEqual({
      ref: "db:x",
      title: null,
      customer: "Kestrel Freight",
      key: null,
      details: null,
    });
  });
});

import { describe, expect, test } from "bun:test";
import { CommanderRequests } from "./commander-requests";
import { FakePorts } from "./tests/commander-fakes";

const ID = "dash-0123456789ab";
const ITEM = {
  ref: "db:t-1",
  customer: "halcyon",
  title: "Rotate the staging keys",
  key: "HL-7",
  link: "https://tracker.example.test/HL-7",
  band: "today",
  day: "2026-12-11",
};

const requests = (fakes: FakePorts) => new CommanderRequests(fakes.ports());

describe("CommanderRequests.send", () => {
  test("sends the worklist item as it is now, and answers with Commander's record over it", async () => {
    const fakes = new FakePorts();
    fakes.items = [{ ...ITEM, meeting: true }, ITEM];
    fakes.commander.answer = () => ({
      id: ID,
      state: "dispatched",
      worker: "scout",
      summary: "",
    });
    const got = await requests(fakes).send({
      action: "execute",
      ref: "db:t-1",
      id: ID,
    });
    expect(fakes.commander.sent).toEqual([
      {
        method: "POST",
        path: "/requests",
        body: {
          id: ID,
          action: "execute",
          client: "Halcyon Labs",
          title: "Rotate the staging keys",
          key: "HL-7",
          link: "https://tracker.example.test/HL-7",
          band: "today",
          day: "2026-12-11",
          ref: "db:t-1",
          requestedAt: "2026-12-11T09:30:00Z",
        },
      },
    ]);
    // Commander's record names no action, so it reads as "status" and replaces "execute", as in Python.
    expect(got).toEqual({
      ok: true,
      request: {
        id: ID,
        action: "status",
        state: "dispatched",
        summary: "",
        worker: "scout",
        updatedAt: "2026-12-11T09:30:00Z",
        ref: "db:t-1",
        title: "Rotate the staging keys",
        requestedAt: "2026-12-11T09:30:00Z",
      },
    });
  });

  test("makes an id, names an unknown client Other, and sends missing fields as null", async () => {
    const fakes = new FakePorts();
    fakes.items = [{ ref: "r", customer: "acme", title: "x" }];
    const got = await requests(fakes).send({ action: "status", ref: "r" });
    const body = fakes.commander.sent[0]?.body as Record<string, unknown>;
    expect(body.id).toBe("dash-0f0e0d0c-0b0a-4908-8706-050403020100");
    expect(body.client).toBe("Other");
    expect(body.key).toBeNull();
    expect((got.request as { state: string }).state).toBe("received");
  });

  test("refuses a wrong action, an item no longer there, and a ticked one", async () => {
    const fakes = new FakePorts();
    fakes.items = [{ ...ITEM, done: true }];
    await expect(requests(fakes).send({ action: "plan" })).rejects.toThrow(
      "action must be status or execute",
    );
    await expect(
      requests(fakes).send({ action: "status", ref: "db:gone" }),
    ).rejects.toThrow(
      "that item isn't in Dashboard.md as synced; it may have been edited. Refresh and try again",
    );
    await expect(
      requests(fakes).send({ action: "status", ref: "db:t-1" }),
    ).rejects.toThrow("that item is already ticked in Dashboard.md");
  });

  test("a relay sends the item the page queued, and never reads the worklist", async () => {
    const fakes = new FakePorts();
    fakes.relayOnly = true;
    await requests(fakes).send({
      action: "status",
      ref: "db:t-9",
      item: { customer: "kestrel", title: "Count pallets" },
    });
    expect(fakes.commander.sent[0]?.body).toMatchObject({
      client: "Kestrel Freight",
      title: "Count pallets",
      ref: "db:t-9",
    });
  });
});

describe("CommanderRequests.planItem", () => {
  test("asks Commander to plan an item with no details page", async () => {
    const fakes = new FakePorts();
    fakes.items = [ITEM];
    await requests(fakes).planItem({ ref: "db:t-1", id: ID });
    expect(fakes.commander.sent[0]?.body).toMatchObject({
      action: "plan",
      source: null,
      ref: "db:t-1",
    });
  });

  test("refuses an item that is gone, done, or already has a details page", async () => {
    const fakes = new FakePorts();
    fakes.items = [
      { ...ITEM, ref: "a", done: true },
      { ...ITEM, ref: "b", details: "Details/b.md" },
    ];
    await expect(requests(fakes).planItem({ ref: "c" })).rejects.toThrow(
      "that item isn't in the worklist as synced; it may have changed. Refresh and try again",
    );
    await expect(requests(fakes).planItem({ ref: "a" })).rejects.toThrow(
      "that item is already done",
    );
    await expect(requests(fakes).planItem({ ref: "b" })).rejects.toThrow(
      "that item already has a details page",
    );
  });
});

describe("CommanderRequests.requests", () => {
  test("reads the requests since a time, cleaned, with the time quoted as urllib quotes it", async () => {
    const fakes = new FakePorts();
    fakes.commander.answer = () => ({ requests: [{ id: ID }, { id: "nope" }] });
    const got = await requests(fakes).requests({
      since: "2026-12-11T09:30:00+01:00",
    });
    expect(fakes.commander.sent[0]?.path).toBe(
      "/requests?since=2026-12-11T09%3A30%3A00%2B01%3A00",
    );
    expect((got.items as unknown[]).length).toBe(1);
  });

  test("refuses a since that is not an ISO time", async () => {
    await expect(
      requests(new FakePorts()).requests({ since: "yesterday" }),
    ).rejects.toThrow("since must be an ISO time");
  });

  test("quotes as urllib.parse.quote: slashes stay", () => {
    expect(CommanderRequests.quote("a/b c+(d)")).toBe("a/b%20c%2B%28d%29");
  });
});

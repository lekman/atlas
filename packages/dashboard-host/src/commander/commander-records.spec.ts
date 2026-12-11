import { describe, expect, test } from "bun:test";
import { CommanderRecords } from "./commander-records";

const ID = "dash-0123456789ab";

describe("CommanderRecords.record", () => {
  test("keeps only the fields the page shows, cleaned", () => {
    expect(
      CommanderRecords.record({
        id: ID,
        action: "execute",
        state: "dispatched",
        summary: "  Sent  to\nthe Halcyon Labs   worker ",
        worker: "scout",
        updatedAt: "2026-12-11T09:30:00Z",
        secret: "left out",
      }),
    ).toEqual({
      id: ID,
      action: "execute",
      state: "dispatched",
      summary: "Sent to the Halcyon Labs worker",
      worker: "scout",
      updatedAt: "2026-12-11T09:30:00Z",
      options: null,
    });
  });

  test("refuses what is not a request the page made", () => {
    for (const raw of [
      null,
      [],
      "dash-0123456789ab",
      { id: "dash-short" },
      { id: "req-0123456789" },
    ])
      expect(CommanderRecords.record(raw)).toBeNull();
  });

  test("reads an unknown action as status and an unknown state as received", () => {
    const got = CommanderRecords.record({
      id: ID,
      action: "dance",
      state: "sleeping",
      worker: "",
    });
    expect(got).toMatchObject({
      action: "status",
      state: "received",
      summary: "",
      worker: null,
      updatedAt: null,
    });
  });

  test("gives a triage request its ref and checked suggestions", () => {
    const got = CommanderRecords.record({
      id: ID,
      action: "triage",
      suggestions: [
        { ref: "db:t-1", value: "high", effort: "S", why: " ships   first " },
        { ref: "t-2", value: "high", effort: "S" },
        { ref: "db:t-3", value: "huge", effort: "S" },
        { ref: "db:t-4", value: "low", effort: "XXL" },
      ],
    });
    expect(got?.ref).toBe("triage");
    expect(got?.suggestions).toEqual([
      { ref: "db:t-1", value: "high", effort: "S", why: "ships first" },
    ]);
  });

  test("allows one last newline after an id, as Python's $ does", () => {
    expect(CommanderRecords.REQUEST_ID.test(`${ID}\n`)).toBe(true);
    expect(CommanderRecords.ISO.test("2026-12-11T09:30:00Z\n")).toBe(true);
    expect(CommanderRecords.ISO.test("2026-12-11T09:30+01:00")).toBe(true);
    expect(CommanderRecords.ISO.test("2026-12-11 09:30")).toBe(false);
  });
});

describe("CommanderRecords.askOptions", () => {
  test("keeps four options with a label, AskUserQuestion style", () => {
    const got = CommanderRecords.askOptions([
      { label: " Ship  it ", description: "now", recommended: true },
      { label: "  " },
      "no",
      { label: "Wait", recommended: "yes" },
      { label: "Ask Kestrel Freight" },
      { label: "Fifth" },
    ]);
    expect(got).toEqual([
      { label: "Ship it", description: "now", recommended: true },
      { label: "Wait" },
    ]);
    expect(CommanderRecords.askOptions([])).toBeNull();
    expect(CommanderRecords.askOptions("a")).toBeNull();
  });
});

describe("CommanderRecords.outcome", () => {
  test("lays Commander's record over the request, without its empty fields, then the kept ones", () => {
    const base = {
      id: ID,
      action: "status",
      state: "received",
      summary: "",
      worker: null,
      updatedAt: "t0",
    };
    const got = CommanderRecords.outcome(
      base,
      { id: ID, state: "asked", summary: "", worker: "scout" },
      { ref: "db:t-1" },
    );
    expect(got).toEqual({
      id: ID,
      action: "status",
      state: "asked",
      summary: "",
      worker: "scout",
      updatedAt: "t0",
      ref: "db:t-1",
    });
    expect(CommanderRecords.outcome(base, null, {})).toEqual(base);
  });
});

describe("CommanderRecords.rows and requestId", () => {
  test("reads a list, or {requests}, or {items}", () => {
    expect(CommanderRecords.rows([1])).toEqual([1]);
    expect(CommanderRecords.rows({ requests: [2], items: [3] })).toEqual([2]);
    expect(CommanderRecords.rows({ requests: [], items: [3] })).toEqual([3]);
    expect(CommanderRecords.rows(null)).toEqual([]);
    expect(() => CommanderRecords.rows("text")).toThrow(
      "'str' object has no attribute 'get'",
    );
  });

  test("keeps the page's id or makes one", () => {
    const identifiers = { uuid: () => "u-1" };
    expect(CommanderRecords.requestId(ID, identifiers)).toBe(ID);
    expect(CommanderRecords.requestId("x", identifiers)).toBe("dash-u-1");
  });
});

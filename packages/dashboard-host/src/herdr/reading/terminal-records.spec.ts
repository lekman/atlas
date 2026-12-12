import { describe, expect, test } from "bun:test";
import { TerminalRecords } from "./terminal-records";
import { Fast } from "../../core/tests/fast";

// Ported from test_herdr.py TerminalRecord.
describe("TerminalRecord", () => {
  test("remote terminal", () => {
    const record = TerminalRecords.from(
      {
        address: "server/t8",
        agent: "claude-code",
        cwd: "/Users/x/Repo/kestrel",
        state: "live",
        status: "done",
        turn: 3,
        where: "Kestrel / 1",
      },
      "macbook",
    );
    expect(record.address).toBe("server/t8");
    expect(record.machine).toBe("server");
    expect(record.terminal).toBe("t8");
    expect(record.folder).toBe("kestrel");
    expect(record.session).toBe("Kestrel");
    expect(record.tab).toBe("1");
  });

  test("local terminal gets this computer's name", () => {
    const record = TerminalRecords.from(
      { address: "t3", where: "Halcyon / review" },
      "macbook",
    );
    expect(record.address).toBe("macbook/t3");
    expect(record.machine).toBe("macbook");
    expect(record.space).toBe("Halcyon");
    expect(record.tab).toBe("review");
  });

  test("space name with a slash", () => {
    const record = TerminalRecords.from(
      { address: "t5", where: "Ops / Portal / 2" },
      "server",
    );
    expect(record.space).toBe("Ops / Portal");
    expect(record.tab).toBe("2");
  });

  // Not in the Python tests: the whole record, and the fields that are missing or of another type.
  test("the whole record, with null for what is missing", () => {
    expect(
      TerminalRecords.from(
        {
          address: "t3",
          cwd: "/work/depot/",
          status: { state: "x" },
          turn: 2.5,
          where: "Solo",
          agent: "",
        },
        "",
      ),
    ).toEqual({
      address: "t3",
      machine: "",
      terminal: "t3",
      agent: null,
      folder: "depot",
      cwd: "/work/depot/",
      state: null,
      status: null,
      where: "Solo",
      space: "Solo",
      session: "Solo",
      tab: null,
      turn: null,
    });
    const record = TerminalRecords.from({ cwd: "/", turn: true }, "macbook");
    expect(record.address).toBe("macbook/");
    expect(record.folder).toBeNull();
    expect(record.turn).toBe(true);
    expect(Object.keys(record)).toEqual([
      "address",
      "machine",
      "terminal",
      "agent",
      "folder",
      "cwd",
      "state",
      "status",
      "where",
      "space",
      "session",
      "tab",
      "turn",
    ]);
  });
});

// Ported from test_herdr.py LastSaid.
describe("LastSaid", () => {
  test("the last message when nothing was typed after", () => {
    const read = {
      entries: [
        { role: "user", at: "1", text: "go" },
        { role: "assistant", at: "2", text: "Do: 1. merge" },
        { role: "tool", at: "3", tool: "Bash", text: "x" },
      ],
    };
    expect(TerminalRecords.lastSaid(read)).toEqual({
      at: "2",
      text: "Do: 1. merge",
    });
  });

  test("nothing once the reader answered", () => {
    const read = {
      entries: [
        { role: "assistant", at: "1", text: "Do: 1. merge" },
        { role: "user", at: "2", text: "done" },
      ],
    };
    expect(TerminalRecords.lastSaid(read)).toBeNull();
  });

  // Not in the Python tests.
  test("nothing when there is nothing", () => {
    expect(TerminalRecords.lastSaid({})).toBeNull();
    expect(
      TerminalRecords.lastSaid({ entries: [{ role: "assistant", text: "" }] }),
    ).toBeNull();
  });
});

describe("TerminalRecord on a long folder", () => {
  test("takes the slashes off the end of a folder in one pass", () => {
    const cwd = `${Fast.repeat("/")}yard`;
    const record = Fast.run(() =>
      TerminalRecords.from(
        { address: "t3", agent: "claude-code", cwd: `${cwd}///` },
        "macbook",
      ),
    );
    expect(record.folder).toBe("yard");
  });
});

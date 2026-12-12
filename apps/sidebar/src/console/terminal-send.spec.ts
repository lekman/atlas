import { describe, expect, it } from "bun:test";

import { SEND_TIMED_OUT, TerminalSend } from "./terminal-send";

describe("TerminalSend", () => {
  it("counts a message as sent only when the host says sent", () => {
    expect(TerminalSend.outcome({ address: "t3", sent: true })).toEqual({
      sent: true,
    });
    expect(TerminalSend.outcome({ address: "t3" }).sent).toBe(false);
    expect(TerminalSend.outcome(null).sent).toBe(false);
  });

  it("gives a tool error that came back as text as the reason", () => {
    expect(TerminalSend.outcome(" t3 waits on a prompt ")).toEqual({
      sent: false,
      reason: "t3 waits on a prompt",
    });
    expect(TerminalSend.outcome({})).toEqual({
      sent: false,
      reason: "the dashboard host did not say the message went",
    });
  });

  it("calls a send the host ran out of time on unsure, never not sent", () => {
    expect(
      TerminalSend.outcome({
        address: "t3",
        sent: null,
        unsure: true,
        reason: "hc send took longer than 15 seconds",
      }),
    ).toEqual({
      sent: "unsure",
      reason: "hc send took longer than 15 seconds",
    });
  });

  it("calls a send Herdr held behind someone's typing held, never sent", () => {
    expect(
      TerminalSend.outcome({
        address: "t3",
        sent: false,
        held: true,
        reason: "someone is typing in that terminal",
      }),
    ).toEqual({ sent: "held", reason: "someone is typing in that terminal" });
    expect(TerminalSend.outcome({ sent: false, held: true })).toEqual({
      sent: "held",
      reason: "someone is typing in that terminal",
    });
  });

  it("waits longer than the host's own limits for hc", () => {
    expect(TerminalSend.WAIT).toBeGreaterThan(25_000);
  });

  it("gives the answer that comes in time, and a timeout for one that never comes", async () => {
    expect(await TerminalSend.within(Promise.resolve("went"), 50)).toBe("went");
    await expect(
      TerminalSend.within(new Promise(() => undefined), 5),
    ).rejects.toBe(SEND_TIMED_OUT);
  });
});

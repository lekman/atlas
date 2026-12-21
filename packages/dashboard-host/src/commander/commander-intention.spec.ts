import { describe, expect, test } from "bun:test";
import { CommanderIntention } from "./commander-intention";
import { FakePorts } from "./tests/commander-fakes";

const intention = (fakes: FakePorts) => new CommanderIntention(fakes.ports());

describe("CommanderIntention.request", () => {
  test("asks Commander for today's intention, with the day and nothing else", async () => {
    const fakes = new FakePorts();
    fakes.clock.at = new Date(2026, 11, 21, 9);
    const got = await intention(fakes).request({});
    expect(fakes.commander.sent[0]?.path).toBe("/requests");
    expect(fakes.commander.sent[0]?.body).toEqual({
      id: expect.stringMatching(/^dash-/),
      action: "intention",
      client: "All systems",
      title: "Set today's intention",
      ref: "intention:2026-12-21",
      day: "2026-12-21",
      requestedAt: expect.any(String),
    });
    expect(got.request).toMatchObject({
      action: "intention",
      state: "received",
      ref: "intention:2026-12-21",
      day: "2026-12-21",
    });
  });

  test("takes the day the page gives, and refuses one that is not a date", async () => {
    const fakes = new FakePorts();
    await intention(fakes).request({ day: "2026-12-22" });
    expect(fakes.commander.sent[0]?.body).toMatchObject({
      ref: "intention:2026-12-22",
    });
    await expect(
      intention(new FakePorts()).request({ day: "tomorrow" }),
    ).rejects.toThrow("day must be a date, as YYYY-MM-DD");
  });
});

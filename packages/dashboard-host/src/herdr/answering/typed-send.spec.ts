import { describe, expect, test } from "bun:test";

import { HerdrTimeout } from "../errors";
import { FakeClock, FakeTerminals } from "./tests/fake-terminal";
import { HELD_REASON, HELD_WAIT, TypedSend } from "./typed-send";

/** A TypedSend over a fake `hc` that answers `send` with `answer`. */
const sender = (answer: (timeout: number) => string) => {
  const ran: Array<{ args: string[]; timeout: number }> = [];
  const { terminals } = FakeTerminals.of((args, timeout) => {
    ran.push({ args, timeout: timeout ?? 0 });
    return answer(timeout ?? 0);
  });
  return { ran, typed: new TypedSend(terminals, new FakeClock()) };
};

describe("TypedSend", () => {
  test("is sent once Herdr says it typed the message", async () => {
    const t = sender(() => '{"started":true,"status":"working","turn":3}');
    const got = await t.typed.send("t3", "go");
    expect(got.sent).toBe(true);
    expect(t.ran).toEqual([
      { args: ["send", "t3", "go", "--json"], timeout: HELD_WAIT },
    ]);
  });

  test("is held, never sent, when hc send waits on a person's draft", async () => {
    const t = sender((timeout) => {
      throw new HerdrTimeout(`hc send took longer than ${timeout} seconds`);
    });
    const got = await t.typed.send("t3", "go");
    expect(got).toMatchObject({ sent: false, held: true, reason: HELD_REASON });
  });

  test("is unsure when Herdr answers without saying it typed it", async () => {
    for (const out of ['{"started":null,"status":null,"turn":0}', "", "x"]) {
      const got = await sender(() => out).typed.send("t3", "go");
      expect(got).toMatchObject({ sent: null, unsure: true });
      expect(got.held).toBeUndefined();
    }
  });

  test("lets any other failure through", async () => {
    const t = sender(() => {
      throw new Error("hc is missing");
    });
    await expect(t.typed.send("t3", "go")).rejects.toThrow("hc is missing");
  });
});

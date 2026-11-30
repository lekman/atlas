import { describe, expect, it } from "bun:test";
import { beamKey } from "@atlas/ui/console";
import type { WaitingItem } from "@atlas/ui/sidebar";
import type { SetStateAction } from "react";

import { fakeRuntime, probe, settle } from "./tests/probe";
import { stubCommander } from "./tests/stubs";
import { useBeamAnswer } from "./useBeamAnswer";

const herdrAsk: WaitingItem = {
  kind: "herdr",
  id: "server/t2",
  ask: "Which queue first?",
  herdr: { address: "server/t2", mode: "question" },
};
const question: WaitingItem = {
  kind: "question",
  id: "q1",
  ask: "Keep the Friday review?",
};

/** What the ask open becomes after each close, starting from `open`. */
const selection = (open: string | null) => {
  const state = { open };
  const set = (next: SetStateAction<string | null>) => {
    state.open = typeof next === "function" ? next(state.open) : next;
  };
  return { state, set };
};

describe("useBeamAnswer", () => {
  it("answers a Herdr ask in its terminal, closes it, and reads the terminals again", async () => {
    const { runtime, fake } = fakeRuntime({
      "host:dashboard/herdr_answer": () => ({
        structuredContent: { answered: true },
      }),
    });
    const open = selection(beamKey(herdrAsk));
    let changed = 0;
    const answering = probe(() =>
      useBeamAnswer(runtime, stubCommander(), open.set, () => changed++),
    );
    const sent = answering.answer(herdrAsk, { choice: "Depot" });
    await settle();
    expect(await sent).toBe(true);
    expect(fake.calls[0]).toMatchObject({
      tool: "herdr_answer",
      args: { choice: "Depot" },
    });
    expect(changed).toBe(1);
    expect(open.state.open).toBeNull();
  });

  it("hands any other ask to Commander, and closes it once Commander has it", async () => {
    const { runtime, fake } = fakeRuntime();
    const commander = stubCommander();
    const open = selection(beamKey(question));
    const answering = probe(() =>
      useBeamAnswer(runtime, commander, open.set, () => {}),
    );
    answering.answer(question, { choice: "Yes" });
    await settle();
    expect(commander.sent).toEqual(["answer q1"]);
    expect(fake.calls).toEqual([]);
    expect(open.state.open).toBeNull();
  });

  it("leaves a Herdr ask open when the host refuses the answer", async () => {
    const { runtime } = fakeRuntime({
      "host:dashboard/herdr_answer": () => {
        throw { code: "upstream_error", message: "The terminal closed." };
      },
    });
    let changed = 0;
    const open = selection(beamKey(herdrAsk));
    const answering = probe(() =>
      useBeamAnswer(runtime, stubCommander(), open.set, () => changed++),
    );
    const sent = answering.answer(herdrAsk, { text: "The yard" });
    await settle();
    expect(await sent).toBe(false);
    expect(changed).toBe(0);
    expect(open.state.open).toBe(beamKey(herdrAsk));
  });
});

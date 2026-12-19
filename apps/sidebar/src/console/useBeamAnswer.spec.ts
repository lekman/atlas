// biome-ignore-all lint/nursery/noFloatingPromises: baseline in architecture.json
import { describe, expect, it } from "bun:test";
import {
  type AskedQuestion,
  AskReplies,
  beamKey,
  QuestionDrafts,
} from "@atlas/ui/console";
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
const holding: WaitingItem = {
  kind: "herdr",
  id: "server/t4",
  ask: "Holding for the depot figures",
  herdr: { address: "server/t4", mode: "holding" },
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

  it("forgets the terminal's draft once the answer is confirmed, and keeps it when it is refused", async () => {
    const asked: AskedQuestion = {
      question: "Which queue first?",
      header: "Queue",
      multiSelect: false,
      options: [
        { label: "Depot", title: "Depot", description: "", recommended: false },
      ],
    };
    const picked = AskReplies.pick(
      AskReplies.empty([asked]),
      [asked],
      0,
      "Depot",
    );
    const draft = QuestionDrafts.name("server/t2", "Which queue first?");
    let refuse = true;
    const { runtime } = fakeRuntime({
      "host:dashboard/herdr_answer": () => {
        // biome-ignore lint/style/useThrowOnlyError: a runtime rejects with a plain RuntimeError object (packages/runtime/src/types.ts), and this fake copies it
        if (refuse) throw { code: "upstream_error", message: "Not now." };
        return { structuredContent: { answered: true } };
      },
    });
    const answering = probe(() =>
      useBeamAnswer(
        runtime,
        stubCommander(),
        () => undefined,
        () => undefined,
      ),
    );
    QuestionDrafts.put(draft, [asked], picked);
    await answering.answer(herdrAsk, { choice: "Depot" });
    expect(QuestionDrafts.get(draft, [asked])).toEqual(picked);
    refuse = false;
    await answering.answer(herdrAsk, { choice: "Depot" });
    expect(QuestionDrafts.get(draft, [asked])).toEqual(
      AskReplies.empty([asked]),
    );
  });

  it("hands any other ask to Commander, and closes it once Commander has it", async () => {
    const { runtime, fake } = fakeRuntime();
    const commander = stubCommander();
    const open = selection(beamKey(question));
    const answering = probe(() =>
      useBeamAnswer(runtime, commander, open.set, () => undefined),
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
        // biome-ignore lint/style/useThrowOnlyError: a runtime rejects with a plain RuntimeError object (packages/runtime/src/types.ts), and this fake copies it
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

  /** Replies to the holding agent through a host that answers `reply`. */
  const replyTo = async (reply: unknown) => {
    const { runtime } = fakeRuntime({
      "host:dashboard/herdr_send": () => reply,
    });
    const counted = { changed: 0 };
    const open = selection(beamKey(holding));
    const answering = probe(() =>
      useBeamAnswer(
        runtime,
        stubCommander(),
        open.set,
        () => counted.changed++,
      ),
    );
    const sent = answering.answer(holding, { text: "Go ahead" });
    await settle();
    return { sent: await sent, open, counted };
  };

  it("closes a holding agent's reply once the host says the message went", async () => {
    const reply = await replyTo({ structuredContent: { sent: true } });
    expect(reply.sent).toBe(true);
    expect(reply.counted.changed).toBe(1);
    expect(reply.open.state.open).toBeNull();
  });

  it("keeps a holding agent's reply open, and says it may have gone, when the host ran out of time", async () => {
    const reply = await replyTo({
      structuredContent: {
        sent: null,
        unsure: true,
        reason: "hc send did not finish in 15 seconds",
      },
    });
    expect(reply.sent).toBe(false);
    expect(reply.counted.changed).toBe(0);
    expect(reply.open.state.open).toBe(beamKey(holding));
  });

  it("keeps a holding agent's reply open when a refusal comes back as text", async () => {
    const reply = await replyTo({
      content: [{ type: "text", text: "server/t4 waits on a prompt" }],
      isError: true,
    });
    expect(reply.sent).toBe(false);
    expect(reply.counted.changed).toBe(0);
    expect(reply.open.state.open).toBe(beamKey(holding));
  });
});

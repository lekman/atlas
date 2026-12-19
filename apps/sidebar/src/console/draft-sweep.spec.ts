// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import { describe, expect, it } from "bun:test";
import {
  type AskedQuestion,
  AskReplies,
  QuestionDrafts,
} from "@atlas/ui/console";

import { DraftSweep } from "./draft-sweep";
import { blocked, terminal } from "./tests/agents";

const depot: AskedQuestion = {
  question: "Which depot opens first?",
  header: "Depot",
  multiSelect: false,
  options: [
    { label: "North", title: "North", description: "", recommended: false },
  ],
};
const picked = AskReplies.pick(AskReplies.empty([depot]), [depot], 0, "North");
const live = (terminals = [blocked], connected = true) => ({
  local: "server",
  machines: [
    { name: "laptop", state: connected ? "connected" : "disconnected" },
  ],
  terminals,
});

describe("DraftSweep", () => {
  it("drops nothing without a live read, as from a stored snapshot", () => {
    expect(DraftSweep.of(null)).toBeNull();
    const draft = QuestionDrafts.name("server/t40", "Which depot?");
    QuestionDrafts.put(draft, [depot], picked);
    DraftSweep.run(null);
    expect(QuestionDrafts.get(draft, [depot])).toEqual(picked);
  });

  it("lists the terminals that wait, and reads only this computer and connected machines", () => {
    const reading = DraftSweep.of(live([blocked, terminal("laptop/t3")]))!;
    expect(reading.waiting).toEqual(["server/t2"]);
    expect(reading.read("server/t9")).toBe(true);
    expect(reading.read("laptop/t3")).toBe(true);
    expect(reading.read("harbour/t1")).toBe(false);
    expect(DraftSweep.of(live([], false))!.read("laptop/t3")).toBe(false);
  });

  it("drops a draft once a live read shows its terminal no longer waits", () => {
    const still = QuestionDrafts.name("server/t2", "Which depot?");
    const gone = QuestionDrafts.name("server/t41", "Which depot?");
    QuestionDrafts.put(still, [depot], picked);
    QuestionDrafts.put(gone, [depot], picked);
    DraftSweep.run(live());
    expect(QuestionDrafts.get(still, [depot])).toEqual(picked);
    expect(QuestionDrafts.get(gone, [depot])).toEqual(
      AskReplies.empty([depot]),
    );
  });

  it("keeps the draft of a terminal on a machine the read did not reach", () => {
    const away = QuestionDrafts.name("laptop/t42", "Which depot?");
    QuestionDrafts.put(away, [depot], picked);
    DraftSweep.run(live([], false));
    expect(QuestionDrafts.get(away, [depot])).toEqual(picked);
  });
});

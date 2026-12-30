import { describe, expect, test } from "bun:test";
import { Fast } from "../../core/tests/fast";
import { WaitingRules } from "./waiting-rules";

describe("WaitingRules", () => {
  test("a task waits on Tobias when his name, or you, comes first", () => {
    expect(
      WaitingRules.waitsOnMe("Tobias: which support system for Halcyon Labs?"),
    ).toBe(true);
    expect(WaitingRules.waitsOnMe("  you to pick a depot")).toBe(true);
    expect(WaitingRules.waitsOnMe("TOBIAS to sign off")).toBe(true);
    expect(
      WaitingRules.waitsOnMe("Kestrel Freight's ops lead, then Tobias"),
    ).toBe(false);
    expect(WaitingRules.waitsOnMe("Tobiasson to reply")).toBe(false);
    expect(WaitingRules.waitsOnMe("Youssef to reply")).toBe(false);
    expect(WaitingRules.waitsOnMe("Tobiasé")).toBe(false);
  });

  test("a request asks Tobias when it puts him next to act", () => {
    expect(WaitingRules.asksMe("Blocked: Tobias to name the owner")).toBe(true);
    expect(WaitingRules.asksMe("Blocked on tobias: the budget")).toBe(true);
    expect(WaitingRules.asksMe("Blocked: Tobias today")).toBe(false);
    expect(WaitingRules.asksMe("Blocked: Tobias tomorrow")).toBe(false);
    expect(WaitingRules.asksMe("ask Mrtobias to")).toBe(false);
  });

  test("words are six letters or more, lower case, with .,:;()'s stripped from both ends", () => {
    // Python's strip takes the letter s too, so "Tobias" becomes "tobia" and is never left out as "tobias".
    expect([
      ...WaitingRules.words(
        "Tobias: Halcyon's (support) systems, Kestrel's depot Örebro.",
      ),
    ]).toEqual(["tobia", "halcyon", "upport", "ystem", "kestrel", "örebro"]);
    expect([...WaitingRules.words("Åkerström's")]).toEqual(["åkerström"]);
    expect(WaitingRules.words(null).size).toBe(0);
  });

  test("a request repeats a task's question when they share three long words", () => {
    const asked = [
      WaitingRules.words(
        "Tobias: which support system should Halcyon Labs' helpdesk use?",
      ),
    ];
    expect(
      WaitingRules.repeats(
        "Blocked: Tobias to choose Halcyon's support system",
        asked,
      ),
    ).toBe(true);
    expect(
      WaitingRules.repeats(
        "Blocked: Tobias to choose Kestrel's support system",
        asked,
      ),
    ).toBe(true);
    expect(
      WaitingRules.repeats("Blocked: Tobias to name the Kestrel depot", asked),
    ).toBe(false);
    expect(WaitingRules.repeats("anything", [])).toBe(false);
  });
});

describe("WaitingRules on a long word", () => {
  test("strips a long run of apostrophes in one pass", () => {
    const words = Fast.run(() =>
      WaitingRules.words(`${Fast.repeat("'")}harbour`),
    );
    expect([...words]).toEqual(["harbour"]);
  });

  test("tells an action from a question", () => {
    expect(WaitingRules.isAction("Tobias")).toBe(true);
    expect(WaitingRules.isAction("Tobias to sign the contract")).toBe(true);
    expect(WaitingRules.isAction("you: ")).toBe(true);
    expect(WaitingRules.isAction("Tobias: which support system?")).toBe(false);
    expect(WaitingRules.isAction("Tobias tomorrow, which van?")).toBe(false);
  });
});

import { describe, expect, it } from "bun:test";

import { BeamDesk } from "./beam-desk";
import type { MapBeam } from "./beams";

const beam = (key: string, minute: number): MapBeam => ({
  key,
  ship: `ship-${key}`,
  asker: key,
  system: "Kestrel Freight",
  task: null,
  holding: false,
  since: `2026-11-30T10:${String(minute).padStart(2, "0")}:00Z`,
  question: "Go ahead?",
  steps: [],
  note: "",
  options: [],
  answerable: true,
});
const beams = [beam("late", 30), beam("early", 10), beam("middle", 20)];

describe("BeamDesk", () => {
  it("starts collapsed with no window and comms off", () => {
    expect(BeamDesk.initial()).toEqual({
      listOpen: false,
      open: null,
      comms: false,
      skipped: [],
      sent: [],
    });
  });

  it("says on a beam what happened to its answer, and nothing on another beam", () => {
    expect(
      BeamDesk.status({ key: "early", text: null }, "early", "Lost."),
    ).toBe("Lost.");
    expect(BeamDesk.status({ key: "early", text: null }, "early", null)).toBe(
      "The answer was not sent. Try again.",
    );
    expect(BeamDesk.status({ key: "early", text: "Sent." }, "early", "x")).toBe(
      "Sent.",
    );
    expect(BeamDesk.status({ key: null, text: "Sent." }, "early", null)).toBe(
      null,
    );
    expect(BeamDesk.status(null, "early", null)).toBeNull();
  });

  it("closes the window with the list, unless comms is on", () => {
    const open = BeamDesk.select(
      BeamDesk.toggleList(BeamDesk.initial()),
      "early",
    );
    expect(BeamDesk.toggleList(open).open).toBeNull();
    const talking = { ...open, comms: true };
    expect(BeamDesk.toggleList(talking).open).toBe("early");
  });

  it("opens a clicked ship's beam with the list, and nothing for a ship with none", () => {
    const picked = BeamDesk.pickShip(BeamDesk.initial(), beams, "ship-middle");
    expect(picked).toMatchObject({ listOpen: true, open: "middle" });
    expect(BeamDesk.pickShip(BeamDesk.initial(), beams, "ship-x")).toBeNull();
  });

  it("opens the oldest beam when comms is ticked, and the next after an answer", () => {
    const on = BeamDesk.comms(BeamDesk.initial(), beams, true);
    expect(on.open).toBe("early");
    const after = BeamDesk.answered(on, beams, "early");
    expect(after.open).toBe("middle");
    expect(after.sent).toEqual(["early"]);
  });

  it("skips a beam closed with comms on, and clears the skips when ticked again", () => {
    const on = BeamDesk.comms(BeamDesk.initial(), beams, true);
    const closed = BeamDesk.close(on, beams);
    expect(closed.skipped).toEqual(["early"]);
    expect(closed.open).toBe("middle");
    const off = BeamDesk.close(BeamDesk.comms(closed, beams, false), beams);
    expect(off.open).toBeNull();
    expect(BeamDesk.comms(off, beams, true)).toMatchObject({
      skipped: [],
      open: "early",
    });
  });

  it("closes without skipping when comms is off", () => {
    const open = BeamDesk.select(BeamDesk.initial(), "late");
    expect(BeamDesk.close(open, beams)).toMatchObject({
      open: null,
      skipped: [],
    });
  });

  it("drops a beam that no longer waits, and keeps the state when nothing changed", () => {
    const desk = {
      ...BeamDesk.select(BeamDesk.initial(), "early"),
      sent: ["late"],
    };
    expect(BeamDesk.sync(desk, beams)).toBe(desk);
    const fewer = BeamDesk.sync(desk, [beam("middle", 20)]);
    expect(fewer).toMatchObject({ open: null, sent: [] });
  });

  it("opens the next beam by itself when the open one leaves with comms on", () => {
    const on = BeamDesk.comms(BeamDesk.initial(), beams, true);
    expect(BeamDesk.sync(on, [beam("middle", 20), beam("late", 30)]).open).toBe(
      "middle",
    );
  });

  it("opens the oldest beam when comms is ticked, whatever was open, and keeps the window when cleared", () => {
    const reading = BeamDesk.select(BeamDesk.initial(), "late");
    const on = BeamDesk.comms(reading, beams, true);
    expect(on.open).toBe("early");
    expect(BeamDesk.comms(on, beams, false).open).toBe("early");
  });

  it("moves past ten skipped beams to the eleventh, and finds a ship's beam beyond the list", () => {
    const many = Array.from({ length: 11 }, (_, i) => beam(`b${i}`, i));
    let desk = BeamDesk.comms(BeamDesk.initial(), many, true);
    for (let i = 0; i < 10; i++) desk = BeamDesk.close(desk, many);
    expect(desk.open).toBe("b10");
    expect(BeamDesk.pickShip(BeamDesk.initial(), many, "ship-b10")?.open).toBe(
      "b10",
    );
  });
});

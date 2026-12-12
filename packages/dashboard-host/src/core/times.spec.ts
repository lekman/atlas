import { describe, expect, test } from "bun:test";
import { Times } from "./times";

describe("Times", () => {
  const at = new Date("2026-12-11T21:03:04.120Z");

  test("writes Python's isoformat forms", () => {
    expect(Times.iso(at)).toBe("2026-12-11T21:03:04.120000+00:00");
    expect(Times.iso(new Date("2026-12-11T21:03:04Z"))).toBe(
      "2026-12-11T21:03:04+00:00",
    );
    expect(Times.isoSeconds(at)).toBe("2026-12-11T21:03:04+00:00");
    expect(Times.isoZ(at)).toBe("2026-12-11T21:03:04Z");
  });

  test("gives the local date", () => {
    const local = new Date(2026, 11, 11, 23, 30);
    expect(Times.localDate(local)).toBe("2026-12-11");
  });

  test("counts days and working days", () => {
    expect(Times.addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(Times.weekday("2026-12-14")).toBe(0);
    expect(Times.weekday("2026-12-13")).toBe(6);
    expect(Times.nextWorkingDay("2026-12-11")).toBe("2026-12-14");
    expect(Times.nextWorkingDay("2026-12-14")).toBe("2026-12-15");
  });

  test("reads an ISO time as seconds", () => {
    expect(Times.epochSeconds("1970-01-01T00:01:00Z")).toBe(60);
  });
});
